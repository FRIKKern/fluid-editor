// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links row or a linked Image whose phone place
// is under 44 by 44 px at the phone width ('Too small to tap on phones (36 x 28 px)'), and two such blocks under 8 px
// apart ('Too close to Button 2 to tap'). The place is measured as the Mobile view lays it out (render.js
// sectionGridCss): a gutter of 6vw less the gap each side, eight equal columns, rows of 24 px, the section's gaps
// between. A Button that fits its words is its own height when that is less. Hidden blocks are skipped. Pure.
export const TAP_MIN = 44, TAP_GAP = 8, PHONE_ROW = 24;
const FIT_BUTTON = 62; // a Fit button: 20.8 px padding above and below a 16 px line (site.css)

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());
const shown = (b) => !!b.layout?.mobile?.area && !b.layout.mobile.hidden;

// The block's phone box in px from the section's left and top: { x, y, w, h }.
function box(b, s, width) {
  const g = Number(s.gap ?? 11), rg = Number(s.rowGap ?? g);
  const gutter = Math.max(0, width * 0.06 - g), cell = Math.max(0, (width - 2 * gutter - 9 * g) / 8);
  const track = (t) => (t === 1 || t === 10 ? gutter : cell); // grid lines 1..11: gutter, eight cells, gutter
  const left = (line) => { let x = 0; for (let t = 1; t < line; t++) x += track(t) + g; return x; };
  const [r0, c0, r1, c1] = b.layout.mobile.area;
  const x = left(c0), w = Math.max(0, left(c1) - g - x);
  const y = (r0 - 1) * (PHONE_ROW + rg);
  let h = Math.max(0, (r1 - r0) * PHONE_ROW + (r1 - r0 - 1) * rg);
  const fit = b.btnMobile ? b.btnMobile.fit : b.fit;
  if (b.type === 'button' && fit && FIT_BUTTON < h) return { x, y: y + (h - FIT_BUTTON) / 2, w, h: FIT_BUTTON };
  return { x, y, w, h };
}

// The size a finger gets on a phone of this width: { w, h } in whole px, or null for a hidden or unplaced block.
export function tapSize(b, s, width = 375) {
  if (!shown(b)) return null;
  const r = box(b, s, width);
  return { w: Math.round(r.w), h: Math.round(r.h) };
}

// The section's tap rows: [block, what], top to bottom.
export function tapIssues(s, width = 375) {
  const out = [];
  const list = (s.blocks || []).filter((b) => tappable(b) && shown(b)).map((b) => ({ b, r: box(b, s, width) }))
    .sort((p, q) => p.r.y - q.r.y || p.r.x - q.r.x);
  list.forEach(({ b, r }, k) => {
    const w = Math.round(r.w), h = Math.round(r.h);
    if (w < TAP_MIN || h < TAP_MIN) out.push([b, `Too small to tap on phones (${w} x ${h} px)`]);
    const near = list.slice(0, k).find(({ r: o }) => {
      const dx = Math.max(0, o.x - (r.x + r.w), r.x - (o.x + o.w)), dy = Math.max(0, o.y - (r.y + r.h), r.y - (o.y + o.h));
      const overlap = o.x < r.x + r.w && r.x < o.x + o.w && o.y < r.y + r.h && r.y < o.y + o.h; // its own 'Overlaps' row
      return !overlap && Math.hypot(dx, dy) < TAP_GAP;
    });
    if (near) out.push([b, `Too close to ${nameOf(s, near.b)} to tap`]);
  });
  return out;
}
