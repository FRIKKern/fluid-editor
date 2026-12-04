// Chart Data's keys to insert and remove rows and series where the caret is, as a spreadsheet does (ours, not read on
// the oracle). Cmd+Enter (Ctrl+Enter) inserts an empty row under the caret's row, Cmd+Shift+Enter one above it;
// Cmd+Alt+ArrowRight inserts an empty series after the caret's column, Cmd+Alt+ArrowLeft one before it. Cmd+Backspace
// removes the caret's row and Cmd+Shift+Backspace its series, with the limits of the Remove buttons (chart-grid.js):
// never the header row, the label column or the last data row or series. No DOM here, so node checks it (check-chart.mjs).
import { removeChartRow, removeChartSeries } from './chart-grid.js';

// 'Series n' for a new series: n is the series count it makes, counting on past a name already taken.
export function nextSeriesName(data) {
  const names = new Set(data[0] ?? []);
  let n = Math.max(1, (data[0] ?? []).length);
  while (names.has(`Series ${n}`)) n++;
  return `Series ${n}`;
}
// A row of 0s with an empty label under (below) or above row r; never above the header row.
export function insertRow(data, r, below) {
  const at = Math.max(1, below ? r + 1 : r);
  return [...data.slice(0, at).map((row) => [...row]), ['', ...Array(data[0].length - 1).fill('0')], ...data.slice(at).map((row) => [...row])];
}
// A series of 0s named nextSeriesName after (after) or before column c; never before the label column.
export function insertSeries(data, c, after) {
  const at = Math.max(1, after ? c + 1 : c), name = nextSeriesName(data);
  return data.map((row, i) => [...row.slice(0, at), i ? '0' : name, ...row.slice(at)]);
}

// The edit a keydown in cell r,c asks for, as { data, at }: the new data (null when refused) and the cell the
// caret goes to. null for any other key. data is the grid's data, or a function giving it, read only on one of these keys.
export function gridEditKey(e, r, c, data) {
  if (!(e.metaKey || e.ctrlKey) || e.isComposing) return null;
  const k = e.key, row = k === 'Enter' && !e.altKey, col = (k === 'ArrowRight' || k === 'ArrowLeft') && e.altKey && !e.shiftKey;
  const drop = k === 'Backspace' && !e.altKey;
  if (!row && !col && !drop) return null;
  const d = typeof data === 'function' ? data() : data;
  if (!d) return null;
  if (row) { const at = Math.max(1, e.shiftKey ? r : r + 1); return { data: insertRow(d, r, !e.shiftKey), at: `${at},1` }; }
  if (col) { const at = Math.max(1, k === 'ArrowRight' ? c + 1 : c); return { data: insertSeries(d, c, k === 'ArrowRight'), at: `0,${at}` }; }
  const next = e.shiftKey ? removeChartSeries(d, c) : removeChartRow(d, r);
  if (next === d) return { data: null, at: `${r},${c}` };
  return { data: next.map((x) => [...x]), at: e.shiftKey ? `${r},${Math.min(c, next[0].length - 1)}` : `${Math.min(r, next.length - 1)},${c}` };
}
