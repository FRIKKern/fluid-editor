// Chart's Swap Rows and Series (ours, not read on the oracle): the grid turned over. Each data row becomes a series named
// by its label, each series a row named by its header; the top left cell keeps its words and an empty cell stays empty.
// A short row reads '' past its end, so the turned grid is whole. Turning twice gives a whole grid back as it was.
export const transposeChart = (data) => {
  const width = Math.max(1, ...data.map((row) => row.length));
  return Array.from({ length: width }, (_, j) => data.map((row) => row[j] ?? ''));
};
// Off when there is nothing to turn: one data row and one series.
export const canTranspose = (data) => data.length > 2 || Math.max(0, ...data.map((row) => row.length)) > 2;

// read() gives the open Chart's data or null; write(data) stores it as one undo step and redraws the dialog, the focus
// back on the button.
export function bindChartTranspose(dialogEl, read, write) {
  dialogEl.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-dl-swap]'), data = btn && !btn.disabled && read();
    if (!data || !canTranspose(data)) return;
    write(transposeChart(data));
    dialogEl.querySelector('[data-dl-swap]')?.focus({ preventScroll: true });
  });
}
