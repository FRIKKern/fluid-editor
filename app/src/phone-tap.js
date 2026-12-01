// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the phone width ('Too small to tap on phones (36 x 28 px)'), and two of them closer than
// 8 px on phones ('Too close to Button 2 to tap'). The size is the block's phone area as the Mobile view draws it
// (render.js sectionGridCss): 8 columns between two gutters of 6vw less the gap, the gap between every track, and rows of
// 24 px at the least with the row gap between. A Button that fits its words is its own height when that is smaller.
// A hidden block is skipped. Pure: no DOM is read.
export const TAP_LEAST = 44;
export const TAP_APART = 8;
const PHONE_ROW = 24; // a phone row's least height (render.js: minmax(24px, auto))
const FIT_BUTTON = 66; // a button that fits its words: 20.8 px above and below a 24 px line (site.css)

export const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;

const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// The block's phone box at width px: { x, y, w, h }, or null when it has no shown phone place.
function box(b, s, width) {
  const m = b.layout?.mobile;
  if (!m || m.hidden || !m.area) return null;
  const [r0, c0, r1, c1] = m.area;
  const g = s.gap ?? 11, rg = s.rowGap ?? g;
  const gutter = Math.max(0, width * 0.06 - g), cell = Math.max(0, (width - 2 * gutter - 9 * g) / 8);
  const track = (line) => (line === 1 || line === 10 ? gutter : cell); // the track that starts at this column line
  let x = 0, w = 0;
  for (let l = 1; l < c1 && l < 11; l++) { const t = track(l); if (l < c0) x += t + g; else w += t + (l > c0 ? g : 0); }
  const y = (r0 - 1) * (PHONE_ROW + rg), h = Math.max(0, r1 - r0) * PHONE_ROW + Math.max(0, r1 - r0 - 1) * rg;
  return { x, y, w, h };
}

// How big the block is to a thumb on a phone width px wide: { w, h } in px, or null when it is not shown there.
export function tapSize(b, s, width = 375) {
  const r = box(b, s, width);
  if (!r) return null;
  const fit = b.type === 'button' && (b.btnMobile ? b.btnMobile.fit : b.fit);
  return { w: r.w, h: fit ? Math.min(r.h, FIT_BUTTON) : r.h };
}

// The section's tap rows: [{ block, what }], each shown tappable block in turn, top to bottom.
export function tapIssues(s, width = 375) {
  const out = [];
  const shown = (s.blocks || []).filter(tappable).map((b) => ({ b, r: box(b, s, width) })).filter((o) => o.r)
    .sort((p, q) => p.r.y - q.r.y || p.r.x - q.r.x);
  shown.forEach(({ b, r }, k) => {
    const t = tapSize(b, s, width);
    if (t.w < TAP_LEAST || t.h < TAP_LEAST) out.push({ block: b, what: `Too small to tap on phones (${Math.round(t.w)} x ${Math.round(t.h)} px)` });
    const near = shown.slice(0, k).find((o) => {
      const dx = Math.max(o.r.x - (r.x + r.w), r.x - (o.r.x + o.r.w)), dy = Math.max(o.r.y - (r.y + r.h), r.y - (o.r.y + o.r.h));
      return (dx >= 0 || dy >= 0) && Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) < TAP_APART; // apart by under 8 px (an overlap has its own row)
    });
    if (near) out.push({ block: b, what: `Too close to ${nameOf(s, near.b)} to tap` });
  });
  return out;
}
