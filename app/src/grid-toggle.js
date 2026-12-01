// Show Grid (ours, not read on the oracle): Cmd+' (Ctrl+' off a Mac) turns a mode on where every section on the canvas
// draws its column and row grid at rest, the same lines a drag shows, so blocks can be lined up by eye. The same key
// turns it off. The grid follows row changes, added and removed sections, the Desktop/Mobile switch and the canvas's
// width; a held block's section shows the gesture's grid and gets the resting one back on release. Off in Preview, never
// on the published page (the lines are editor layers, not the model). Kept for the session.
import { covers, numberMarks } from './grid-numbers.js';

const KEY = 'fe-show-grid';
let on = (() => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } })();

export const gridShown = () => on;
export const isGridKey = (e) => (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && !e.repeat && e.code === 'Quote';

// ids(): the sections on the canvas; fe(sid): its grid element, or null; rows(sid): its rows in this view;
// paint(sid, rows): the editor's one grid painter (showGrid); preview(): the canvas is previewed; held(): the section
// with a block held, which keeps the gesture's grid.
export function bindShowGrid({ ids, fe, rows, paint, preview, held }) {
  const redraw = (sids = ids()) => {
    const busy = held(), off = !on || preview();
    for (const sid of sids) {
      const el = fe(sid);
      if (!el || sid === busy) continue;
      if (!off) { paint(sid, rows(sid)); continue; }
      if (el.dataset.gridIsVisible !== 'true' && !el.querySelector(':scope > .fe-grid-row')) continue;
      el.dataset.gridIsVisible = 'false';
      for (const row of el.querySelectorAll(':scope > .fe-grid-row, :scope > .fe-grid-num')) row.remove();
    }
  };
  const toggle = () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    redraw();
    return on;
  };
  // A wider or narrower canvas changes the column width the lines are drawn with.
  let queued = false;
  const watch = (win) => win.addEventListener('resize', () => {
    if (!on || queued) return;
    queued = true;
    win.requestAnimationFrame(() => { queued = false; redraw(); });
  });
  return { redraw, toggle, watch };
}

// The column and row numbers (grid-numbers.js), drawn by the editor's grid painter while Show Grid is on.
export function paintNumbers(fe, m, rows, held) {
  for (const el of fe.querySelectorAll(':scope > .fe-grid-num')) el.remove();
  const frag = fe.ownerDocument.createDocumentFragment();
  for (const k of numberMarks(m, rows, held)) {
    const el = fe.ownerDocument.createElement('div');
    el.className = `fe-grid-num is-${k.axis}${k.bold ? ' is-held' : ''}`;
    el.dataset.axis = k.axis;
    el.dataset.n = String(k.n);
    el.style.gridArea = k.area;
    el.textContent = String(k.n);
    frag.append(el);
  }
  fe.prepend(frag);
}
// A held block that moves or changes size: its columns and rows go bold.
export function boldNumbers(fe, held) {
  for (const el of fe.querySelectorAll(':scope > .fe-grid-num')) el.classList.toggle('is-held', covers(held, el.dataset.axis, Number(el.dataset.n)));
}
