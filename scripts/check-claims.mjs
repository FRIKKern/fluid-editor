// Every "<name>-check N of M" claim in parity/items.json says what the stored run says NOW: parity/<name>-check.json at
// this commit says N of M (the lead's ruling, 2026-12-06: history is not a present-tense claim). A claim about the past is
// written pinned, "at <sha>: <name>-check N of M", and passes only when <sha> is an ancestor of origin/main and
// parity/<name>-check.json at <sha> says exactly N of M. Listed, not failed: a claim whose check stores no result file or
// one with no pass and total, and, with no history to look in (a shallow clone, no origin/main), a pinned claim. With CI
// set, a pinned claim with no history fails instead. "Gate A N of M" and "Gate C N of M" are claims too, on
// parity/gate-a.json and gate-c.json; Gate B is not, as it writes several report files. Test: scripts/check-claims-test.mjs.
// CLAIMS_ROOT=<dir> checks another repo.
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const root = process.env.CLAIMS_ROOT ? `${process.env.CLAIMS_ROOT.replace(/\/$/, '')}/` : new URL('..', import.meta.url).pathname;
// No GIT_* from a hook: they would name the hook's repo, not root.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (args, opts = {}) => spawnSync('git', args, { cwd: root, env, encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
// A claim: an optional pin "at <sha>: " (an "npm run " or "scripts/" may follow it), the check's name (".mjs" allowed), then one of JOINS, then "N of M". Each join is
// a form items.json uses for a whole run. Not claims, as they count something else: "x-check's known list, 4 of 664",
// "x-check misses 2 of 147", "x-check on CAP-A and CAP-B, 25 of 25", "x-check holds all 18 (6 of 18", "x-check checks
// each, with ours then 12 of 14".
const JOINS = [' ', ': ', ', ', ' reads ', ' unchanged, ', ' matches the oracle HTML (', ' compares all six with the oracle HTML ('];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const CLAIM = new RegExp(`(?:\\bat ([0-9a-f]{7,40}): (?:npm run |scripts\\/)?)?\\b(?:([a-z0-9]+(?:-[a-z0-9]+)*-check)(?:\\.mjs)?|Gate ([AC]))(?:${JOINS.map(esc).join('|')})(\\d+) of (\\d+)`, 'g');
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);
const claims = [];
for (const it of JSON.parse(readFileSync(`${root}parity/items.json`, 'utf8'))) {
  for (const s of strings(it)) for (const m of s.matchAll(CLAIM)) claims.push({ id: it.id, text: m[0], pin: m[1] ?? null, name: m[2] ?? `gate-${m[3].toLowerCase()}`, said: `${m[4]} of ${m[5]}` });
}

// A stored run as "P of T"; BAD where the file doesn't parse, NOCOUNT where it has no numeric pass and total.
const BAD = Symbol('bad'), NOCOUNT = Symbol('nocount');
const runOf = (text) => { let j; try { j = JSON.parse(text); } catch { return BAD; } return Number.isInteger(j?.pass) && Number.isInteger(j?.total) ? `${j.pass} of ${j.total}` : NOCOUNT; };
const now = {};
for (const name of new Set(claims.map((c) => c.name))) {
  const f = `${root}parity/${name}.json`;
  if (existsSync(f)) now[name] = runOf(readFileSync(f, 'utf8'));
}
const shallow = git(['rev-parse', '--is-shallow-repository']).stdout.trim() !== 'false';
const hasMain = !shallow && git(['rev-parse', '--verify', '-q', 'origin/main']).status === 0;
const noHistory = shallow ? 'a shallow clone has no history to look in' : !hasMain ? 'no origin/main to look in' : '';
// A pinned claim's stored run: the file at <sha>, if <sha> is on main.
const pinned = (c) => {
  if (git(['rev-parse', '--verify', '-q', `${c.pin}^{commit}`]).status !== 0) return { why: `${c.pin} does not name one commit here (unknown, or an ambiguous short sha: write more of it)` };
  if (git(['merge-base', '--is-ancestor', c.pin, 'origin/main']).status !== 0) return { why: `${c.pin} is not a commit on main` };
  const r = git(['show', `${c.pin}:parity/${c.name}.json`]);
  return r.status === 0 ? { run: runOf(r.stdout) } : { why: `parity/${c.name}.json is not stored at ${c.pin}` };
};

const errors = [], listed = [];
for (const c of claims) {
  const where = `${c.id}: "${c.text}"`, file = `parity/${c.name}.json`, run = now[c.name];
  if (c.pin) {
    if (noHistory) { (process.env.CI ? errors : listed).push(`${where}: ${noHistory}${process.env.CI ? ' (CI needs the full history: fetch-depth 0)' : ''}`); continue; }
    const p = pinned(c);
    if (p.why) errors.push(`${where}: ${p.why}`);
    else if (p.run === c.said) continue;
    else errors.push(`${where}: ${file} at ${c.pin} says ${typeof p.run === 'string' ? p.run : 'no count'}, not ${c.said}`);
    continue;
  }
  if (run === undefined) listed.push(`${where}: no ${file}, so the claim cannot be checked`);
  else if (run === BAD) errors.push(`${where}: ${file} doesn't parse`);
  else if (run === NOCOUNT) listed.push(`${where}: ${file} has no pass and total, so the claim cannot be checked`);
  else if (run !== c.said) errors.push(`${where}: ${file} says ${run} now; write today's count, or pin the past one ("at <sha>: …")`);
}
for (const l of listed) console.warn(`claim not checked: ${l}`);
if (errors.length) {
  console.error(`${errors.join('\n')}\nA claim says what the stored run says now; a past count is pinned to the main commit that stored it.`);
  process.exit(1);
}
console.log(`claims ok: ${claims.length - listed.length} of ${claims.length} match the stored run (${claims.filter((c) => c.pin).length} pinned to a main commit), ${listed.length} not checked`);
