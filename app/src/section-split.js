// Split Section Here and Merge with Next Section on the section menu (section-menu.js), so a long section can be broken in
// two, or two joined, without adding a blank section and moving each block. Ours, not read on the oracle. Both are pure:
// they give new sections and leave the ones given as they were. A stack is one block, so it moves whole.
const clone = (x) => JSON.parse(JSON.stringify(x));
const top = (b) => b.layout.desktop.area[0];
const lastRow = (blocks) => Math.max(0, ...blocks.map((b) => b.layout.desktop.area[2] - 1));
const down = (b, by) => { const a = b.layout.desktop.area; b.layout.desktop.area = [a[0] + by, a[1], a[2] + by, a[3]]; };

// The phone layout restacked in the order given: each shown block under the one before, keeping its height and columns.
function stack(s, order) {
  let row = 1;
  for (const b of order) {
    const m = b.layout.mobile;
    if (!m || m.hidden) continue;
    const h = m.area[2] - m.area[0];
    m.area = [row, m.area[1], row + h, m.area[3]];
    row += h;
  }
  s.rows.mobile = Math.max(1, row - 1);
}
const phoneStack = (blocks) => [...blocks].sort((p, q) => (p.layout.mobile?.area[0] ?? 0) - (q.layout.mobile?.area[0] ?? 0) || (p.layout.mobile?.area[1] ?? 0) - (q.layout.mobile?.area[1] ?? 0));

// Split is off on the first row, and with no block whose top row is at or below row.
export const canSplit = (section, row) => row > 1 && section.blocks.some((b) => top(b) >= row);

// [kept, moved]: every block whose top row is at or below row goes to a new section (id newId()), its rows counted from 1
// with places kept and the old section's look; the old one's rows shrink to what is left. Null when canSplit says no.
export function splitAt(section, row, newId) {
  if (!canSplit(section, row)) return null;
  const by = row - 1, kept = clone(section), moved = clone(section);
  kept.blocks = kept.blocks.filter((b) => top(b) < row);
  moved.blocks = moved.blocks.filter((b) => top(b) >= row);
  moved.blocks.forEach((b) => down(b, -by));
  kept.rows.desktop = Math.max(1, by, lastRow(kept.blocks));
  moved.rows.desktop = Math.max(1, section.rows.desktop - by, lastRow(moved.blocks));
  moved.id = newId();
  delete moved.anchor; // the Anchor Link stays on the first, so the page never has it twice
  delete moved.locked;
  stack(kept, phoneStack(kept.blocks));
  stack(moved, phoneStack(moved.blocks));
  return [kept, moved];
}

// a with b's blocks below its last row, the rows grown by b's; the phone stack a's blocks then b's.
export function mergeNext(a, b) {
  const out = clone(a), add = clone(b.blocks), by = a.rows.desktop;
  add.forEach((x) => down(x, by));
  out.rows.desktop = a.rows.desktop + b.rows.desktop;
  out.blocks = [...out.blocks, ...add];
  stack(out, [...phoneStack(out.blocks.slice(0, a.blocks.length)), ...phoneStack(add)]);
  // Let the phone follow (phone-order.js): b's mark comes along, and a phone that kept its own order is not restacked.
  if (out.phoneFollows != null && b.phoneAsked) out.phoneAsked = true;
  if (out.phoneFollows && !b.phoneFollows) { out.phoneFollows = false; out.phoneStop = 'move'; }
  return out;
}
