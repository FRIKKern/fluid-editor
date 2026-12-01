// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone place
// is under 44 by 44 px ('Too small to tap on phones (36 x 28 px)'), and two of them closer than 8 px ('Too close to Button 2
// to tap'). The size is the block's phone area as the Mobile view draws it (render.js sectionGridCss): 8 columns between
// two 6vw gutters, the section's column gap between tracks, rows of 24 px with the row gap between. A Button inside a taller
// area is its own height. A block hidden on phones is skipped; a stack's children have no place of their own. Pure.
import { PHONE_WIDTHS } from './phone-width.js';

export const TAP_MIN = 44, TAP_GAP = 8, TAP_WIDTH = 375;
const PHONE_ROW = 24; // a phone row's least height (render.js)
// A Button's own height by its style (render.js BUTTON_SIZE): twice its padding at 16 px a rem, plus a 1.2 line.
const BUTTON_H = { tertiary: 51, primary: 67, secondary: 83 };
const WIDTH_KEY = 'fluid-editor:phone-width:v1'; // phone-width.js keeps the picked width there for the session

// The width the Mobile view's chip picked this session; 375 when none is.
export function tapWidth() {
  try { const w = Number(sessionStorage.getItem(WIDTH_KEY)); return PHONE_WIDTHS.includes(w) ? w : TAP_WIDTH; } catch { return TAP_WIDTH; }
}

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const blockName = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// The block's phone box at that width: { x, y, w, h } in px from the section's top left, or null with no phone place.
function box(b, s, width) {
  const a = b.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(s.gap ?? 11), rg = Number(s.rowGap ?? g), gutter = 0.06 * width;
  const col = Math.max(0, (width - 2 * gutter - 7 * g) / 8);
  const cols = Math.max(1, Math.min(a[3], 10) - Math.max(a[1], 2)), rows = Math.max(1, a[2] - a[0]);
  const x = gutter + (Math.max(a[1], 2) - 2) * (col + g), y = (a[0] - 1) * (PHONE_ROW + rg);
  let w = cols * col + (cols - 1) * g, h = rows * PHONE_ROW + (rows - 1) * rg;
  if (b.type === 'button') {
    const own = BUTTON_H[b.buttonStyle || 'primary'] || BUTTON_H.primary;
    if (own < h) {
      const al = b.layout.mobile.align;
      return { x, y: y + (al === 'flex-start' ? 0 : al === 'flex-end' ? h - own : (h - own) / 2), w, h: own };
    }
  }
  return { x, y, w, h };
}

// The block's tap size on a phone of that width: { w, h } in whole px, or null with no phone place.
export function tapSize(b, s, width = TAP_WIDTH) {
  const r = box(b, s, width);
  return r && { w: Math.round(r.w), h: Math.round(r.h) };
}

// The section's tap rows: [{ block, what }], in the order the blocks stand in the section.
export function tapIssues(s, width = TAP_WIDTH) {
  const out = [], seen = [];
  for (const b of s.blocks || []) {
    if (!tappable(b) || b.layout?.mobile?.hidden) continue;
    const r = box(b, s, width);
    if (!r) continue;
    const w = Math.round(r.w), h = Math.round(r.h);
    if (w < TAP_MIN || h < TAP_MIN) out.push({ block: b, what: `Too small to tap on phones (${w} x ${h} px)` });
    const near = seen.find((o) => {
      const gx = Math.max(o.r.x - (r.x + r.w), r.x - (o.r.x + o.r.w)), gy = Math.max(o.r.y - (r.y + r.h), r.y - (o.r.y + o.r.h));
      if (gx < 0 && gy < 0) return false; // overlapping: the Overlaps row names it
      return Math.hypot(Math.max(0, gx), Math.max(0, gy)) < TAP_GAP;
    });
    if (near) out.push({ block: b, what: `Too close to ${blockName(s, near.b)} to tap` });
    seen.push({ b, r });
  }
  return out;
}
