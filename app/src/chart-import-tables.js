// The Chart's Import box, Open .csv file and a paste into the Data grid read more than comma-separated text (ours, not
// read on the oracle): a Markdown table, an HTML table copied from a page or a document, a tab-separated block and a
// semicolon-separated CSV. Each reader gives rows of cell strings, the first row the header, padded to one width.
// No imports, so dialogs.js can import it without a loop.

const lines = (text) => String(text).split(/\r?\n/).filter((l) => l.trim());
const MD_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
// The text's records with their ';' and ',' counted outside quotes: a quote opening a cell (after ';', ',' or the
// record's start) holds a line break, ';' and ',' as cell text, its quotes doubled. A quote left open at the end reads
// line by line, as before.
const records = (text) => {
  const t = String(text).replace(/\r\n/g, '\n'), out = [];
  let start = 0, quoted = false, cellStart = true, semi = 0, comma = 0;
  const end = (i) => { const text = t.slice(start, i); if (text.trim()) out.push({ text, semi, comma }); start = i + 1; semi = 0; comma = 0; };
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') i++; else quoted = false; } }
    else if (c === '"' && cellStart) { quoted = true; cellStart = false; }
    else if (c === '\n') { end(i); cellStart = true; }
    else if (c === ';' || c === ',') { if (c === ';') semi++; else comma++; cellStart = true; }
    else if (c !== ' ' && c !== '\t') cellStart = false;
  }
  end(t.length);
  return quoted ? lines(t).map((l) => ({ text: l, semi: l.split(';').length - 1, comma: l.split(',').length - 1 })) : out;
};

// Rows of different lengths get empty cells at the end, so every row is as wide as the widest.
export const padRows = (rows) => {
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => (r.length < width ? [...r, ...Array(width - r.length).fill('')] : r));
};

// 'html', 'markdown', 'tab', 'semicolon' or 'csv' (the plain comma reader, as before).
export const tableKindOf = (text) => {
  const t = String(text ?? '');
  if (/<table[\s>]/i.test(t)) return 'html';
  const ls = lines(t);
  if (!ls.length) return 'csv';
  const piped = ls.every((l) => l.includes('|'));
  if (piped && (ls.some((l) => MD_RULE.test(l) && l.includes('-')) || ls.every((l) => /^\s*\|.*\|\s*$/.test(l)))) return 'markdown';
  if (ls.every((l) => l.includes('\t'))) return 'tab';
  // A European spreadsheet's CSV: every record holds a ';' and no more ',' than ';' (decimal commas: 'A;1,5').
  if (records(t).every((r) => r.semi && r.comma <= r.semi)) return 'semicolon';
  return 'csv';
};

// Pipes between cells, edge pipes optional, its --- line (alignment colons and all) left out; \| is a pipe in a cell.
export const readMarkdownTable = (text) => padRows(lines(text).filter((l) => !(MD_RULE.test(l) && l.includes('-'))).map((l) => {
  const s = l.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  return s.split(/(?<!\\)\|/).map((c) => c.trim().replaceAll('\\|', '|'));
}));

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const words = (html) => html
  .replace(/<br\s*\/?>/gi, ' ')
  .replace(/<[^>]*>/g, '')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()] ?? m))
  .replace(/\s+/g, ' ')
  .trim();

// The first table's rows: each tr a row, its th and td the cells, nested markup reduced to its words, a colspan cell
// repeated that many times. Comments, styles and scripts (as a spreadsheet's clipboard carries) are left out.
export const readHtmlTable = (html) => {
  const clean = String(html).replace(/<!--[\s\S]*?-->/g, '').replace(/<(style|script)\b[\s\S]*?<\/\1\s*>/gi, '');
  const at = clean.search(/<table[\s>]/i), end = clean.search(/<\/table\s*>/i);
  const table = at < 0 ? clean : clean.slice(at, end > at ? end : undefined);
  const rows = [];
  for (const tr of table.split(/<tr\b[^>]*>/i).slice(1)) {
    const row = [];
    for (const m of tr.matchAll(/<t([hd])\b([^>]*)>([\s\S]*?)(?=<t[hd]\b|<\/tr\s*>|$)/gi)) {
      const span = Math.min(100, Math.max(1, Number(/colspan\s*=\s*["']?(\d+)/i.exec(m[2])?.[1]) || 1));
      const cell = words(m[3]);
      for (let i = 0; i < span; i++) row.push(cell);
    }
    if (row.length) rows.push(row);
  }
  return padRows(rows);
};

// Lines of cells split at sep (';' or '\t'); a cell in double quotes may hold sep, its quotes doubled. A ';' text is read
// by records, so a quoted cell may hold a line break too.
const cellRe = (sep) => {
  const s = sep === '\t' ? '\\t' : sep.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&');
  return new RegExp(`[ ]*(?:"((?:[^"]|"")*)"[ ]*|([^${s}]*))(${s}|$)`, 'y');
};
export const readDelimited = (text, sep) => {
  const re = cellRe(sep);
  return padRows((sep === ';' ? records(text).map((r) => r.text) : lines(text)).map((l) => {
    const cells = [];
    let m;
    re.lastIndex = 0;
    do { m = re.exec(l); cells.push(m[1] !== undefined ? m[1].replaceAll('""', '"') : m[2].trim()); } while (m[3] === sep);
    return cells;
  }));
};

// Rows for a text of any kind but plain CSV, or null for plain CSV (read by dialogs.js parseCsv).
export const readTableText = (text, kind = tableKindOf(text)) => (
  kind === 'html' ? readHtmlTable(text)
    : kind === 'markdown' ? readMarkdownTable(text)
      : kind === 'tab' ? readDelimited(text, '\t')
        : kind === 'semicolon' ? readDelimited(text, ';')
          : null);
