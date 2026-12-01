// Page stats and Reading time (ours, a reading aid). Page Settings shows a line under the search preview, '1,240 words,
// 6 min read, 8 pictures, 14 links', counted from the blocks shown on desktop: the words of Text, Quote, Accordion,
// Button, Markdown and Code blocks, Image blocks with a picture, and the links in Text blocks and Buttons. Reading time is
// at 230 words a minute, rounded up, never under 1. With Page Settings' Reading time switch on (model.readingTime) the
// published page (page.html) and Export HTML show 'n min read' under the page's first heading, as a smaller paragraph
// in the theme's paragraph colour; with it off the page is unchanged.
import { visibleSections } from './section-hide.js';

export const WORDS_PER_MINUTE = 230;
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const plain = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, k) => ENT[k]);
const count = (text) => String(text || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linksIn = (html) => (String(html || '').match(/<a\b[^>]*\bhref\s*=/gi) || []).length;

// What one block adds: [words, pictures, links].
function blockStats(b) {
  switch (b.type) {
    case 'text': return [count(plain(b.html)), 0, linksIn(b.html)];
    case 'button': return [count(b.label), 0, String(b.href || '').trim() ? 1 : 0];
    case 'image': return [0, b.src ? 1 : 0, 0];
    case 'accordion': return [(b.items || []).reduce((n, it) => n + count(it.title) + count(it.description), 0), 0, 0];
    case 'markdown': return [count(String(b.text || '').replace(/[#>*_`~|[\]()-]+/g, ' ')), 0, 0];
    case 'code': return [count(b.code), 0, 0];
    case 'standin': return b.standin === 'quote' ? [count(b.quote) + count(b.source), 0, 0] : [0, 0, 0];
    case 'stack': return (b.children || []).map(blockStats).reduce((a, s) => a.map((v, i) => v + s[i]), [0, 0, 0]);
    default: return [0, 0, 0];
  }
}

// { words, minutes, pictures, links } of the page's shown sections, desktop-hidden blocks left out.
export function readingStats(model) {
  let words = 0, pictures = 0, links = 0;
  for (const s of visibleSections(model || {}).sections || []) for (const b of s.blocks || []) {
    if (b.layout?.desktop?.hidden) continue;
    const [w, p, l] = blockStats(b);
    words += w; pictures += p; links += l;
  }
  return { words, minutes: Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)), pictures, links };
}

const many = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
export const statsText = ({ words, minutes, pictures, links }) => `${many(words, 'word')}, ${minutes} min read, ${many(pictures, 'picture')}, ${many(links, 'link')}`;

// The published page's html with '<n> min read' after its first heading (an accordion's titles are not one).
const FIRST_HEADING = /<(h[1-6])\b(?![^>]*accordion)[^>]*>[\s\S]*?<\/\1>/i;
export function withReadingTime(html, model) {
  if (!model?.readingTime) return html;
  return html.replace(FIRST_HEADING, (h) => `${h}<p class="fe-read-time" style="font-size:.8em;margin-top:.25em">${readingStats(model).minutes} min read</p>`);
}
