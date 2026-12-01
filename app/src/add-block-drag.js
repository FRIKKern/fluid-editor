// An Add Block tile pressed and dragged out of the menu onto a section (ours, not read on the oracle): a ghost of the tile
// follows the pointer, the section under it shows its grid and a ring on the cell the new block's top left will take, and
// letting go adds the block there, kept inside the section's columns and rows (placeArea), as one undo step, selected.
// The menu is hidden while the tile is out. Let go off the canvas, or Escape, and nothing is added; the menu comes back. A press that does not move stays the menu's own click.
// Desktop view only, as a double-click's add is (dblclick-add.js).
import { LAST_LINE } from './render.js';
import { dropCell, placeArea } from './picture-drop.js';

const MOVE_FROM = 4; // px the pointer goes before a press becomes a drag

// The section and cell under a point of the outer page, else null. frame: the canvas iframe; grid(sid) its measure() or null.
export function cellAt(frame, grid, x, y) {
  const fr = frame.getBoundingClientRect(), fx = x - fr.left - frame.clientLeft, fy = y - fr.top - frame.clientTop;
  if (fx < 0 || fy < 0 || fx > frame.clientWidth || fy > frame.clientHeight || frame.ownerDocument.elementFromPoint(x, y) !== frame) return null;
  const sid = frame.contentDocument?.elementFromPoint(fx, fy)?.closest?.('section.page-section[data-section-id]')?.dataset.sectionId;
  const m = sid && grid(sid);
  if (!m) return null;
  const { left, right, top, bottom } = m.r;
  if (fx < left || fx > right || fy < top || fy > bottom) return null;
  return { sid, cell: dropCell(m, fx, fy) };
}

// ed: { on() a drag may start (desktop, not Preview), frame, grid(sid) the section's measure() or null,
// rows(sid) its desktop rows, size(type) the new block's [columns, rows], show(sid) its grid drawn, ring(sid, area) the
// ring drawn at that area (null clears it), hide(sid) grid and ring gone, add(type, sid, cell) the block added at the cell }.
export function bindAddBlockDrag(menu, ed) {
  let d = null; // { tile, type, x0, y0, ghost, at }
  const clear = () => {
    if (!d) return;
    if (d.at) ed.hide(d.at.sid);
    d.ghost?.remove();
    menu.style.visibility = '';
    try { d.tile.releasePointerCapture(d.id); } catch { /* already let go */ }
    removeEventListener('keydown', onKey, true);
    d = null;
  };
  // The click that follows a drag's let go is not a press on the tile.
  const eatClick = () => {
    const eat = (e) => { e.stopPropagation(); e.preventDefault(); };
    addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', eat, true), 0);
  };
  // Escape drops the drag; the press stays held until let go, and adds nothing then.
  const onKey = (e) => {
    if (e.key !== 'Escape' || !d?.ghost || d.off) return;
    d.off = true;
    if (d.at) ed.hide(d.at.sid);
    d.at = null;
    d.ghost.hidden = true;
  };
  const landing = (type, spot) => {
    const [w, h] = ed.size(type);
    return placeArea(spot.cell, [1, 2, 1 + h, 2 + w], LAST_LINE.desktop, ed.rows(spot.sid));
  };
  menu.addEventListener('pointerdown', (e) => {
    const tile = e.button === 0 && e.target.closest('button[data-add]');
    if (!tile || !ed.on()) return;
    d = { tile, type: tile.dataset.add, id: e.pointerId, x0: e.clientX, y0: e.clientY, ghost: null, at: null };
    tile.setPointerCapture(e.pointerId);
    addEventListener('keydown', onKey, true);
  });
  menu.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id || d.off) return;
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < MOVE_FROM) return;
      const r = d.tile.getBoundingClientRect();
      d.ghost = d.tile.cloneNode(true);
      d.ghost.removeAttribute('data-add');
      d.ghost.setAttribute('aria-hidden', 'true');
      Object.assign(d.ghost.style, { position: 'fixed', zIndex: '2147483647', pointerEvents: 'none', opacity: '0.85', margin: '0', width: `${r.width}px`, height: `${r.height}px`, boxShadow: '0 4px 14px rgba(0,0,0,.25)' });
      d.dx = d.x0 - r.left; d.dy = d.y0 - r.top;
      document.body.append(d.ghost);
      menu.style.visibility = 'hidden'; // out of the way of the canvas, the tile still holding the pointer
    }
    d.ghost.style.left = `${e.clientX - d.dx}px`;
    d.ghost.style.top = `${e.clientY - d.dy}px`;
    const spot = cellAt(ed.frame, ed.grid, e.clientX, e.clientY);
    if (d.at && d.at.sid !== spot?.sid) ed.hide(d.at.sid);
    if (spot && d.at?.sid !== spot.sid) ed.show(spot.sid);
    if (spot) ed.ring(spot.sid, landing(d.type, spot));
    d.at = spot;
  });
  const end = (e, drop) => {
    if (!d || e.pointerId !== d.id) return;
    const { ghost, type } = d, spot = drop && ghost && !d.off ? cellAt(ed.frame, ed.grid, e.clientX, e.clientY) : null;
    if (ghost) eatClick();
    clear();
    if (spot) ed.add(type, spot.sid, spot.cell);
  };
  menu.addEventListener('pointerup', (e) => end(e, true));
  menu.addEventListener('pointercancel', (e) => end(e, false));
  menu.addEventListener('lostpointercapture', (e) => end(e, false));
}
