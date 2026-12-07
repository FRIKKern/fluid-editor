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
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { prPlan, MAIN_ONLY, CHECKS } from './ci-checks.mjs';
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
      for (const m of src.matchAll(/runCaseFiles\(\s*['"]([\w-]+)['"]/g)) if (dirs.has(m[1])) out.set(name, [...(out.get(name) ?? []), ...dirs.get(m[1])]);
    }
  }
  return out;
}

// Parse `git diff --name-status` lines into { status, path } entries. Renames (R*) expand to delete + add so moved case
// files and moved stored results count on both sides; copies (C*) expand to add on the destination. Malformed lines throw.
export function parseChanges(diff) {
  const out = [];
  for (const raw of diff.split(/\r?\n/)) {
    if (!raw) continue;
    const parts = raw.split('\t');
    const status = parts[0];
    if (parts.length < 2 || !/^[A-Z]\d*$/.test(status) || !parts[1]) throw new Error(`unexpected git diff --name-status line: ${JSON.stringify(raw)}`);
    const code = status[0];
    if (code === 'R') {
      if (parts.length < 3 || !parts[2]) throw new Error(`unexpected git diff --name-status rename line: ${JSON.stringify(raw)}`);
      out.push({ status: 'D', path: parts[1], renamed: true, from: parts[1], to: parts[2] });
      out.push({ status: 'A', path: parts[2], renamed: true, from: parts[1], to: parts[2] });
    } else if (code === 'C') {
      if (parts.length < 3 || !parts[2]) throw new Error(`unexpected git diff --name-status copy line: ${JSON.stringify(raw)}`);
      out.push({ status: 'A', path: parts[2], from: parts[1], to: parts[2] });
    } else {
      out.push({ status: code, path: parts[1] });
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

// What is wrong: edited (check -> files), changes (the PR's { status, path } entries), messages (its commit messages
// and PR description), stored(check) whether parity/<check>.json exists on the base. Every stored-result change (add,
// modify, delete, rename/restore) requires a reason, and a missing stored file on the base does not exempt case edits.
export function storedProblems(edited, changes, messages, stored = () => true) {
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
      out.push(`${files.join(', ')} feed ${c}, but parity/${c}.json is unchanged. Main compares each run with that file, so store the new result: dispatch "gh workflow run browser-checks --ref <branch> -f checks=${c}" and commit the "result ${c} (<os>)" artifact's file, with a line "Stored ${c}: <which rows changed and why>". If no row changes, say so in a commit line "Stored ${c}: <why not>".`);
    } else {
      out.push(`${files.join(', ')} feed ${c}, and parity/${c}.json is missing on the base (no stored baseline). Main compares each run with that file, so store the result: dispatch "gh workflow run browser-checks --ref <branch> -f checks=${c}" and commit the "result ${c} (<os>)" artifact's file, with a line "Stored ${c}: <which rows changed and why>". If no baseline is needed, say so in a commit line "Stored ${c}: <why not>".`);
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
  const changes = parseChanges(git(['diff', '--no-renames', '--name-status', `origin/${base}...HEAD`]));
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

    // Renames and copies parsed from git diff --name-status
    const renOut = parseChanges('R100\tparity/standin-check.json\tparity/standin-check.bak.json\n');
    const renOutProblems = storedProblems(new Map(), renOut, '', yes);
    proof('renaming a stored result away fails without a reason and names rename/deletion', renOutProblems.length === 1 && /renamed to parity\/standin-check\.bak\.json \(deleted\)/.test(renOutProblems[0]));
    proof('renaming a stored result away passes with a reason', storedProblems(new Map(), renOut, 'Stored standin-check: archived old baseline', yes).length === 0);
    const renIn = parseChanges('R100\tparity/standin-check.bak.json\tparity/standin-check.json\n');
    const renInProblems = storedProblems(new Map(), renIn, '', no);
    proof('renaming a file into a stored result fails without a reason and names rename/addition', renInProblems.length === 1 && /was added \(renamed from parity\/standin-check\.bak\.json\)/.test(renInProblems[0]));
    proof('renaming a file into a stored result passes with a reason', storedProblems(new Map(), renIn, 'Stored standin-check: restored from archive', no).length === 0);
    const renSwap = parseChanges('R100\tparity/mid-check.json\tparity/standin-check.json\n');
    proof('renaming one stored result onto another requires reasons for both checks', storedProblems(new Map(), renSwap, '', yes).length === 2
      && storedProblems(new Map(), renSwap, 'Stored mid-check: moved', yes).length === 1
      && storedProblems(new Map(), renSwap, 'Stored mid-check: moved\nStored standin-check: replaced', yes).length === 0);
    const copied = parseChanges('C100\tparity/mid-check.json\tparity/standin-check.json\n');
    proof('copying into a stored result requires a reason for the destination check', storedProblems(new Map(), copied, '', no).length === 1
      && storedProblems(new Map(), copied, 'Stored standin-check: seeded baseline', no).length === 0);
    let badLine = false; try { parseChanges('scripts/standin-check.mjs\n'); } catch { badLine = true; }
    proof('parseChanges refuses a --name-only line without git status', badLine);
    let badRename = false; try { parseChanges('R100\tparity/mid-check.json\n'); } catch { badRename = true; }
    proof('parseChanges refuses a malformed rename line', badRename);
    proof('parseChanges accepts an empty diff', parseChanges('').length === 0);

    const files = { 'package.json': JSON.stringify({ scripts: { 'mid-check': 'node scripts/mid-check.mjs', 'coverage-check': 'node scripts/coverage-check.mjs', 'neworder-check': 'node scripts/neworder-check.mjs', 'textpush-check': 'node scripts/neworder-check.mjs --text' } }), 'scripts/mid-check.mjs': "import x from './lib/only-mid.mjs';\nrunCaseFiles('mid', h)", 'scripts/coverage-check.mjs': "import y from '../app/src/cov.js';\nrunCaseFiles('cov', h)", 'scripts/neworder-check.mjs': '' };
    const rd = (p) => files[p] ?? null;
    proof('a case file maps to the check that runs its folder', editedChecks(['scripts/cases/mid/x8.mjs'], rd).get('mid-check')?.[0] === 'scripts/cases/mid/x8.mjs');
    proof('a main-only check is left out', !editedChecks(['scripts/cases/cov/a.mjs'], rd).has('coverage-check'));
    proof('an app file no check imports feeds no check', editedChecks(['app/src/editor.js'], rd).size === 0);
    proof('a module only one check imports feeds that check', editedChecks(['scripts/lib/only-mid.mjs'], rd).has('mid-check'));
    proof('a main-only check\'s own module is left out', !editedChecks(['app/src/cov.js'], rd).has('coverage-check'));
    proof('one file run by two checks feeds both', ['neworder-check', 'textpush-check'].every((c) => editedChecks(['scripts/neworder-check.mjs'], rd).has(c)));

    let diffArgs = null;
    const fake = (out) => (a) => { if (a[0] === 'diff') diffArgs = a; const k = a[0]; if (k in out) return out[k]; throw new Error('no'); };
    const g = gather('main', fake({ diff: 'M\tscripts/x.mjs\nM\tparity/mid-check.json\n', log: 'a\nStored mid-check: one row\n', 'ls-tree': 'parity/mid-check.json\n' }), 'body line');
    proof('gather uses --no-renames --name-status and reads changes, paths, messages and description',
      diffArgs?.includes('--no-renames') && diffArgs?.includes('--name-status')
      && g.changes.length === 2 && g.changes[1].status === 'M' && g.changed.length === 2
      && /Stored mid-check: one row/.test(g.messages) && /body line/.test(g.messages) && g.stored('mid-check'));
    const gDel = gather('main', fake({ diff: 'D\tparity/mid-check.json\n', log: '', 'ls-tree': 'parity/mid-check.json\n' }));
    proof('gather -> storedProblems catches a deleted stored result without a reason',
      storedProblems(editedChecks(gDel.changed, rd), gDel.changes, gDel.messages, gDel.stored).length === 1);
    const gMissing = gather('main', fake({ diff: 'M\tscripts/cases/mid/x8.mjs\n', log: '', 'ls-tree': '' }));
    proof('gather -> storedProblems catches a case edit when base has no stored file',
      !gMissing.stored('mid-check') && storedProblems(editedChecks(gMissing.changed, rd), gMissing.changes, gMissing.messages, gMissing.stored).length === 1);
    const gRestore = gather('main', fake({ diff: 'A\tparity/mid-check.json\n', log: '', 'ls-tree': '' }));
    proof('gather -> storedProblems catches restoring a stored result without a reason',
      storedProblems(editedChecks(gRestore.changed, rd), gRestore.changes, gRestore.messages, gRestore.stored).length === 1);
    let threw = false; try { gather('main', fake({})); } catch { threw = true; }
    proof('a git failure is not a pass', threw);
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
  const problems = storedProblems(edited, changes, messages, stored);
  if (problems.length) { console.error(`stored: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
  console.log(`stored ok: ${edited.size} check(s) edited, each stored or explained (${proofs} guard proofs hold)`);
}
