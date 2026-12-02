// Page stats and reading time (ours, not read on the oracle). Page Settings shows a line under the search preview,
// '1,240 words, 6 min read, 8 pictures, 14 links', counted from the blocks the page shows on desktop: the words of Text,
// Quote, Accordion, Button, Markdown and Code blocks, Image blocks with a picture, and links in text and Buttons. Reading
// time is at 230 words a minute, rounded up, never under 1 (md-count.js). With the Reading time switch on
// (model.readingTime), the published page and Export HTML show 'n min read' under the page's first heading, as a small
// paragraph in the theme's colour (Paragraph 3, .sqsrte-small); renderPage adds it, the editor's canvas never does.
import { mdWordCount, readingMinutes } from './md-count.js';
import { quoteOf } from './render.js';
import { visibleSections } from './section-hide.js';

const plain = (html) => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ');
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
function blockLinks(b) {
  if (b.type === 'text') return (String(b.html || '').match(/<a\b[^>]*\bhref\s*=\s*["']?[^"'\s>]/gi) || []).length;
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
