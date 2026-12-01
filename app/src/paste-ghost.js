// Where a copy will land (ours, not read on the oracle): pointing at or focusing the block toolbar's Duplicate, the group
// toolbar's Duplicate, or the Paste, Duplicate and Paste here rows of the block and section menus draws a dashed box
// (.fe-paste-ghost) on the section's grid at each area the press would take. The press uses the same rules (dupArea,
// pasteAreas), so its blocks land on the boxes. The boxes go when the pointer or focus leaves, the menu closes, or on the
// press. Editor marks only: nothing is stored and no undo step is made.
import { cellShift } from './section-menu.js';

// Duplicate's desktop area: one row down and one column right, the right edge stopping the column.
export function dupArea(area, lastLine) {
  const w = area[3] - area[1], c0 = Math.min(area[1] + 1, lastLine - w);
  return [area[0] + 1, c0, area[2] + 1, c0 + w];
}

// Paste's desktop areas for the clip's blocks in a section holding blocks. cell: Paste here, the group's top left at the
// cell, kept inside the section's rows; place: Paste in Place, the clip's own areas. Else a group moves together, one row
// and one column a step, while any of its areas is taken, so its blocks keep their places relative to each other.
export function pasteAreas(clip, blocks, cell = null, { rows = 1, lastLine, place = false } = {}) {
  const taken = (a) => blocks.some((b) => b.layout.desktop.area.join() === a.join());
  const at = (a, dr, dc) => [a[0] + dr, a[1] + dc, a[2] + dr, a[3] + dc];
  const own = clip.map((src) => src.layout.desktop.area);
  const right = Math.max(...own.map((a) => a[3]));
  let [dr, dc] = cell ? cellShift(clip, cell, rows) : [0, 0];
  for (let k = 0; !cell && !place && k < 50 && own.some((a) => taken(at(a, dr, dc))); k++) {
    dr++;
    dc = Math.min(dc + 1, lastLine - right);
  }
  return own.map((a) => at(a, dr, dc));
}

// bars: the toolbar and the menus. areasFor(el): for a control the pointer or focus is on, { fe: the section's grid,
// areas } or null. A pressed control shows no box again until the pointer or focus has been on another one, so the
// redrawn bar under a still pointer does not draw the next copy's box at once.
export function bindPasteGhost(bars, areasFor) {
  let boxes = [], on = null, quiet = null;
  const clear = () => { boxes.forEach((g) => g.remove()); boxes = []; on = null; };
  const keyOf = (el) => (el ? el.dataset.tb || el.dataset.cm || '' : '');
  const point = (el) => {
    if (el === on) return;
    clear();
    if (!el || el.disabled || el.classList.contains('is-off')) return;
    if (quiet && keyOf(el) === quiet) return;
    quiet = null;
    const p = areasFor(el);
    if (!p?.fe || !p.areas?.length) return;
    on = el;
    boxes = p.areas.map((a) => {
      const g = p.fe.ownerDocument.createElement('div');
      g.className = 'fe-paste-ghost';
      g.style.gridArea = a.join(' / ');
      p.fe.append(g);
      return g;
    });
  };
  const control = (t) => t?.closest?.('button[data-tb], button[data-cm]') || null;
  for (const bar of bars) {
    bar.addEventListener('pointerover', (e) => point(control(e.target)));
    bar.addEventListener('pointerout', (e) => { if (!bar.contains(e.relatedTarget)) { quiet = null; clear(); } else if (!control(e.relatedTarget)) clear(); });
    bar.addEventListener('focusin', (e) => point(control(e.target)));
    bar.addEventListener('focusout', (e) => { if (!bar.contains(e.relatedTarget)) clear(); });
    bar.addEventListener('click', (e) => { const c = control(e.target); if (c) quiet = keyOf(c); clear(); }, true);
    // Closed or redrawn (Escape, a pick elsewhere, a new selection): nothing is left on the canvas.
    new MutationObserver(() => { if (bar.hidden) quiet = null; if (on && (bar.hidden || !on.isConnected)) clear(); }).observe(bar, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true });
  }
  return { clear };
}
