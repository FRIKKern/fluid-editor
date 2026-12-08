// The Chart's Import box, Open .csv file and a paste into the Data grid read more than comma-separated text (ours, not
// read on the oracle): a Markdown table, an HTML table copied from a page or a document, a tab-separated block and a
// semicolon-separated CSV. Each reader gives rows of cell strings, the first row the header, padded to one width.
// No imports, so dialogs.js can import it without a loop.

const LINE_BREAK = /\r\n?|\n/;
const lines = (text) => String(text).split(LINE_BREAK).filter((l) => l.trim());
const MD_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;
const count = (l, c) => l.split(c).length - 1;

// Normalize Windows line ends everywhere. A standalone CR or LF inside a quoted cell stays in that cell.
// A quote left open at the end reads line by line.
export const textRecords = (text, sep) => {
  const t = String(text).replace(/\r\n/g, '\n'), out = [];
  let start = 0, quoted = false, cellStart = true;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') i++; else quoted = false; } }
    else if (c === '"' && cellStart) { quoted = true; cellStart = false; }
    else if (c === '\n' || c === '\r') {
      out.push(t.slice(start, i));
      start = i + 1;
      cellStart = true;
    }
    else if (c === sep) cellStart = true;
    else if (c !== ' ' && c !== '\t') cellStart = false;
  }
  return quoted ? t.split(LINE_BREAK) : [...out, t.slice(start)];
};
// A record's separators outside its quoted cells.
const countOut = (r, c) => count(r.replace(/"(?:[^"]|"")*"/g, ''), c);

// Rows of different lengths get empty cells at the end, so every row is as wide as the widest.
export const padRows = (rows) => {
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => (r.length < width ? [...r, ...Array(width - r.length).fill('')] : r));
};

const stripHtmlNoise = (text) => String(text).replace(/<!--[\s\S]*?-->|<(style|script)\b[\s\S]*?<\/\1\s*>/gi, '');
const TABLE_START = /<table[\s>]/i;
const TABLE_END = /<\/table\s*>/i;
const HTML_TAG = /<\/?[a-z](?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
const tableBounds = (text) => {
  const start = text.search(TABLE_START);
  const close = start < 0 ? null : TABLE_END.exec(text.slice(start));
  return { start, end: close ? start + close.index : text.length, close };
};

// 'html', 'markdown', 'tab', 'semicolon' or 'csv' (the plain comma reader, as before).
export const tableKindOf = (text) => {
  const t = String(text ?? '');
  if (t.trimStart().startsWith('<')) {
    const clean = stripHtmlNoise(t);
    const { start, end, close } = tableBounds(clean);
    if (close) {
      // Ignore opening wrappers before the table and closing wrappers after it. Keep sibling tag boundaries
      // so punctuation in their text does not look like a separator beside the table.
      const before = clean.slice(0, start).replace(HTML_TAG, (tag) => tag.startsWith('</') ? '>' : '').split(LINE_BREAK).at(-1);
      const after = clean.slice(end + close[0].length).replace(HTML_TAG, (tag) => tag.startsWith('</') ? '' : '<').split(LINE_BREAK)[0];
      const delimited = /[,;][^>]*$/.test(before) || /\S.*\t[^>]*$/.test(before)
        || /^[ \t]*"?[ \t]*[,;]/.test(after) || /^ *"? *\t[ \t]*\S/.test(after);
      const table = clean.slice(start, end);
      if (!delimited && /<tr[\s>]/i.test(table) && /<t[dh][\s>]/i.test(table)) return 'html';
    }
  }
  const ls = lines(t);
  if (!ls.length) return 'csv';
  const piped = ls.every((l) => l.includes('|'));
  if (piped && (ls.some((l) => MD_RULE.test(l) && l.includes('-')) || ls.every((l) => /^\s*\|.*\|\s*$/.test(l)))) return 'markdown';
  const tabs = textRecords(t, '\t').filter((r) => r.trim());
  if (tabs.every((r) => countOut(r, '\t') > 0)) return 'tab';
  // Semicolon when every record holds a ';' and no more ',' than ';' (a decimal comma, 'A;1,5', ties).
  const rs = textRecords(t, ';').filter((r) => r.trim());
  if (rs.every((r) => countOut(r, ';') > 0 && countOut(r, ',') <= countOut(r, ';'))) return 'semicolon';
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
  const clean = stripHtmlNoise(html), { start, end } = tableBounds(clean);
  const table = start < 0 ? clean : clean.slice(start, end);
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

// Records of cells split at sep (';' or '\t'); a cell in double quotes may hold sep or a line break, its quotes doubled.
const cellRe = (sep) => {
  const s = sep === '\t' ? '\\t' : sep.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&');
  const padding = sep === '\t' ? '[ ]*' : '[ \\t]*';
  return new RegExp(`${padding}(?:"((?:[^"]|"")*)"${padding}|([^${s}]*))(${s}|$)`, 'y');
};
export const readDelimitedRecords = (text, sep) => {
  const re = cellRe(sep);
  return textRecords(text, sep).filter((l) => l.trim()).map((l) => {
    const cells = [];
    let m, quoted = 0;
    re.lastIndex = 0;
    do {
      m = re.exec(l);
      if (m[1] !== undefined) { quoted++; cells.push(m[1].replaceAll('""', '"')); }
      else cells.push(m[2].trim());
    } while (m[3] === sep);
    return { cells, quoted };
  });
};
export const readDelimited = (text, sep) => padRows(readDelimitedRecords(text, sep).map(({ cells }) => cells));

// Rows for a text of any kind but plain CSV, or null for plain CSV (read by dialogs.js parseCsv).
export const readTableText = (text, kind = tableKindOf(text)) => (
  kind === 'html' ? readHtmlTable(text)
    : kind === 'markdown' ? readMarkdownTable(text)
      : kind === 'tab' ? readDelimited(text, '\t')
        : kind === 'semicolon' ? readDelimited(text, ';')
          : null);
