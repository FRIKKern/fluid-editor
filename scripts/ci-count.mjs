// For .github/workflows/browser-checks.yml: after one check ran, compare the result file it wrote with the one main
// stores, write a row to the job summary, and say whether the job is red.
// Usage: node scripts/ci-count.mjs <name>-check <check's exit code> <file touched just before the check started> [<k>-of-<N>]. Test: scripts/check-ci-count.mjs
// With <k>-of-<N> the job ran one shard of the check (scrolling-check --shard k-of-N), which writes
// parity/<name>.shard-<k>-of-<N>.json: red unless it exited 0 with that file. Its rows are added up against main's stored
// total by scripts/ci-shards.mjs, from the record this writes to $SHARD_RECORD (the exit code and the shard's result).
// Red: the check failed and its result differs from main's stored one, or it wrote none. A check that fails with a result
// identical to the stored one fails on the Mac too (named misses kept in the stored file): that job stays green with a warning,
// so the job turns red when a merge changes what a check finds, not because main already stored misses.
// Also red, whatever the exit code: the result has fewer rows (a smaller total) than the stored one, so rows were dropped
// unseen (not run, skipped). More rows than stored is fine here. A check that writes no file on a plain run (text-check's
// sample) is not counted.
// Also red: the result's total differs from the rows the check's script says it runs (its CASES, scripts/lib/cases-count.mjs),
// so a row added or dropped without CASES saying so shows in the job; check-cases-total holds the stored file to CASES.
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { casesOf } from './lib/cases-count.mjs';

const [name, codeArg, started, shard] = process.argv.slice(2);
// No exit code (the step ran out of time or never got to the check) is red, never green.
const code = /^\d+$/.test(codeArg ?? '') ? Number(codeArg) : null;
if (shard !== undefined && !/^\d+-of-\d+$/.test(shard)) { console.log(`::error::shard ${JSON.stringify(shard)} is not <k>-of-<N>`); process.exit(1); }
const file = shard ? `parity/${name}.shard-${shard}.json` : `parity/${name}.json`;
const count = (j) => (j && Number.isFinite(j.pass) ? `${j.pass} of ${j.total}` : 'no count');
let ci = null, stored = null;
// Only a file this run wrote counts: the checkout already holds the stored one.
try { if (statSync(file).mtimeMs > statSync(started).mtimeMs) ci = JSON.parse(readFileSync(file, 'utf8')); } catch {}
if (shard) {
  if (process.env.SHARD_RECORD) writeFileSync(process.env.SHARD_RECORD, `${JSON.stringify({ name, shard, code, result: ci })}\n`);
  const red = code !== 0 || !ci || ci.shard !== shard;
  const note = code === null ? 'no exit code: ran out of time or never ran' : !ci ? 'wrote no result file' : ci.shard !== shard ? `the result is shard ${ci.shard}'s` : code === 0 ? 'passed; ci-shards adds the shards up' : 'failed';
  const row = `| ${name} ${shard} | exit ${code ?? '-'} | ${ci ? count(ci) : '-'} | ${ci?.parts?.join(', ') ?? '-'} | ${note} |`;
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| shard | exit | CI | parts | |\n|---|---|---|---|---|\n${row}\n`);
  console.log(row);
  process.exit(red ? 1 : 0);
}
try { stored = JSON.parse(execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch {}
const same = ci && stored && JSON.stringify(ci) === JSON.stringify(stored);
const fewer = !!ci && Number.isFinite(stored?.total) && !(Number.isFinite(ci.total) && ci.total >= stored.total);
const said = ci ? casesOf(name, (p) => { try { return readFileSync(p, 'utf8'); } catch { return null; } }) : null;
const off = !!ci && Number.isFinite(said?.cases) && ci.total !== said.cases;
const red = code === null || fewer || off || (code !== 0 && !same);
const note = code === null ? 'no exit code: ran out of time or never ran' : fewer ? `fewer rows than stored: ${ci.total ?? 'no'} total, main stores ${stored.total}` : off ? `ran ${ci.total ?? 'no'} rows, ${said.file} says ${said.name} = ${said.cases}` : code === 0 ? 'passed' : same ? 'failed, with the same result as stored (red on the Mac too)' : ci ? 'failed, result differs from stored' : 'failed, wrote no result file';
const row = `| ${name} | exit ${code ?? '-'} | ${ci ? count(ci) : '-'} | ${count(stored)} | ${note} |`;
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| check | exit | CI | stored | |\n|---|---|---|---|---|\n${row}\n`);
console.log(row);
if (fewer) console.log(`::error::${name} ran ${ci.total ?? 'no'} rows, main stores ${stored.total}: ${Number.isFinite(ci.total) ? stored.total - ci.total : 'all'} rows were dropped`);
if (off) console.log(`::error::${name} ran ${ci.total ?? 'no'} rows, ${said.file} says ${said.name} = ${said.cases}: set ${said.name} to the rows it runs, and store the check again`);
if (code !== null && code !== 0 && same) console.log(`::warning::${name} exits ${code} with the result main stores: no change from main`);
process.exit(red ? 1 : 0);
