// The Chart's Import box, Open .csv file and a paste into the Data grid read more than comma-separated text (ours, not
// read on the oracle): a Markdown table, an HTML table copied from a page or a document, a tab-separated block and a
// semicolon-separated CSV. Each reader gives rows of cell strings, the first row the header, padded to one width.
// No imports, so dialogs.js can import it without a loop.

const LINE_BREAK = /\r\n?|\n/;
const lines = (text) => String(text).split(LINE_BREAK).filter((l) => l.trim());
const isMarkdownRule = (line) => /^\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?$/.test(line.trim());
const UNESCAPED_PIPE = /(?:^|[^\\])(?:\\\\)*\|/;
const END_PIPE = /(?:^|[^\\])(?:\\\\)*\|\s*$/;
const isBorderedMarkdownRow = (line) => /^\s*\|/.test(line) && END_PIPE.test(line.trim().slice(1));
// Detection and reading use the same rule for quotes at the start of a cell.
const scanText = (t, sep, recordEnd, count = sep) => {
  let quoted = false, cellStart = true, crlf = false, separators = 0, lastSeparator = -1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) { if (c === '"') { if (t[i + 1] === '"') i++; else quoted = false; } }
    else if (c === '"' && cellStart) { quoted = true; cellStart = false; }
    else if (c === '\n' || c === '\r') {
      const end = i;
      if (c === '\r' && t[i + 1] === '\n') {
        crlf = true;
        i++;
      }
      recordEnd?.(end, i + 1);
      cellStart = true;
    }
    else {
      if (c === count) { separators++; lastSeparator = i; }
      if (c === sep) cellStart = true;
      else if (c !== ' ' && c !== '\t') cellStart = false;
    }
  }
  return { quoted, crlf, separators, lastSeparator };
};

// Outside quotes, CRLF, CR and LF each end one record. A CRLF record ending also folds quoted CRLF to LF.
// A quote left open at the end reads line by line.
export const textRecords = (text, sep) => {
  const t = String(text);
  if (!t.includes('"')) return t.split(LINE_BREAK);
  const out = [];
  let start = 0;
  const { quoted, crlf } = scanText(t, sep, (end, next) => {
    out.push(t.slice(start, end));
    start = next;
  });
  if (quoted) return t.split(LINE_BREAK);
  out.push(t.slice(start));
  return crlf ? out.map((r) => r.replaceAll('\r\n', '\n')) : out;
};
// A record's separators outside its quoted cells.
const countOut = (r, c, sep = c) => scanText(r, sep, undefined, c).separators;
// An unquoted tab is padding only between a closing quote and the next delimiter or record end.
const hasTabSeparator = (record, sep) => {
  if (!record.includes('\t')) return false;
  if (!record.includes('"')) return true;
  let quoted = false, cellStart = true, afterQuote = false, quoteTab = false;
  for (let i = 0; i < record.length; i++) {
    const c = record[i];
    if (quoted) {
      if (c === '"') {
        if (record[i + 1] === '"') i++;
        else { quoted = false; afterQuote = true; }
      }
    } else if (c === sep) {
      cellStart = true;
      afterQuote = false;
      quoteTab = false;
    } else if (c === '"' && cellStart) {
      quoted = true;
      cellStart = false;
    } else if (c === '\t') {
      if (afterQuote) quoteTab = true;
      else return true;
    } else if (c !== ' ') {
      if (quoteTab) return true;
      cellStart = false;
      afterQuote = false;
    }
  }
  return false;
};
// Every record needs a semicolon and no more commas than semicolons (a decimal comma, 'A;1,5', ties).
const isSemicolonRecords = (rs) => rs.every((r) => {
  const semicolons = countOut(r, ';'), commas = countOut(r, ',', ';');
  return semicolons > 0 && commas <= semicolons && (!commas || countOut(r, ';', ',') > 0);
});
const hasTabRecords = (text, minimum = 1) => {
  if (!text.includes('\t')) return false;
  const records = textRecords(text, '\t').filter((r) => r.trim());
  const tabbed = records.filter((r) => r.includes('\t') && (!r.includes('"') || countOut(r, '\t') > 0));
  if (tabbed.length < minimum) return false;
  return ![',', ';'].some((sep) => {
    if (!text.includes(sep)) return false;
    const sepRecords = textRecords(text, sep).filter((r) => r.trim());
    if (!sepRecords.length) return false;
    const realTab = (r) => hasTabSeparator(r, sep);
    const tabCount = sepRecords.filter(realTab).length;
    // When every record has a real unquoted tab, keep TSV.
    if (tabCount === sepRecords.length) return false;
    if (sep === ';' && !isSemicolonRecords(sepRecords)) return false;
    const sepCount = sepRecords.filter((r) => countOut(r, sep) > 0).length;
    if (!sepCount) return false;
    const header = sepRecords[0];
    const headerHasSep = countOut(header, sep) > 0;
    if (tabCount === 0) return sepCount >= tabbed.length || headerHasSep;
    // A tabbed header without sep keeps TSV even when ragged rows contain sep.
    if (!headerHasSep) return false;
    if (!realTab(header)) return sepCount >= tabCount;
    // A comma before whitespace can be punctuation in the first cell of a ragged TSV.
    const proseCommaTsv = sep === ',' && tabCount >= 2 && sepRecords.every((r) => {
      const { lastSeparator: at } = scanText(r, ',');
      return at < 0 || ([' ', '\t'].includes(r[at + 1]) && !realTab(r.slice(0, at)));
    });
    return sepCount > tabCount && !proseCommaTsv;
  });
};
const hasMarkdownTable = (text) => {
  if (!text.includes('|')) return false;
  const ls = lines(text);
  const markdown = ls.every((l) => UNESCAPED_PIPE.test(l))
    && (ls.some(isMarkdownRule) || ls.every(isBorderedMarkdownRow));
  if (!markdown || !text.includes('"')) return markdown;
  // Pipes in quoted delimited cells can look like a Markdown table across physical lines.
  return ![',', '\t', ';'].some((sep) => {
    const records = [];
    let start = 0;
    const { quoted } = scanText(text, sep, (end, next) => {
      records.push(text.slice(start, end));
      start = next;
    });
    if (quoted) return false;
    records.push(text.slice(start));
    const nonEmpty = records.filter((r) => r.trim());
    const hasUnquotedPipe = (r) => countOut(r, '|', sep) > 0;
    if (nonEmpty.every((r) => !hasUnquotedPipe(r))) return true;
    return text.includes(sep) && nonEmpty.every((r) => countOut(r, sep) > 0)
      && !(nonEmpty.every(hasUnquotedPipe) && (nonEmpty.some(isMarkdownRule) || nonEmpty.every(isBorderedMarkdownRow)));
  });
};

// Rows of different lengths get empty cells at the end, so every row is as wide as the widest.
export const padRows = (rows) => {
  let width = 0;
  for (const row of rows) width = Math.max(width, row.length);
  return rows.map((r) => (r.length < width ? [...r, ...Array(width - r.length).fill('')] : r));
};

const stripHtmlNoise = (text) => {
  const source = String(text);
  if (!source.includes('-->') && !/<\/(?:style|script)\s*>/i.test(source)) return source;
  const opens = /<!--|<(style|script)\b/gi;
  const closes = { comment: /-->/g, style: /<\/style\s*>/gi, script: /<\/script\s*>/gi };
  let clean = '', copied = 0;
  for (let open; (open = opens.exec(source));) {
    const kind = open[1]?.toLowerCase() ?? 'comment', close = closes[kind];
    if (!close) continue;
    close.lastIndex = opens.lastIndex;
    if (!close.exec(source)) {
      // There is no closer of this kind in the rest of the text.
      closes[kind] = null;
      continue;
    }
    clean += source.slice(copied, open.index);
    copied = opens.lastIndex = close.lastIndex;
  }
  return clean + source.slice(copied);
};
const TABLE_START = /<table[\s>]/i;
const TABLE_END = /<\/table\s*>/i;
const HTML_TAG = /<\/?[a-z](?:[^<>"']|"[^"]*"|'[^']*')*>/gi;
const tableBounds = (text) => {
  const start = text.search(TABLE_START);
  const close = start < 0 ? null : TABLE_END.exec(text.slice(start));
  return { start, end: close ? start + close.index : text.length, close };
};
const BLOCK_END = /<\/(?:div|p|h[1-6]|section|article|header|footer|aside|main|nav|figure|figcaption|blockquote|ul|ol|li|dl|dt|dd|pre|hr)\s*>$/i;
// Count tab-terminated cells. At least one must end in text or inline markup.
const hasTwoTabCells = (text) => {
  let cells = 0, hasNonBlockCell = false;
  for (let start = 0, tab; (tab = text.indexOf('\t', start)) >= 0; start = tab + 1) {
    const cell = text.slice(start, tab).trim();
    if (!cell) continue;
    cells++;
    hasNonBlockCell ||= !BLOCK_END.test(cell);
    if (cells >= 2 && hasNonBlockCell) return true;
  }
  return false;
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
      const prefix = clean.slice(0, start), suffix = clean.slice(end + close[0].length);
      const wrapper = /^\s*<\/([a-z][a-z0-9-]*)\s*>/i.exec(suffix)?.[1].toLowerCase();
      let firstTab = prefix.indexOf('\t');
      const openWrappers = [];
      const prefixTagged = prefix.replace(HTML_TAG, (tag, at) => {
        // Keep the first real tab's offset in the same coordinates as the wrappers.
        const endOfTag = at + tag.length;
        if (firstTab >= at && firstTab < endOfTag) firstTab = prefix.indexOf('\t', endOfTag);
        const closing = tag.startsWith('</');
        if (wrapper && firstTab >= 0) {
          const name = /^<\/?([a-z][a-z0-9-]*)(?=[\s/>])/i.exec(tag)?.[1].toLowerCase();
          if (name === wrapper) {
            if (closing) openWrappers.pop();
            else if (!tag.endsWith('/>')) openWrappers.push(at);
          }
        }
        return closing ? tag.replace(/\s+/g, '') : '';
      });
      const beforeTagged = prefixTagged.split(LINE_BREAK).at(-1);
      const after = suffix.replace(HTML_TAG, (tag) => tag.startsWith('</') ? '' : '<').split(LINE_BREAK)[0].replace(/^ +/, '');
      const gt = beforeTagged.lastIndexOf('>'), beforeTail = beforeTagged.slice(gt + 1);
      const lastTab = beforeTail.lastIndexOf('\t');
      const prefixWithTagMarkers = prefix.replace(HTML_TAG, '<>');
      const quoted = prefixWithTagMarkers.includes('"') && [',', ';', '\t'].some((sep) => scanText(prefixWithTagMarkers, sep).quoted);
      // Tabs beside the table can be indentation or a caption. Require multiple TSV records, or explicit extra cells.
      const leadingTab = /^[ \r\n]*\t[ \t]*$/.test(prefix);
      const beforeTab = lastTab >= 0 && (gt >= 0 || /\S/.test(beforeTail.slice(0, lastTab)));
      const trailingTab = /^(?:" *)?\t/.test(after);
      const wrappedHtml = openWrappers.length > 0 && openWrappers[0] < firstTab;
      const beforeCells = !wrappedHtml && beforeTab && hasTwoTabCells(beforeTagged);
      const trailingSingleTsv = /^\t *"/.test(after) || (after.includes('\t') && countOut(after, '\t') > 1);
      const singleTsv = trailingSingleTsv || beforeCells || (!wrappedHtml && (leadingTab || beforeTab) && trailingTab);
      const tabular = (leadingTab || beforeTab || trailingTab)
        && hasTabRecords(prefixWithTagMarkers + 'X' + suffix.replace(HTML_TAG, '<>'), singleTsv ? 1 : 2);
      const delimited = /[,;]/.test(beforeTail) || /^[ \t]*(?:"[ \t]*)?[,;]/.test(after) || quoted || tabular;
      const table = clean.slice(start, end);
      if (!delimited && /<tr[\s>]/i.test(table) && /<t[dh][\s>]/i.test(table)) {
        const beside = UNESCAPED_PIPE.test(beforeTail)
          || UNESCAPED_PIPE.test(after.includes('<') ? after.slice(0, after.indexOf('<')) : after);
        return beside && hasMarkdownTable(t) ? 'markdown' : 'html';
      }
    }
  }
  if (hasMarkdownTable(t)) return 'markdown';
  if (hasTabRecords(t)) return 'tab';
  if (!t.includes(';')) return 'csv';
  const rs = textRecords(t, ';').filter((r) => r.trim());
  return isSemicolonRecords(rs) ? 'semicolon' : 'csv';
};

const splitMarkdownCells = (line) => {
  const s = line.trim(), cells = [];
  let start = s.startsWith('|') ? 1 : 0, slashes = 0;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (c === '|' && slashes % 2 === 0) {
      cells.push(s.slice(start, i));
      start = i + 1;
    }
    slashes = c === '\\' ? slashes + 1 : 0;
  }
  if (start < s.length || !cells.length) cells.push(s.slice(start));
  return cells.map((c) => c.trim().replace(/\\([\\|])/g, '$1'));
};

// Pipes between cells, edge pipes optional, its --- line (alignment colons and all) left out; \| is a pipe in a cell.
export const readMarkdownTable = (text) => padRows(
  lines(text).filter((l) => !isMarkdownRule(l)).map(splitMarkdownCells),
);

const ENTITY = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const words = (html) => html
  .replace(/<br\s*\/?>/gi, ' ')
  .replace(/<[^>]*(?:>|$)/g, (tag) => (tag.endsWith('>') ? '' : tag))
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITY[e.toLowerCase()] ?? m))
  .replace(/\s+/g, ' ')
  .trim();

// The first table's rows: each tr a row, its th and td the cells, nested markup reduced to its words, a colspan cell
// repeated that many times. Comments, styles and scripts (as a spreadsheet's clipboard carries) are left out.
export const readHtmlTable = (html) => {
  const clean = stripHtmlNoise(html), { start, end } = tableBounds(clean);
  const table = start < 0 ? clean : clean.slice(start, end);
  const rows = [], tail = table.lastIndexOf('>') + 1;
  // Find row openers where a '>' can close them, and keep any final plain text in its row.
  const rowHtml = table.slice(0, tail).split(/<tr\b[^>]*>/i).slice(1);
  if (rowHtml.length) rowHtml[rowHtml.length - 1] += table.slice(tail);
  for (const tr of rowHtml) {
    const row = [];
    for (const m of tr.matchAll(/<t([hd])\b([^>]*)>([\s\S]*?)(?=<t[hd]\b|<\/tr\s*>|$)|<t[hd]\b[^>]*$/gi)) {
      if (!m[1]) break;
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
