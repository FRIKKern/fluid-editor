// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the phone width ('Too small to tap on phones (36 x 28 px)'), and one closer than 8 px to
// another such block ('Too close to Button 2 to tap'). Sizes come from the block's phone area as the Mobile view draws
// it (render.js sectionGridCss): 8 columns between two gutters of 6vw less the gap, rows 24 px tall with the row gap
// between. A fitted Button counts its own height (61.6 px) when the area is taller. A hidden block is skipped. Pure.
export const TAP_MIN = 44, TAP_GAP = 8;
const PHONE_ROW = 24; // a phone row's least height (render.js: minmax(24px, auto))
const BUTTON_H = 61.6; // a fitted button: 20.8 px above and below a 20 px line (site.css)

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const isTarget = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// The block's phone place in px from the section's top left: { l, t, r, b }, or null when it has none.
function placeOf(b, s, width) {
  const a = b.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(s.gap) || 0, rg = Number(s.rowGap ?? s.gap) || 0;
  const gutter = Math.max(0, width * 0.06 - g), cell = Math.max(0, (width - 2 * gutter - 9 * g) / 8);
  // Column line L (1 to 11) starts track L: a gutter, 8 cells, a gutter, with a gap between each.
  const x = (L) => { const n = Math.min(Math.max(L, 1), 11) - 1; return (n ? gutter : 0) + Math.max(0, Math.min(n, 9) - 1) * cell + (n === 10 ? gutter : 0) + n * g; };
  const y = (r) => (Math.max(r, 1) - 1) * (PHONE_ROW + rg);
  return { l: x(a[1]), t: y(a[0]), r: Math.max(x(a[1]), x(a[3]) - g), b: Math.max(y(a[0]), y(a[2]) - rg) };
}

// The size a finger has on the block at that phone width: { w, h } in px, rounded.
export function tapSize(block, section, width = 375) {
  const p = placeOf(block, section, width);
  if (!p) return { w: 0, h: 0 };
  let h = p.b - p.t;
  const fit = block.btnMobile ? block.btnMobile.fit : block.fit;
  if (block.type === 'button' && fit) h = Math.min(h, BUTTON_H);
  return { w: Math.round(p.r - p.l), h: Math.round(h) };
}

// The rows for one section: [{ block, what }], top to bottom, then left to right.
export function tapIssues(section, width = 375) {
  const out = [], seen = [];
  const blocks = (section.blocks || []).filter((b) => isTarget(b) && b.layout?.mobile?.area && !b.layout.mobile.hidden).sort((a, b) => {
    const p = a.layout.mobile.area, q = b.layout.mobile.area;
    return p[0] - q[0] || p[1] - q[1];
  });
  for (const b of blocks) {
    const { w, h } = tapSize(b, section, width), p = placeOf(b, section, width);
    if (w < TAP_MIN || h < TAP_MIN) out.push({ block: b, what: `Too small to tap on phones (${w} x ${h} px)` });
    const near = seen.find(({ q }) => {
      const dx = Math.max(0, Math.max(p.l, q.l) - Math.min(p.r, q.r)), dy = Math.max(0, Math.max(p.t, q.t) - Math.min(p.b, q.b));
      const overlap = p.l < q.r && q.l < p.r && p.t < q.b && q.t < p.b; // an overlap has its own row
      return !overlap && Math.hypot(dx, dy) < TAP_GAP;
    });
    if (near) out.push({ block: b, what: `Too close to ${nameOf(section, near.o)} to tap` });
    seen.push({ o: b, q: p });
  }
  return out;
}
