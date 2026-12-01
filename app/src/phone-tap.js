// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone place
// is under 44 by 44 px at the picked phone width ('Too small to tap on phones (32 x 24 px)'), and two of them under 8 px
// apart ('Too close to Button 2 to tap'). The place is the block's phone area on the Mobile view's grid (render.js): a
// 6vw gutter less the gap on each side, 8 columns sharing the rest, and rows of their least height, 24 px. A Fit button
// counts its own height inside the area when that is smaller. A hidden block is skipped. Pure: no DOM is read.
export const TAP_MIN = 44, TAP_GAP = 8;
const PHONE_ROW = 24; // a phone row's least height, as render.js draws the grid (PHONE_ROW in editor.js)
const GUTTER = 0.06; // --sqs-mobile-site-gutter: 6vw
const FIT_BUTTON = 64; // a Fit button's own height: 20.8 px above and below a 22.4 px line (site.css)

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const blockName = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());
const shown = (b) => !!b.layout?.mobile?.area && !b.layout.mobile.hidden;
const fit = (b) => !!(b.btnMobile ? b.btnMobile.fit : b.fit);

// Where a track starts, from its sizes and the gap between tracks.
const starts = (sizes, g) => sizes.reduce((at, n, k) => (at.push(k ? at[k - 1] + sizes[k - 1] + g : 0), at), []);

// The block's phone box in px from the section's top left: { x0, y0, x1, y1 }.
function tapBox(b, s, width) {
  const g = Number(s.gap ?? 11), rg = Number(s.rowGap ?? g), [r0, c0, r1, c1] = b.layout.mobile.area;
  const gut = Math.max(0, GUTTER * width - g), col = (width - 2 * gut - 9 * g) / 8;
  const cols = [gut, ...Array(8).fill(col), gut], at = starts(cols, g);
  const a = Math.max(0, Math.min(9, c0 - 1)), z = Math.max(a, Math.min(9, c1 - 2));
  const box = { x0: at[a], x1: at[z] + cols[z], y0: (r0 - 1) * (PHONE_ROW + rg), y1: Math.max(r0, r1 - 1) * (PHONE_ROW + rg) - rg };
  if (b.type === 'button' && fit(b) && box.y1 - box.y0 > FIT_BUTTON) {
    const mid = (box.y0 + box.y1) / 2; // a Fit button sits in the middle of its block's height
    box.y0 = mid - FIT_BUTTON / 2; box.y1 = mid + FIT_BUTTON / 2;
  }
  return box;
}

// The block's tap size on a phone of this width: { w, h } in px.
export function tapSize(b, s, width = 375) {
  const r = tapBox(b, s, width);
  return { w: r.x1 - r.x0, h: r.y1 - r.y0 };
}

// The tap rows of a section: [{ bid, what }], top to bottom; a pair too close is named on the lower of the two.
export function tapIssues(s, width = 375) {
  const out = [];
  const blocks = (s.blocks || []).filter((b) => tappable(b) && shown(b)).map((b) => ({ b, r: tapBox(b, s, width) }))
    .sort((p, q) => p.b.layout.mobile.area[0] - q.b.layout.mobile.area[0] || p.b.layout.mobile.area[1] - q.b.layout.mobile.area[1]);
  blocks.forEach(({ b, r }, k) => {
    const w = r.x1 - r.x0, h = r.y1 - r.y0;
    if (w < TAP_MIN || h < TAP_MIN) out.push({ bid: b.id, what: `Too small to tap on phones (${Math.round(w)} x ${Math.round(h)} px)` });
    const near = blocks.slice(0, k).find(({ r: o }) => {
      if (o.x0 < r.x1 && r.x0 < o.x1 && o.y0 < r.y1 && r.y0 < o.y1) return false; // overlapping: the Overlaps row says so
      return Math.hypot(Math.max(0, o.x0 - r.x1, r.x0 - o.x1), Math.max(0, o.y0 - r.y1, r.y0 - o.y1)) < TAP_GAP;
    });
    if (near) out.push({ bid: b.id, what: `Too close to ${blockName(s, near.b)} to tap` });
  });
  return out;
}
