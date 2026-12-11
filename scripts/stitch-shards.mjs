// A sharded browser check's stored result (parity/<name>.json), built from a hosted browser-checks run instead of a full
// local run: the run's shard records (each shard job's scripts/ci-count.mjs record, uploaded as "shard <name> <k>-of-<N>")
// are put back together in the check's parts order, as one full run would have written them.
// Usage: node scripts/stitch-shards.mjs <name>-check <run id | folder of records> [--compare] [--out <file>]
//   a run id downloads that run's shard records with gh (FRIKKern/fluid-editor); a folder is read as it is.
//   Without --compare it writes parity/<name>.json (or --out's file) and prints the total (CASES in the check's script must
//   say the same). browser-checks' shards job runs both and uploads the file as "stitched <name>", so a PR that adds rows
//   can take its stored file from its own hosted run.
//   With --compare it writes nothing and exits 1 unless the stitched file is byte for byte the one HEAD stores: run it on a
//   hosted run of a branch that changes no rows, and it proves the stitch gives what a full run stores.
// Each shard's result lists the parts it ran (parts), all the check's parts in order (all) and how many rows each part it ran
// added (rows); its results are those parts' rows one after the other. A shard may also give head (the stored file's fields
// before pass, as chrome-check's tolerance) and indent; then pass and total are the shards' own, added up. Refused, writing nothing: a shard missing, recorded
// twice or not one of 1-of-N to N-of-N, a shard that exited other than 0 or has no result, a result with no row count for a
// part it ran or whose counts don't add up to its rows, shards that list other parts, a part run in no shard or in two.
// Test: scripts/check-stitch-shards.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2), compare = args.includes('--compare'), outAt = args.indexOf('--out');
const outFile = outAt < 0 ? null : args[outAt + 1];
const [name, from] = args.filter((a, i) => a !== '--compare' && (outAt < 0 || (i !== outAt && i !== outAt + 1)));
const stop = (why) => { console.log(`stitch-shards: ${why}`); process.exit(1); };
if (!/^[a-z0-9-]+-check$/.test(name ?? '') || !from || (outAt >= 0 && !outFile)) stop('usage: node scripts/stitch-shards.mjs <name>-check <run id | folder> [--compare] [--out <file>]');

let dir = from, temp = null;
if (/^\d+$/.test(from)) {
  temp = mkdtempSync(join(tmpdir(), 'stitch-shards-'));
  dir = temp;
  try { execFileSync('gh', ['run', 'download', from, '-R', 'FRIKKern/fluid-editor', '-p', `shard ${name} *`, '-D', dir], { stdio: ['ignore', 'ignore', 'inherit'] }); } catch { rmSync(temp, { recursive: true, force: true }); stop(`no shard records for ${name} in run ${from}`); }
}
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (f.endsWith('.json')) files.push(p); } };
try { walk(dir); } catch { stop(`no records folder ${dir}`); }
const records = [];
let notJson = null;
for (const f of files) { try { const r = JSON.parse(readFileSync(f, 'utf8')); if (r?.name === name) records.push(r); } catch { notJson ??= f; } }
if (temp) rmSync(temp, { recursive: true, force: true });
if (notJson) stop(`${notJson} is not JSON`);

const bad = [];
const n = Number(/-of-(\d+)$/.exec(records[0]?.shard ?? '')?.[1] ?? 0);
if (!n) bad.push(`no shard records for ${name}`);
const by = new Map();
for (const r of records) {
  const m = /^(\d+)-of-(\d+)$/.exec(r.shard ?? '');
  if (!m || Number(m[2]) !== n || Number(m[1]) < 1 || Number(m[1]) > n) { bad.push(`a record for shard ${r.shard}, not one of 1-of-${n} to ${n}-of-${n}`); continue; }
  if (by.has(r.shard)) { bad.push(`shard ${r.shard} is recorded twice`); continue; }
  by.set(r.shard, r);
}
let all = null, check = null;
const owner = new Map();
for (let k = 1; k <= n; k++) {
  const s = `${k}-of-${n}`, r = by.get(s), j = r?.result;
  if (!r) { bad.push(`shard ${s} has no record`); continue; }
  if (r.code !== 0) { bad.push(`shard ${s} exited ${r.code ?? 'with no code'}`); continue; }
  if (!j || j.shard !== s || !Array.isArray(j.parts) || !Array.isArray(j.all) || !Array.isArray(j.results)) { bad.push(`shard ${s} has no result`); continue; }
  if (all === null) { all = j.all; check = j.check; } else if (JSON.stringify(all) !== JSON.stringify(j.all) || check !== j.check) bad.push(`shard ${s} lists other parts or another check than shard 1-of-${n}`);
  let at = 0;
  for (const p of j.parts) {
    const c = j.rows?.[p];
    if (!Number.isInteger(c) || c < 0) { bad.push(`shard ${s} gives no row count for part ${p}`); continue; }
    owner.set(p, [...(owner.get(p) ?? []), { s, rows: j.results.slice(at, at + c) }]);
    at += c;
  }
  if (at !== j.results.length) bad.push(`shard ${s}'s row counts add up to ${at}, its results hold ${j.results.length}`);
}
for (const p of all ?? []) if ((owner.get(p) ?? []).length !== 1) bad.push(`part ${p} ran in ${(owner.get(p) ?? []).map((x) => x.s).join(' and ') || 'no shard'}`);
for (const p of owner.keys()) if (all && !all.includes(p)) bad.push(`part ${p} is not in the check's parts`);
if (bad.length) { for (const b of bad) console.log(`stitch-shards: ${name}: ${b}`); stop('nothing written'); }

const results = all.flatMap((p) => owner.get(p)[0].rows);
// A check whose stored file has fields of its own (chrome-check: { check, tolerance }, indented by 2, where an entry in results
// may hold several rows) gives them in head and indent, and pass and total are the shards' own added up.
const first = by.get(`1-of-${n}`).result, sum = (k) => [...by.values()].reduce((a, r) => a + r.result[k], 0);
const pass = first.head ? sum('pass') : results.filter((x) => x.ok).length, total = first.head ? sum('total') : results.length;
const text = `${JSON.stringify({ ...(first.head ?? { check }), pass, total, results }, null, first.indent ?? 1)}\n`;
const file = `parity/${name}.json`;
if (compare) {
  let head = null;
  try { head = execFileSync('git', ['show', `HEAD:${file}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch {}
  if (head === text) { console.log(`stitch-shards: ${n} shards, ${pass} of ${total}: the same as HEAD's ${file}`); process.exit(0); }
  const old = head ? JSON.parse(head) : null, i = old ? results.findIndex((x, k) => JSON.stringify(x) !== JSON.stringify(old.results[k])) : -1;
  stop(`${n} shards, ${pass} of ${total}: not HEAD's ${file} (${old ? `${old.pass} of ${old.total}${i >= 0 ? `; row ${i} is ${JSON.stringify(results[i])}, HEAD's ${JSON.stringify(old.results[i])}` : ''}` : 'HEAD stores none'})`);
}
writeFileSync(outFile ?? file, text);
console.log(`stitch-shards: wrote ${outFile ?? file} from ${n} shards, ${pass} of ${total}${pass === total ? '' : ' (not all pass)'}; CASES ${total}`);
