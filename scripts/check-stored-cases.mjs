// A browser check is red or green against its stored result, parity/<check>.json (scripts/ci-count.mjs). A PR that edits
// a check's cases without storing its new result leaves main red at the next full run, and nothing at PR time says why:
// on 12-06 #1968 added a standin-check row (macOS only, never run on a PR) and 6 commits since 12-01 added 24
// image-effect-check rows, each with the stored file left behind (fixed in #2002, #2003). So on a pull request, a check whose
// own file or case files the PR edits must also update parity/<check>.json (even when the stored file is missing on the base),
// and every stored-result change (add, modify, delete, rename/restore) or case edit must say why, one line per check:
// "Stored <check>: <reason>" ("Stored standin-check: one row added, Benefits off from 5 keeps 5" or
// "Stored mid-check: no row added or removed, only a comment"). Cheap: git diff and git log against the PR's base.
// The line may sit in a commit message or in the PR description. Not a PR (a push to main, a local run): nothing to
// compare, it passes and says so. Covered: a check's own file, a module only it imports (app or scripts, as
// pr-browser-checks picks), and its case files. Not covered: rows fed from findings, traces or known lists, and a module two
// checks share; those still meet the stored file on main.
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prPlan, MAIN_ONLY, CHECKS, L } from './ci-checks.mjs';
import { clean, git as gitIn } from './lib/temp-git.mjs';
const NAMES = new Set(CHECKS.map(([c]) => c));

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => { try { return readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'); } catch { return null; } };

// The checks a PR's paths edit: prPlan's (a check's own file, or a module only it imports), plus case files
// (scripts/cases/<dir>/*.mjs, run by the check that calls runCaseFiles('<dir>')). A check stored by main runs only
// (MAIN_ONLY) is left out: a PR cannot store its list.
export function editedChecks(changed, readFile) {
  const out = new Map();
  for (const { check, files } of prPlan(changed, readFile).picked) if (!MAIN_ONLY[check]) out.set(check, [...files]);
  const dirs = new Map();
  for (const f of changed) { const d = /^scripts\/cases\/([\w-]+)\/[^/]+\.mjs$/.exec(f)?.[1]; if (d) (dirs.get(d) ?? dirs.set(d, []).get(d)).push(f); }
  if (dirs.size) {
    let npm = {};
    try { npm = JSON.parse(readFile('package.json') ?? '{}').scripts ?? {}; } catch {}
    for (const [name, cmd] of Object.entries(npm)) {
      const file = /\bnode (scripts\/[\w./-]+\.mjs)\b/.exec(cmd)?.[1];
      const src = file && NAMES.has(name) && !MAIN_ONLY[name] ? readFile(file) : null;
      if (!src) continue;
      for (const m of src.matchAll(/runCaseFiles\(\s*['"]([\w-]+)['"]/g)) {
        const cases = dirs.get(m[1]);
        if (cases) out.set(name, [...new Set([...(out.get(name) ?? []), ...cases])]);
      }
    }
  }
  return out;
}

// Parse `git diff -z --name-status` output (NUL-delimited, never C-quoted) into { status, path } entries.
// Status grammar: ^[AMTD]$ takes 1 path; ^[RC]\d{1,3}$ takes 2 paths (renames expand to delete + add so moved case
// files and moved stored results count on both sides; copies expand to add on the destination). Malformed records throw.
export function parseChanges(diff) {
  if (typeof diff !== 'string') throw new Error(`unexpected git diff -z --name-status output: ${typeof diff}`);
  if (!diff) return [];
  if (!diff.endsWith('\0')) throw new Error(`unterminated git diff -z --name-status output: ${JSON.stringify(diff)}`);
  const tokens = diff.slice(0, -1).split('\0');
  const out = [];
  for (let i = 0; i < tokens.length; ) {
    const status = tokens[i++];
    if (/^[AMTD]$/.test(status)) {
      if (i >= tokens.length || !tokens[i]) throw new Error(`incomplete git diff -z --name-status record for ${JSON.stringify(status)}`);
      out.push({ status, path: tokens[i++] });
    } else if (/^[RC]\d{1,3}$/.test(status)) {
      if (i + 1 >= tokens.length || !tokens[i] || !tokens[i + 1]) throw new Error(`incomplete git diff -z --name-status ${status[0] === 'R' ? 'rename' : 'copy'} record for ${JSON.stringify(status)}`);
      const from = tokens[i++];
      const to = tokens[i++];
      if (status[0] === 'R') {
        out.push({ status: 'D', path: from, renamed: true, from, to });
        out.push({ status: 'A', path: to, renamed: true, from, to });
      } else {
        out.push({ status: 'A', path: to, from, to });
      }
    } else {
      throw new Error(`unexpected git diff -z --name-status status: ${JSON.stringify(status)}`);
    }
  }
  return out;
}

const toChange = (c) => (typeof c === 'string' ? { status: 'M', path: c } : c);
const changeVerb = (entry) => (entry.status === 'D'
  ? (entry.renamed ? `was renamed to ${entry.to} (deleted)` : 'was deleted')
  : entry.status === 'A'
    ? (entry.renamed ? `was added (renamed from ${entry.from})` : 'was added')
    : 'changed');
const reasonHint = (entry) => (entry.status === 'D' ? '<why it was deleted>' : '<which rows changed and why>');

// How to store check c's result from a hosted run of branch (the PR's own, from GITHUB_HEAD_REF): dispatch, wait, download
// the run's "result <c> (<os>)" artifact and commit its file, as #2046 did. A sharded check (chrome-check, scrolling-check)
// has no such artifact: its shards job stitches the shards into one file, uploaded as "stitched <c>" (scripts/stitch-shards.mjs). A local npm run check never writes the file:
// it is the hosted Linux run that main compares with. Written as commands to paste, so nobody has to remember them.
export function storeSteps(c, branch = '<branch>') {
  const q = (s) => `'${s.replace(/'/g, `'\\''`)}'`;
  const art = CHECKS.filter(([n, , , , shards]) => n === c && !shards).map(([n, args, , os]) => `result ${[n, args].filter(Boolean).join(' ')} (${os})`);
  const sharded = CHECKS.some(([n, , , , shards]) => n === c && shards);
  const name = sharded ? `stitched ${c}` : art.find((a) => a.endsWith(`(${L})`)) ?? art[0] ?? `result ${c} (<os>)`;
  return [
    `gh workflow run browser-checks --ref ${q(branch)} -f checks=${c}`,
    `run=$(gh run list --workflow browser-checks --branch ${q(branch)} --event workflow_dispatch --limit 1 --json databaseId -q '.[0].databaseId')   # once the run shows up`,
    `gh run watch "$run"; d=$(mktemp -d) && gh run download "$run" -n ${q(name)} -D "$d" && cp "$d/${c}.json" parity/${c}.json`,
  ].map((l) => `      ${l}`).join('\n');
}

// What is wrong: edited (check -> files), changes (the PR's { status, path } entries), messages (its commit messages
// and PR description), stored(check) whether parity/<check>.json exists on the base, branch the PR's branch for the
// store commands. Every stored-result change (add, modify, delete, rename/restore) requires a reason, and a missing
// stored file on the base does not exempt case edits.
export function storedProblems(edited, changes, messages, stored = () => true, branch = '<branch>') {
  const said = (c) => new RegExp(`^Stored ${c.replace(/[-.]/g, '\\$&')}: *\\S`, 'm').test(messages);
  const out = [];
  const touched = new Map();
  for (const raw of changes) {
    const entry = toChange(raw);
    const c = /^parity\/([\w-]+)\.json$/.exec(entry.path)?.[1];
    if (c && NAMES.has(c) && !MAIN_ONLY[c]) touched.set(c, entry);
  }
  for (const [c, files] of edited) {
    if (MAIN_ONLY[c] || said(c)) continue;
    const entry = touched.get(c);
    if (entry) {
      out.push(`parity/${c}.json ${changeVerb(entry)} with ${files.join(', ')} but nothing says why: add a line "Stored ${c}: ${reasonHint(entry)}" to a commit or the PR description`);
    } else if (stored(c)) {
      out.push(`${files.join(', ')} feed ${c}, but parity/${c}.json is unchanged. A local npm run check passes without it; main compares each hosted run with that file, so store this branch's hosted result:\n${storeSteps(c, branch)}\n    and commit parity/${c}.json with a line "Stored ${c}: <which rows changed and why>" (as #2046). If no row changes, say so in a commit line "Stored ${c}: <why not>".`);
    } else {
      out.push(`${files.join(', ')} feed ${c}, and parity/${c}.json is missing on the base (no stored baseline). Main compares each run with that file, so store this branch's hosted result:\n${storeSteps(c, branch)}\n    and commit parity/${c}.json with a line "Stored ${c}: <which rows changed and why>". If no baseline is needed, say so in a commit line "Stored ${c}: <why not>".`);
    }
  }
  for (const [c, entry] of touched) {
    if (edited.has(c) || said(c)) continue;
    out.push(`parity/${c}.json ${changeVerb(entry)} but nothing says why: add a line "Stored ${c}: ${reasonHint(entry)}" to a commit or the PR description`);
  }
  return out;
}

// The PR's changes with git status (renames as delete plus add, so a case file moved out of its folder or a renamed
// stored result still counts on both sides), its own commits' messages and its description, and whether the base stores
// a check. git(args) returns stdout or throws.
export function gather(base, git, body = '') {
  const changes = parseChanges(git(['diff', '-z', '--no-renames', '--name-status', `origin/${base}...HEAD`]));
  const changed = [...new Set(changes.map((c) => c.path))];
  const messages = `${git(['log', '--no-merges', '--format=%B', `origin/${base}..HEAD`])}\n${body}`;
  const stored = (c) => git(['ls-tree', '--name-only', `origin/${base}`, `parity/${c}.json`]).trim() === `parity/${c}.json`;
  return { changes, changed, messages, stored };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const fails = [];
  let proofs = 0;
  const proof = (why, ok) => { proofs++; if (!ok) fails.push(`the guard itself: ${why}`); };
  {
    const yes = () => true, no = () => false, e = new Map([['standin-check', ['scripts/standin-check.mjs']]]);
    const ch = (status, path) => ({ status, path });
    proof('a case edit with the stored file left behind fails', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'Pricing Plan', yes).length === 1);
    proof('a case edit with its stored file and a reason passes', storedProblems(e, [ch('M', 'scripts/standin-check.mjs'), ch('M', 'parity/standin-check.json')], 'x\n\nStored standin-check: one row added', yes).length === 0);
    proof('a stored file with no reason fails', storedProblems(e, [ch('M', 'scripts/standin-check.mjs'), ch('M', 'parity/standin-check.json')], 'x', yes).length === 1);
    proof('a case edit that says no row changes passes', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'Stored standin-check: a comment only', yes).length === 0);
    proof('a reason for another check does not count', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'Stored mid-check: a comment only', yes).length === 1);
    proof('an empty reason does not count', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'Stored standin-check: ', yes).length === 1);
    proof('an empty reason with CRLF does not count', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'Stored standin-check: \r\n', yes).length === 1);
    proof('a stored file changed alone needs its reason', storedProblems(new Map(), [ch('M', 'parity/mid-check.json')], '', yes).length === 1);
    proof('a stored file type-changed alone needs its reason', storedProblems(new Map(), [ch('T', 'parity/mid-check.json')], '', yes).length === 1);
    proof('a stored file changed alone passes with a reason', storedProblems(new Map(), [ch('M', 'parity/mid-check.json')], 'Stored mid-check: refreshed on macOS', yes).length === 0);
    proof('a finding or other parity file is not a stored result', storedProblems(new Map(), [ch('M', 'parity/items.json'), ch('D', 'parity/findings/CAP-X.json'), ch('A', 'parity/gate-a.json')], '', yes).length === 0);
    proof('a reason line must start its line', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'see Stored standin-check: x', yes).length === 1);
    const steps = storedProblems(new Map([['chrome-check', ['scripts/cases/chrome-check/x.mjs']]]), [ch('A', 'scripts/cases/chrome-check/x.mjs')], '', yes, 'fix/x')[0] ?? '';
    proof('the unchanged-store message gives the PR branch\'s dispatch, download and commit steps',
      steps.includes("gh workflow run browser-checks --ref 'fix/x' -f checks=chrome-check")
      && steps.includes("--branch 'fix/x' --event workflow_dispatch")
      && steps.includes("-n 'stitched chrome-check'") && steps.includes('cp "$d/chrome-check.json" parity/chrome-check.json') && steps.includes('Stored chrome-check:'));
    proof('the store steps name a Linux check\'s result artifact', storeSteps('tiles-check', 'b').includes(`'result tiles-check (${L})'`));
    proof('the store steps name a macOS-only check\'s macOS artifact', storeSteps('mid-check', 'b').includes(`'result mid-check (macos-15)'`));
    proof('the store steps quote a branch with a quote in it', storeSteps('chrome-check', "a'b").includes(`--ref 'a'\\''b'`));
    proof('a main-only stored file added, changed or deleted needs no reason', storedProblems(new Map(), [ch('A', 'parity/coverage-check.json'), ch('M', 'parity/coverage-check.json'), ch('D', 'parity/coverage-check.json')], '', yes).length === 0);

    // Deleting a stored result
    const delAlone = storedProblems(new Map(), [ch('D', 'parity/standin-check.json')], '', yes);
    proof('deleting a stored result alone fails without a reason and names deletion', delAlone.length === 1 && /was deleted/.test(delAlone[0]));
    proof('deleting a stored result alone passes with a reason', storedProblems(new Map(), [ch('D', 'parity/standin-check.json')], 'Stored standin-check: retiring stale baseline', yes).length === 0);
    const delWithEdit = storedProblems(e, [ch('M', 'scripts/standin-check.mjs'), ch('D', 'parity/standin-check.json')], '', yes);
    proof('deleting a stored result alongside a case edit fails without a reason and names deletion', delWithEdit.length === 1 && /was deleted with scripts\/standin-check\.mjs/.test(delWithEdit[0]));
    proof('deleting a stored result alongside a case edit passes with a reason', storedProblems(e, [ch('M', 'scripts/standin-check.mjs'), ch('D', 'parity/standin-check.json')], 'Stored standin-check: retiring stale baseline', yes).length === 0);

    // Missing/deleted baseline on base does not exempt later case edits
    const missingBase = storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], '', no);
    proof('editing a case whose stored result is missing on base fails without a baseline or reason', missingBase.length === 1 && /missing on the base/.test(missingBase[0]));
    proof('editing a case whose stored result is missing on base passes with an explicit reason', storedProblems(e, [ch('M', 'scripts/standin-check.mjs')], 'Stored standin-check: baseline pending macOS run', no).length === 0);
    const editAndAdd = storedProblems(e, [ch('M', 'scripts/standin-check.mjs'), ch('A', 'parity/standin-check.json')], '', no);
    proof('editing a case and adding/restoring its stored result still fails without a reason', editAndAdd.length === 1 && /was added with scripts\/standin-check\.mjs/.test(editAndAdd[0]));
    proof('editing a case and adding/restoring its stored result passes with a reason', storedProblems(e, [ch('M', 'scripts/standin-check.mjs'), ch('A', 'parity/standin-check.json')], 'Stored standin-check: restored baseline with new row', no).length === 0);

    // Adding or restoring a stored result alone
    const addAlone = storedProblems(new Map(), [ch('A', 'parity/standin-check.json')], '', no);
    proof('restoring or adding a stored result alone fails without a reason and names addition', addAlone.length === 1 && /was added/.test(addAlone[0]));
    proof('restoring or adding a stored result alone passes with a reason', storedProblems(new Map(), [ch('A', 'parity/standin-check.json')], 'Stored standin-check: restored baseline from macOS run', no).length === 0);

    // Renames, copies, non-ASCII/special paths, and strict grammar parsed from git diff -z --name-status
    const throws = (fn) => { try { fn(); return false; } catch { return true; } };
    const renOut = parseChanges('R100\0parity/standin-check.json\0parity/standin-check.bak.json\0');
    const renOutProblems = storedProblems(new Map(), renOut, '', yes);
    proof('renaming a stored result away fails without a reason and names rename/deletion', renOutProblems.length === 1 && /renamed to parity\/standin-check\.bak\.json \(deleted\)/.test(renOutProblems[0]));
    proof('renaming a stored result away passes with a reason', storedProblems(new Map(), renOut, 'Stored standin-check: archived old baseline', yes).length === 0);
    const renIn = parseChanges('R100\0parity/standin-check.bak.json\0parity/standin-check.json\0');
    const renInProblems = storedProblems(new Map(), renIn, '', no);
    proof('renaming a file into a stored result fails without a reason and names rename/addition', renInProblems.length === 1 && /was added \(renamed from parity\/standin-check\.bak\.json\)/.test(renInProblems[0]));
    proof('renaming a file into a stored result passes with a reason', storedProblems(new Map(), renIn, 'Stored standin-check: restored from archive', no).length === 0);
    const renSwap = parseChanges('R100\0parity/mid-check.json\0parity/standin-check.json\0');
    proof('renaming one stored result onto another requires reasons for both checks', storedProblems(new Map(), renSwap, '', yes).length === 2
      && storedProblems(new Map(), renSwap, 'Stored mid-check: moved', yes).length === 1
      && storedProblems(new Map(), renSwap, 'Stored mid-check: moved\nStored standin-check: replaced', yes).length === 0);
    const copied = parseChanges('C100\0parity/mid-check.json\0parity/standin-check.json\0');
    proof('copying into a stored result requires a reason for the destination check', storedProblems(new Map(), copied, '', no).length === 1
      && storedProblems(new Map(), copied, 'Stored standin-check: seeded baseline', no).length === 0);
    const nonAscii = parseChanges('M\0scripts/cases/mid/résumé.mjs\0A\0scripts/cases/mid/quote "space" case.mjs\0');
    proof('parseChanges preserves non-ASCII and special characters without C-quoting',
      nonAscii.length === 2 && nonAscii[0].path === 'scripts/cases/mid/résumé.mjs' && nonAscii[1].path === 'scripts/cases/mid/quote "space" case.mjs');
    const renNonAscii = parseChanges('R095\0scripts/cases/mid/résumé.mjs\0scripts/misc/résumé.mjs\0');
    proof('parseChanges expands non-ASCII rename into delete + add with raw paths',
      renNonAscii.length === 2 && renNonAscii[0].status === 'D' && renNonAscii[0].path === 'scripts/cases/mid/résumé.mjs'
      && renNonAscii[1].status === 'A' && renNonAscii[1].path === 'scripts/misc/résumé.mjs');
    proof('parseChanges accepts all valid single-path statuses A, M, T, D',
      parseChanges('A\0a\0M\0b\0T\0c\0D\0d\0').map((x) => `${x.status}:${x.path}`).join(',') === 'A:a,M:b,T:c,D:d');
    proof('parseChanges refuses a --name-only line without git status', throws(() => parseChanges('scripts/standin-check.mjs\n')));
    proof('parseChanges refuses non-NUL tab-delimited malformed inputs (Z\\tx, M\\tx\\ty, R\\told\\tnew)',
      throws(() => parseChanges('Z\tx')) && throws(() => parseChanges('M\tx\ty')) && throws(() => parseChanges('R\told\tnew')));
    proof('parseChanges refuses unknown status Z in NUL format', throws(() => parseChanges('Z\0x\0')));
    proof('parseChanges refuses M with 2 paths / trailing token in NUL format', throws(() => parseChanges('M\0x\0y\0')));
    proof('parseChanges refuses R or C without score digits or with >3 digits',
      throws(() => parseChanges('R\0old\0new\0')) && throws(() => parseChanges('C\0old\0new\0')) && throws(() => parseChanges('R1000\0old\0new\0')));
    proof('parseChanges refuses score digits on 1-path status', throws(() => parseChanges('M100\0x\0')));
    proof('parseChanges refuses incomplete records, empty paths, and unterminated output',
      throws(() => parseChanges('R100\0parity/mid-check.json\0'))
      && throws(() => parseChanges('C100\0parity/mid-check.json\0'))
      && throws(() => parseChanges('M\0'))
      && throws(() => parseChanges('M\0\0'))
      && throws(() => parseChanges('M\0scripts/x.mjs'))
      && throws(() => parseChanges('\0')));
    proof('parseChanges accepts an empty diff', parseChanges('').length === 0);

    const files = { 'package.json': JSON.stringify({ scripts: { 'mid-check': 'node scripts/mid-check.mjs', 'coverage-check': 'node scripts/coverage-check.mjs', 'neworder-check': 'node scripts/neworder-check.mjs', 'textpush-check': 'node scripts/neworder-check.mjs --text' } }), 'scripts/mid-check.mjs': "import x from './lib/only-mid.mjs';\nrunCaseFiles('mid', h)", 'scripts/coverage-check.mjs': "import y from '../app/src/cov.js';\nrunCaseFiles('cov', h)", 'scripts/neworder-check.mjs': '' };
    const rd = (p) => files[p] ?? null;
    proof('a case file maps to the check that runs its folder', editedChecks(['scripts/cases/mid/x8.mjs'], rd).get('mid-check')?.[0] === 'scripts/cases/mid/x8.mjs');
    const marksCase = 'scripts/cases/marks/example.mjs';
    proof('the planner and runCaseFiles count a marks case once', editedChecks([marksCase], read).get('marks-check')?.join() === marksCase);
    proof('non-ASCII and quoted/spaced case files map to the check that runs their folder',
      editedChecks(['scripts/cases/mid/résumé.mjs'], rd).get('mid-check')?.[0] === 'scripts/cases/mid/résumé.mjs'
      && editedChecks(['scripts/cases/mid/quote "space" case.mjs'], rd).get('mid-check')?.[0] === 'scripts/cases/mid/quote "space" case.mjs');
    proof('a main-only check is left out', !editedChecks(['scripts/cases/cov/a.mjs'], rd).has('coverage-check'));
    proof('an app file no check imports feeds no check', editedChecks(['app/src/editor.js'], rd).size === 0);
    proof('a module only one check imports feeds that check', editedChecks(['scripts/lib/only-mid.mjs'], rd).has('mid-check'));
    proof('a main-only check\'s own module is left out', !editedChecks(['app/src/cov.js'], rd).has('coverage-check'));
    proof('one file run by two checks feeds both', ['neworder-check', 'textpush-check'].every((c) => editedChecks(['scripts/neworder-check.mjs'], rd).has(c)));

    let diffArgs = null;
    const fake = (out) => (a) => { if (a[0] === 'diff') diffArgs = a; const k = a[0]; if (k in out) return out[k]; throw new Error('no'); };
    const g = gather('main', fake({ diff: 'M\0scripts/x.mjs\0M\0parity/mid-check.json\0', log: 'a\nStored mid-check: one row\n', 'ls-tree': 'parity/mid-check.json\n' }), 'body line');
    proof('gather uses -z --no-renames --name-status and reads changes, paths, messages and description',
      diffArgs?.includes('-z') && diffArgs?.includes('--no-renames') && diffArgs?.includes('--name-status')
      && g.changes.length === 2 && g.changes[1].status === 'M' && g.changed.length === 2
      && /Stored mid-check: one row/.test(g.messages) && /body line/.test(g.messages) && g.stored('mid-check'));
    const gDel = gather('main', fake({ diff: 'D\0parity/mid-check.json\0', log: '', 'ls-tree': 'parity/mid-check.json\n' }));
    proof('gather -> storedProblems catches a deleted stored result without a reason',
      storedProblems(editedChecks(gDel.changed, rd), gDel.changes, gDel.messages, gDel.stored).length === 1);
    const gMissing = gather('main', fake({ diff: 'M\0scripts/cases/mid/résumé.mjs\0', log: '', 'ls-tree': '' }));
    proof('gather -> storedProblems catches a non-ASCII case edit when base has no stored file',
      !gMissing.stored('mid-check') && storedProblems(editedChecks(gMissing.changed, rd), gMissing.changes, gMissing.messages, gMissing.stored).length === 1);
    const gRestore = gather('main', fake({ diff: 'A\0parity/mid-check.json\0', log: '', 'ls-tree': '' }));
    proof('gather -> storedProblems catches restoring a stored result without a reason',
      storedProblems(editedChecks(gRestore.changed, rd), gRestore.changes, gRestore.messages, gRestore.stored).length === 1);
    let threw = false; try { gather('main', fake({})); } catch { threw = true; }
    proof('a git failure is not a pass', threw);

    // Real-git e2e tests with core.quotePath=true (default Git C-quoting) covering non-ASCII & special paths
    const tmp = mkdtempSync(join(tmpdir(), 'check-stored-cases-'));
    try {
      const rgit = (a) => gitIn(tmp, ...a);
      const rread = (p) => { try { return readFileSync(join(tmp, p), 'utf8'); } catch { return null; } };
      const rwrite = (p, text) => { mkdirSync(join(tmp, p, '..'), { recursive: true }); writeFileSync(join(tmp, p), text); };
      rgit(['init', '-b', 'main']);
      rgit(['config', 'core.quotePath', 'true']);
      rwrite('package.json', JSON.stringify({ scripts: { 'mid-check': 'node scripts/mid-check.mjs' } }));
      rwrite('scripts/mid-check.mjs', "runCaseFiles('mid', h);\n");
      rwrite('scripts/cases/mid/résumé.mjs', 'export const a = 1;\n');
      rwrite('scripts/cases/mid/quote "space" case.mjs', 'export const b = 1;\n');
      rwrite('parity/mid-check.json', '{}\n');
      rgit(['add', '.']);
      rgit(['commit', '-m', 'base with baseline']);
      rgit(['rm', 'parity/mid-check.json']);
      rgit(['commit', '-m', 'delete baseline on base']);
      rgit(['update-ref', 'refs/remotes/origin/main', 'HEAD']);

      // 1) Deleted parity/mid-check.json on base + edit scripts/cases/mid/résumé.mjs without reason -> must fail
      rgit(['checkout', '-b', 'edit-non-ascii', 'origin/main']);
      rwrite('scripts/cases/mid/résumé.mjs', 'export const a = 2;\n');
      rgit(['add', 'scripts/cases/mid/résumé.mjs']);
      rgit(['commit', '-m', 'edit non-ascii case']);
      const e2eEdit = gather('main', rgit);
      const e2eEditProblems = storedProblems(editedChecks(e2eEdit.changed, rread), e2eEdit.changes, e2eEdit.messages, e2eEdit.stored);
      proof('real-git e2e: deleted baseline on base + edit scripts/cases/mid/résumé.mjs fails without reason',
        !e2eEdit.stored('mid-check')
        && e2eEdit.changed.includes('scripts/cases/mid/résumé.mjs')
        && e2eEditProblems.length === 1 && /missing on the base/.test(e2eEditProblems[0]));
      proof('real-git e2e: deleted baseline on base + edit scripts/cases/mid/résumé.mjs passes with reason',
        storedProblems(editedChecks(e2eEdit.changed, rread), e2eEdit.changes, `${e2eEdit.messages}\nStored mid-check: baseline pending`, e2eEdit.stored).length === 0);

      // 2) Moving scripts/cases/mid/résumé.mjs out of its folder -> must catch and enforce
      rgit(['checkout', '-b', 'move-non-ascii', 'origin/main']);
      mkdirSync(join(tmp, 'scripts/misc'), { recursive: true });
      rgit(['mv', 'scripts/cases/mid/résumé.mjs', 'scripts/misc/résumé.mjs']);
      rgit(['commit', '-m', 'move non-ascii case out of folder']);
      const e2eMove = gather('main', rgit);
      const e2eMoveEdited = editedChecks(e2eMove.changed, rread);
      const e2eMoveProblems = storedProblems(e2eMoveEdited, e2eMove.changes, e2eMove.messages, e2eMove.stored);
      proof('real-git e2e: moving scripts/cases/mid/résumé.mjs out of its folder fails without reason',
        e2eMove.changes.some((c) => c.status === 'D' && c.path === 'scripts/cases/mid/résumé.mjs')
        && e2eMove.changes.some((c) => c.status === 'A' && c.path === 'scripts/misc/résumé.mjs')
        && e2eMoveEdited.get('mid-check')?.includes('scripts/cases/mid/résumé.mjs')
        && e2eMoveProblems.length === 1);
      proof('real-git e2e: moving scripts/cases/mid/résumé.mjs out of its folder passes with reason',
        storedProblems(e2eMoveEdited, e2eMove.changes, `${e2eMove.messages}\nStored mid-check: retired case`, e2eMove.stored).length === 0);

      // 3) Special filename with spaces and quotes
      rgit(['checkout', '-b', 'edit-quoted', 'origin/main']);
      rwrite('scripts/cases/mid/quote "space" case.mjs', 'export const b = 2;\n');
      rgit(['add', 'scripts/cases/mid/quote "space" case.mjs']);
      rgit(['commit', '-m', 'edit quoted space case']);
      const e2eQuoted = gather('main', rgit);
      const e2eQuotedProblems = storedProblems(editedChecks(e2eQuoted.changed, rread), e2eQuoted.changes, e2eQuoted.messages, e2eQuoted.stored);
      proof('real-git e2e: editing a case file with spaces and quotes fails without reason',
        e2eQuoted.changed.includes('scripts/cases/mid/quote "space" case.mjs') && e2eQuotedProblems.length === 1);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }

    // Inherited GIT_* env vars (e.g. inside a git hook) must never read or mutate the caller's repo
    if (!process.env.CHECK_STORED_CASES_SUBTEST) {
      const caller = mkdtempSync(join(tmpdir(), 'check-stored-cases-caller-'));
      try {
        const cgit = (...a) => gitIn(caller, ...a);
        cgit('init', '-b', 'main');
        cgit('config', 'user.name', 'caller-user');
        cgit('config', 'user.email', 'caller@example.com');
        cgit('config', 'core.quotePath', 'false');
        writeFileSync(join(caller, 'caller.txt'), 'keep\n');
        cgit('add', 'caller.txt');
        cgit('commit', '-m', 'caller initial');
        const snap = () => JSON.stringify({
          config: readFileSync(join(caller, '.git', 'config'), 'utf8'),
          headSym: cgit('symbolic-ref', 'HEAD').trim(),
          head: cgit('rev-parse', 'HEAD').trim(),
          main: cgit('rev-parse', 'refs/heads/main').trim(),
          refs: cgit('for-each-ref', '--format=%(refname) %(objectname)'),
          stage: cgit('ls-files', '--stage'),
          index: readFileSync(join(caller, '.git', 'index')).toString('hex'),
          status: cgit('status', '--porcelain'),
        });
        const before = snap();
        const selfPath = fileURLToPath(import.meta.url);
        const baseEnv = clean();
        delete baseEnv.GITHUB_BASE_REF;
        delete baseEnv.GITHUB_EVENT_PATH;
        baseEnv.CHECK_STORED_CASES_SUBTEST = '1';

        const r1 = spawnSync(process.execPath, [selfPath], {
          cwd: root,
          env: { ...baseEnv, GIT_DIR: join(caller, '.git') },
          encoding: 'utf8',
        });
        proof('inherited GIT_DIR: guard exits 0 and leaves caller repo unchanged', r1.status === 0 && snap() === before);

        const r2 = spawnSync(process.execPath, [selfPath], {
          cwd: root,
          env: { ...baseEnv, GIT_DIR: join(caller, '.git'), GIT_WORK_TREE: caller, GIT_INDEX_FILE: join(caller, '.git', 'index') },
          encoding: 'utf8',
        });
        proof('inherited GIT_DIR/GIT_WORK_TREE/GIT_INDEX_FILE: guard exits 0 and leaves caller repo unchanged', r2.status === 0 && snap() === before);
      } finally {
        rmSync(caller, { recursive: true, force: true });
      }
    }
  }

  const base = process.env.GITHUB_BASE_REF;
  if (fails.length) { console.error(`stored: ${fails.join('\n  ')}`); process.exit(1); }
  if (!base) { console.log(`stored ok: not a pull request, nothing to compare (${proofs} guard proofs hold)`); process.exit(0); }
  const git = (a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  let body = '';
  try { body = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).pull_request?.body ?? ''; } catch {}
  let got;
  try { got = gather(base, git, body); } catch (e) {
    console.error(`stored: git could not compare with origin/${base} (${String(e.stderr || e.message).trim().split('\n')[0]}). The check job needs full history: actions/checkout with fetch-depth: 0.`);
    process.exit(1);
  }
  const { changes, changed, messages, stored } = got;
  const edited = editedChecks(changed, read);
  const problems = storedProblems(edited, changes, messages, stored, process.env.GITHUB_HEAD_REF || '<branch>');
  if (problems.length) { console.error(`stored: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
  console.log(`stored ok: ${edited.size} check(s) edited, each stored or explained (${proofs} guard proofs hold)`);
}
