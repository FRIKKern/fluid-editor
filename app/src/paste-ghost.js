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
// Each step reads the blocks' joined areas from a Set made once (areaKeys), so a clip of c blocks on b blocks takes
// b + 50 * c reads, not up to 50 * c * b joins. Where reading an area could run the page's own code (a getter, an object
// with valueOf, a hole, a patched join) the steps read the blocks as before, so every such read happens as often as it did.
export function pasteAreas(clip, blocks, cell = null, { rows = 1, lastLine, place = false } = {}) {
  let keys;
  const taken = (a) => {
    if (keys === undefined) keys = quiet(own, lastLine) ? areaKeys(blocks) : null;
    return keys ? keys.has(a.join()) : blocks.some((b) => b.layout.desktop.area.join() === a.join());
  };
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

// Read without running any of the page's own code: an own data property (never a getter), else null.
const ARRAY = Array.prototype, JOIN = ARRAY.join, SOME = ARRAY.some, hasOwn = Object.prototype.hasOwnProperty;
const dataOf = (o, k) => {
  const d = o !== null && typeof o === 'object' ? Object.getOwnPropertyDescriptor(o, k) : undefined;
  return d && 'value' in d ? d : null;
};
const primitive = (v) => v === null || (typeof v !== 'object' && typeof v !== 'function' && typeof v !== 'symbol');
// A plain array whose own join runs no code: every place an own data property holding a primitive (no Symbol, which
// join throws on), no hole, no own join and Array.prototype.join as this module found it.
const plainArray = (a) => {
  if (!Array.isArray(a) || Object.getPrototypeOf(a) !== ARRAY || hasOwn.call(a, 'join') || ARRAY.join !== JOIN) return false;
  for (let i = 0; i < a.length; i++) { const d = dataOf(a, i); if (!d || !primitive(d.value)) return false; }
  return true;
};
// Nothing between two steps runs the page's code: lastLine a primitive, the clip's areas a plain list (Array.prototype.some
// as found) and each a plain array of at least four places, so the blocks cannot change from one step to the next.
const quiet = (own, lastLine) => {
  if (!primitive(lastLine) || !Array.isArray(own) || Object.getPrototypeOf(own) !== ARRAY || hasOwn.call(own, 'some') || ARRAY.some !== SOME) return false;
  for (let i = 0; i < own.length; i++) { const a = dataOf(own, i)?.value; if (!plainArray(a) || a.length < 4) return false; }
  return true;
};
// The blocks' desktop areas joined, each once, as a Set; null when blocks.some or any read on the way could run code.
function areaKeys(blocks) {
  if (!Array.isArray(blocks) || Object.getPrototypeOf(blocks) !== ARRAY || hasOwn.call(blocks, 'some') || ARRAY.some !== SOME) return null;
  const keys = new Set();
  for (let i = 0; i < blocks.length; i++) {
    const area = dataOf(dataOf(dataOf(dataOf(blocks, i)?.value, 'layout')?.value, 'desktop')?.value, 'area')?.value;
    if (!plainArray(area)) return null;
    keys.add(JOIN.call(area));
  }
  return keys;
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
