// A .csv or .tsv file dropped on a section (text-drop.js) becomes a block at the drop cell. Labels in the first column and
// numbers in the others (a header row allowed; numbers read as Chart Data reads them, '12 €' and '1.5k' too; an empty cell
// stays empty) make a Bar Chart whose Chart Data is that table, titled by the file name; anything else makes a Markdown
// block holding the table, pipes lined up.
// A file with no rows or over 200 is refused with a note. Ours, not read on the oracle.
import { readNumber, decimalCommaOf } from './chart-cell-numbers.js';
import { hasRecoverableCsvHeader, padRows, readDelimited, readDelimitedRecords } from './chart-import-tables.js';

export const MAX_ROWS = 200;
export const isTableFile = (f) => !!f && (/\.(?:csv|tsv)$/i.test(f.name || '') || ['text/csv', 'text/tab-separated-values'].includes(f.type));
const isTsv = (f) => /\.tsv$/i.test(f.name || '') || f.type === 'text/tab-separated-values';

const SEPARATORS = [',', '\t', ';'];
const csvRows = (text) => {
  const commaRecords = readDelimitedRecords(text, ',');
  const firstLine = text.includes('\t') && text.includes('"') ? text.split('\n').find((line) => line.trim()) ?? '' : '';
  const [comma, ...alternates] = SEPARATORS.map((sep) => {
    const records = sep === ',' ? commaRecords : readDelimitedRecords(text, sep);
    const [head, ...body] = records;
    const width = head?.cells.length ?? 0;
    const widths = new Map();
    let consistent = 0, present = 0;
    for (const { cells } of body) {
      if (cells.length < 2) continue;
      const count = (widths.get(cells.length) ?? 0) + 1;
      widths.set(cells.length, count);
      consistent = Math.max(consistent, count);
      present++;
    }
    // A grouping comma alone is weak evidence when the comma reader finds extra fields in that record.
    const commaNumbers = sep === ';' && records.some(({ cells }, i) => {
      if (i === 0 && body.length) return false;
      const atLeastAsWide = records.length === commaRecords.length && cells.length >= commaRecords[i].cells.length;
      return cells.slice(1).some((cell) => cell.includes(',') && readNumber(cell, true) !== null &&
        (atLeastAsWide || decimalCommaOf([cell])));
    });
    return {
      sep, records, width,
      quoted: records.reduce((n, r) => n + (r.cells.length > 1 ? r.quoted : 0), 0),
      recoverable: sep !== '\t' && records.length === 1 && hasRecoverableCsvHeader(firstLine, sep),
      aligned: widths.get(width) ?? 0,
      consistent, present, commaNumbers,
    };
  });
  // Quotes can identify the delimiter even on a lone row. A ragged comma file can look regular with semicolons.
  // Prefer commas unless semicolons preserve comma-formatted values or consistently split more data records.
  const commaSplitsTable = comma.width > 1 && comma.present > 0;
  const preferCommaNumbers = commaSplitsTable || (commaRecords.length === 1 && comma.width > 1);
  const choices = [comma, ...alternates.filter(({ sep, records, width, present, quoted, aligned, commaNumbers }) => {
    if (quoted > 0) return true;
    if (records.length === 1) return width > 1 && (comma.width === 1 || (commaNumbers && width >= comma.width));
    if (sep === ';' && commaSplitsTable) {
      return (commaNumbers && aligned > 0 && aligned >= comma.aligned)
        || (present > comma.present && aligned > 1 && aligned > comma.aligned);
    }
    return width > 1 && present > 0;
  })];
  choices.sort((a, b) => b.quoted - a.quoted || Number(b.recoverable) - Number(a.recoverable) || b.aligned - a.aligned
    || (preferCommaNumbers ? Number(b.commaNumbers) - Number(a.commaNumbers) : 0)
    || b.consistent - a.consistent || b.present - a.present || b.width - a.width);
  return padRows(choices[0].records.map(({ cells }) => cells));
};

// The file's rows, every row as wide as the widest. A .tsv reads as Chart Import reads tab text: a cell in double quotes
// may hold a tab or a line break, its quotes doubled, and loses its quote marks.
export function tableRows(file, text) {
  const source = String(text).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  return isTsv(file) ? readDelimited(source, '\t') : csvRows(source);
}

// A value cell as Chart Data stores it ('1,200', '$1,200' and '1.2k' are '1200', '12%' and '12 €' are '12'), '' for an empty
// cell (it stays empty in Chart Data), or null for no number. comma: the column writes decimals with a comma ('3,25').
export function numberOf(cell, comma = false) {
  const t = String(cell ?? '').trim();
  if (!t) return '';
  const n = readNumber(t, comma);
  return n === null ? null : String(n);
}
const allNumbers = (row) => row.slice(1).every((c) => numberOf(c) !== null);
const someNumber = (row) => row.slice(1).some((c) => numberOf(c));
const hasHeader = (rows) => !(allNumbers(rows[0]) && someNumber(rows[0]));

// 'chart' for labels and numbers (empty value cells allowed, one number at least), 'table' for any other rows, null for none.
export function tableKind(rows) {
  if (!rows?.length || !rows.some((r) => r.some((c) => String(c).trim()))) return null;
  const body = hasHeader(rows) ? rows.slice(1) : rows;
  return rows[0].length >= 2 && body.length && body.every(allNumbers) && body.some(someNumber) ? 'chart' : 'table';
}

// A chart table as the Chart block takes it; with no header row, one is written: an empty label and Series 1, 2, ….
export function chartFromRows(rows, name = '') {
  const head = hasHeader(rows) ? rows[0] : ['', ...rows[0].slice(1).map((_, n) => `Series ${n + 1}`)];
  const rest = hasHeader(rows) ? rows.slice(1) : rows;
  const commas = head.map((_, k) => decimalCommaOf(rest.map((r) => r[k])));
  const body = rest.map(([label, ...cells]) => [label, ...cells.map((c, k) => numberOf(c, commas[k + 1]))]);
  return { type: 'Bar Chart', title: String(name).replace(/\.[^.]*$/, ''), data: [head, ...body] };
}

// The rows as a Markdown table, the first row its header, every column padded to its widest cell. A line break in a cell
// (a quoted CSV cell may hold one) is written <br>, a tag the Markdown reader keeps, so each record stays one table row.
export function markdownTable(rows) {
  const cells = rows.map((r) => r.map((c) => String(c)
    .replace(/[&<>\\`*_\[~|]/g, '\\$&').replace(/\r\n?|\n/g, '<br>')));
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
