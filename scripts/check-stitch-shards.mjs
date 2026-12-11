// Cases for scripts/stitch-shards.mjs, which builds a sharded check's parity/<name>.json from a hosted run's shard records.
// Each case runs it in a throwaway git repo under the OS temp folder, on a folder of records as scripts/ci-count.mjs writes
// them (each in its own subfolder, as gh run download leaves them). Parts a to e, in that order; the good split is
// a,d / b,e / c, with a 2 rows, b 1, c 1, d 1 and e 2.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { clean, git as gitIn } from './lib/temp-git.mjs';

const script = new URL('./stitch-shards.mjs', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'check-stitch-shards-'));
const git = (...args) => gitIn(dir, ...args);
const ALL = ['a', 'b', 'c', 'd', 'e'];
const ROWS = { a: 2, b: 1, c: 1, d: 1, e: 2 };
const row = (p, i) => ({ what: `${p} ${i}`, ok: true });
const of = (parts, rows = ROWS) => parts.flatMap((p) => Array.from({ length: rows[p] ?? 0 }, (_, i) => row(p, i)));
const rec = (k, n, parts, { code = 0, name = 'x-check', all = ALL, rows = Object.fromEntries(parts.map((p) => [p, ROWS[p]])), results = of(parts), result = true } = {}) =>
  ({ name, shard: `${k}-of-${n}`, code, result: result ? { check: 'x', shard: `${k}-of-${n}`, parts, all, secs: {}, rows, pass: results.length, total: results.length, results } : null });
const good = () => [rec(1, 3, ['a', 'd']), rec(2, 3, ['b', 'e']), rec(3, 3, ['c'])];
const want = `${JSON.stringify({ check: 'x', pass: 7, total: 7, results: of(ALL) }, null, 1)}\n`;
const out = join(dir, 'parity', 'x-check.json');
let runs = 0;
const run = (records, ...flags) => {
  const at = join(dir, `records-${runs++}`);
  records.forEach((r, i) => { mkdirSync(join(at, `shard x-check ${i}`), { recursive: true }); writeFileSync(join(at, `shard x-check ${i}`, `x-check.${i}.json`), JSON.stringify(r)); });
  if (!records.length) mkdirSync(at);
  rmSync(out, { force: true });
  const r = spawnSync(process.execPath, [script, 'x-check', at, ...flags], { cwd: dir, env: clean(), encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr, file: existsSync(out) ? readFileSync(out, 'utf8') : null };
};

let pass = 0, total = 0;
const add = (what, ok, detail) => { total++; if (ok) pass++; console.log(`${what.padEnd(78)} ${ok ? 'ok' : `FAIL ${detail}`}`); };
try {
  mkdirSync(join(dir, 'parity'));
  git('init', '-q', '-b', 'main');
  writeFileSync(out, want);
  git('add', '-A'); git('commit', '-qm', 'main stores x as one full run wrote it');

  let r = run(good());
  add('3 shards: the rows back in parts order a, b, c, d, e, as one full run writes them', r.code === 0 && r.file === want && /CASES 7/.test(r.out), r.out + r.file);
  r = run([...good()].reverse());
  add('the same records found in another order: the same file', r.code === 0 && r.file === want, r.out);
  r = run(good(), '--compare');
  add('--compare, HEAD storing that file: exit 0, nothing written', r.code === 0 && r.file === null, r.out);
  r = run([rec(1, 3, ['a', 'd'], { rows: { a: 1, d: 2 } }), ...good().slice(1)], '--compare');
  add('--compare, a part boundary off by one: exit 1, names the row', r.code === 1 && /row 1 is/.test(r.out), r.out);
  r = run(good().slice(0, 2));
  add('a shard with no record: refused, nothing written', r.code === 1 && /shard 3-of-3 has no record/.test(r.out) && r.file === null, r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], { code: 1 })]);
  add('a shard that exited 1: refused', r.code === 1 && /shard 3-of-3 exited 1/.test(r.out) && r.file === null, r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], { result: false })]);
  add('a shard with no result: refused', r.code === 1 && /shard 3-of-3 has no result/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd'], { rows: null }), ...good().slice(1)]);
  add('a result with no row counts (written before they were kept): refused', r.code === 1 && /gives no row count for part a/.test(r.out) && r.file === null, r.out);
  r = run([rec(1, 3, ['a', 'd'], { rows: { a: 2, d: 2 } }), ...good().slice(1)]);
  add('row counts that add up to more than the results: refused', r.code === 1 && /add up to 4, its results hold 3/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd']), rec(2, 3, ['b', 'e', 'c']), rec(3, 3, ['c'])]);
  add('a part run in two shards: refused', r.code === 1 && /part c ran in 2-of-3 and 3-of-3/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd']), rec(2, 3, ['b']), rec(3, 3, ['c'])]);
  add('a part run in no shard: refused', r.code === 1 && /part e ran in no shard/.test(r.out) && r.file === null, r.out);
  r = run([...good(), rec(3, 3, ['c'])]);
  add('a shard recorded twice: refused', r.code === 1 && /recorded twice/.test(r.out), r.out);
  r = run([...good().slice(0, 2), rec(3, 3, ['c'], { all: ['a', 'b', 'c', 'd'] })]);
  add('shards that list other parts: refused', r.code === 1 && /lists other parts/.test(r.out), r.out);
  r = run([rec(1, 3, ['a', 'd'], { name: 'y-check' }), rec(2, 3, ['b', 'e'], { name: 'y-check' }), rec(3, 3, ['c'], { name: 'y-check' })]);
  add('only another check\'s records: refused', r.code === 1 && /no shard records for x-check/.test(r.out), r.out);
  r = run([]);
  add('no records at all: refused', r.code === 1 && r.file === null, r.out);
  r = run(good(), '--out', 'elsewhere.json');
  add('--out: the same file there, the stored one left alone', r.code === 0 && r.file === null && readFileSync(join(dir, 'elsewhere.json'), 'utf8') === want, r.out);
  // chrome-check's shape: its own fields (head) before pass, indented by 2, and an entry in results that holds 3 rows, so
  // pass and total are the shards' own added up, not counted from results.
  const head = { check: 'x', tolerance: 1 };
  const own = (k, parts, extra) => { const r = rec(k, 2, parts); Object.assign(r.result, { ...head, head, indent: 2, ...extra }); return r; };
  const grouped = [own(1, ['a', 'c', 'e'], { pass: 7, total: 7 }), own(2, ['b', 'd'], { pass: 2, total: 2 })];
  grouped[0].result.results[0] = { name: 'a 0', checks: [1, 2, 3] };
  const wantOwn = `${JSON.stringify({ ...head, pass: 9, total: 9, results: [{ name: 'a 0', checks: [1, 2, 3] }, ...of(ALL).slice(1)] }, null, 2)}\n`;
  r = run(grouped, '--out', 'own.json');
  add('a check with fields of its own: them first, indent 2, pass and total the shards\' sums', r.code === 0 && readFileSync(join(dir, 'own.json'), 'utf8') === wantOwn, r.out + readFileSync(join(dir, 'own.json'), 'utf8'));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`stitch-shards cases: ${pass} of ${total}`);
process.exit(pass === total && total === 17 ? 0 : 1);
