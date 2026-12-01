// Chart's data grid: a block of cells copied from a spreadsheet (tab-separated lines) pasted into a cell fills the grid
// from that cell rightward and downward, growing rows and series as needed (pasteCells), as one undo step. Text with no
// tab and no line break pastes into the cell as typing does.
import { pasteCells } from './dialogs.js';

// read() gives the open Chart's data or null; write(data) stores it as one step and redraws the dialog.
export function bindChartGridPaste(dialogEl, read, write) {
  dialogEl.addEventListener('paste', (e) => {
    const cell = e.target.closest?.('[data-dl-cell]'), text = e.clipboardData?.getData('text/plain') ?? '';
    if (!cell || !/[\t\n]/.test(text.replace(/\r?\n$/, ''))) return;
    const data = read();
    if (!data) return;
    e.preventDefault();
    const at = cell.dataset.dlCell;
    write(pasteCells(data, at.split(',').map(Number), text));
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
