// A .csv or .tsv file dropped on a section (text-drop.js) becomes a block at the drop cell. Labels in the first column and
// numbers in the others (a header row allowed; thousands commas, a leading $ and a trailing % read) make a Bar Chart whose
// Chart Data is that table, titled by the file name; anything else makes a Markdown block holding the table, pipes lined up.
// A file with no rows or over 200 is refused with a note. Ours, not read on the oracle.
import { parseCsv } from './dialogs.js';

export const MAX_ROWS = 200;
export const isTableFile = (f) => !!f && (/\.(?:csv|tsv)$/i.test(f.name || '') || ['text/csv', 'text/tab-separated-values'].includes(f.type));
const isTsv = (f) => /\.tsv$/i.test(f.name || '') || f.type === 'text/tab-separated-values';

// The file's rows, every row as wide as the widest.
export function tableRows(file, text) {
  const rows = isTsv(file) ? text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t').map((c) => c.trim())) : parseCsv(text);
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => [...r, ...Array(width - r.length).fill('')]);
}

// A cell's number as Chart Data writes it ('1,200' and '$1,200' are '1200', '12%' is '12'), or null.
export function numberOf(cell) {
  const s = String(cell).trim().replace(/^(-?)\$/, '$1').replace(/%$/, '');
  return /^-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$|^-?\.\d+$/.test(s) ? s.replaceAll(',', '') : null;
}
const allNumbers = (row) => row.slice(1).every((c) => numberOf(c) !== null);
const hasHeader = (rows) => !allNumbers(rows[0]);

// 'chart' for labels and numbers, 'table' for any other rows, null for none.
export function tableKind(rows) {
  if (!rows?.length || !rows.some((r) => r.some((c) => String(c).trim()))) return null;
  const body = hasHeader(rows) ? rows.slice(1) : rows;
  return rows[0].length >= 2 && body.length && body.every(allNumbers) ? 'chart' : 'table';
}

// A chart table as the Chart block takes it; with no header row, one is written: an empty label and Series 1, 2, ….
export function chartFromRows(rows, name = '') {
  const head = hasHeader(rows) ? rows[0] : ['', ...rows[0].slice(1).map((_, n) => `Series ${n + 1}`)];
  const body = (hasHeader(rows) ? rows.slice(1) : rows).map(([label, ...cells]) => [label, ...cells.map(numberOf)]);
  return { type: 'Bar Chart', title: String(name).replace(/\.[^.]*$/, ''), data: [head, ...body] };
}

// The rows as a Markdown table, the first row its header, every column padded to its widest cell.
export function markdownTable(rows) {
  const cells = rows.map((r) => r.map((c) => String(c).replaceAll('|', '\\|')));
  const widths = cells[0].map((_, k) => Math.max(3, ...cells.map((r) => r[k].length)));
  const line = (r) => `| ${r.map((c, k) => c.padEnd(widths[k])).join(' | ')} |`;
  return [line(cells[0]), line(widths.map((w) => '-'.repeat(w))), ...cells.slice(1).map(line)].join('\n');
}

// { fill } the new block's fill(b), fill.kind its block type, or { why } the file is refused.
export function tableFill(file, text) {
  const rows = tableRows(file, text), kind = tableKind(rows);
  if (!kind) return { why: `${file.name} has no rows` };
  if (rows.length > MAX_ROWS) return { why: `${file.name} has over ${MAX_ROWS} rows` };
  if (kind === 'chart') {
    const c = chartFromRows(rows, file.name);
    return { fill: Object.assign((b) => { b.chartData = c.data; if (c.title) b.chartTitle = c.title; }, { kind: 'Chart' }) };
  }
  const md = markdownTable(rows);
  return { fill: Object.assign((b) => { b.text = md; }, { kind: 'Markdown' }) };
}
