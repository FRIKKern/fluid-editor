// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place gives it under 44 by 44 px ('Too small to tap on phones (36 x 28 px)'), and two of them under 8 px apart on phones
// ('Too close to Button 2 to tap'). The place is measured as the Mobile view draws it (render.js sectionGridCss): 8
// columns between two gutters of 6vw less the column gap, rows of 24 px, the section's column and row gaps between them.
// A Button is no taller than its own height inside that place. A block hidden on phones is skipped. Pure: no DOM is read.
export const TAP_MIN = 44, TAP_GAP = 8;
export const PHONE_ROW = 24; // the Mobile view's row height (render.js: minmax(24px, auto))
const BUTTON_H = 60; // a Button's own height: 20.8 px above and below its words (site.css), at its default size
const COLS = 8;

export const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;

const num = (v, or) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : or);
const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && (!!String(b.href || '').trim() || !!b.lightbox));

// The block's phone box in px at that width: { x, y, w, h, ah: the area's own height }, or null when it has no shown phone place.
function box(b, s, width) {
  const m = b.layout?.mobile;
  if (!m || m.hidden || !m.area) return null;
  const g = num(s.gap, 11), rg = num(s.rowGap ?? s.gap, g);
  const gutter = Math.max(0, width * 0.06 - g), cell = (width - 2 * gutter - (COLS + 1) * g) / COLS;
  const left = (line) => (line <= 1 ? 0 : gutter + g + (Math.min(line, COLS + 2) - 2) * (cell + g));
  const right = (line) => (line >= COLS + 3 ? width : left(line) - g);
  const top = (line) => (Math.max(line, 1) - 1) * (PHONE_ROW + rg);
  const [r0, c0, r1, c1] = m.area;
  const x = left(c0), y = top(r0), w = Math.max(0, right(c1) - x);
  const ah = Math.max(0, top(r1) - rg - y);
  return { x, y, w, ah, h: b.type === 'button' ? Math.min(ah, BUTTON_H) : ah };
}

export function tapSize(block, section, width = 375) {
  const r = box(block, section, width);
  return r && { w: r.w, h: r.h };
}

// The rows of one section: [{ block, what }], in the order its blocks are listed.
export function tapIssues(section, width = 375) {
  const out = [], seen = [];
  for (const b of (section.blocks || []).filter(tappable)) {
    const r = box(b, section, width);
    if (!r) continue;
    if (r.w < TAP_MIN || r.h < TAP_MIN) out.push({ block: b, what: `Too small to tap on phones (${Math.round(r.w)} x ${Math.round(r.h)} px)` });
    const near = seen.find(([, o]) => {
      const dx = Math.max(o.x - (r.x + r.w), r.x - (o.x + o.w)), dy = Math.max(o.y - (r.y + r.ah), r.y - (o.y + o.ah));
      return (dx >= 0 || dy >= 0) && dx < TAP_GAP && dy < TAP_GAP; // apart, but under 8 px; an overlap is its own row
    });
    if (near) out.push({ block: b, what: `Too close to ${nameOf(section, near[0])} to tap` });
    seen.push([b, r]);
  }
  return out;
}
