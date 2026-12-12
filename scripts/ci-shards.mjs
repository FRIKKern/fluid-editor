// For .github/workflows/browser-checks.yml: a check that runs as N shard jobs (scrolling-check --shard k-of-N) has its rows
// added up here and compared with the total main stores in parity/<name>.json. Each shard job's scripts/ci-count.mjs wrote
// a record (the shard's exit code and result) that the job uploaded; this job downloaded them all into <dir>.
// Usage: node scripts/ci-shards.mjs <name>-check <N> <dir>. Test: scripts/check-ci-shards.mjs
// Red: a shard has no record (its job ran out of time, was cancelled or never ran), a shard exited other than 0 or wrote no
// result, a shard is recorded twice or is not one of 1-of-N to N-of-N, the shards disagree on the check's parts or a part ran
// in none of them or in two, or the rows add up to fewer than main stores (a row was dropped). More rows is fine, as in ci-count.
// Also red: a shard's result gives no seconds for a part it ran (secs), or a part took over PART_LIMIT s of rows, so it
// would soon fill its shard's job alone (more shards can't split one part): split it into two parts.
// Also red: every shard has its result, and their rows add up to other than the check's CASES (scripts/lib/cases-count.mjs).
import { execFileSync } from 'node:child_process';
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { casesOf } from './lib/cases-count.mjs';

const [name, nArg, dir] = process.argv.slice(2);
const PART_LIMIT = 15 * 60;
const n = /^[1-9]\d*$/.test(nArg ?? '') ? Number(nArg) : 0;
const bad = [];
if (!n) bad.push(`the shard count ${JSON.stringify(nArg ?? '')} is not a number`);
let stored = null;
try { stored = JSON.parse(execFileSync('git', ['show', `HEAD:parity/${name}.json`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch {}
if (!Number.isFinite(stored?.total)) bad.push(`main stores no total in parity/${name}.json`);
const by = new Map();
let files = [];
try { files = readdirSync(dir).filter((f) => f.endsWith('.json')).sort(); } catch { bad.push(`no records folder ${dir}`); }
for (const f of files) {
  let r;
  try { r = JSON.parse(readFileSync(join(dir, f), 'utf8')); } catch { bad.push(`${f} is not JSON`); continue; }
  if (r?.name !== name) continue;
  const m = /^(\d+)-of-(\d+)$/.exec(r.shard ?? '');
  if (!m || Number(m[2]) !== n || Number(m[1]) < 1 || Number(m[1]) > n) { bad.push(`a record for shard ${r.shard}, not one of 1-of-${n} to ${n}-of-${n}`); continue; }
  if (by.has(r.shard)) { bad.push(`shard ${r.shard} is recorded twice`); continue; }
  by.set(r.shard, r);
}
let pass = 0, total = 0, all = null, got = 0;
const ranIn = new Map(), rows = [];
for (let k = 1; k <= n; k++) {
  const s = `${k}-of-${n}`, r = by.get(s), j = r?.result;
  const ok = j && j.shard === s && Number.isFinite(j.pass) && Number.isFinite(j.total) && Array.isArray(j.parts) && Array.isArray(j.all);
  const note = !r ? 'no record: its job ran out of time, was cancelled or never ran' : r.code === null ? 'no exit code: ran out of time or never ran' : r.code !== 0 ? `exit ${r.code}` : !ok ? 'no result' : 'passed';
  if (note !== 'passed') bad.push(`shard ${s}: ${note}`);
  if (ok) {
    pass += j.pass; total += j.total; got++;
    if (all === null) all = j.all;
    else if (JSON.stringify(all) !== JSON.stringify(j.all)) bad.push(`shard ${s} lists other parts than shard 1-of-${n}`);
    for (const p of j.parts) {
      ranIn.set(p, [...(ranIn.get(p) ?? []), s]);
      const t = j.secs?.[p];
      if (!Number.isFinite(t)) bad.push(`shard ${s} gives no seconds for part ${p}`);
      else if (t > PART_LIMIT) bad.push(`part ${p} took ${t} s of rows in shard ${s}, over the ${PART_LIMIT} s a part may take: split it into two parts`);
    }
  }
  rows.push(`| ${name} ${s} | ${r ? `exit ${r.code ?? '-'}` : '-'} | ${ok ? `${j.pass} of ${j.total}` : '-'} | ${ok ? j.parts.map((p) => `${p} ${j.secs?.[p] ?? '?'} s`).join(', ') || 'no parts' : '-'} | ${note} |`);
}
for (const p of all ?? []) if ((ranIn.get(p) ?? []).length !== 1) bad.push(`part ${p} ran in ${(ranIn.get(p) ?? []).length ? (ranIn.get(p) ?? []).join(' and ') : 'no shard'}`);
for (const p of ranIn.keys()) if (all && !all.includes(p)) bad.push(`part ${p} is not in the check's parts`);
if (pass !== total) bad.push(`the shards pass ${pass} of ${total}`);
if (Number.isFinite(stored?.total) && total < stored.total) bad.push(`the shards ran ${total} rows, main stores ${stored.total}: ${stored.total - total} rows were dropped`);
const said = casesOf(name, (p) => { try { return readFileSync(p, 'utf8'); } catch { return null; } });
if (n && got === n && Number.isFinite(said?.cases) && total !== said.cases) bad.push(`the shards ran ${total} rows, ${said.file} says ${said.name} = ${said.cases}: set ${said.name} to the rows it runs, and store the check again`);
const sum = `| ${name}, all ${n} shards | | ${pass} of ${total} | | main stores ${stored?.total ?? 'no total'}; ${bad.length ? 'red' : 'green'} |`;
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `| shard | exit | CI | parts | |\n|---|---|---|---|---|\n${[...rows, sum].join('\n')}\n`);
console.log([...rows, sum].join('\n'));
for (const b of bad) console.log(`::error::${name}: ${b}`);
process.exit(bad.length ? 1 : 0);
