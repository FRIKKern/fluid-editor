// Gate C's stored result says what replay.mjs found, for the traces there are now. parity/gate-c.json fails when:
// its pass or total is not what its rows say, a row's pass is not "no diffs" (or undoPass not "no undo diffs"), a trace
// in traces/ has no row or a row names no trace, or its inputs are missing or name other traces than traces/ holds now
// (the traces changed since the run: replay again). No browser: the replay itself runs on main in browser-checks
// (scripts/ci-checks.mjs, gate-c), which turns red when it finds other than this file says.
import { readFileSync } from 'node:fs';
import { diffStates } from './lib/trace.mjs';
import { tracesSha, traceFiles } from './lib/gate-c.mjs';

export function gateCErrors(g, ids, sha) {
  const out = [];
  if (!g || g.gate !== 'C' || !Array.isArray(g.results)) return ['parity/gate-c.json: not a Gate C result (gate "C" and a results list)'];
  const rows = g.results, names = rows.map((r) => r.trace);
  const pass = rows.filter((r) => r.pass === true).length;
  if (g.pass !== pass || g.total !== rows.length) out.push(`claims ${g.pass} of ${g.total}, its rows say ${pass} of ${rows.length}`);
  for (const r of rows) {
    if (r.pass !== (Array.isArray(r.diffs) && r.diffs.length === 0)) out.push(`${r.trace}: pass is ${r.pass} with ${r.diffs?.length ?? 'no'} diffs`);
    if (r.undoPass !== null && r.undoPass !== (Array.isArray(r.undoDiffs) && r.undoDiffs.length === 0)) out.push(`${r.trace}: undoPass is ${r.undoPass} with ${r.undoDiffs?.length ?? 'no'} undo diffs`);
  }
  for (const n of new Set(names.filter((n, i) => names.indexOf(n) !== i))) out.push(`${n}: more than one row`);
  for (const id of ids) if (!names.includes(id)) out.push(`${id}: in traces/, no row (not replayed)`);
  for (const n of names) if (!ids.includes(n)) out.push(`${n}: a row, but no such trace in traces/`);
  if (!g.inputs?.tracesSha) out.push('no inputs.tracesSha: written before this guard or by hand; run scripts/replay.mjs (browser-checks gate-c)');
  else if (g.inputs.tracesSha !== sha) out.push('stale: the traces changed since this replay; run scripts/replay.mjs again');
  return out;
}

const errors = [];
const ids = traceFiles().map((f) => JSON.parse(readFileSync(new URL(`../traces/${f}`, import.meta.url), 'utf8')).id);
const sha = tracesSha();
const stored = JSON.parse(readFileSync(new URL('../parity/gate-c.json', import.meta.url), 'utf8'));
errors.push(...gateCErrors(stored, ids, sha).map((e) => `gate-c: ${e}`));

// Planted files, so a rule that stops firing fails here instead of passing quietly.
const proof = (name, ok) => { if (!ok) errors.push(`gate-c, the guard itself: ${name}`); };
// Gate C compares independently built states. Keep all but one field equal for each fault.
const state = (rows, area, z) => ({ rows, blocks: { title: { area, z } } });
const wanted = state(4, [1, 1, 2, 3], 1);
proof('equal states differ', diffStates(wanted, state(4, [1, 1, 2, 3], 1)).length === 0);
for (const [actual, expected] of [
  [state(5, [1, 1, 2, 3], 1), 'rows: want 4, got 5'],
  [state(4, [1, 2, 2, 4], 1), 'title: area want 1/1/2/3, got 1/2/2/4'],
  [state(4, [1, 1, 2, 3], 2), 'title: z want 1, got 2'],
]) {
  const diffs = diffStates(wanted, actual);
  proof(expected, diffs.length === 1 && diffs[0] === expected);
}

const row = (trace, ok = true) => ({ trace, pass: ok, diffs: ok ? [] : ['x'], undoPass: true, undoDiffs: [] });
const good = { gate: 'C', pass: 2, total: 2, results: [row('A'), row('B')], inputs: { tracesSha: 's' } };
const inflated = gateCErrors({ ...good, total: 3 }, ['A', 'B'], 's');
proof('an inflated total passes', inflated.length === 1 && inflated[0] === 'claims 2 of 3, its rows say 2 of 2');
proof('a good file is rejected', gateCErrors(good, ['A', 'B'], 's').length === 0);
proof('an over-reported pass count is not rejected', gateCErrors({ ...good, results: [row('A'), row('B', false)] }, ['A', 'B'], 's').some((e) => e.includes('claims 2 of 2')));
proof('a row passing with diffs is not rejected', gateCErrors({ ...good, results: [row('A'), { ...row('B'), diffs: ['x'] }] }, ['A', 'B'], 's').some((e) => e.includes('B: pass is true')));
proof('a trace with no row is not rejected', gateCErrors(good, ['A', 'B', 'C'], 's').some((e) => e.includes('C: in traces/, no row')));
proof('a row for a missing trace is not rejected', gateCErrors(good, ['A'], 's').some((e) => e.includes('B: a row, but no such trace')));
proof('a stale file (traces changed since its run) is not rejected', gateCErrors(good, ['A', 'B'], 'other').some((e) => e.startsWith('stale')));
proof('a file with no inputs is not rejected', gateCErrors({ ...good, inputs: undefined }, ['A', 'B'], 's').some((e) => e.startsWith('no inputs')));
proof('a row twice is not rejected', gateCErrors({ ...good, pass: 3, total: 3, results: [row('A'), row('B'), row('B')] }, ['A', 'B'], 's').some((e) => e.includes('B: more than one row')));
proof('a row with no undo step (undoPass null) is rejected', gateCErrors({ ...good, results: [row('A'), { ...row('B'), undoPass: null, undoDiffs: [] }] }, ['A', 'B'], 's').length === 0);
proof('a failed undo shown as passed is not rejected', gateCErrors({ ...good, results: [row('A'), { ...row('B'), undoDiffs: ['u'] }] }, ['A', 'B'], 's').some((e) => e.includes('undoPass is true')));

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`gate-c ok: ${stored.pass} of ${stored.total}, one row for each of the ${ids.length} traces, replayed on these traces`);
