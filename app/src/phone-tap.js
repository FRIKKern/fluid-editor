// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the phone width ('Too small to tap on phones (36 x 28 px)'), and two of them closer
// than 8 px on phones ('Too close to Button 2 to tap'). The place is measured on the grid the Mobile view draws
// (render.js sectionGridCss): two gutter tracks of 6vw less the gap, eight columns sharing the rest, rows of 24 px.
// A Button counts its own height when that is smaller than its place. A block hidden on phones is skipped. Pure.
export const TAP_MIN = 44, TAP_GAP = 8;
const PHONE_ROW = 24; // a phone row's least height, as render.js draws the grid
// A button's own height on a phone: its padding top and bottom (button-tiers.js PADS, at 16 px) and one line of text.
const BUTTON_HEIGHT = { primary: 2 * 24 + 19.2, secondary: 2 * 32 + 19.2, tertiary: 2 * 16 + 19.2 };

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;
// nameOf for many blocks of one section: each block's number among its type is read in one pass over s.blocks, the first
// time a block without a name is asked about, not a filter of the whole section per row. A block it did not number (one not
// in s.blocks, or a type that is NaN, which === never matches) is asked as nameOf does.
export function namerOf(s) {
  let nth = null;
  return (b) => {
    if (b.name) return b.name;
    const head = kind(b);
    if (!nth) {
      nth = new Map();
      const count = new Map();
      s.blocks.forEach((o) => {
        const t = o.type;
        if (t !== t) return;
        const n = (count.get(t) || 0) + 1;
        count.set(t, n);
        if (!nth.has(o)) nth.set(o, n);
      });
    }
    return nth.has(b) ? `${head} ${nth.get(b)}` : nameOf(s, b);
  };
}
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

// The block's phone place on its section's grid at that width: { x, y, w, h } in px, or null when it has none.
function placeOf(block, section, width) {
  const a = block.layout?.mobile?.area;
  if (!a) return null;
  const g = num(section.gap), rg = num(section.rowGap ?? section.gap);
  const gutter = Math.max(0, width * 0.06 - g), cell = Math.max(0, (width - 2 * gutter - 9 * g) / 8);
  const track = (n) => (n === 1 || n === 10 ? gutter : cell); // grid tracks 1 to 10: gutter, eight columns, gutter
  const xAt = (line) => { let x = 0; for (let n = 1; n < line; n++) x += track(n) + g; return x; };
  const [r0, c0, r1, c1] = a;
  const x = xAt(c0), w = Math.max(0, xAt(c1) - g - x);
  const y = (r0 - 1) * (PHONE_ROW + rg), h = Math.max(0, (r1 - r0) * (PHONE_ROW + rg) - rg);
  return { x, y, w, h };
}

// The size a person's finger gets on a phone: { w, h } in px, or null for a block that is not shown there.
export function tapSize(block, section, width = 375) {
  if (block.layout?.mobile?.hidden) return null;
  const p = placeOf(block, section, width);
  if (!p) return null;
  const h = block.type === 'button' ? Math.min(p.h, BUTTON_HEIGHT[block.buttonStyle || 'primary'] ?? p.h) : p.h;
  return { w: p.w, h };
}

// The section's tap problems: a Map from block id to its rows' words, in the section's phone order.
export function tapIssues(section, width = 375) {
  const out = new Map();
  const add = (b, what) => { if (!out.has(b.id)) out.set(b.id, []); out.get(b.id).push(what); };
  const shown = (section.blocks || []).filter((b) => tappable(b) && !b.layout?.mobile?.hidden && b.layout?.mobile?.area)
    .map((b) => ({ b, p: placeOf(b, section, width), size: tapSize(b, section, width) }))
    .sort((m, n) => m.p.y - n.p.y || m.p.x - n.p.x);
  // The blocks before each one are read in place (a slice of them per block copied the list again each time), and the
  // one it is too close to is named by namerOf: many blocks on one phone place each find the first at once.
  const named = namerOf(section);
  shown.forEach(({ b, p, size }, k) => {
    if (size.w < TAP_MIN || size.h < TAP_MIN) add(b, `Too small to tap on phones (${Math.round(size.w)} x ${Math.round(size.h)} px)`);
    let near;
    for (let j = 0; j < k; j++) {
      const o = shown[j];
      const dx = Math.max(0, o.p.x - (p.x + p.w), p.x - (o.p.x + o.p.w)), dy = Math.max(0, o.p.y - (p.y + p.h), p.y - (o.p.y + o.p.h));
      if (Math.hypot(dx, dy) < TAP_GAP) { near = o; break; }
    }
    if (near) add(b, `Too close to ${named(near.b)} to tap`);
  });
  return out;
}
