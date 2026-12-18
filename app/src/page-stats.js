// Page stats and reading time (ours, not read on the oracle). Page Settings shows a line under the search preview,
// '1,240 words, 6 min read, 8 pictures, 14 links', counted from the blocks the page shows on desktop: the words of Text,
// Quote, Accordion, Button, Markdown and Code blocks, Image blocks with a picture, and links in text and Buttons. Reading
// time is at 230 words a minute, rounded up, never under 1 (md-count.js). With the Reading time switch on
// (model.readingTime), the published page and Export HTML show 'n min read' under the page's first heading, as a small
// paragraph in the theme's colour (Paragraph 3, .sqsrte-small); renderPage adds it, the editor's canvas never does.
import { mdWordCount, readingMinutes } from './md-count.js';
import { quoteOf } from './render.js';
import { visibleSections } from './section-hide.js';

// A text's words with its <script>/<style> parts and its tags as spaces, in one pass each. A <script or <style (any case,
// then a word end) runs to the first </script> or </style> of its name after it; one with none stays, and the parts after
// it are read on. Then each < to the first > after it is a space; a < with no > after it stays. The old
// /<(script|style)\b[\s\S]*?<\/\1>/gi and /<[^>]*>/g read to the end of the text from every unclosed <script and every
// < with no > after it, so a long run of them took the square of its length.
const OPEN = /<(script|style)\b/gi;
const CLOSE = { script: /<\/script>/gi, style: /<\/style>/gi };
function dropCode(s) {
  const next = { script: -2, style: -2 }; // the first close at or after the last look; -2 not looked yet, -1 none left
  let out = '', i = 0;
  OPEN.lastIndex = 0;
  for (let m; (m = OPEN.exec(s));) {
    const name = m[1].toLowerCase(), from = m.index + m[0].length;
    if (next[name] === -2 || (next[name] >= 0 && next[name] < from)) {
      CLOSE[name].lastIndex = from;
      const c = CLOSE[name].exec(s);
      next[name] = c ? c.index : -1;
    }
    if (next[name] < 0) { OPEN.lastIndex = m.index + 1; continue; }
    out += `${s.slice(i, m.index)} `;
    i = next[name] + name.length + 3;
    OPEN.lastIndex = i;
  }
  return out + s.slice(i);
}
function dropTags(s) {
  let out = '', i = 0;
  for (;;) {
    const lt = s.indexOf('<', i), gt = lt < 0 ? -1 : s.indexOf('>', lt + 1);
    if (gt < 0) return out + s.slice(i);
    out += `${s.slice(i, lt)} `;
    i = gt + 1;
  }
}
const plain = (html) => dropTags(dropCode(String(html || '')));
const linked = (href) => { const h = String(href || '').trim(); return !!h && !/^(copy|javascript):/i.test(h); };

function blockWords(b) {
  if (b.type === 'text') return mdWordCount(plain(b.html));
  if (b.type === 'button') return mdWordCount(b.label || '');
  if (b.type === 'accordion') return (b.items || []).reduce((n, it) => n + mdWordCount(`${it.title || ''} ${it.description || ''}`), 0);
  if (b.standin === 'quote') { const q = quoteOf(b); return mdWordCount(`${q.quote} ${q.source || ''}`); }
  if (b.type === 'markdown') return mdWordCount(b.text || '');
  if (b.type === 'code') return mdWordCount(b.html != null ? plain(b.html) : b.code || '');
  return 0;
}
// How many times /<a\b[^>]*\bhref\s*=\s*["']?[^"'\s>]/gi matches, in one pass. That pattern read from every <a to the
// first > after it (or the end) and back, so a long run of <a with no > took the square of its length. An <a matches at
// the last href with an address in its tag (before the first > after it); the next look starts after that address's
// first character, or one character on when the tag has none.
const A_OPEN = /<a\b/gi;
const HREF = /\bhref(?=(\s*=\s*["']?[^"'\s>]))/gi;
function linkCount(s) {
  const at = [], end = [];
  HREF.lastIndex = 0;
  for (let m; (m = HREF.exec(s));) { at.push(m.index); end.push(m.index + 4 + m[1].length); }
  let n = 0, k = 0, gt = -1;
  A_OPEN.lastIndex = 0;
  for (let m; (m = A_OPEN.exec(s));) {
    const from = m.index + 2;
    if (gt < from) { gt = s.indexOf('>', from); if (gt < 0) gt = s.length; }
    while (k < at.length && at[k] < gt) k++;
    if (k && at[k - 1] >= from) { n++; A_OPEN.lastIndex = end[k - 1]; } else A_OPEN.lastIndex = m.index + 1;
  }
  return n;
}
function blockLinks(b) {
  if (b.type === 'text') return linkCount(String(b.html || ''));
  if (b.type === 'button') return linked(b.href) ? 1 : 0;
  return 0;
}

// { words, minutes, pictures, links } of the page's sections as shown on desktop (a hidden section or block stays out).
export function readingStats(model) {
  const out = { words: 0, minutes: 1, pictures: 0, links: 0 };
  for (const s of visibleSections(model || {}).sections || []) {
    for (const top of s.blocks || []) {
      if (top.layout?.desktop?.hidden) continue;
      for (const b of [top, ...(top.children || [])]) {
        if (b !== top && b.layout?.desktop?.hidden) continue;
        out.words += blockWords(b);
        out.links += blockLinks(b);
        if (b.type === 'image' && b.src) out.pictures++;
      }
    }
  }
  out.minutes = readingMinutes(out.words);
  return out;
}

const many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
// Page Settings' line: '1,240 words, 6 min read, 8 pictures, 14 links'.
export const statsLine = ({ words, minutes, pictures, links }) => `${many(words, 'word')}, ${minutes} min read, ${many(pictures, 'picture')}, ${many(links, 'link')}`;

// The published page with 'n min read' after its first heading; html as it was when the page has no heading.
export function withReadingLine(html, model) {
  const m = /<\/h[1-6]>/i.exec(html);
  if (!m) return html;
  const at = m.index + m[0].length;
  return `${html.slice(0, at)}<p class="sqsrte-small fe-read-time">${readingStats(model).minutes} min read</p>${html.slice(at)}`;
}
