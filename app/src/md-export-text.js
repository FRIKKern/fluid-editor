// Export Markdown's Text and Accordion forms (ours, export-markdown.js): a Text table as a pipe table, a callout as a
// GitHub-style alert, an Accordion item as a <details> section, so tools that read GitHub's Markdown show them whole.
// An Add to calendar or Copy text link in a cell is written as words on one line (md-export-links.js, which imports nothing
// from here, so no module loop can form).
import { linkInline } from './md-export-links.js';
import { decodeHtmlText, HTML_PARTS, htmlAttribute } from './html-attributes.js';

const esc = (t) => String(t ?? '').replace(/([\\`*_[\]|<~])/g, '\\$1'); // < (a tag) and ~ (strikethrough) as text too
// Inline code as a code span: its words and spaces as written, as a backslash in a span is shown, not read (in a table cell
// only | is escaped, which GitHub reads there too), a line end as a space; fenced with one backtick more than its longest
// run, and padded with a space a reader takes off when it starts or ends with a backtick, or starts and ends with a space
// around other characters (a span of spaces alone is read as written).
export const codeSpan = (text, cell = false) => {
  const t = String(text).replace(/\r\n?|\n/g, ' ');
  if (!t) return '';
  // The longest run is found in a loop: Math.max(...runs) overflowed the stack on a span of some 100,000 runs.
  let n = 1;
  for (const [run] of t.matchAll(/`+/g)) n = Math.max(n, run.length + 1);
  const f = '`'.repeat(n);
  const pad = /^`|`$/.test(t) || (/^ .* $/.test(t) && /\S/.test(t)) ? ' ' : '';
  return `${f}${pad}${cell ? t.replace(/\|/g, '\\|') : t}${pad}${f}`;
};
const html = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Bold, italic and strike hug their words, as a rich paste writes them (md-html-paste.js): a reader takes '**word **' as
// two stars, not bold, so a space at a mark's edge goes outside it, and a mark around nothing is none. An opened mark waits
// for the next words and goes after the spaces they start with; flush writes the waiting marks where a link, code span,
// line break or block starts.
export function edgeMarks() {
  const open = [];
  const flush = () => { const m = open.join(''); open.length = 0; return m; };
  return {
    flush,
    waiting: () => open.length > 0,
    open: (mark) => { open.push(mark); },
    words: (w) => {
      if (!open.length || !/\S/.test(w)) return w;
      let k = 0;
      while (w[k] === ' ') k++;
      return w.slice(0, k) + flush() + w.slice(k);
    },
    close: (s, mark) => {
      if (open[open.length - 1] === mark) { open.pop(); return s; }
      let k = s.length;
      while (k && s[k - 1] === ' ') k--;
      return s.slice(0, k) + mark + s.slice(k);
    },
  };
}
const MARKS = { strong: '**', b: '**', em: '*', i: '*', s: '~~', del: '~~', strike: '~~' };
export const markOf = (name) => (Object.hasOwn(MARKS, name) ? MARKS[name] : null);

// A cell's Markdown as it is written: parts, with its trailing spaces counted apart. A mark closed late goes in before those
// spaces and a link's words are the parts after its start, so no step reads or copies the whole cell again (slicing the
// cell at each closed link or mark read a cell of 100,000 links or bold words again each time, for minutes). tails[i] is
// how many spaces end parts[i], -1 for a link's Markdown, which is read only when a mark must go before its spaces.
function cellText() {
  const parts = [], tails = [];
  let size = 0, spaces = 0;
  const push = (t, tail) => { parts.push(t); tails.push(tail); size += t.length; };
  const pushSpaces = () => { if (spaces) { push(' '.repeat(spaces), spaces); spaces = 0; } };
  return {
    get length() { return size + spaces; },
    // Words, marks and code spans: what ends them in spaces waits in the count.
    add(t) {
      let k = t.length;
      while (k && t[k - 1] === ' ') k--;
      if (!k) { spaces += t.length; return; }
      pushSpaces();
      push(k === t.length ? t : t.slice(0, k), 0);
      spaces = t.length - k;
    },
    // A mark before the spaces at the end: the parts ending in spaces give them to the count first.
    mark(m) {
      while (parts.length) {
        const i = parts.length - 1, p = parts[i];
        let k = p.length - tails[i];
        if (tails[i] < 0) for (k = p.length; k && p[k - 1] === ' ';) k--;
        if (k === p.length) { tails[i] = 0; break; }
        spaces += p.length - k;
        size -= p.length - k;
        if (k) { parts[i] = p.slice(0, k); tails[i] = 0; break; }
        parts.pop();
        tails.pop();
      }
      push(m, 0);
    },
    // A link: the words from at on become linkInline's Markdown for them.
    link(at, href) {
      let words = ' '.repeat(size + spaces - Math.max(at, size));
      if (at >= size) spaces = at - size;
      else {
        spaces = 0;
        while (size > at) {
          const p = parts.pop();
          tails.pop();
          size -= p.length;
          if (size >= at) words = p + words;
          else {
            const keep = at - size;
            push(p.slice(0, keep), -1);
            words = p.slice(keep) + words;
          }
        }
      }
      const t = linkInline(words, href, true);
      if (t) { pushSpaces(); push(t, -1); }
    },
    text: () => parts.join('') + ' '.repeat(spaces),
  };
}

// One cell's HTML on one line: bold, italic, strike, code and links kept, a line break as <br>, | escaped.
function cellMarkdown(inner) {
  const s = cellText(), links = [], marks = edgeMarks();
  let code = null;
  const endCode = () => { if (code != null) { s.add(codeSpan(code, true)); code = null; } };
  for (const [, tag, text] of String(inner).matchAll(HTML_PARTS)) {
    if (text != null) { if (code != null) code += decodeHtmlText(text); else s.add(marks.words(esc(decodeHtmlText(text).replace(/\s+/g, ' ')))); continue; }
    const m = /^<(\/?)([a-z][\w:.-]*)/i.exec(tag);
    if (!m) continue;
    const close = !!m[1], name = m[2].toLowerCase(), mark = markOf(name);
    if (code != null && name !== 'code' && name !== 'br') continue; // marks inside a code span would show as written
    // Closed on no words, close gives '' for a mark still waiting to be written (none is written) and the mark otherwise.
    if (mark) { if (!close) marks.open(mark); else if (marks.close('', mark)) s.mark(mark); continue; }
    if (/^(?:code|br|p|div|li|a)$/.test(name)) s.add(marks.flush());
    if (name === 'code') { if (!close) code ??= ''; else endCode(); }
    else if (name === 'br') { if (code != null) code += ' '; else s.add('<br>'); }
    else if ((name === 'p' || name === 'div' || name === 'li') && close) s.add('<br>');
    else if (name === 'a') {
      if (!close) links.push({ href: htmlAttribute(tag, 'href'), at: s.length });
      else {
        const l = links.pop();
        if (l?.href) s.link(l.at, l.href);
      }
    }
  }
  endCode();
  return trimBreaks(s.text());
}
// A cell without the line breaks and spaces at its ends, in one pass from each end (a regex of nested \s* runs backtracks
// exponentially on '<br> <br> … x'). A '\<br>' is typed words, not a break: an odd run of backslashes escapes its '<'.
function trimBreaks(s) {
  const space = (c) => /\s/.test(c);
  let a = 0, b = s.length;
  for (;;) {
    while (a < b && space(s[a])) a++;
    if (s.startsWith('<br>', a)) a += 4; else break;
  }
  for (;;) {
    while (b > a && space(s[b - 1])) b--;
    if (b - 4 < a || !s.startsWith('<br>', b - 4)) break;
    let k = b - 4;
    while (k > a && s[k - 1] === '\\') k--;
    if ((b - 4 - k) % 2) break;
    b -= 4;
  }
  return s.slice(a, b);
}

const ALIGN = { left: ':---', center: ':---:', right: '---:' };
const alignOf = (tag) => {
  const a = (htmlAttribute(tag, 'align') || /text-align\s*:\s*(left|center|right)/i.exec(htmlAttribute(tag, 'style') || '')?.[1] || '').toLowerCase();
  return ALIGN[a] || '---';
};

// The parts /<tr\b[^>]*>([\s\S]*?)(?=<\/tr>|<tr\b|<\/table>)/gi finds, as [tag, inner] (for cells, with $ in the lookahead,
// the parts /(<t[hd]\b[^>]*>)([\s\S]*?)(?=<\/t[hd]>|<t[hd]\b|$)/gi finds), read once from the start. The regex tried every
// later <tr again when a tag had no > or a row no end after it, each try reading the rest of the table: a later start
// finds the same > and the same lack of an end, so the reading stops there.
const ROW = /<tr\b/gi, ROW_END = /<\/tr>|<tr\b|<\/table>/gi, CELL = /<t[hd]\b/gi, CELL_END = /<\/t[hd]>|<t[hd]\b/gi;
function tagged(t, open, end, toEnd) {
  const found = [];
  for (let from = 0; ;) {
    open.lastIndex = from;
    const m = open.exec(t);
    if (!m) break;
    const gt = t.indexOf('>', m.index + 3);
    if (gt < 0) break;
    end.lastIndex = gt + 1;
    const e = end.exec(t), stop = e ? e.index : toEnd ? t.length : -1;
    if (stop < 0) break;
    found.push([t.slice(m.index, gt + 1), t.slice(gt + 1, stop)]);
    from = stop;
  }
  return found;
}

// A <table> as a pipe table: the first row (its th cells, or its first td row) is the header, the columns aligned as the
// header's cells are. null for a table Markdown cannot hold: a merged cell (colspan or rowspan), a table inside, or no rows.
export function tableMarkdown(tableHtml) {
  const t = String(tableHtml || '');
  if (/<table\b/i.test(t.replace(/^\s*<table\b/i, ''))) return null;
  const rows = [];
  for (const [, tr] of tagged(t, ROW, ROW_END, false)) {
    const cells = tagged(tr, CELL, CELL_END, true);
    if (cells.some(([tag]) => Number(htmlAttribute(tag, 'colspan') || 1) > 1 || Number(htmlAttribute(tag, 'rowspan') || 1) > 1)) return null;
    if (cells.length) rows.push(cells.map(([tag, inner]) => ({ md: cellMarkdown(inner), align: alignOf(tag) })));
  }
  if (!rows.length) return null;
  let width = 0;
  for (const r of rows) width = Math.max(width, r.length);
  const line = (r) => `| ${Array.from({ length: width }, (_, i) => r[i]?.md ?? '').join(' | ')} |`;
  return [line(rows[0]), `| ${Array.from({ length: width }, (_, i) => rows[0][i]?.align ?? '---').join(' | ')} |`, ...rows.slice(1).map(line)].join('\n');
}

// A Text callout's kind as GitHub's alert word: Note, Tip, Important and Warning as themselves, Success as Tip, the rest Note.
const ALERT = { note: 'NOTE', tip: 'TIP', success: 'TIP', important: 'IMPORTANT', warning: 'WARNING' };

// A callout as a GitHub-style alert: the marker, the title in bold (none when the callout has none), then the words.
export function alertMarkdown(kind, title, body) {
  const lines = [`[!${ALERT[kind] || 'NOTE'}]`, ...(String(title ?? '').trim() ? [`**${esc(String(title).trim())}**`] : []), ...(String(body ?? '').trim() ? String(body).trim().split('\n') : [])];
  return lines.map((l) => (l ? `> ${l}` : '>')).join('\n');
}

// An Accordion item as a section GitHub's Markdown opens and shuts: its title as the summary, its words (Markdown) inside.
export function detailsMarkdown(title, body) {
  const b = String(body ?? '').trim();
  return `<details>\n<summary>${html(title)}</summary>\n${b ? `\n${b}\n` : ''}\n</details>`;
}
