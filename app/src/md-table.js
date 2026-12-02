import { isTable, startsBlock, markdownLineKinds } from './markdown.js';

// A Markdown table in a block's field (ours, not read on the oracle): Shift+Alt+F lines its pipes up, Alt+Enter adds an
// empty row. Each returns { value, start, end } for one edit, or null with the caret outside a table. Tables are found
// as the reader finds them (markdown.js isTable): never in a fence or an indented code block.

// The cells of a row as splitRow reads them, with where each one's text starts on the line and where the pipe before it
// is; a \| stays as written.
function cellsOf(line) {
  const lead = line.length - line.trimStart().length;
  let s = line.trim(), at = lead;
  if (s.startsWith('|')) { s = s.slice(1); at++; }
  if (/(?<!\\)\|$/.test(s)) s = s.slice(0, -1);
  const cells = [];
  let from = 0;
  const push = (to) => { const raw = s.slice(from, to), pad = raw.length - raw.trimStart().length; cells.push({ text: raw.trim(), at: at + from + pad, pipe: at + from - 1 }); };
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') i++;
    else if (s[i] === '|') { push(i); from = i + 1; }
  }
  push(s.length);
  return cells;
}

// The table around position p: its first line and the one after its last, each line's start, and the caret's line.
export function tableAt(v, p) {
  const lines = v.split('\n'), kinds = markdownLineKinds(lines), starts = [];
  for (let i = 0, at = 0; i < lines.length; at += lines[i++].length + 1) starts.push(at);
  const row = v.slice(0, p).split('\n').length - 1;
  for (let i = 0; i < lines.length; i++) {
    if (kinds[i] === 'code' || /^ {4}/.test(lines[i]) || startsBlock(lines[i]) || !isTable(lines, i)) continue;
    let j = i + 2;
    while (j < lines.length && lines[j].trim() && !startsBlock(lines[j])) j++;
    if (row >= i && row < j) return { lines, starts, first: i, end: j, row };
    i = j - 1;
  }
  return null;
}

const ALIGN = (c) => (/^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : /^:-+$/.test(c) ? 'left' : null);
const rule = (a, w) => (a === 'center' ? `:${'-'.repeat(w - 2)}:` : a === 'right' ? `${'-'.repeat(w - 1)}:` : a === 'left' ? `:${'-'.repeat(w - 1)}` : '-'.repeat(w));
const line = (cells, w) => `| ${cells.map((c, k) => c.padEnd(w[k] ?? 0)).join(' | ')} |`;

// Every row's cells, the header's count for each row (missing ones empty; extra ones, which the reader leaves out, kept),
// and each column's width: its widest cell, at least 3 so :-: fits.
function shape(t) {
  const rows = t.lines.slice(t.first, t.end).map(cellsOf), n = rows[0].length;
  const texts = rows.map((r) => [...r.map((c) => c.text), ...Array(Math.max(0, n - r.length)).fill('')]);
  const w = [];
  texts.forEach((r, k) => { if (k !== 1) r.forEach((c, i) => { w[i] = Math.max(w[i] ?? 3, c.length); }); });
  return { rows, texts, w, n, aligns: texts[1].map(ALIGN) };
}

// Pads every cell to its column, writes the delimiter row as dashes of the column's width with its colons, adds edge
// pipes and missing cells. The caret stays in its cell, at the same place in its text.
export function tidyTable(v, s) {
  const t = tableAt(v, s);
  if (!t) return null;
  const { rows, texts, w, aligns } = shape(t);
  const out = texts.map((r, k) => (k === 1 ? line(aligns.map((a, i) => rule(a, w[i])), w) : line(r, w)));
  const from = t.starts[t.first], to = t.end < t.lines.length ? t.starts[t.end] - 1 : v.length;
  const value = v.slice(0, from) + out.join('\n') + v.slice(to);
  const k = t.row - t.first, col = s - t.starts[t.row], cells = rows[k];
  let c = 0;
  while (c + 1 < cells.length && col > cells[c + 1].pipe) c++;
  const off = k === 1 ? 0 : Math.max(0, Math.min(cells[c].text.length, col - cells[c].at));
  let at = from + out.slice(0, k).reduce((a, l) => a + l.length + 1, 0) + 2 + off;
  for (let i = 0; i < c; i++) at += w[i] + 3;
  return { value, start: at, end: at };
}

// An empty row under the caret's row, its cells as wide as their columns, with the caret in its first cell. On the
// header or the delimiter row it goes under the delimiter, where the reader's rows start.
export function addTableRow(v, s) {
  const t = tableAt(v, s);
  if (!t) return null;
  const { w, n } = shape(t), r = Math.max(t.row, t.first + 1);
  const at = t.starts[r] + t.lines[r].length;
  const value = `${v.slice(0, at)}\n${line(Array(n).fill(''), w)}${v.slice(at)}`;
  return { value, start: at + 3, end: at + 3 };
}
