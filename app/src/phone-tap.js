// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the phone width ('Too small to tap on phones (36 x 28 px)'), and two of them under 8 px
// apart ('Too close to Button 2 to tap'). The place is the block's phone area as the Mobile view lays it out (render.js
// sectionGridCss): 8 columns between two gutters of 6vw less the gap, rows of 24 px, the section's gaps between. A
// Button that fits its words is its own height, centred in the area, when that is smaller. Pure: no DOM is read.
const MIN = 44, NEAR = 8, ROW = 24, COLS = 8;
const OWN_BUTTON = 20.8 * 2 + 16 * 1.4; // a fitted button's padding and one line of its 16 px words (site.css)

const taps = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());
const placed = (b) => !!b.layout?.mobile?.area && !b.layout.mobile.hidden;
const fits = (b) => !!(b.btnMobile ? b.btnMobile.fit : b.fit);

// The block's box on the phone canvas, in px from the section's top left: { x, y, w, h }.
function tapBox(b, s, width) {
  const g = Number(s.gap ?? 11), rg = Number(s.rowGap ?? g);
  const col = Math.max(0, (width * 0.88 - g * (COLS - 1)) / COLS); // gutters take 6vw less the gap each
  const gutter = (width - col * COLS - g * (COLS + 1)) / 2;
  const track = (n) => (n === 1 || n === COLS + 2 ? gutter : col); // track n runs from line n to line n + 1
  const left = (line) => { let x = 0; for (let n = 1; n < line; n++) x += track(n) + g; return x; };
  const [r0, c0, r1, c1] = b.layout.mobile.area;
  const x = left(c0), w = left(c1) - g - x, y = (r0 - 1) * (ROW + rg), h = (r1 - r0) * ROW + (r1 - r0 - 1) * rg;
  if (b.type === 'button' && fits(b) && OWN_BUTTON < h) return { x, y: y + (h - OWN_BUTTON) / 2, w, h: OWN_BUTTON };
  return { x, y, w, h };
}

// { w, h } in whole px; null for a block nobody taps on a phone (hidden, unplaced, or not a Button, Social Links or linked Image).
export function tapSize(b, s, width = 375) {
  if (!taps(b) || !placed(b)) return null;
  const { w, h } = tapBox(b, s, width);
  return { w: Math.round(w), h: Math.round(h) };
}

// The section's tap rows, its blocks in the given order: [{ block, what }]. name(b) names a block as Check Page does.
export function tapIssues(s, width = 375, name = (b) => b.name || b.type, blocks = s.blocks || []) {
  const out = [], seen = [];
  for (const b of blocks) {
    if (!taps(b) || !placed(b)) continue;
    const box = tapBox(b, s, width);
    if (box.w < MIN || box.h < MIN) out.push({ block: b, what: `Too small to tap on phones (${Math.round(box.w)} x ${Math.round(box.h)} px)` });
    const near = seen.find(([, o]) => Math.hypot(Math.max(0, o.x - box.x - box.w, box.x - o.x - o.w), Math.max(0, o.y - box.y - box.h, box.y - o.y - o.h)) < NEAR);
    if (near) out.push({ block: b, what: `Too close to ${name(near[0])} to tap` });
    seen.push([b, box]);
  }
  return out;
}
