// Pointing at a Layers row (ours, not read on the oracle): the pointer over a row, or the keyboard focus on one, draws
// that block's hover ring and name pill on the canvas, as pointing at the block does, and scrolls the frame just enough
// when the block is out of view. A stack child's row rings the child. The row of a block hidden in this view shows a
// dashed ghost box (.fe-layer-ghost) on the block's area instead, so it is clear where Display Block brings it back.
// Leaving the panel, closing it, or holding a row in a drag clears both. Nothing is stored and no undo step is made.
//
// ed: { setHover(bid|null), at(sid, bid) -> { fe, area, hidden, el } | null, measure(fe), view() -> the frame's window }

const MARGIN = 24; // room kept between the block and the frame's edge after a scroll

export function bindLayersPoint(panel, ed) {
  let ghost = null, held = false, on = null; // on: the row whose block is pointed at
  const clear = () => {
    on = null;
    ghost?.remove(); ghost = null;
    ed.setHover(null);
  };
  // The frame scrolls by the least that brings the box into view, its top first when it is taller than the view.
  const reveal = (top, bottom) => {
    const w = ed.view(), h = w?.innerHeight;
    if (!h) return;
    if (top < 0) w.scrollBy({ top: top - MARGIN, behavior: 'instant' });
    else if (bottom > h) w.scrollBy({ top: Math.min(bottom - h + MARGIN, top - MARGIN), behavior: 'instant' });
  };
  // The area's top and bottom in the frame, from the section's grid (the ghost has no box of its own before it paints).
  const areaBox = (fe, a) => {
    const m = ed.measure(fe), row = (k) => m.rows.slice(0, k).reduce((s, v) => s + v + m.rg, 0);
    return [m.r.top + row(a[0] - 1), m.r.top + row(a[2] - 1) - m.rg];
  };
  const point = (li) => {
    if (held || !li || panel.hidden) { if (!li || panel.hidden) clear(); return; }
    if (li === on) return;
    clear();
    on = li;
    const p = ed.at(panel.dataset.sid, li.dataset.layer);
    if (!p) return;
    if (!p.hidden) {
      ed.setHover(li.dataset.layer);
      const q = p.el?.getBoundingClientRect();
      if (q) reveal(q.top, q.bottom);
      return;
    }
    if (!p.area) return; // a hidden child has no area of its own in the section
    ghost = p.fe.ownerDocument.createElement('div');
    ghost.className = 'fe-layer-ghost';
    ghost.dataset.for = li.dataset.layer;
    ghost.style.gridArea = p.area.join(' / ');
    p.fe.append(ghost);
    reveal(...areaBox(p.fe, p.area));
  };
  const rowOf = (t) => t?.closest?.('li[data-layer]') || null;
  panel.addEventListener('pointerover', (e) => { if (!(e.buttons & 1)) held = false; point(rowOf(e.target)); });
  panel.addEventListener('pointerleave', () => { if (!panel.contains(document.activeElement)) clear(); else point(rowOf(document.activeElement)); });
  panel.addEventListener('focusin', (e) => point(rowOf(e.target)));
  panel.addEventListener('focusout', (e) => { if (!panel.contains(e.relatedTarget)) clear(); });
  // A row held for a drag: no ring until it is let go.
  panel.addEventListener('pointerdown', (e) => { if (e.button === 0 && rowOf(e.target)) { held = true; clear(); } });
  const letGo = () => { held = false; };
  document.addEventListener('pointerup', letGo, true);
  document.addEventListener('pointercancel', letGo, true);
  // Closed (Escape, a pick elsewhere, its section gone): nothing is left on the canvas.
  new MutationObserver(() => { if (panel.hidden && (on || ghost)) clear(); }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  return { clear };
}
