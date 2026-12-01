// Chart's data grid: a block of cells copied from a spreadsheet (tab-separated lines) pasted into a cell fills the grid
// from that cell rightward and downward, growing rows and series as needed (pasteCells), as one undo step. Text with no
// tab and no line break pastes into the cell as typing does. An HTML table on the clipboard (a web page, a document) of
// more than one cell, a Markdown table or two or more semicolon-separated lines are read as rows first (chart-import-tables.js).
import { pasteCells } from './dialogs.js';
import { readHtmlTable, readTableText, tableKindOf } from './chart-import-tables.js';
import { seriesStats, statsHtml, shareOf } from './chart-stats.js';
import { bindChartGridRange } from './chart-range.js';
import { fillKey } from './chart-fill.js';
import { gridEditKey } from './chart-grid-insert.js';
import { cleanData } from './chart-cell-numbers.js';

// read() gives the open Chart's data or null; write(data) stores it as one step and redraws the dialog.
export function bindChartGridPaste(dialogEl, read, write) {
  dialogEl.addEventListener('paste', (e) => {
    const cell = e.target.closest?.('[data-dl-cell]'), text = e.clipboardData?.getData('text/plain') ?? '';
    const html = cell && /<table[\s>]/i.test(e.clipboardData?.getData('text/html') ?? '') ? readHtmlTable(e.clipboardData.getData('text/html')) : [];
    const kind = tableKindOf(text), block = html.length > 1 || html[0]?.length > 1 ? html : (kind === 'markdown' || kind === 'semicolon') && /\n/.test(text.trim()) ? readTableText(text, kind) : text;
    if (!cell || (block === text && !/[\t\n]/.test(text.replace(/\r?\n$/, '')))) return;
    const data = read();
    if (!data) return;
    e.preventDefault();
    const at = cell.dataset.dlCell;
    write(cleanData(pasteCells(data, at.split(',').map(Number), block))); // '$1,200' pastes as 1200 (chart-cell-numbers.js)
    dialogEl.querySelector(`[data-dl-cell="${at}"]`)?.focus({ preventScroll: true });
  });
}

// A row's Remove at its grip drops that row, a series' Remove in its header drops that column from every row. Neither
// takes the last one, so the grid never empties: the data comes back as it was.
export const removeChartRow = (data, i) => (i >= 1 && i < data.length && data.length > 2 ? data.filter((_, r) => r !== i) : data);
export const removeChartSeries = (data, i) => (i >= 1 && i < data[0].length && data[0].length > 2 ? data.map((row) => row.filter((_, c) => c !== i)) : data);

// A press is one undo step (write); the grid redraws with the focus on the cell that took the removed one's place, or the
// one before it when it was the last. A Remove shows while its row or column is hovered or holds the focus.
export function bindChartGridRemove(dialogEl, read, write) {
  dialogEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-dl-remove]'), data = btn && read();
    if (!data) return;
    const [what, n] = btn.dataset.dlRemove.split(':'), i = Number(n);
    const next = what === 'row' ? removeChartRow(data, i) : removeChartSeries(data, i);
    if (next === data) return;
    write(next);
    const at = what === 'row' ? `${Math.min(i, next.length - 1)},0` : `0,${Math.min(i, next[0].length - 1)}`;
    dialogEl.querySelector(`[data-dl-cell="${at}"]`)?.focus({ preventScroll: true });
  });
  const show = (cls) => (e) => {
    for (const b of dialogEl.querySelectorAll(`.dl-remove.${cls}`)) b.classList.remove(cls);
    const t = e.type === 'mouseout' || e.type === 'focusout' ? null : e.target.closest?.('[data-dl-cell], [data-dl-remove]');
    if (!t) return;
    const [r, c] = t.dataset.dlCell ? t.dataset.dlCell.split(',').map(Number) : [];
    const keys = t.dataset.dlRemove ? [t.dataset.dlRemove] : [r >= 1 && `row:${r}`, c >= 1 && `series:${c}`].filter(Boolean);
    for (const k of keys) dialogEl.querySelector(`[data-dl-remove="${k}"]`)?.classList.add(cls);
  };
  dialogEl.addEventListener('mouseover', show('is-hover'));
  dialogEl.addEventListener('mouseout', show('is-hover'));
  dialogEl.addEventListener('focusin', show('is-focus'));
  dialogEl.addEventListener('focusout', show('is-focus'));
}

// The grid moves like a spreadsheet (ours, not read on the oracle). ArrowUp and ArrowDown go to the cell above or below,
// its text selected; ArrowLeft and ArrowRight go to the cell before or after, as Tab does, only from a caret at the start
// or end of the text. Enter keeps the typed value and goes down, Shift+Enter up; Enter on the last row adds a row of 0s,
// as the row + does (one undo step), and lands in its first value cell. Cmd+Home and Cmd+End go to the row's first and
// last cell. Shift+Arrow is the block of cells' (chart-range.js), Cmd+D and Cmd+R fill (chart-fill.js). Disabled cells and the + are skipped. A change redraws the grid, so the cell is found again by its place.
// Cmd+Enter, Cmd+Alt+Arrow and Cmd+Backspace insert and remove rows and series at the caret (chart-grid-insert.js), one undo step each.
export function bindChartGridKeys(dialogEl, read, write) {
  bindChartGridRange(dialogEl, read, write); // Shift+Arrow grows a block of cells that Cmd+C copies, Cmd+X cuts and Delete empties
  const cells = () => [...dialogEl.querySelectorAll('[data-dl-cell]:not(:disabled)')];
  const go = (at, scroll) => {
    const to = dialogEl.querySelector(`[data-dl-cell="${at}"]:not(:disabled)`);
    if (!to) return false;
    to.focus({ preventScroll: true }); to.select?.();
    if (scroll) dialogEl.scrollTop = dialogEl.scrollHeight;
    return true;
  };
  dialogEl.addEventListener('keydown', (e) => {
    const cell = !e.isComposing && !dialogEl.querySelector('.dl-confirm') && e.target.closest?.('[data-dl-cell]');
    if (!cell) return;
    const [r, c] = cell.dataset.dlCell.split(',').map(Number), mod = e.metaKey || e.ctrlKey, k = e.key;
    const edit = gridEditKey(e, r, c, () => { cell.blur(); return read(); }); // the blur keeps a typed value first
    if (edit) {
      e.preventDefault(); e.stopPropagation();
      if (edit.data) write(edit.data);
      const to = dialogEl.querySelector(`[data-dl-cell="${edit.at}"]:not(:disabled)`) || dialogEl.querySelector(`[data-dl-cell="${r},${c}"]`);
      to?.focus(); to?.select?.();
      return;
    }
    if (e.altKey) return;
    if (fillKey(e, cell, r, c, dialogEl, read, write)) return; // Cmd+D fills down, Cmd+R right (chart-fill.js)
    let at = null;
    if ((k === 'ArrowUp' || k === 'ArrowDown') && !mod && !e.shiftKey) at = `${r + (k === 'ArrowUp' ? -1 : 1)},${c}`;
    else if ((k === 'ArrowLeft' || k === 'ArrowRight') && !mod && !e.shiftKey) {
      const { selectionStart: s, selectionEnd: en, value } = cell;
      if (s !== en || s !== (k === 'ArrowLeft' ? 0 : value.length)) return;
      const all = cells();
      at = all[all.indexOf(cell) + (k === 'ArrowLeft' ? -1 : 1)]?.dataset.dlCell ?? null;
    } else if ((k === 'Home' || k === 'End') && mod && !e.shiftKey) {
      const row = cells().filter((x) => x.dataset.dlCell.startsWith(`${r},`));
      at = row[k === 'Home' ? 0 : row.length - 1]?.dataset.dlCell ?? null;
    } else if (k === 'Enter' && !mod) {
      e.preventDefault();
      cell.blur(); // keeps the typed value: its change writes it before the move
      const data = read();
      if (!data) return;
      if (e.shiftKey || r < data.length - 1) { if (!go(`${r + (e.shiftKey ? -1 : 1)},${c}`)) go(`${r},${c}`); return; }
      write([...data.map((row) => [...row]), ['', ...Array(data[0].length - 1).fill('0')]]);
      go(`${data.length},1`, true);
      return;
    }
    if (!at || !dialogEl.querySelector(`[data-dl-cell="${at}"]:not(:disabled)`)) return;
    e.preventDefault();
    cell.blur();
    go(at);
  });
}

// A data row or a series moves to another place (ours, not read on the oracle). The header row and the label column stay
// put; a move off either end, or onto itself, gives the data back as it was.
const moveAt = (list, from, to) => { const out = [...list], [x] = out.splice(from, 1); out.splice(to, 0, x); return out; };
export const moveChartRow = (data, from, to) => (from >= 1 && to >= 1 && from < data.length && to < data.length && from !== to ? moveAt(data, from, to) : data);
export const moveChartSeries = (data, from, to) => (from >= 1 && to >= 1 && from < data[0].length && to < data[0].length && from !== to ? data.map((row) => moveAt(row, from, to)) : data);

// Alt+ArrowUp or Alt+ArrowDown in a data row's cell moves the row one place, Alt+ArrowLeft or Alt+ArrowRight in a series'
// header moves the column, as Accordion and form rows move: one undo step (write), the focus kept in the moved cell. A row's
// grip (or its Remove over it) dragged past 4px shows a line where the row will land; letting go moves it there.
export function bindChartGridMove(dialogEl, read, write) {
  const focus = (at) => dialogEl.querySelector(`[data-dl-cell="${at}"]`)?.focus({ preventScroll: true });
  dialogEl.addEventListener('keydown', (e) => {
    const cell = !e.isComposing && e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey && !dialogEl.querySelector('.dl-confirm') && e.target.closest?.('[data-dl-cell]');
    if (!cell) return;
    const [r, c] = cell.dataset.dlCell.split(',').map(Number), k = e.key;
    const rows = (k === 'ArrowUp' || k === 'ArrowDown') && r >= 1, cols = (k === 'ArrowLeft' || k === 'ArrowRight') && r === 0 && c >= 1;
    if (!rows && !cols) return;
    e.preventDefault(); e.stopPropagation();
    const step = k === 'ArrowUp' || k === 'ArrowLeft' ? -1 : 1;
    cell.blur(); // a typed value is kept before the move
    const data = read();
    const next = data && (rows ? moveChartRow(data, r, r + step) : moveChartSeries(data, c, c + step));
    if (!next || next === data) { focus(`${r},${c}`); return; }
    write(next);
    focus(rows ? `${r + step},${c}` : `0,${c + step}`);
  });

  let drag = null, swallow = false;
  const line = () => drag.grid.querySelector('.dl-drop') || drag.grid.appendChild(Object.assign(document.createElement('span'), { className: 'dl-drop' }));
  const end = () => { drag?.grid.querySelector('.dl-drop')?.remove(); drag = null; };
  dialogEl.addEventListener('pointerdown', (e) => {
    const h = e.button === 0 && e.target.closest?.('[data-dl-grip], [data-dl-remove^="row:"]'), grid = h?.closest('.dl-grid');
    const from = h && Number(h.dataset.dlGrip ?? h.dataset.dlRemove.split(':')[1]);
    if (!grid || !dialogEl.querySelector(`[data-dl-cell="${from},0"]`)) return;
    drag = { grid, from, y: e.clientY, on: false, to: from };
  });
  window.addEventListener('pointermove', (e) => {
    if (!drag || (!drag.on && Math.abs(e.clientY - drag.y) <= 4)) return;
    drag.on = true;
    const n = dialogEl.querySelectorAll('[data-dl-cell$=",0"]').length; // the header and each data row
    const gap = Math.min(n, Math.max(1, Math.round((e.clientY - drag.grid.getBoundingClientRect().top) / 44)));
    drag.to = gap > drag.from ? gap - 1 : gap;
    line().style.top = `${44 * gap - 1}px`;
  });
  window.addEventListener('pointerup', () => {
    if (!drag) return;
    const { on, from, to } = drag;
    end();
    if (!on) return;
    swallow = true; setTimeout(() => { swallow = false; }); // the click that ends a drag is not a Remove
    const data = read(), next = data && moveChartRow(data, from, to);
    if (next && next !== data) write(next);
  });
  window.addEventListener('pointercancel', end);
  dialogEl.addEventListener('click', (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}

// The totals line under the grid (chart-stats.js): read from the cells as typed, so it follows each keystroke before the
// change is stored, and drawn again whenever the dialog is. Hidden under 2 data rows. pie() tells whether the open Chart is
// a Pie, whose series' value cells then give their share of the total on hover.
// A unit offered under the grid (chart-cell-numbers.js offerUnit) sits under the totals line, the grid grown to hold it.
const roomForOffer = (grid, h) => { const o = grid.querySelector('.dl-unit-offer'); if (o) { o.style.top = `${h}px`; grid.style.height = `${h + 44}px`; } };
export function bindChartGridStats(dialogEl, pie) {
  const draw = () => {
    const grid = dialogEl.querySelector('.dl-grid');
    if (!grid) return;
    grid.querySelector('.dl-stats')?.remove();
    const base = Number(grid.dataset.dlHeight ||= parseFloat(grid.style.height) || 0), data = [];
    const cells = [...grid.querySelectorAll('[data-dl-cell]')];
    for (const c of cells) { const [r, k] = c.dataset.dlCell.split(',').map(Number); (data[r] ||= [])[k] = c.value; }
    grid.style.height = `${base}px`;
    if (!data[0] || data.length < 3) { roomForOffer(grid, base); return; }
    const stats = seriesStats(data), isPie = pie();
    for (const c of cells) {
      const [r, k] = c.dataset.dlCell.split(',').map(Number), share = isPie && r >= 1 && k === 1 ? shareOf(c.value, stats[0]?.total) : '';
      if (share) c.title = share; else if (!c.classList.contains('is-nan')) c.removeAttribute('title');
    }
    grid.insertAdjacentHTML('beforeend', statsHtml(stats, base));
    grid.style.height = `${base + 74}px`;
    roomForOffer(grid, base + 74);
  };
  dialogEl.addEventListener('input', (e) => { if (e.target.closest?.('[data-dl-cell]')) draw(); });
  new MutationObserver(draw).observe(dialogEl, { childList: true }); // the dialog drawn again
  draw();
}
