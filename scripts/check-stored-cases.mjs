// A browser check is red or green against its stored result, parity/<check>.json (scripts/ci-count.mjs). A PR that edits
// a check's cases without storing its new result leaves main red at the next full run, and nothing at PR time says why:
// on 12-06 #1968 added a standin-check row (macOS only, never run on a PR) and 6 commits since 12-01 added 24
// image-effect-check rows, each with the stored file left behind (fixed in #2002, #2003). So on a pull request, a check whose
// own file or case files the PR edits must also change parity/<check>.json, and either way the PR's commits say why, one
// line per check: "Stored <check>: <reason>" ("Stored standin-check: one row added, Benefits off from 5 keeps 5" or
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
      const src = file && name.endsWith('-check') && !MAIN_ONLY[name] ? readFile(file) : null;
      if (!src) continue;
      for (const m of src.matchAll(/runCaseFiles\(\s*['"]([\w-]+)['"]/g)) if (dirs.has(m[1])) out.set(name, [...(out.get(name) ?? []), ...dirs.get(m[1])]);
    }
  }
  return out;
}

// What is wrong: edited (check -> files), changed (the PR's paths), messages (its commit messages), stored(check) whether
// parity/<check>.json exists on the base. A check with no stored file has nothing to fall behind.
export function storedProblems(edited, changed, messages, stored) {
  const said = (c) => new RegExp(`^Stored ${c.replace(/[-.]/g, '\\$&')}: *\\S`, 'm').test(messages);
  const out = [];
  const touched = new Set(changed.map((f) => /^parity\/([\w-]+)\.json$/.exec(f)?.[1]).filter((c) => c && NAMES.has(c) && !MAIN_ONLY[c]));
  for (const [c, files] of edited) {
    if (!stored(c) || said(c)) continue;
    out.push(touched.has(c)
      ? `parity/${c}.json changed with ${files.join(', ')} but nothing says why: add a line "Stored ${c}: <which rows changed and why>" to a commit or the PR description`
      : `${files.join(', ')} feed ${c}, but parity/${c}.json is unchanged. Main compares each run with that file, so store the new result: dispatch "gh workflow run browser-checks --ref <branch> -f checks=${c}" and commit the "result ${c} (<os>)" artifact's file, with a line "Stored ${c}: <which rows changed and why>". If no row changes, say so in a commit line "Stored ${c}: <why not>".`);
  }
  for (const c of touched) if (!edited.has(c) && stored(c) && !said(c)) out.push(`parity/${c}.json changed but nothing says why: add a line "Stored ${c}: <which rows changed and why>" to a commit or the PR description`);
  return out;
}

// The PR's paths (renames as delete plus add, so a case file moved out of its folder still counts), its own commits'
// messages and its description, and whether the base stores a check. git(args) returns stdout or throws.
export function gather(base, git, body = '') {
  const changed = git(['diff', '--no-renames', '--name-only', `origin/${base}...HEAD`]).split('\n').filter(Boolean);
  const messages = `${git(['log', '--no-merges', '--format=%B', `origin/${base}..HEAD`])}\n${body}`;
  const stored = (c) => git(['ls-tree', '--name-only', `origin/${base}`, `parity/${c}.json`]).trim() === `parity/${c}.json`;
  return { changed, messages, stored };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const fails = [];
  let proofs = 0;
  const proof = (why, ok) => { proofs++; if (!ok) fails.push(`the guard itself: ${why}`); };
  {
    const yes = () => true, e = new Map([['standin-check', ['scripts/standin-check.mjs']]]);
    proof('a case edit with the stored file left behind fails', storedProblems(e, ['scripts/standin-check.mjs'], 'Pricing Plan', yes).length === 1);
    proof('a case edit with its stored file and a reason passes', storedProblems(e, ['scripts/standin-check.mjs', 'parity/standin-check.json'], 'x\n\nStored standin-check: one row added', yes).length === 0);
    proof('a stored file with no reason fails', storedProblems(e, ['scripts/standin-check.mjs', 'parity/standin-check.json'], 'x', yes).length === 1);
    proof('a case edit that says no row changes passes', storedProblems(e, ['scripts/standin-check.mjs'], 'Stored standin-check: a comment only', yes).length === 0);
    proof('a reason for another check does not count', storedProblems(e, ['scripts/standin-check.mjs'], 'Stored mid-check: a comment only', yes).length === 1);
    proof('an empty reason does not count', storedProblems(e, ['scripts/standin-check.mjs'], 'Stored standin-check: ', yes).length === 1);
    proof('a stored file changed alone needs its reason', storedProblems(new Map(), ['parity/mid-check.json'], '', yes).length === 1);
    proof('a finding or other parity file is not a stored result', storedProblems(new Map(), ['parity/items.json', 'parity/findings/CAP-X.json'], '', yes).length === 0);
    proof('a check with no stored file passes', storedProblems(e, ['scripts/standin-check.mjs'], '', () => false).length === 0);
    proof('a reason line must start its line', storedProblems(e, ['scripts/standin-check.mjs'], 'see Stored standin-check: x', yes).length === 1);
    proof('a main-only stored file changed alone needs no reason', storedProblems(new Map(), ['parity/coverage-check.json'], '', yes).length === 0);
    const files = { 'package.json': JSON.stringify({ scripts: { 'mid-check': 'node scripts/mid-check.mjs', 'coverage-check': 'node scripts/coverage-check.mjs', 'neworder-check': 'node scripts/neworder-check.mjs', 'textpush-check': 'node scripts/neworder-check.mjs --text' } }), 'scripts/mid-check.mjs': "import x from './lib/only-mid.mjs';\nrunCaseFiles('mid', h)", 'scripts/coverage-check.mjs': "import y from '../app/src/cov.js';\nrunCaseFiles('cov', h)", 'scripts/neworder-check.mjs': '' };
    const rd = (p) => files[p] ?? null;
    proof('a case file maps to the check that runs its folder', editedChecks(['scripts/cases/mid/x8.mjs'], rd).get('mid-check')?.[0] === 'scripts/cases/mid/x8.mjs');
    proof('a main-only check is left out', !editedChecks(['scripts/cases/cov/a.mjs'], rd).has('coverage-check'));
    proof('an app file no check imports feeds no check', editedChecks(['app/src/editor.js'], rd).size === 0);
    proof('a module only one check imports feeds that check', editedChecks(['scripts/lib/only-mid.mjs'], rd).has('mid-check'));
    proof('a main-only check\'s own module is left out', !editedChecks(['app/src/cov.js'], rd).has('coverage-check'));
    proof('one file run by two checks feeds both', ['neworder-check', 'textpush-check'].every((c) => editedChecks(['scripts/neworder-check.mjs'], rd).has(c)));
    const fake = (out) => (a) => { const k = a[0]; if (k in out) return out[k]; throw new Error('no'); };
    const g = gather('main', fake({ diff: 'scripts/x.mjs\nparity/mid-check.json\n', log: 'a\nStored mid-check: one row\n', 'ls-tree': 'parity/mid-check.json\n' }), 'body line');
    proof('gather reads the paths, the messages and the description', g.changed.length === 2 && /Stored mid-check: one row/.test(g.messages) && /body line/.test(g.messages) && g.stored('mid-check'));
    proof('a base without the file stores nothing', !gather('main', fake({ diff: '', log: '', 'ls-tree': '' })).stored('mid-check'));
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
  const { changed, messages, stored } = got;
  const edited = editedChecks(changed, read);
  const problems = storedProblems(edited, changed, messages, stored);
  if (problems.length) { console.error(`stored: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
  console.log(`stored ok: ${edited.size} check(s) edited, each stored or explained (${proofs} guard proofs hold)`);
}
