// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at a phone width ('Too small to tap on phones (36 x 28 px)'), and two of them closer than
// 8 px on phones ('Too close to Button 2 to tap'). The place is measured as the Mobile view lays the grid out
// (sectionGridCss in render.js): two gutter tracks of 6vw less the column gap, eight equal columns, column gaps between,
// and rows of 24px with the row gap between. Pure: no DOM is read.
export const TAP_MIN = 44;
export const TAP_GAP = 8;
const ROW = 24; // the phone's row (render.js, editor.js drawRows)
// A Button's own height: its size's top and bottom padding (button-tiers.js PADS, in em) around a 1.2em line, at 16px.
const BUTTON_H = { small: 51, medium: 67, large: 83 };
const BUTTON_SIZE = { primary: 'medium', secondary: 'large', tertiary: 'small' }; // as render.js

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// The block's phone box at that width: { x, y, w, h } in px from the section's top left, or null with no phone place.
function box(block, section, width) {
  const a = block.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(section.gap ?? 11), rg = Number(section.rowGap ?? section.gap ?? 11);
  const gut = Math.max(0, width * 0.06 - g), col = Math.max(0, (width - 2 * gut - 9 * g) / 8);
  const track = (k) => (k === 1 || k === 10 ? gut : col);
  const sum = (line) => { let t = 0; for (let k = 1; k < line; k++) t += track(k); return t; };
  const c0 = Math.min(Math.max(a[1], 1), 11), c1 = Math.min(Math.max(a[3], c0), 11);
  const rows = Math.max(0, a[2] - a[0]);
  const x = sum(c0) + (c0 - 1) * g, w = c1 > c0 ? sum(c1) - sum(c0) + (c1 - c0 - 1) * g : 0;
  const y = (a[0] - 1) * (ROW + rg), h = rows ? rows * ROW + (rows - 1) * rg : 0;
  return { x, y, w, h };
}

// What a finger gets on phones: { w, h } in whole px. A Button counts its own height when the area is taller.
export function tapSize(block, section, width = 375) {
  const r = box(block, section, width);
  if (!r) return null;
  let h = r.h;
  if (block.type === 'button') h = Math.min(h, BUTTON_H[BUTTON_SIZE[block.buttonStyle || 'primary']] || h);
  return { w: Math.round(r.w), h: Math.round(h) };
}

// The section's tap rows as [block, what], its shown tappable blocks in the order given (top to bottom on phones).
export function tapIssues(section, width = 375, blocks = section.blocks || []) {
  const out = [], seen = [];
  for (const b of blocks) {
    if (!tappable(b) || b.layout?.mobile?.hidden) continue;
    const r = box(b, section, width);
    if (!r) continue;
    const t = tapSize(b, section, width);
    if (t.w < TAP_MIN || t.h < TAP_MIN) out.push([b, `Too small to tap on phones (${t.w} x ${t.h} px)`]);
    const near = seen.find(([, o]) => {
      const dx = Math.max(0, o.x - (r.x + r.w), r.x - (o.x + o.w)), dy = Math.max(0, o.y - (r.y + r.h), r.y - (o.y + o.h));
      return Math.hypot(dx, dy) < TAP_GAP;
    });
    if (near) out.push([b, `Too close to ${nameOf(section, near[0])} to tap`]);
    seen.push([b, r]);
  }
  return out;
}
