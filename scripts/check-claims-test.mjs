// Cases for scripts/check-claims.mjs, each in a throwaway git repo under the OS temp folder: main stores near-check 72 of 72,
// then a branch stores 73, then 75. A bare claim must say today's 75; a past count is pinned to a main commit ("at <sha>: ").
// A branch commit is no pin: a squash merge drops it. Inside a git hook GIT_DIR and GIT_INDEX_FILE name the real repo:
// every spawn here gets an env with no GIT_* key, and a decoy repo set in those variables must come through unchanged.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { clean, git as gitIn } from './lib/temp-git.mjs';

const script = new URL('./check-claims.mjs', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'check-claims-')), decoy = mkdtempSync(join(tmpdir(), 'check-claims-decoy-'));
const git = (...args) => gitIn(dir, ...args);
// The decoy: one commit, then named in GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE as a hook would name the real repo.
gitIn(decoy, 'init', '-q', '-b', 'main'); writeFileSync(join(decoy, 'f'), 'decoy'); gitIn(decoy, 'add', '-A'); gitIn(decoy, 'commit', '-qm', 'decoy');
const decoyState = () => `${gitIn(decoy, 'show-ref', '--head')}${gitIn(decoy, 'status', '--porcelain')}${readFileSync(join(decoy, '.git', 'index')).toString('base64')}`;
const before = decoyState();
Object.assign(process.env, { GIT_DIR: join(decoy, '.git'), GIT_WORK_TREE: decoy, GIT_INDEX_FILE: join(decoy, '.git', 'index') });
const put = (f, v) => { mkdirSync(join(dir, 'parity'), { recursive: true }); writeFileSync(join(dir, 'parity', f), typeof v === 'string' ? v : JSON.stringify(v)); };
const store = (n, msg) => { put('near-check.json', { pass: n, total: n }); git('add', '-A'); git('commit', '-qm', msg); return String(git('rev-parse', 'HEAD')).trim(); };
const claim = (...evidence) => put('items.json', evidence.map((e, i) => ({ id: `X${i}`, evidence: e })));
// CI comes only from a case that sets it: GitHub Actions sets CI for this test too.
const run = (root = dir, more = {}) => { const { CI, ...env } = clean(); const r = spawnSync(process.execPath, [script], { env: { ...env, CLAIMS_ROOT: root, ...more }, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };

let pass = 0, total = 0;
const add = (what, ok, detail) => { total++; if (ok) pass++; console.log(`${what.padEnd(64)} ${ok ? 'ok' : `FAIL ${detail}`}`); };
try {
  git('init', '-q', '-b', 'main');
  claim('npm run near-check, 72 of 72');
  const m72 = store(72, 'main stores 72');
  git('update-ref', 'refs/remotes/origin/main', 'HEAD');
  git('checkout', '-qb', 'branch');
  const b73 = store(73, 'branch stores 73');
  store(75, 'branch stores 75');
  claim('near-check, 75 of 75');
  let r = run(); add("a bare claim of today's file (75) passes", r.code === 0, r.out);
  claim('npm run near-check, 72 of 72');
  r = run(); add('a bare past count (72, main stored it) fails: not a present-tense claim', r.code === 1 && /says 75 of 75 now/.test(r.out), r.out);
  claim(`at ${m72.slice(0, 8)}: near-check, 72 of 72`);
  r = run(); add('a past count pinned to the main commit that stored it passes', r.code === 0 && /1 pinned/.test(r.out), r.out);
  claim(`at ${m72.slice(0, 8)}: near-check 74 of 74`);
  r = run(); add('a pinned count that commit never stored fails', r.code === 1 && /at [0-9a-f]+ says 72 of 72, not 74 of 74/.test(r.out), r.out);
  claim(`at ${b73.slice(0, 8)}: near-check 73 of 73`);
  r = run(); add("a pin on the branch's own commit (a squash drops it) fails", r.code === 1 && /is not a commit on main/.test(r.out), r.out);
  claim('at 0123abcd: near-check 72 of 72');
  r = run(); add('a pin that names no commit fails with its own reason', r.code === 1 && /does not name one commit here/.test(r.out), r.out);
  claim(`at ${m72.slice(0, 8)}: npm run gone-check 5 of 5`);
  r = run(); add('a pin on a main commit that stores no such file fails', r.code === 1 && /is not stored at/.test(r.out), r.out);
  claim("near-check misses 2 of 147; near-check's known list, 4 of 664");
  r = run(); add('"misses 2 of 147" and "\'s known list, 4 of 664" are no claims', r.code === 0 && /0 of 0 match/.test(r.out), r.out);
  claim('near-check.mjs: 74 of 74', 'resize-check reads 1 of 2', 'textpush-check unchanged, 1 of 2');
  r = run(); add('".mjs: ", " reads " and " unchanged, " forms are claims', r.code === 1 && /"near-check\.mjs: 74 of 74": .* says 75 of 75 now/.test(r.out) && /no parity\/resize-check\.json/.test(r.out) && /no parity\/textpush-check\.json/.test(r.out), r.out);
  claim('near-check matches the oracle HTML (99 of 99)', 'near-check compares all six with the oracle HTML (98 of 98');
  r = run(); add('the two "oracle HTML (" forms are claims', r.code === 1 && /HTML \(99 of 99": .* now/.test(r.out) && /HTML \(98 of 98": .* now/.test(r.out), r.out);
  claim('neworder-check on CAP-X and CAP-Y, 25 of 25', 'near-check holds all 18 (6 of 18', 'near-check checks each, with ours then 12 of 14');
  r = run(); add('subset counts ("on CAP-…, ", "holds all 18 (", "with ours then ") are no claims', r.code === 0 && /0 of 0 match/.test(r.out), r.out);
  put('cover-check.json', { matched: 5 }); claim('cover-check 5 of 5');
  r = run(); add('a result file with no pass and total is listed, not failed', r.code === 0 && /has no pass and total/.test(r.out), r.out);
  put('cover-check.json', '{ "pass": 5,'); claim('cover-check 5 of 5');
  r = run(); add("a result file that doesn't parse fails", r.code === 1 && /doesn't parse/.test(r.out), r.out);
  claim('gone-check 5 of 5');
  r = run(); add('a claim with no result file is listed, not failed', r.code === 0 && /no parity\/gone-check\.json/.test(r.out), r.out);
  put('gate-a.json', { gate: 'A', pass: 5, total: 5 }); put('gate-c.json', { gate: 'C', pass: 3, total: 3 });
  claim('Gate A 5 of 5', 'Gate C: 4 of 4', 'Gate B 9 of 9');
  r = run(); add('"Gate A" and "Gate C" claims read gate-a.json and gate-c.json', r.code === 1 && /"Gate C: 4 of 4": parity\/gate-c\.json says 3 of 3 now/.test(r.out) && !/Gate [AB] /.test(r.out), r.out);
  claim('Gate C 3 of 3', 'Gate B 9 of 9');
  r = run(); add('a true Gate C claim passes, and Gate B is no claim', r.code === 0 && /1 of 1 match/.test(r.out), r.out);
  put('cover-check.json', { pass: 5, total: 5 }); git('update-ref', '-d', 'refs/remotes/origin/main'); claim(`at ${m72.slice(0, 8)}: near-check, 72 of 72`, 'near-check 75 of 75');
  r = run(); add('no origin/main: a pinned claim is listed, a bare one still checked', r.code === 0 && /no origin\/main/.test(r.out) && /1 of 2 match/.test(r.out), r.out);
  // A depth-1 clone, as actions/checkout makes by default: a pinned claim has no history there.
  const shallow = join(dir, 'shallow'); claim(`at ${m72.slice(0, 8)}: near-check 72 of 72`); git('add', '-A'); git('commit', '-qm', 'claims pinned 72');
  gitIn(dir, 'clone', '-q', '--depth', '1', '--branch', 'branch', `file://${dir}`, shallow);
  r = run(shallow, { CI: '1' }); add('CI=1 in a depth-1 clone fails a pinned claim', r.code === 1 && /a shallow clone/.test(r.out), r.out);
  add('a repo named in GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE is left as it was', decoyState() === before, 'the decoy changed');
} finally {
  for (const d of [dir, decoy]) rmSync(d, { recursive: true, force: true });
}
console.log(`check-claims cases: ${pass} of ${total}`);
process.exit(pass === total && total === 19 ? 0 : 1);
