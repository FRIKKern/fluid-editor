// A browser check is red or green against its stored result, parity/<check>.json (scripts/ci-count.mjs). A PR that edits
// a check's cases without storing its new result leaves main red at the next full run, and nothing at PR time says why:
// on 12-06 #1968 added a standin-check row (macOS only, never run on a PR) and 6 commits since 12-01 added 24
// image-effect-check rows, each with the stored file left behind (fixed in #2002, #2003). So on a pull request, a check whose
// own file or case files the PR edits must also change parity/<check>.json, and either way the PR's commits say why, one
// line per check: "Stored <check>: <reason>" ("Stored standin-check: one row added, Benefits off from 5 keeps 5" or
// "Stored mid-check: no row added or removed, only a comment"). Cheap: git diff and git log against the PR's base.
// Not a PR (a push to main, a local run): nothing to compare, it passes and says so.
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
      ? `parity/${c}.json changed with ${files.join(', ')} but no commit says why: add a line "Stored ${c}: <which rows changed and why>"`
      : `${files.join(', ')} edit ${c}'s cases, but parity/${c}.json is unchanged. Main compares each run with that file, so store the new result: dispatch "gh workflow run browser-checks --ref <branch> -f checks=${c}" and commit the "result ${c} (<os>)" artifact's file, with a line "Stored ${c}: <which rows changed and why>". If no row changes, say so in a commit line "Stored ${c}: <why not>".`);
  }
  for (const c of touched) if (!edited.has(c) && stored(c) && !said(c)) out.push(`parity/${c}.json changed but no commit says why: add a line "Stored ${c}: <which rows changed and why>"`);
  return out;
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
    const files = { 'package.json': JSON.stringify({ scripts: { 'mid-check': 'node scripts/mid-check.mjs', 'coverage-check': 'node scripts/coverage-check.mjs' } }), 'scripts/mid-check.mjs': "runCaseFiles('mid', h)", 'scripts/coverage-check.mjs': "runCaseFiles('cov', h)" };
    const rd = (p) => files[p] ?? null;
    proof('a case file maps to the check that runs its folder', editedChecks(['scripts/cases/mid/x8.mjs'], rd).get('mid-check')?.[0] === 'scripts/cases/mid/x8.mjs');
    proof('a main-only check is left out', !editedChecks(['scripts/cases/cov/a.mjs'], rd).has('coverage-check'));
    proof('an app file edits no check', editedChecks(['app/src/editor.js'], rd).size === 0);
  }

  const base = process.env.GITHUB_BASE_REF;
  if (fails.length) { console.error(`stored: ${fails.join('\n  ')}`); process.exit(1); }
  if (!base) { console.log(`stored ok: not a pull request, nothing to compare (${proofs} guard proofs hold)`); process.exit(0); }
  const git = (...a) => execFileSync('git', a, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const range = `origin/${base}...HEAD`;
  const changed = git('diff', '--name-only', range).split('\n').filter(Boolean);
  const messages = git('log', '--no-merges', '--format=%B', `origin/${base}..HEAD`);
  const baseHas = (c) => { try { git('cat-file', '-e', `origin/${base}:parity/${c}.json`); return true; } catch { return false; } };
  const edited = editedChecks(changed, read);
  const problems = storedProblems(edited, changed, messages, baseHas);
  if (problems.length) { console.error(`stored: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`); process.exit(1); }
  console.log(`stored ok: ${edited.size} check(s) edited, each stored or explained (${proofs} guard proofs hold)`);
}
