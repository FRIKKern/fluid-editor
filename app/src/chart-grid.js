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
