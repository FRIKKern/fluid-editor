// Check Page's tap rows (ours, not read on the oracle): a Button, a Social Links icon row or a linked Image whose phone
// place is under 44 by 44 px at the phone width gets 'Too small to tap on phones (36 x 28 px)'; two of them closer than
// 8 px get 'Too close to Button 2 to tap'. The place is the Mobile view's grid (render.js sectionGridCss): a 6vw gutter,
// 8 columns and the section's column gap across, rows of 24 px and the row gap down. Pure: no DOM is read.
export const TAP_MIN = 44;
export const TAP_GAP = 8;
const ROW = 24;
// A button's own height, about: its padding (button-tiers.js PADS, 1, 1.5 and 2 em a side) round a 16 px line.
const BUTTON_H = { tertiary: 51, primary: 67, secondary: 83 };

export const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
// A block as a person names it: its own name, else its type and its number among that type in the section ('Image 2').
export const nameOf = (s, b) => b.name || `${kind(b)} ${s.blocks.filter((o) => o.type === b.type).indexOf(b) + 1}`;

const tappable = (b) => b.type === 'button' || b.type === 'social' || (b.type === 'image' && !!String(b.href || '').trim());

// Where a grid line starts, in px from the section's left (or top): the tracks before it and a gap after each.
const lineAt = (line, track, gap) => { let x = 0; for (let k = 1; k < line; k++) x += track(k) + gap; return x; };

// The block's phone place at that width: { x, y, w, h } in px, or null when it has none.
export function tapBox(block, section, width = 375) {
  const a = block.layout?.mobile?.area;
  if (!a) return null;
  const g = Number(section.gap ?? 11), rg = Number(section.rowGap ?? section.gap ?? 11);
  const gutter = Math.max(0, width * 0.06 - g), col = (width - 2 * gutter - 9 * g) / 8;
  const colTrack = (k) => (k === 1 || k === 10 ? gutter : col), rowTrack = () => ROW;
  const x = lineAt(a[1], colTrack, g), y = lineAt(a[0], rowTrack, rg);
  return { x, y, w: lineAt(a[3], colTrack, g) - g - x, h: lineAt(a[2], rowTrack, rg) - rg - y };
}

// The size a finger gets: the place's width and height; a Button's own height when that is smaller.
export function tapSize(block, section, width = 375) {
  const box = tapBox(block, section, width);
  if (!box) return null;
  const own = block.type === 'button' ? BUTTON_H[block.buttonStyle || 'primary'] || BUTTON_H.primary : Infinity;
  return { w: box.w, h: Math.min(box.h, own) };
}

// The section's tap rows: [block, what] pairs, top to bottom. A block hidden on phones is skipped.
export function tapIssues(section, width = 375) {
  const out = [], seen = [];
  const blocks = (section.blocks || []).filter((b) => tappable(b) && b.layout?.mobile?.area && !b.layout.mobile.hidden).sort((p, q) => {
    const a = p.layout.mobile.area, b = q.layout.mobile.area;
    return a[0] - b[0] || a[1] - b[1];
  });
  for (const b of blocks) {
    const { w, h } = tapSize(b, section, width), box = tapBox(b, section, width);
    if (w < TAP_MIN || h < TAP_MIN) out.push([b, `Too small to tap on phones (${Math.round(w)} x ${Math.round(h)} px)`]);
    const near = seen.find(([, o]) => {
      const dx = Math.max(o.x - (box.x + box.w), box.x - (o.x + o.w)), dy = Math.max(o.y - (box.y + box.h), box.y - (o.y + o.h));
      return (dx >= 0 || dy >= 0) && Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) < TAP_GAP; // apart by less than a fingertip; an overlap has its own row
    });
    if (near) out.push([b, `Too close to ${nameOf(section, near[0])} to tap`]);
    seen.push([b, box]);
  }
  return out;
}
