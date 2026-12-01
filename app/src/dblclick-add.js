// A double-click on an empty spot of a section's grid opens Add Block there, and the block picked from it lands with its
// top left at that cell, kept inside the section's columns and rows, as a dropped picture does (picture-drop.js). Ours,
// not read on the oracle. On the phone the new block keeps Add Block's own place.
import { LAST_LINE } from './render.js';
import { dropCell, placeArea } from './picture-drop.js';

// The section and cell under a double-click that hit no block, else null. grid(sid): the section's measure() or null.
export function emptySpot(e, grid) {
  if (e.target.closest?.('.fe-block')) return null;
  const sid = e.target.closest?.('section.page-section[data-section-id]')?.dataset.sectionId;
  const m = sid && grid(sid);
  if (!m) return null;
  const { left, right, top, bottom } = m.r;
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) return null;
  return { sid, cell: dropCell(m, e.clientX, e.clientY) };
}

// The new block's desktop area moved to the cell, the section's rows grown to hold it.
export function placeAtCell(b, s, cell) {
  b.layout.desktop.area = placeArea(cell, b.layout.desktop.area, LAST_LINE.desktop, s.rows.desktop);
  s.rows.desktop = Math.max(s.rows.desktop, ...s.blocks.map((o) => o.layout.desktop.area[2] - 1));
}
