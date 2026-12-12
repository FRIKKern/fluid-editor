// Cases for scripts/ci-shards.mjs, which adds up a sharded check's jobs (scrolling-check --shard k-of-N) in browser-checks.
// Each case runs it in a throwaway git repo under the OS temp folder whose HEAD stores parity/x-check.json at 10 of 10, on
// a folder of shard records as scripts/ci-count.mjs writes them. Parts a to e; the good split is a,d / b,e / c. Each part
// took 60 s of rows unless a case says otherwise (secs).
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { clean, git as gitIn } from './lib/temp-git.mjs';

const script = new URL('./ci-shards.mjs', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'check-ci-shards-'));
const git = (...args) => gitIn(dir, ...args);
const ALL = ['a', 'b', 'c', 'd', 'e'];
const rec = (k, n, parts, rows, { code = 0, name = 'x-check', all = ALL, secs = Object.fromEntries(parts.map((p) => [p, 60])) } = {}) => ({ name, shard: `${k}-of-${n}`, code, result: rows === null ? null : { check: 'x', shard: `${k}-of-${n}`, parts, all, secs, pass: rows, total: rows, results: [] } });
const good = () => [rec(1, 3, ['a', 'd'], 4), rec(2, 3, ['b', 'e'], 4), rec(3, 3, ['c'], 2)];
let runs = 0;
const run = (records, n = 3) => {
  const at = join(dir, `records-${runs++}`);
  mkdirSync(at);
  records.forEach((r, i) => writeFileSync(join(at, `${i}.json`), JSON.stringify(r)));
  const r = spawnSync(process.execPath, [script, 'x-check', String(n), at], { cwd: dir, env: clean(), encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};

let pass = 0, total = 0;
const add = (what, ok, detail) => { total++; if (ok) pass++; console.log(`${what.padEnd(72)} ${ok ? 'ok' : `FAIL ${detail}`}`); };
try {
  mkdirSync(join(dir, 'parity'));
  git('init', '-q', '-b', 'main');
  writeFileSync(join(dir, 'parity', 'x-check.json'), JSON.stringify({ check: 'x', pass: 10, total: 10 }));
  git('add', '-A'); git('commit', '-qm', 'main stores x 10 of 10');

  let r = run(good());
  add('3 shards, every part once, 4+4+2 = the stored 10: green', r.code === 0, r.out);
  r = run([rec(1, 3, ['a', 'd'], 4), rec(2, 3, ['b', 'e'], 3), rec(3, 3, ['c'], 2)]);
  add('a shard drops a row (9 of the stored 10): red, and says so', r.code === 1 && /9 rows, main stores 10: 1 rows were dropped/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd'], 4), rec(2, 3, ['b', 'e'], 5), rec(3, 3, ['c'], 2)]);
  add('more rows (11): green', r.code === 0, r.out);
  r = run(good().slice(0, 2));
  add('a shard with no record (timed out, cancelled): red', r.code === 1 && /shard 3-of-3: no record/.test(r.out), r.out);
  r = run([]);
  add('no records at all: red', r.code === 1, r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], 2, { code: 1 })]);
  add('a shard that exits 1: red', r.code === 1 && /shard 3-of-3: exit 1/.test(r.out), r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], null, { code: null })]);
  add('a shard with no exit code and no result: red', r.code === 1, r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], null)]);
  add('a shard that exits 0 with no result: red', r.code === 1, r.out);
  r = run([...good(), rec(3, 3, ['c'], 2)]);
  add('a shard recorded twice: red', r.code === 1 && /recorded twice/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd'], 4), rec(2, 3, ['b', 'e', 'c'], 6), rec(3, 3, ['c'], 2)]);
  add('a part run in two shards: red', r.code === 1 && /part c ran in 2-of-3 and 3-of-3/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd'], 6), rec(2, 3, ['b'], 2), rec(3, 3, ['c'], 2)]);
  add('a part run in no shard, the total still 10: red', r.code === 1 && /part e ran in no shard/.test(r.out), r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], 2, { all: ['a', 'b', 'c', 'd'] })]);
  add('shards that list other parts: red', r.code === 1 && /lists other parts/.test(r.out), r.out);
  r = run([rec(1, 2, ['a', 'c', 'e'], 6), rec(2, 2, ['b', 'd'], 4)]);
  add('records for 2 shards where the plan runs 3: red', r.code === 1 && /not one of 1-of-3/.test(r.out), r.out);
  r = run(good(), 'x');
  add('no shard count: red', r.code === 1, r.out);
  r = run([rec(1, 3, ['a', 'd'], 4, { secs: { a: 901, d: 60 } }), ...good().slice(1)]);
  add('a part over 15 min of rows (901 s): red, and names it', r.code === 1 && /part a took 901 s of rows in shard 1-of-3, over the 900 s/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd'], 4, { secs: { a: 900, d: 60 } }), ...good().slice(1)]);
  add('a part at 15 min of rows (900 s): green', r.code === 0, r.out);
  r = run([rec(1, 3, ['a', 'd'], 4, { secs: { a: 60 } }), ...good().slice(1)]);
  add('a shard that gives no seconds for a part it ran: red', r.code === 1 && /shard 1-of-3 gives no seconds for part d/.test(r.out), r.out);
  // CASES in the check's script (scripts/lib/cases-count.mjs), read from the checkout.
  mkdirSync(join(dir, 'scripts'));
  writeFileSync(join(dir, 'scripts', 'x-check.mjs'), 'const CASES = 10;\n');
  r = run(good());
  add('CASES 10, the shards add up to 10: green', r.code === 0, r.out);
  writeFileSync(join(dir, 'scripts', 'x-check.mjs'), 'const CASES = 11;\n');
  r = run(good());
  add('CASES 11, the shards add up to 10: red, and names CASES', r.code === 1 && /the shards ran 10 rows, scripts\/x-check.mjs says CASES = 11/.test(r.out), r.out);
  r = run(good().slice(0, 2));
  add('CASES 11, a shard with no record: red for that, not for CASES', r.code === 1 && /no record/.test(r.out) && !/says CASES/.test(r.out), r.out);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`ci-shards cases: ${pass} of ${total}`);
process.exit(pass === total && total === 20 ? 0 : 1);
