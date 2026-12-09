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
const isSingleLineBorderedRow = (line) => !LINE_BREAK.test(line) && isBorderedMarkdownRow(line);
// Detection and reading use the same rule for quotes at the start of a cell.
const isPadding = (c, sep) => sep === ',' ? /\s/.test(c) : c === ' ' || (sep !== '\t' && c === '\t');
const scanText = (t, sep, recordEnd, count = sep) => {
  let quoted = false, cellStart = true, afterQuote = false, invalidQuote = false;
  let crlf = false, separators = 0, lastSeparator = -1, quoteStart = -1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"') {
        if (t[i + 1] === '"') i++;
        else { quoted = false; afterQuote = true; }
      }
    }
    else if (c === '"' && cellStart) {
      quoted = true;
      cellStart = false;
      quoteStart = i;
    }
    else if (c === '\n' || c === '\r') {
      const end = i;
      if (c === '\r' && t[i + 1] === '\n') {
        crlf = true;
        i++;
      }
      recordEnd?.(end, i + 1);
      afterQuote = false;
      cellStart = true;
    }
    else {
      if (c === sep) {
        afterQuote = false;
        cellStart = true;
      } else if (!isPadding(c, sep)) {
        cellStart = false;
        if (afterQuote) {
          afterQuote = false;
          invalidQuote = true;
          // The TSV cell reader treats a malformed quoted field as literal text. Rescan its tabs too.
          if (sep === '\t') {
            i = quoteStart;
            continue;
          }
        }
      }
      if (c === count) { separators++; lastSeparator = i; }
    }
  }
  return { quoted, invalidQuote, crlf, separators, lastSeparator };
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
const tabSeparatorOf = (record, sep) => {
  if (!record.includes('\t')) return '';
  if (!record.includes('"')) return 'tab';
  let quoted = false, cellStart = true, afterQuote = false, quoteTab = false, quotedTab = false;
  let closedSeparator = false;
  for (let i = 0; i < record.length; i++) {
    const c = record[i];
    if (quoted) {
      if (c === '"') {
        if (record[i + 1] === '"') i++;
        else { quoted = false; afterQuote = true; }
      } else if (c === '\t') {
        quotedTab = true;
      }
    } else if (c === sep) {
      closedSeparator ||= afterQuote;
      cellStart = true;
      afterQuote = false;
      quoteTab = false;
      quotedTab = false;
    } else if (c === '"' && cellStart) {
      quoted = true;
      cellStart = false;
    } else if (c === '\t') {
      if (afterQuote) quoteTab = true;
      else return 'tab';
    } else if (!isPadding(c, sep)) {
      if (quoteTab || (afterQuote && quotedTab)) return 'tab';
      cellStart = false;
      afterQuote = false;
      quotedTab = false;
    }
  }
  if (!quoted || !quotedTab) return '';
  return closedSeparator ? 'recoverable' : 'tab';
};
// A separator after a closed header cell can identify CSV even when the next quote is left open.
export const hasRecoverableCsvHeader = (header, sep) => tabSeparatorOf(header, sep) === 'recoverable';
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
    const [header] = sepRecords;
    if (!header) return false;
    const headerTab = tabSeparatorOf(header, sep) === 'tab';
    // A TSV header keeps tabs exposed by malformed quotes in later records.
    const tabCount = sepRecords.filter((r, i) => i === 0 ? headerTab : tabSeparatorOf(r, sep)).length;
    // When every record has a real unquoted tab, keep TSV.
    if (tabCount === sepRecords.length) return false;
    if (sep === ';' && !isSemicolonRecords(sepRecords)) return false;
    const sepCount = sepRecords.filter((r) => countOut(r, sep) > 0).length;
    if (!sepCount) return false;
    const headerHasSep = countOut(header, sep) > 0;
    if (tabCount === 0) return sepCount >= tabbed.length || headerHasSep;
    // A tabbed header without sep keeps TSV even when ragged rows contain sep.
    if (!headerHasSep) return false;
    if (!headerTab) return sepCount >= tabCount;
    // A comma before whitespace can be punctuation in the first cell of a ragged TSV.
    const proseCommaTsv = sep === ',' && tabCount >= 2 && sepRecords.every((r) => {
      const { lastSeparator: at } = scanText(r, ',');
      return at < 0 || ([' ', '\t'].includes(r[at + 1]) && !tabSeparatorOf(r.slice(0, at), sep));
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
    const { quoted, invalidQuote } = scanText(text, sep, (end, next) => {
      records.push(text.slice(start, end));
      start = next;
    });
    if (quoted || invalidQuote) return false;
    records.push(text.slice(start));
    const nonEmpty = records.filter((r) => r.trim());
    const hasUnquotedPipe = (r) => countOut(r, '|', sep) > 0;
    if (nonEmpty.every((r) => !hasUnquotedPipe(r))) return true;
    return text.includes(sep) && nonEmpty.every((r) => countOut(r, sep) > 0)
      && !(nonEmpty.every(hasUnquotedPipe) && (nonEmpty.some(isMarkdownRule) || nonEmpty.every(isSingleLineBorderedRow)));
  });
};

// Rows of different lengths get empty cells at the end, so every row is as wide as the widest.
export const padRows = (rows) => {
  let width = 0;
  for (const row of rows) width = Math.max(width, row.length);
  return rows.map((r) => (r.length < width ? [...r, ...Array(width - r.length).fill('')] : r));
};

const ASCII_LETTER = /[a-z]/i;
const matchHtmlTag = (text, start, dead) => {
  if (text[start] !== '<') return -1;
  const first = start + (text[start + 1] === '/' ? 2 : 1);
  if (first >= text.length || !ASCII_LETTER.test(text[first])) return -1;
  for (let i = first + 1; i < text.length; i++) {
    const c = text[i];
    if (c === '>') return i + 1;
    if (c === '<') break;
    if (c === '"' || c === "'") {
      i = text.indexOf(c, i + 1);
      // After a failed tag, a retry can reach the same quote and its already-scanned tail.
      if (i < 0 || dead.has(i)) break;
      dead.add(i);
    }
  }
  return -1;
};
const forEachHtmlTag = (text, visit) => {
  const lastGt = text.lastIndexOf('>'), dead = new Set();
  for (let at = text.indexOf('<'); at >= 0 && at < lastGt;) {
    const end = matchHtmlTag(text, at, dead);
    if (end >= 0 && visit(text.slice(at, end), at, end) === false) return;
    at = text.indexOf('<', end < 0 ? at + 1 : end);
  }
};
const replaceHtmlTags = (text, fn) => {
  const parts = [];
  let copied = 0;
  forEachHtmlTag(text, (tag, start, end) => {
    parts.push(text.slice(copied, start), fn(tag, start, end));
    copied = end;
  });
  parts.push(text.slice(copied));
  return parts.join('');
};
// The row and cell readers need the tag boundary, but angle brackets inside attributes are just text.
const maskAttributeBrackets = (text) => replaceHtmlTags(text,
  (tag) => '<' + tag.slice(1, -1).replace(/[<>]/g, '_') + '>');

const RAW_TAG = /^<(style|script)(?=[\s/>])/i;
const RAW_END = /<\/(?:style|script)\s*>/i;
const stripHtmlNoise = (text) => {
  const source = String(text);
  if (!source.includes('-->') && !RAW_END.test(source)) return source;
  const closes = { comment: /-->/g, style: /<\/style\s*>/gi, script: /<\/script\s*>/gi };
  const lastGt = source.lastIndexOf('>'), dead = new Set(), parts = [];
  let copied = 0;
  for (let at = source.indexOf('<'); at >= 0 && at < lastGt;) {
    const comment = source.startsWith('<!--', at);
    const end = comment ? at + 4 : matchHtmlTag(source, at, dead);
    const kind = comment ? 'comment' : end >= 0 && RAW_TAG.exec(source.slice(at, end))?.[1].toLowerCase();
    const close = closes[kind];
    let next = end < 0 || comment ? at + 1 : end;
    if (close) {
      close.lastIndex = end;
      if (close.exec(source)) {
        parts.push(source.slice(copied, at));
        copied = next = close.lastIndex;
      } else {
        // Later openers of this kind cannot have a closer either.
        closes[kind] = null;
      }
    }
    at = source.indexOf('<', next);
  }
  parts.push(source.slice(copied));
  return parts.join('');
};
const TABLE_START = /^<table[\s>]/i;
const TABLE_END = /^<\/table\s*>$/i;
const tableBounds = (text) => {
  let start = -1, innerStart = -1, end = text.length, close = null;
  forEachHtmlTag(text, (tag, at, next) => {
    if (start < 0 && TABLE_START.test(tag)) {
      start = at;
      innerStart = next;
    } else if (start >= 0 && TABLE_END.test(tag)) {
      end = at;
      close = [tag];
      return false;
    }
  });
  return { start, innerStart, end, close };
};
const VOID_TAG = /^<(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)(?=[\s/>])/i;
const htmlTagInfo = (tag) => {
  const name = /^<\/?([a-z][a-z0-9-]*)(?=[\s/>])/i.exec(tag)?.[1].toLowerCase();
  const closing = tag.startsWith('</');
  const selfClosing = !closing && (tag.endsWith('/>') || VOID_TAG.test(tag));
  return { name, closing, selfClosing };
};
const pushTag = (stack, counts, item, name) => {
  stack.push(item);
  counts.set(name, (counts.get(name) ?? 0) + 1);
};
const popTag = (stack, counts, name) => {
  // Unmatched closing tags leave the stack alone. Each opener is popped at most once.
  if (!counts.get(name)) return null;
  while (stack.length) {
    const top = stack.pop();
    const topName = typeof top === 'string' ? top : top.name;
    const left = counts.get(topName) - 1;
    if (left) counts.set(topName, left);
    else counts.delete(topName);
    if (topName === name) return top;
  }
  return null;
};
const lastTextTab = (text, limit) => {
  let lastTab = text.lastIndexOf('\t', limit - 1);
  if (lastTab < 0 || lastTab >= limit) return -1;
  let textStart = 0, lastTextTab = -1;
  // Scan whole tags so an attribute can cross the line break.
  forEachHtmlTag(text, (_tag, at, end) => {
    if (at > lastTab) return false;
    const tab = text.slice(textStart, at).lastIndexOf('\t');
    if (tab >= 0) lastTextTab = textStart + tab;
    if (lastTab < end) {
      lastTab = lastTextTab;
      return false;
    }
    textStart = end;
  });
  return lastTab;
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

// A single-line table and a populated TSV cell can form a header for rows with empty leading cells.
// Strip indentation elsewhere so prose and HTML tags do not supply extra TSV records.
const htmlTabEvidence = (before, after, singleLineTable) => {
  const tableLineStart = Math.max(before.lastIndexOf('\r'), before.lastIndexOf('\n')) + 1;
  let tabbedTail = false;
  if (singleLineTable && !before.trim() && /^ *\t/.test(after)) {
    const [tableTail, ...following] = textRecords(after, '\t');
    tabbedTail = following.length > 0 && tableTail.trim() !== '' && !tableTail.includes('<>')
      && following.every((record) => !record.trim() || (!record.includes('<>') && countOut(record, '\t') > 0));
  }
  return (before + 'X' + after).replace(/(?<![^\r\n])[ \t]+/g, (indent, at) =>
    at === tableLineStart || (tabbedTail && at > before.length) ? indent : '');
};

// 'html', 'markdown', 'tab', 'semicolon' or 'csv' (the plain comma reader, as before).
export const tableKindOf = (text) => {
  const t = String(text ?? '');
  const head = t.trimStart();
  // A plain caption can occupy its own line above an HTML fragment.
  if (head.startsWith('<') || /^[^<",;|\t\r\n]+[\r\n][\r\n \t]*</.test(head)) {
    const clean = stripHtmlNoise(t);
    const { start, innerStart, end, close } = tableBounds(clean);
    if (close) {
      // Ignore opening wrappers before the table and closing wrappers after it. Keep sibling tag boundaries
      // so punctuation in their text does not look like a separator beside the table.
      const tableEnd = end + close[0].length;
      const prefix = clean.slice(0, start), suffix = clean.slice(tableEnd);
      let firstTab = prefix.indexOf('\t');
      const openTags = [], openCounts = new Map();
      const prefixTagged = replaceHtmlTags(prefix, (tag, at, endOfTag) => {
        // Keep the first real tab's offset in the same coordinates as the wrappers.
        if (firstTab >= at && firstTab < endOfTag) firstTab = prefix.indexOf('\t', endOfTag);
        const { name, closing, selfClosing } = htmlTagInfo(tag);
        if (name && !selfClosing) {
          if (closing) popTag(openTags, openCounts, name);
          else pushTag(openTags, openCounts, { name, at }, name);
        }
        return closing ? tag.replace(/\s+/g, '') : selfClosing && name ? '</' + name + '>' : '';
      });
      let wrappedPrefix = false, wrappedSuffix = false, wrapperEnd = -1;
      const suffixBreak = suffix.search(LINE_BREAK);
      const suffixLineEnd = suffixBreak < 0 ? suffix.length : suffixBreak;
      if (openTags.length > 0 && (firstTab >= 0 || suffix.includes('\t'))) {
        const lastSuffixLineTab = lastTextTab(suffix, suffixLineEnd);
        const tabLineStart = Math.max(prefix.lastIndexOf('\n', firstTab), prefix.lastIndexOf('\r', firstTab)) + 1;
        const tabLineContent = tabLineStart + prefix.slice(tabLineStart).search(/\S/);
        const suffixOpen = [], suffixCounts = new Map();
        forEachHtmlTag(suffix, (tag, at, endOfTag) => {
          const { name, closing, selfClosing } = htmlTagInfo(tag);
          if (!name || selfClosing) return;
          if (!closing) {
            pushTag(suffixOpen, suffixCounts, name, name);
            return;
          }
          if (popTag(suffixOpen, suffixCounts, name) !== null) return;
          const open = popTag(openTags, openCounts, name);
          if (!open) return;
          if (firstTab >= 0 && (open.at < firstTab || open.at === tabLineContent)) wrappedPrefix = true;
          if (lastSuffixLineTab >= 0 && at > lastSuffixLineTab) wrappedSuffix = true;
          wrapperEnd = endOfTag;
          if (!openTags.length) return false;
        });
      }
      const beforeTagged = prefixTagged.split(LINE_BREAK).at(-1);
      const after = replaceHtmlTags(suffix, (tag) => tag.startsWith('</') ? '' : '<').split(LINE_BREAK)[0].replace(/^ +/, '');
      const gt = beforeTagged.lastIndexOf('>'), beforeTail = beforeTagged.slice(gt + 1);
      const lastTab = beforeTail.lastIndexOf('\t');
      const tagMarker = () => '<>';
      const prefixWithTagMarkers = replaceHtmlTags(prefix, tagMarker);
      const exterior = wrapperEnd < 0 ? '' : replaceHtmlTags(suffix.slice(wrapperEnd), tagMarker);
      const [exteriorTail, ...exteriorLines] = exterior.split(LINE_BREAK);
      const exteriorTailTab = exteriorTail.includes('\t');
      const exteriorTab = exteriorTailTab || exteriorLines.some((line) => line.trimStart().includes('\t'));
      const wrappedAll = wrapperEnd >= 0 && (wrappedPrefix || firstTab < 0) && !exteriorTab;
      const quoted = prefixWithTagMarkers.includes('"') && [',', ';', '\t'].some((sep) => scanText(prefixWithTagMarkers, sep).quoted);
      // Tabs beside the table can be indentation or a caption. Require multiple TSV records, or explicit extra cells.
      const leadingTab = /^[ \r\n]*\t[ \t]*$/.test(prefix);
      const beforeTab = lastTab >= 0 && (gt >= 0 || /\S/.test(beforeTail.slice(0, lastTab)));
      const trailingTab = /^(?:" *)?\t/.test(after);
      const beforeCells = !wrappedPrefix && beforeTab && hasTwoTabCells(beforeTagged);
      const trailingSingleTsv = !wrappedSuffix && (/^\t *"/.test(after) || (after.includes('\t') && countOut(after, '\t') > 1));
      const exteriorCell = exteriorTailTab && wrapperEnd <= suffixLineEnd && lastTab >= 0;
      const singleTsv = trailingSingleTsv || beforeCells || exteriorCell
        || (!wrappedPrefix && !wrappedSuffix && (leadingTab || beforeTab) && trailingTab);
      // Removing HTML noise can hide line breaks that the TSV reader would still see.
      const tabular = !wrappedAll && (leadingTab || beforeTab || trailingTab || exteriorTab)
        && hasTabRecords(htmlTabEvidence(prefixWithTagMarkers, replaceHtmlTags(suffix, tagMarker),
          t === clean && !LINE_BREAK.test(clean.slice(start, tableEnd))), singleTsv ? 1 : 2);
      const delimited = /[,;]/.test(beforeTail) || /^[ \t]*(?:"[ \t]*)?[,;]/.test(after) || quoted || tabular;
      const table = maskAttributeBrackets(clean.slice(innerStart, end));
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

const colspanOf = (attrs) => {
  for (const [, name, q1, q2, bare] of attrs.matchAll(/([^\s"'/>=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
    if (name.toLowerCase() === 'colspan') {
      return Math.min(100, Math.max(1, Number(/^\s*(\d+)/.exec(q1 ?? q2 ?? bare ?? '')?.[1]) || 1));
    }
  }
  return 1;
};

// The first table's rows: each tr a row, its th and td the cells, nested markup reduced to its words, a colspan cell
// repeated that many times. Comments, styles and scripts (as a spreadsheet's clipboard carries) are left out.
export const readHtmlTable = (html) => {
  const clean = stripHtmlNoise(html), { innerStart, end } = tableBounds(clean);
  const table = maskAttributeBrackets(innerStart < 0 ? clean : clean.slice(innerStart, end));
  const rows = [], tail = table.lastIndexOf('>') + 1;
  // Find row openers where a '>' can close them, and keep any final plain text in its row.
  const rowHtml = table.slice(0, tail).split(/<tr\b[^>]*>/i).slice(1);
  if (rowHtml.length) rowHtml[rowHtml.length - 1] += table.slice(tail);
  for (const tr of rowHtml) {
    const row = [];
    for (const m of tr.matchAll(/<t([hd])\b([^>]*)>([\s\S]*?)(?=<t[hd]\b|<\/tr\s*>|$)|<t[hd]\b[^>]*$/gi)) {
      if (!m[1]) break;
      const span = colspanOf(m[2]);
      const cell = words(m[3]);
      for (let i = 0; i < span; i++) row.push(cell);
    }
    if (row.length) rows.push(row);
  }
  return padRows(rows);
};

// Records split at sep. A double-quoted cell may hold sep or a line break, with its quotes doubled.
const cellRe = (sep) => {
  const s = sep === '\t' ? '\\t' : sep.replace(/[\\^$.*+?()[\]{}|-]/g, '\\$&');
  const padding = sep === ',' ? '[^\\S\\r\\n]*' : sep === '\t' ? '[ ]*' : '[ \\t]*';
  return new RegExp(`${padding}(?:"((?:[^"]|"")*)"${padding}|([^${s}]*))(${s}|$)`, 'y');
};
export const readDelimitedRecords = (text, sep) => {
  const re = cellRe(sep);
  return textRecords(text, sep).filter((record) => record.trim()).map((record) => {
    const cells = [];
    let m, quoted = 0;
    re.lastIndex = 0;
    do {
      m = re.exec(record);
      if (m[1] !== undefined) { quoted++; cells.push(m[1].replaceAll('""', '"')); }
      else cells.push(m[2].trim());
    } while (m[3] === sep);
    return { cells, quoted };
  });
};
export const readDelimited = (text, sep) => padRows(
  readDelimitedRecords(text, sep).map(({ cells }) => cells),
);

// Rows for a text of any kind but plain CSV, or null for plain CSV (read by dialogs.js parseCsv).
export const readTableText = (text, kind = tableKindOf(text)) => (
  kind === 'html' ? readHtmlTable(text)
    : kind === 'markdown' ? readMarkdownTable(text)
      : kind === 'tab' ? readDelimited(text, '\t')
        : kind === 'semicolon' ? readDelimited(text, ';')
          : null);
