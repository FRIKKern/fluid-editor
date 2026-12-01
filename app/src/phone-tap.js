// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the phone width ('Too small to tap on phones (36 x 28 px)'), and two of them under 8 px
// apart ('Too close to Button 2 to tap'). The place is measured off the section's phone grid as render.js draws it: two
// gutter tracks of 6vw less the column gap, 8 columns sharing the rest, rows at their least 24px (editor.js PHONE_ROW)
// with the row gap between. A Button whose own height is less than its place's counts its own. Pure: no DOM is read.
export const TAP_MIN = 44, TAP_GAP = 8;
const ROW = 24, COLS = 8;
// A button's own height: its size's top and bottom padding (button-tiers.js PADS, in em) at 16px type plus one 1.2 line;
// the style picks the size as render.js's BUTTON_SIZE does. An estimate, not a measurement.
const OWN_H = { primary: 67, secondary: 83, tertiary: 51 };

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !b.lightbox && !!String(b.href || '').trim());

// The block's phone place in px, { x, y, w, h }, from the section's top left; null when it has none.
function place(b, s, width) {
  const a = b.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(s.gap) || 0, rg = Number(s.rowGap ?? s.gap) || 0;
  const gutter = Math.max(0, width * 0.06 - g), col = Math.max(0, (width - 2 * gutter - (COLS + 1) * g) / COLS);
  const track = (t) => (t === 1 || t === COLS + 2 ? gutter : col);
  const left = (line) => { let x = 0; for (let t = 1; t < line; t++) x += track(t) + g; return x; };
  const x = left(a[1]), y = (a[0] - 1) * (ROW + rg);
  const w = Math.max(0, left(a[3]) - g - x), h = Math.max(0, (a[2] - a[0]) * ROW + (a[2] - a[0] - 1) * rg);
  return { x, y, w, h: b.type === 'button' ? Math.min(h, OWN_H[b.buttonStyle || 'primary'] || h) : h };
}

// The tap size of a block on a phone this wide: { w, h } in px, or null when it has no phone place.
export function tapSize(block, section, width = 375) {
  const p = place(block, section, width);
  return p && { w: p.w, h: p.h };
}

// The section's tap rows: a Map from block to its whats. Hidden blocks are skipped; a pair too close is named on the later.
export function tapIssues(section, width = 375) {
  const out = new Map();
  const add = (b, what) => out.set(b, [...(out.get(b) || []), what]);
  const shown = (section.blocks || []).filter((b) => tappable(b) && !b.layout?.mobile?.hidden && b.layout?.mobile?.area)
    .map((b) => ({ b, p: place(b, section, width) }))
    .sort((m, n) => m.b.layout.mobile.area[0] - n.b.layout.mobile.area[0] || m.b.layout.mobile.area[1] - n.b.layout.mobile.area[1]);
  shown.forEach(({ b, p }, k) => {
    if (p.w < TAP_MIN || p.h < TAP_MIN) add(b, `Too small to tap on phones (${Math.round(p.w)} x ${Math.round(p.h)} px)`);
    const near = shown.slice(0, k).find(({ p: q }) => {
      const dx = Math.max(0, q.x - (p.x + p.w), p.x - (q.x + q.w)), dy = Math.max(0, q.y - (p.y + p.h), p.y - (q.y + q.h));
      return Math.hypot(dx, dy) < TAP_GAP;
    });
    if (near) add(b, `Too close to ${nameOf(section, near.b)} to tap`);
  });
  return out;
}
