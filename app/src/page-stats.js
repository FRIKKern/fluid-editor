// Page stats and Reading time (ours, a reading aid). Page Settings shows, under the search preview, what the page holds:
// '1,240 words, 6 min read, 8 pictures, 14 links', counted from the blocks shown on desktop: the words of Text, Quote,
// Accordion, Button, Markdown and Code blocks, the Image blocks with a picture, and the links in Text and Buttons.
// With its Reading time switch on (model.readingTime), the published page (page.html) and Export HTML show a small
// 'n min read' line under the page's first heading, in the paragraph colour at a smaller size.
import { mdWordCount, readingMinutes } from './md-count.js';
import { visibleSections } from './section-hide.js';
import { shownAt } from './block-schedule.js';

const LINK = /<a\b[^>]*\bhref\s*=\s*["']?[^"'\s>]/gi;
const wordsOf = (b) => {
  switch (b.type) {
    case 'text': return mdWordCount(b.html);
    case 'button': return mdWordCount(b.label);
    case 'accordion': return (b.items || []).reduce((n, it) => n + mdWordCount(it.title) + mdWordCount(it.description), 0);
    case 'markdown': return mdWordCount(b.text);
    case 'code': return mdWordCount(b.html ?? b.code);
    case 'shape': return b.standin === 'quote' ? mdWordCount(b.quote) + mdWordCount(b.source) : 0;
    default: return 0;
  }
};

// { words, minutes, pictures, links } of the page's own sections (not the site footer), at 230 words a minute.
export function readingStats(model) {
  let words = 0, pictures = 0, links = 0;
  for (const s of visibleSections(model || {}).sections || []) for (const b of s.blocks || []) {
    if (b.layout?.desktop?.hidden || !shownAt(b)) continue;
    words += wordsOf(b);
    if (b.type === 'image' && b.src && !b.empty) pictures++;
    if (b.type === 'text') links += (String(b.html || '').match(LINK) || []).length;
    if (b.type === 'button' && b.href) links++;
  }
  return { words, minutes: readingMinutes(words), pictures, links };
}

const count = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`;
// Page Settings' line under the search preview.
export const statsLine = (model) => {
  const s = readingStats(model);
  return `${count(s.words, 'word')}, ${s.minutes} min read, ${count(s.pictures, 'picture')}, ${count(s.links, 'link')}`;
};

// The published page's HTML with the 'n min read' line after its first heading (an Accordion's titles are not one);
// unchanged with Reading time off or no heading.
const HEADING = /<h([1-6])\b(?![^>]*accordion)[^>]*>[\s\S]*?<\/h\1>/i;
export function withReadingLine(html, model) {
  if (!model?.readingTime) return html;
  const line = `<p class="fe-read-time" style="font-size:.8em;margin-top:.25em">${readingStats(model).minutes} min read</p>`;
  return html.replace(HEADING, (h) => h + line);
}
