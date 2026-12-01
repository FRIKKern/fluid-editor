// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links row or a linked Image whose phone place
// is less than 44 by 44 px at the picked phone width ('Too small to tap on phones (36 x 28 px)'), and two of them closer
// than 8 px ('Too close to Button 2 to tap'). The place is the block's phone area on the Mobile view's grid (render.js
// sectionGridCss): 8 columns between two gutters of 6vw less the gap, rows of 24 px apart by the row gap. A Button that
// fits its label draws its own height, centred in the area, when that is smaller. Hidden blocks are skipped. Pure.
import { pickedPhoneWidth } from './phone-width.js';

export const TAP_MIN = 44;
export const TAP_GAP = 8;
const ROW_H = 24; // grid-template-rows: minmax(24px, auto) on phones
const FIT_BUTTON_H = 66; // a fitted button: 20.8px padding above and below its line
const GAP = 11; // a section's column gap when it names none

const canTap = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!b.href);
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const nameIn = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;

// The block's phone box in px from the section's top left: { x, y, w, h }, or null without a shown phone place.
function tapBox(b, s, width) {
  const m = b.layout?.mobile;
  if (!m || m.hidden || !m.area) return null;
  const g = Number(s.gap ?? GAP), rg = Number(s.rowGap ?? s.gap ?? GAP);
  const gutter = Math.max(0, width * 0.06 - g), cell = Math.max(0, (width - 2 * gutter - 9 * g) / 8);
  const tracks = [gutter, ...Array(8).fill(cell), gutter];
  const left = (line) => tracks.slice(0, line - 1).reduce((n, t) => n + t + g, 0); // a column line's x
  const top = (line) => (line - 1) * (ROW_H + rg);
  const [r0, c0, r1, c1] = m.area;
  const x = left(c0), y = top(r0), w = Math.max(0, left(c1) - x - g), area = Math.max(0, top(r1) - y - rg);
  let h = area;
  const fit = b.type === 'button' && (b.btnMobile ? b.btnMobile.fit : b.fit);
  if (fit && FIT_BUTTON_H < area) h = FIT_BUTTON_H;
  return { x, y: y + (area - h) / 2, w, h };
}

// Its tap size at that phone width: { w, h } in px, or null when it is not a tap target or not shown on phones.
export function tapSize(b, s, width = pickedPhoneWidth()) {
  if (!canTap(b)) return null;
  const box = tapBox(b, s, width);
  return box && { w: box.w, h: box.h };
}

// The section's tap rows: [{ block, what }], each block's rows in the section's order.
export function tapIssues(s, width = pickedPhoneWidth()) {
  const out = [], seen = [];
  for (const b of s.blocks || []) {
    const box = canTap(b) && tapBox(b, s, width);
    if (!box) continue;
    if (box.w < TAP_MIN || box.h < TAP_MIN) out.push({ block: b, what: `Too small to tap on phones (${Math.round(box.w)} x ${Math.round(box.h)} px)` });
    const near = seen.find(([, o]) => Math.hypot(Math.max(0, o.x - box.x - box.w, box.x - o.x - o.w), Math.max(0, o.y - box.y - box.h, box.y - o.y - o.h)) < TAP_GAP);
    if (near) out.push({ block: b, what: `Too close to ${nameIn(s, near[0])} to tap` });
    seen.push([b, box]);
  }
  return out;
}
