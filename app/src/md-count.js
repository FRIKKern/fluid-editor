// A Markdown text's words and reading time for the Code Editor view's status line (ours, code-goto.js). Words are what the
// page shows: link and image addresses, heading marks, list bullets, emphasis marks, table pipes and HTML tags are not
// words; a fenced code block's words are. A number is a word, and well-known is one word.
const WORD = /[\p{L}\p{N}]+(?:['’.,\-][\p{L}\p{N}]+)*/gu;
// What the page does not show as text: an HTML tag (< then a tag name, or / and one), an autolink (<https://…>, <a@b.co>)
// or a doctype. A lone < or > is text the page shows (x < 5 and y > 3, i < n in code), so the words between stay. A quoted
// attribute value may hold a > (title="x > y"). No part runs past the next <, so a line of many open < is read once.
const TAG = /<\/?([A-Za-z][A-Za-z\d-]*)(?:[\s/](?:"[^"<\n]*"|'[^'<\n]*'|[^<>"'\n])*)?>|<[A-Za-z][A-Za-z\d+.-]{1,31}:[^\s<>]*>|<[^\s@<>]+@[^\s<>]+>|<![A-Za-z][^<>\n]*>/g;
// An opening tag written straight after a letter or digit is a generic type (Vector<T>, Promise<void>), not HTML, unless
// it names an element the page writes (line<br>next, a<b>b</b>).
const HTML_NAMES = new Set(('a abbr b bdi bdo big blockquote br button caption cite code dd del details dfn div dl dt em '
  + 'figcaption figure font h1 h2 h3 h4 h5 h6 hr i img input ins kbd label li mark ol p pre q s samp small span strike '
  + 'strong sub summary sup table tbody td tfoot th thead time tr tt u ul var wbr').split(' '));
const GLUED = /[\p{L}\p{N}]$/u;
const dropTag = (m, name, at, s) => (name && m[1] !== '/' && GLUED.test(s.slice(Math.max(0, at - 2), at)) && !HTML_NAMES.has(name.toLowerCase()) ? m : ' ');
// Comments go in one pass: an unclosed <!-- and everything after it stays, as the page shows it.
function dropComments(s) {
  let out = '', i = 0;
  for (;;) {
    const open = s.indexOf('<!--', i), close = open < 0 ? -1 : s.indexOf('-->', open + 4);
    if (close < 0) return out + s.slice(i);
    out += `${s.slice(i, open)} `;
    i = close + 3;
  }
}

export function mdWordCount(text) {
  const shown = dropComments(String(text ?? ''))
    .replace(/^[ \t]*(?:```|~~~).*$/gm, ' ')
    // A definition's line ([label]: address). With the m flag a line also starts after a \r, U+2028 or U+2029, which the
    // label may run through, so the old /^[ \t]*\[[^\]\n]+\]:.*$/gm read on from every such line's [ to the same next ] or
    // line feed: 40,000 lines of '[a' ended by \r took about 4 s. The look back drops a line whose [ has an earlier line's [
    // before it with no ] or line feed between: the scan tried that earlier [ first, it reaches the same ] or line feed,
    // and it failed (had it matched, its match would have run past this line). So the replace finds the same matches and
    // gives the same text, in linear time. Limits: only a scan from the start is the same (started part way, by lastIndex,
    // the pattern would skip a line whose earlier [ that scan never tried; this replace always starts at 0), and code that
    // reads the pattern's source (a RegExp.prototype method swapped by a page) sees the new text.
    .replace(/^[ \t]*\[(?<!^[ \t]*\[[^\]\n]*?[\r\u2028\u2029][ \t]*\[)[^\]\n]+\]:.*$/gm, ' ')
    // A link's text and address stop at the next [, so a line of many unclosed [a]( is read once.
    .replace(/!?\[([^[\]\n]*)\]\([^)[\n]*\)/g, ' $1 ')
    .replace(/\[([^[\]\n]*)\]\[[^[\]\n]*\]/g, ' $1 ')
    .replace(TAG, dropTag)
    .replace(/&#?\w+;/g, ' ')
    .replace(/^[ \t>]*(?:#{1,6}|[-*+]|\d+[.)])[ \t]/gm, ' ')
    .replace(/[*_~`|]/g, (c) => (c === '|' ? ' ' : ''));
  return (shown.match(WORD) || []).length;
}

// Minutes at 230 words a minute, rounded up, at least 1.
export const readingMinutes = (n) => Math.max(1, Math.ceil(n / 230));

const words = (n) => `${n} word${n === 1 ? '' : 's'}`;
// The status line's words: '412 words, 2 min read', '0 words' when empty, and '38 of 412 words' with a selection.
export function countText(text, start = 0, end = 0) {
  const t = String(text ?? ''), n = mdWordCount(t);
  if (end > start) return `${mdWordCount(t.slice(start, end))} of ${words(n)}`;
  return n ? `${words(n)}, ${readingMinutes(n)} min read` : words(0);
}
