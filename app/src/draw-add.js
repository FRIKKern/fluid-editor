// Cmd+drag (Ctrl off a Mac) from an empty spot of a section's grid draws a box snapped to its cells, its size shown ('8 × 4');
// the let go opens Add Block at the box, and the block picked fills those columns and rows, in one undo step. Escape while
// drawing, or a press away from the open Add Block, adds nothing. Each view on its own grid. Ours, not read on the oracle.
import { dropCell } from './picture-drop.js';

// The area [row, col, row end, col end] of the cells from one point to another, from a measure() of the section's grid,
// kept off the two side margins.
export function cellsBox(m, from, to) {
  const [ra, ca] = dropCell(m, from[0], from[1]), [rb, cb] = dropCell(m, to[0], to[1]);
  const last = m.colStart.length - 1, col = (c) => Math.max(2, Math.min(last, c));
  const c0 = col(Math.min(ca, cb)), c1 = col(Math.max(ca, cb));
  return [Math.min(ra, rb), c0, Math.max(ra, rb) + 1, c1 + 1];
}
export const boxSize = (a) => `${a[3] - a[1]} × ${a[2] - a[0]}`;

// A Cmd press on an empty spot starts the box. ed: { doc the frame's document, docs where Escape is heard, fe the section's
// grid, grid() its measure now, show() its grid lines, hide() them gone, open(area, x, y) Add Block at the let go }.
export function startDrawAdd(e, ed) {
  e.preventDefault(); // no text selection while drawing
  const from = [e.clientX, e.clientY];
  let box = null, area = null;
  const draw = (ev) => {
    if (!box && Math.hypot(ev.clientX - from[0], ev.clientY - from[1]) < 4) return;
    if (!box) {
      ed.show();
      box = ed.doc.createElement('div');
      box.className = 'fe-draw-box';
      box.append(ed.doc.createElement('span'));
      ed.fe.append(box);
    }
    area = cellsBox(ed.grid(), from, [ev.clientX, ev.clientY]);
    box.style.gridArea = area.join(' / ');
    box.firstChild.textContent = boxSize(area);
  };
  const end = (ev, add) => {
    ed.doc.removeEventListener('pointermove', draw);
    ed.doc.removeEventListener('pointerup', up);
    ed.doc.removeEventListener('pointercancel', cancel);
    for (const d of ed.docs) d.removeEventListener('keydown', key, true);
    if (box) { box.remove(); ed.hide(); }
    if (add && area) ed.open(area, ev.clientX, ev.clientY);
  };
  const up = (ev) => { draw(ev); end(ev, true); };
  const cancel = (ev) => end(ev, false);
  const key = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); area = null; end(ev, false); };
  ed.doc.addEventListener('pointermove', draw);
  ed.doc.addEventListener('pointerup', up);
  ed.doc.addEventListener('pointercancel', cancel);
  for (const d of ed.docs) d.addEventListener('keydown', key, true);
}
