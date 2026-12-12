// Cases for scripts/ci-count.mjs, which turns each browser-checks job red or green. Each case runs it in a throwaway git
// repo under the OS temp folder whose HEAD stores parity/x6-check.json at 647 of 647 (and coverage-check.json with no total),
// then writes the run's result after the "started" file, as a check in the job would.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, utimesSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { clean, git as gitIn } from './lib/temp-git.mjs';

const script = new URL('./ci-count.mjs', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'check-ci-count-'));
const git = (...args) => gitIn(dir, ...args);
const started = join(dir, 'started');
const put = (name, v) => writeFileSync(join(dir, 'parity', `${name}.json`), typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
// The started file is dated 10 s back, so a result written now counts as this run's; `stale` dates it ahead instead.
// With `shard` the run is one shard job's (k-of-N): its result goes to parity/<name>.shard-<k>-of-<N>.json and the record
// ci-count writes for scripts/ci-shards.mjs is read back.
const record = join(dir, 'record.json');
const run = (name, code, result, { stale = false, shard } = {}) => {
  git('checkout', '-q', '--', 'parity');
  rmSync(record, { force: true });
  if (result !== undefined) put(shard ? `${name}.shard-${shard}` : name, result);
  writeFileSync(started, '');
  const t = Date.now() / 1000 + (stale ? 10 : -10);
  utimesSync(started, t, t);
  const r = spawnSync(process.execPath, [script, name, String(code ?? ''), started, ...(shard ? [shard] : [])], { cwd: dir, env: { ...clean(), SHARD_RECORD: record }, encoding: 'utf8' });
  let rec = null;
  try { rec = JSON.parse(readFileSync(record, 'utf8')); } catch {}
  return { code: r.status, out: r.stdout + r.stderr, rec };
};

let pass = 0, total = 0;
const add = (what, ok, detail) => { total++; if (ok) pass++; console.log(`${what.padEnd(72)} ${ok ? 'ok' : `FAIL ${detail}`}`); };
const x6 = (p, t) => ({ check: 'x6', pass: p, total: t });
try {
  mkdirSync(join(dir, 'parity'));
  git('init', '-q', '-b', 'main');
  put('x6-check', x6(647, 647));
  put('coverage-check', { check: 'coverage', matched: 541 });
  git('add', '-A'); git('commit', '-qm', 'main stores x6 647 of 647');

  let r = run('x6-check', 0, x6(600, 600));
  add('exit 0 with 600 rows, main stores 647: red', r.code === 1, r.out);
  add('  and it names both totals', /600 total, main stores 647/.test(r.out) && /47 rows were dropped/.test(r.out), r.out);
  r = run('x6-check', 0, x6(646, 646));
  add('exit 0 with one row fewer: red', r.code === 1, r.out);
  r = run('x6-check', 0, { check: 'x6', pass: 647 });
  add('exit 0 with a result that has no total: red', r.code === 1, r.out);
  r = run('x6-check', 0, x6(0, 0));
  add('exit 0 with 0 rows: red', r.code === 1, r.out);
  r = run('x6-check', 0, x6(647, 647));
  add('exit 0 with the stored 647: green', r.code === 0, r.out);
  r = run('x6-check', 0, x6(650, 650));
  add('exit 0 with more rows (650): green', r.code === 0, r.out);
  r = run('x6-check', 0, undefined, { stale: true });
  add('exit 0, no result written this run (a plain text-check): green', r.code === 0, r.out);
  r = run('x6-check', 0, x6(600, 600), { stale: true });
  add('exit 0, a smaller file older than the run is not this run\'s: green', r.code === 0, r.out);
  r = run('coverage-check', 0, { check: 'coverage', matched: 500 });
  add('exit 0 where main stores no total (coverage-check): green', r.code === 0, r.out);
  r = run('new-check', 0, x6(5, 5));
  add('exit 0 for a check main stores nothing for: green', r.code === 0, r.out);
  r = run('x6-check', 1, x6(647, 647));
  add('exit 1 with the stored result: green with a warning', r.code === 0 && /::warning::/.test(r.out), r.out);
  r = run('x6-check', 1, x6(640, 647));
  add('exit 1 with a different result: red', r.code === 1, r.out);
  r = run('x6-check', 1, x6(600, 600));
  add('exit 1 with fewer rows: red, and says fewer', r.code === 1 && /fewer rows/.test(r.out), r.out);
  r = run('x6-check', 1, undefined, { stale: true });
  add('exit 1 with no result: red', r.code === 1, r.out);
  r = run('x6-check', null, x6(647, 647));
  add('no exit code: red', r.code === 1, r.out);
  // A shard job: no compare with main's total (ci-shards adds the shards up), red unless it exits 0 with its own result.
  const sh = (p, t, shard = '2-of-3') => ({ ...x6(p, t), shard, parts: ['b'], all: ['a', 'b', 'c'] });
  r = run('x6-check', 0, sh(40, 40), { shard: '2-of-3' });
  add('shard 2-of-3, exit 0 with its 40 rows: green, and its record says so', r.code === 0 && r.rec?.code === 0 && r.rec?.shard === '2-of-3' && r.rec?.result?.total === 40, r.out);
  r = run('x6-check', 0, undefined, { shard: '2-of-3', stale: true });
  add('shard, exit 0 with no result written this run: red', r.code === 1 && r.rec?.result === null, r.out);
  r = run('x6-check', 0, sh(40, 40, '1-of-3'), { shard: '2-of-3' });
  add('shard 2-of-3 whose file says shard 1-of-3: red', r.code === 1, r.out);
  r = run('x6-check', 1, sh(39, 40), { shard: '2-of-3' });
  add('shard, exit 1: red', r.code === 1 && r.rec?.code === 1, r.out);
  r = run('x6-check', null, undefined, { shard: '2-of-3' });
  add('shard, no exit code: red, recorded as null', r.code === 1 && r.rec && r.rec.code === null, r.out);
  // CASES, the rows a check's script says it runs (scripts/lib/cases-count.mjs), read from the checkout.
  mkdirSync(join(dir, 'scripts'));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ scripts: { 'textpush-check': 'node scripts/neworder-check.mjs --text' } }));
  writeFileSync(join(dir, 'scripts', 'neworder-check.mjs'), 'const CASES = 882;\nconst TEXTPUSH_CASES = 207;\n');
  writeFileSync(join(dir, 'scripts', 'x6-check.mjs'), 'const CASES = 647;\n');
  r = run('x6-check', 0, x6(647, 647));
  add('CASES 647, exit 0 with 647 rows: green', r.code === 0, r.out);
  r = run('x6-check', 0, x6(650, 650));
  add('CASES 647, exit 0 with 650 rows: red, and names CASES', r.code === 1 && /ran 650 rows, scripts\/x6-check.mjs says CASES = 647/.test(r.out), r.out);
  r = run('x6-check', 0, sh(40, 40), { shard: '2-of-3' });
  add('CASES 647, a shard with its 40 rows: green (ci-shards adds them up)', r.code === 0, r.out);
  writeFileSync(join(dir, 'scripts', 'x6-check.mjs'), 'const CASES = 650;\n');
  r = run('x6-check', 0, x6(650, 650));
  add('CASES 650, 650 rows, main stores 647: green (check-cases-total holds the file)', r.code === 0, r.out);
  r = run('x6-check', 0, undefined, { stale: true });
  add('CASES 650, no result written this run: green', r.code === 0, r.out);
  r = run('textpush-check', 0, { check: 't', pass: 207, total: 207 });
  add('textpush-check, 207 rows, TEXTPUSH_CASES 207 in neworder-check.mjs: green', r.code === 0, r.out);
  r = run('textpush-check', 0, { check: 't', pass: 882, total: 882 });
  add('textpush-check, 882 rows: red, held to TEXTPUSH_CASES, not CASES', r.code === 1 && /says TEXTPUSH_CASES = 207/.test(r.out), r.out);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
console.log(`ci-count cases: ${pass} of ${total}`);
process.exit(pass === total && total === 28 ? 0 : 1);
