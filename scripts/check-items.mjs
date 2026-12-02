// Rules for parity/items.json from QUALITY.md: it has rows, unique ids, known
// statuses, milestones in docs/ROADMAP.md, a title and an area on every item,
// evidence on every done item, every finding or trace file the evidence cites
// by its whole path exists, and each out-of-scope part cites a decision that
// names the item.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { items, milestones } from './lib/board.mjs';

const all = items();
const ms = new Set(milestones().map((m) => m.id));
const errors = [];
const decisions = readdirSync(new URL('../docs/decisions/', import.meta.url));
// The rules for one item; the duplicate-id rule needs the whole list and stays below.
function itemErrors(it) {
  const out = [];
  if (!['done', 'partial', 'open', 'unknown'].includes(it.status)) out.push(`${it.id}: unknown status ${it.status}`);
  if (!ms.has(it.milestone)) out.push(`${it.id}: milestone ${it.milestone} is not in docs/ROADMAP.md`);
  if (it.status === 'done' && !it.evidence) out.push(`${it.id}: done without evidence`);
  // docs/decisions/0005: each out-of-scope part names the decision that removed it.
  // The decision must also name the item, so an entry cannot borrow another item's ruling.
  for (const o of it.outOfScope || []) {
    const n = String(o).match(/^(\d{4}):/)?.[1];
    const f = n && decisions.find((d) => d.startsWith(n));
    if (!f) out.push(`${it.id}: out-of-scope part without a decision: ${o}`);
    else if (!new RegExp(`(?<![\\w-])${it.id}(?![\\w-])`).test(readFileSync(new URL(`../docs/decisions/${f}`, import.meta.url), 'utf8'))) out.push(`${it.id}: out-of-scope part cites ${f}, which never names ${it.id}: ${o}`);
  }
  for (const [p] of String(it.evidence || '').matchAll(/(?<![\w/.-])(?:parity\/findings|traces(?:\/retired)?)\/[\w.-]+\.json/g)) {
    if (!existsSync(new URL(`../${p}`, import.meta.url))) out.push(`${it.id}: evidence cites ${p}, which does not exist`);
  }
  if (!it.title || !it.area) out.push(`${it.id}: needs a title and an area`);
  return out;
}
const seen = new Set();
for (const it of all) {
  if (seen.has(it.id)) errors.push(`${it.id}: duplicate id`);
  seen.add(it.id);
  errors.push(...itemErrors(it));
}
// Planted bad items, so a rule that stops firing fails here instead of passing quietly.
const proof = (name, ok) => { if (!ok) errors.push(`the guard itself: ${name}`); };
const base = { title: 't', area: 'a', status: 'done', milestone: [...ms][0] };
proof('evidence citing a missing finding is not rejected',
  itemErrors({ ...base, id: 'T998', evidence: 'see parity/findings/NOPE.json' }).some((e) => e.includes('parity/findings/NOPE.json, which does not exist')));
proof('an out-of-scope part whose decision never names its item is not rejected',
  itemErrors({ ...base, id: 'T999', evidence: 'x', outOfScope: ['0005: x'] }).some((e) => e.includes('cites 0005') && e.includes('never names T999')));
proof('a good planted item is rejected', itemErrors({ ...base, id: 'T997', evidence: 'x' }).length === 0);
if (!all.length) errors.push('parity/items.json is empty');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`items ok: ${all.length} items, ${ms.size} milestones`);
