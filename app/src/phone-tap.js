// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the picked phone width ('Too small to tap on phones (36 x 28 px)'), and one closer than
// 8 px to another such block ('Too close to Button 2 to tap'). The place is measured as the Mobile view draws it
// (render.js sectionGridCss): 8 columns between two gutters of 6vw less the gap, rows of 24 px, the section's gaps
// between. A Button that fits its words keeps its own height inside a taller place. Pure: no DOM is read.
export const TAP_MIN = 44;
export const TAP_GAP = 8;
const PHONE_ROW = 24; // minmax(24px, auto): the height the Mobile view lays a phone row out with
const FIT_BUTTON = 2 * 20.8 + 16 * 1.4; // a fitted button: 20.8 px above and below one 16 px line at 1.4

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const isTap = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// The block's phone box at width px: { x, y, w, h }, from the section's top left; null without a phone area.
function boxOf(b, s, width) {
  const a = b.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(s.gap ?? 11), rg = Number(s.rowGap ?? s.gap ?? 11);
  const gutter = Math.max(0, width * 0.06 - g), cell = (width - 2 * gutter - 9 * g) / 8;
  const track = (k) => (k === 1 || k === 10 ? gutter : cell);
  const x = (line) => { let at = 0; for (let k = 1; k < Math.min(Math.max(line, 1), 11); k++) at += track(k) + g; return at; };
  const left = x(a[1]), top = (a[0] - 1) * (PHONE_ROW + rg), tall = (a[2] - a[0]) * (PHONE_ROW + rg) - rg;
  const fit = b.type === 'button' && (b.btnMobile ? b.btnMobile.fit : b.fit);
  const h = fit ? Math.min(tall, FIT_BUTTON) : tall;
  return { x: left, y: top + (tall - h) / 2, w: x(a[3]) - left - g, h };
}

// The block's phone size at width px as { w, h }, or null without a phone area.
export function tapSize(b, s, width) {
  const r = boxOf(b, s, width);
  return r && { w: r.w, h: r.h };
}

// The section's tap rows at width px: { block, what }, its shown blocks top to bottom, then left to right.
export function tapIssues(s, width) {
  const out = [];
  const taps = (s.blocks || []).filter((b) => isTap(b) && b.layout?.mobile?.area && !b.layout.mobile.hidden)
    .map((b) => ({ b, r: boxOf(b, s, width) }))
    .sort((p, q) => p.b.layout.mobile.area[0] - q.b.layout.mobile.area[0] || p.b.layout.mobile.area[1] - q.b.layout.mobile.area[1]);
  taps.forEach(({ b, r }, k) => {
    if (r.w < TAP_MIN || r.h < TAP_MIN) out.push({ block: b, what: `Too small to tap on phones (${Math.round(r.w)} x ${Math.round(r.h)} px)` });
    const near = taps.slice(0, k).find(({ b: o, r: q }) => {
      if (over(o.layout.mobile.area, b.layout.mobile.area)) return false; // an overlap has its own row
      const dx = Math.max(0, q.x - (r.x + r.w), r.x - (q.x + q.w)), dy = Math.max(0, q.y - (r.y + r.h), r.y - (q.y + q.h));
      return Math.hypot(dx, dy) < TAP_GAP;
    });
    if (near) out.push({ block: b, what: `Too close to ${nameOf(s, near.b)} to tap` });
  });
  return out;
}
