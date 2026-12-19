// Moving a part of a Markdown text from the Code Editor view's Outline (ours, not read on the oracle): a heading's part is
// its line and every line under it up to the next heading of the same or a higher level, so its subheadings go with it.
import { markdownLineKinds } from './markdown.js';

// An ATX heading line, read as /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/ reads it, in one pass: that
// pattern tried every end of its lazy text against the rest of the line, so a long run of spaces or tabs inside a
// heading took time with its square (40,000 took about 3 s). [the line, its #s, its text or undefined], or null.
const WS = (c) => c === ' ' || c === '\t';
function atxOf(l) {
  let s = 0;
  while (s < l.length && l[s] === ' ') s++;
  if (s > 3 || l[s] !== '#') return null;
  let h = s;
  while (h < l.length && l[h] === '#') h++;
  if (h - s > 6) return null;
  const rest = l.slice(h);
  if (!rest) return [l, l.slice(s, h), undefined];
  if (!WS(rest[0]) || /[\n\r\u2028\u2029]/.test(rest)) return null;
  let w = 0;
  while (w < rest.length && WS(rest[w])) w++;
  // The text ends where the rest is only spaces and tabs, or where it is spaces or tabs, #s and spaces or tabs.
  let e = rest.length;
  while (e > w && WS(rest[e - 1])) e--;
  let k = e;
  while (k > w && rest[k - 1] === '#') k--;
  let b = k;
  while (b > w && WS(rest[b - 1])) b--;
  return [l, l.slice(s, h), rest.slice(w, k < e && b < k ? b : e)];
}
const SETEXT = /^ {0,3}(=+|-+) *$/;
// A line that starts a block of its own, so it is no paragraph line a Setext underline could make a heading of.
const STARTS = /^ {0,3}(?:#{1,6}(?:[ \t]|$)|>|[-+*](?:[ \t]|$)|\d{1,9}[.)](?:[ \t]|$)|([-*_])(?: *\1){2,} *$|<)/;

// The headings of a Markdown text, in order: { line (0-based), level, text }. Lines on or in a code fence are never
// headings; a Setext heading is found on its paragraph's first line.
export function headingsOf(text) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const out = [];
  let para = null; // the first line of the open paragraph
  lines.forEach((l, i) => {
    if (kinds[i]) { para = null; return; }
    const atx = atxOf(l);
    if (atx) { para = null; if (atx[2]?.trim()) out.push({ line: i, level: atx[1].length, text: atx[2].trim() }); return; }
    const set = l.match(SETEXT);
    if (set && para != null) {
      const t = lines.slice(para, i).map((p) => p.trim()).join(' ');
      out.push({ line: para, level: set[1][0] === '=' ? 1 : 2, text: t });
      para = null;
      return;
    }
    if (!l.trim() || /^ {4}/.test(l) && para == null || STARTS.test(l)) { para = null; return; }
    if (para == null) para = i;
  });
  return out;
}

// The lines of a text, without the empty piece after a closing line break.
const linesOf = (text) => { const l = String(text).replace(/\r\n?/g, '\n').split('\n'); return { l: l.at(-1) === '' ? l.slice(0, -1) : l, nl: l.length > 1 && l.at(-1) === '' }; };
const blank = (s) => !s?.trim();

// The part a heading on `line` heads, as its first and last lines; last is true when it runs to the text's end. A line
// that is no heading (a line in a code fence among them) heads no part: null.
export function sectionOf(text, line) {
  const heads = headingsOf(text), n = heads.findIndex((h) => h.line === line);
  if (n < 0) return null;
  const next = heads.slice(n + 1).find((h) => h.level <= heads[n].level), end = linesOf(text).l.length;
  return { from: line, to: (next ? next.line : end) - 1, last: !next };
}

// The text with the part the heading on `from` heads put before the heading on `before` (a line past the end: at the
// end), and the line its heading lands on; null when there is no such heading or it lands inside its own part. The
// blank lines between parts stay between parts, as many as were above the moved heading.
export function moveSectionAt(text, from, before) {
  const sec = sectionOf(text, from), { l, nl } = linesOf(text);
  if (!sec) return null;
  before = Math.min(before, l.length);
  if (before >= sec.from && before <= sec.to + 1) return null;
  const block = l.slice(sec.from, sec.to + 1);
  let k = 0;
  while (block.length > 1 && blank(block.at(-1))) { block.pop(); k++; }
  let g = 0;
  for (let i = from - 1; i >= 0 && blank(l[i]); i--) g++;
  if (!from) g = k;
  const rest = [...l.slice(0, sec.from), ...l.slice(sec.to + 1)];
  if (sec.last) { while (rest.length && blank(rest.at(-1))) rest.pop(); rest.push(...Array(k).fill('')); }
  const gap = Array(g).fill('');
  let out, at;
  if (before === l.length) {
    let t = 0;
    while (t < rest.length && blank(rest[rest.length - 1 - t])) t++;
    const body = rest.slice(0, rest.length - t);
    at = body.length + (body.length ? g : 0);
    out = [...body, ...(body.length ? gap : []), ...block, ...rest.slice(rest.length - t)];
  } else {
    at = before < from ? before : before - (sec.to + 1 - sec.from);
    out = [...rest.slice(0, at), ...block, ...gap, ...rest.slice(at)];
  }
  return { text: out.join('\n') + (nl ? '\n' : ''), line: at };
}
export const moveSection = (text, from, before) => moveSectionAt(text, from, before)?.text ?? String(text);
