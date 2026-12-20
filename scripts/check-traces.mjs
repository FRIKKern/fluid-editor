// Checks every traces/*.json against the format in scripts/lib/trace.mjs (each
// gesture kind's own fields and a required undo.afterUndo included), and that
// each trace's items exist in parity/items.json and its journey is a row of
// JOURNEYS.md's table. No traces fails (no skip-pass). Traces past 30 days are
// listed, never failed.
import { readdirSync, readFileSync } from 'node:fs';
import './lib/check-feel-laws.mjs';
import { validate } from './lib/trace.mjs';
import { items } from './lib/board.mjs';

const dir = new URL('../traces/', import.meta.url);
const ids = new Set(items().map((i) => i.id));
const journeys = new Set(
  [...readFileSync(new URL('../JOURNEYS.md', import.meta.url), 'utf8').matchAll(/^\| (J\d\d) \|/gm)].map((m) => m[1]),
);
const knownJourney = (j) => journeys.has(j);
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const errors = [];

// Proof that each rule can fail, on planted copies of a stored trace: a rule that stops firing would pass every trace.
const proof = (name, ok) => { if (!ok) errors.push(`the guard itself: ${name}`); };
if (files.length) {
  const base = JSON.parse(readFileSync(new URL(files[0], dir), 'utf8'));
  const count = (t) => validate(t, files[0]).length, plant = (edit) => { const t = structuredClone(base); edit(t); return count(t); };
  proof('a trace with no undo.afterUndo', plant((t) => { if (t.undo) delete t.undo.afterUndo; }) > count(base));
  proof('zero undo steps', plant(t => { t.undo.steps = 0; }) > count(base));
  proof('unrestored trace', plant(t => { t.undo.restored = false; }) > count(base));
  const key = (keys) => plant((t) => { t.gesture = { kind: 'key', target: t.gesture?.target, keys }; });
  proof('a key gesture with no keys', key([]) > key(['ArrowRight']));
  proof('a key gesture with keys missing', key(undefined) > key(['ArrowRight']));
}
proof('journey J15 is not a JOURNEYS.md row', !knownJourney('J15'));
proof('journey J01 is a JOURNEYS.md row', knownJourney('J01'));
const stale = [];
// QUALITY.md: recapture a trace older than 30 days. Printed, never failed: recapture needs the oracle.
const daysOld = (d) => Math.floor((Date.now() - Date.parse(`${d}T00:00:00Z`)) / 864e5);
for (const f of files) {
  const t = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  for (const e of validate(t, f)) errors.push(`traces/${f}: ${e}`);
  for (const i of t.items || []) if (!ids.has(i)) errors.push(`traces/${f}: item ${i} is not in parity/items.json`);
  const at = t.oracle?.capturedAt;
  if (at && daysOld(at) > 30) stale.push(`traces/${f}: captured ${at}, ${daysOld(at)} days ago; recapture on the oracle`);
  if (t.journey && !knownJourney(t.journey)) errors.push(`traces/${f}: journey ${t.journey} is not in JOURNEYS.md`);
}
if (stale.length) console.log(`${stale.length} traces past 30 days:\n${stale.join('\n')}`);
if (!files.length) errors.push('traces/: no traces, nothing to check');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`traces ok: ${files.length} traces`);
