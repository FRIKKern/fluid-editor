// A block of cells in Chart's data grid (ours, not read on the oracle). Shift+Arrow from a cell grows the block, a
// Shift-press on another cell takes everything between, Cmd+A (Ctrl+A) in a cell whose text is all selected takes the
// whole grid. Cmd+C copies the block as tab-separated lines (the grid's paste reads them back, chart-grid.js), Cmd+X
// copies and empties it, Delete or Backspace empties it: one undo step each. A plain arrow, a press or typing drops it.

// [row, column] corners in any order give the same block, top left to bottom right.
export const rangeOf = ([r0, c0], [r1, c1]) => ({ top: Math.min(r0, r1), left: Math.min(c0, c1), bottom: Math.max(r0, r1), right: Math.max(c0, c1) });
const inside = (g, r, c) => r >= g.top && r <= g.bottom && c >= g.left && c <= g.right;

// The block as a spreadsheet copies it: a line per row, a tab between cells.
export const rangeTsv = (data, g) => data.slice(g.top, g.bottom + 1).map((row) => Array.from({ length: g.right - g.left + 1 }, (_, k) => row[g.left + k] ?? '').join('\t')).join('\n');

// Every cell in the block emptied (an empty value reads 0, as a typed empty one does). The corner above the labels is no
// cell, so it stays. Nothing to empty gives the data back as it was.
export function clearRange(data, g) {
  let changed = false;
  const out = data.map((row, r) => row.map((v, c) => {
    if ((r || c) && inside(g, r, c) && v !== '') { changed = true; return ''; }
    return v;
  }));
  return changed ? out : data;
}

// read() gives the open Chart's data or null; write(data) stores it as one step and redraws the dialog.
export function bindChartGridRange(dialogEl, read, write) {
  // anchor is the cell the block acts from (it keeps the focus); from and to are the block's corners.
  let anchor = null, from = null, to = null;
  const key = ([r, c]) => `${r},${c}`;
  const live = () => {
    let el = document.querySelector('.dl-range-live');
    if (!el) {
      el = document.body.appendChild(Object.assign(document.createElement('span'), { className: 'dl-range-live' }));
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    }
    return el;
  };
  const paint = () => {
    for (const el of dialogEl.querySelectorAll('.dl-cell.is-range')) el.classList.remove('is-range');
    for (const el of dialogEl.querySelectorAll('.dl-range')) el.remove();
    if (!anchor) return;
    const g = rangeOf(from, to), els = [...dialogEl.querySelectorAll('[data-dl-cell]')].filter((el) => inside(g, ...el.dataset.dlCell.split(',').map(Number)));
    const grid = els[0]?.closest('.dl-grid');
    if (!grid) return;
    for (const el of els) el.classList.add('is-range');
    const x0 = Math.min(...els.map((el) => el.offsetLeft)), y0 = Math.min(...els.map((el) => el.offsetTop));
    const x1 = Math.max(...els.map((el) => el.offsetLeft + el.offsetWidth)), y1 = Math.max(...els.map((el) => el.offsetTop + el.offsetHeight));
    grid.appendChild(Object.assign(document.createElement('span'), { className: 'dl-range' })).style.cssText = `top:${y0}px;left:${x0}px;width:${x1 - x0}px;height:${y1 - y0}px`;
  };
  const say = () => { const g = rangeOf(from, to); live().textContent = `${g.bottom - g.top + 1} by ${g.right - g.left + 1} cells selected`; };
  const set = (at, a, b) => { anchor = at; from = a; to = b; paint(); say(); };
  const drop = () => { if (!anchor) return; anchor = from = to = null; paint(); live().textContent = ''; };
  // The block only acts from its own cell on data it still fits: a reopened dialog or another Chart drops it.
  const held = (e) => {
    const cell = e.target.closest?.('[data-dl-cell]'), data = anchor && cell && read();
    if (!data || cell.dataset.dlCell !== key(anchor)) return null;
    const g = rangeOf(from, to);
    return g.bottom < data.length && g.right < data[0].length ? { data, g, cell } : null;
  };
  const after = (next, data) => {
    if (next === data) return;
    write(next);
    paint();
    dialogEl.querySelector(`[data-dl-cell="${key(anchor)}"]`)?.focus({ preventScroll: true });
  };

  dialogEl.addEventListener('keydown', (e) => {
    const cell = !e.isComposing && !e.altKey && !dialogEl.querySelector('.dl-confirm') && e.target.closest?.('[data-dl-cell]');
    if (!cell) { drop(); return; }
    const k = e.key, mod = e.metaKey || e.ctrlKey, at = cell.dataset.dlCell.split(',').map(Number);
    if (k === 'Shift' || k === 'Meta' || k === 'Control' || k === 'Alt') return;
    const step = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[k];
    if (step && e.shiftKey && !mod) {
      const data = read();
      if (!data) return;
      e.preventDefault();
      const own = anchor && key(anchor) === key(at), end = own ? to : at;
      const r = Math.min(data.length - 1, Math.max(0, end[0] + step[0])), c = Math.min(data[0].length - 1, Math.max(0, end[1] + step[1]));
      set(at, own ? from : at, [r, c]);
      return;
    }
    if (mod && !e.shiftKey && (k === 'a' || k === 'A') && cell.selectionStart === 0 && cell.selectionEnd === cell.value.length) {
      const data = read();
      if (!data) return;
      e.preventDefault();
      set(at, [0, 0], [data.length - 1, data[0].length - 1]);
      return;
    }
    if (mod && !e.shiftKey && /^[cx]$/i.test(k) && held(e)) return; // the copy and cut events below take it
    if ((k === 'Delete' || k === 'Backspace') && !mod && !e.shiftKey) {
      const h = held(e);
      if (h) { e.preventDefault(); after(clearRange(h.data, h.g), h.data); return; }
    }
    drop();
  });
  const copy = (cut) => (e) => {
    const h = held(e);
    if (!h || !e.clipboardData) return;
    e.preventDefault();
    e.clipboardData.setData('text/plain', rangeTsv(h.data, h.g));
    if (cut) after(clearRange(h.data, h.g), h.data);
  };
  dialogEl.addEventListener('copy', copy(false));
  dialogEl.addEventListener('cut', copy(true));
  // A Shift-press on a cell takes the block from the focused cell to it, the focus staying put; any other press drops it.
  dialogEl.addEventListener('mousedown', (e) => {
    const cell = e.button === 0 && e.shiftKey && e.target.closest?.('[data-dl-cell]');
    const own = cell && document.activeElement?.closest?.('[data-dl-cell]');
    if (!own || !dialogEl.contains(own) || own === cell || dialogEl.querySelector('.dl-confirm')) { drop(); return; }
    e.preventDefault();
    const at = own.dataset.dlCell.split(',').map(Number);
    set(at, at, cell.dataset.dlCell.split(',').map(Number));
  });
  dialogEl.addEventListener('focusin', (e) => { if (anchor && e.target.dataset?.dlCell !== key(anchor)) drop(); });
}
