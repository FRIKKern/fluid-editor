// Page stats (ours, not read on the oracle). Page Settings shows, under the search preview, the page's words, reading
// time, pictures and links ('1,240 words, 6 min read, 8 pictures, 14 links'), counted from the blocks shown on desktop
// of the page's shown sections: words in Text, Quote, Accordion, Button, Markdown and Code; Image blocks with a picture;
// links in Text and Buttons. Reading time is words at 230 a minute, rounded up, never under 1.
// Its Reading time switch (model.readingTime) puts a small 'n min read' line under the page's first Text heading on the
// published page and Export HTML (render.js renderPage), in the paragraph colour at Paragraph 3's size.
export const WORDS_A_MINUTE = 230;

const plain = (html) => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&(?:[a-z]+|#\d+|#x[0-9a-f]+);/gi, 'x');
const wordsIn = (text) => String(text || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const linksIn = (html) => (String(html || '').match(/<a\b[^>]*\bhref\s*=\s*["']?[^"'\s>]/gi) || []).length;

const at = (b) => { const a = b?.layout?.desktop?.area; return Array.isArray(a) ? [Number(a[0]) || 0, Number(a[1]) || 0] : [0, 0]; };
// The page's sections a desktop visitor sees, each with its desktop-shown blocks in reading order (top, then left).
const shownBlocks = (model) => (model?.sections || []).filter((s) => !s.hidden && !s.hideDesktop)
  .flatMap((s) => (s.blocks || []).filter((b) => !b.layout?.desktop?.hidden).sort((x, y) => at(x)[0] - at(y)[0] || at(x)[1] - at(y)[1]));

const blockWords = (b) => {
  if (b.type === 'text') return wordsIn(plain(b.html));
  if (b.type === 'button') return wordsIn(b.label);
  if (b.type === 'markdown') return wordsIn(b.text);
  if (b.type === 'code') return wordsIn(b.code ?? plain(b.html));
  if (b.type === 'accordion') return (b.items || []).reduce((n, it) => n + wordsIn(it.title) + wordsIn(it.description), 0);
  if (b.standin === 'quote') return wordsIn(`${b.quote ?? ''} ${b.source ?? ''}`);
  return 0;
};

// { words, minutes, pictures, links } for the page; pure.
export function readingStats(model) {
  let words = 0, pictures = 0, links = 0;
  for (const b of shownBlocks(model)) {
    words += blockWords(b);
    if (b.type === 'image' && b.src) pictures++;
    if (b.type === 'text') links += linksIn(b.html);
    if (b.type === 'button' && String(b.href || '').trim()) links++;
  }
  return { words, minutes: Math.max(1, Math.ceil(words / WORDS_A_MINUTE)), pictures, links };
}

const n = (k, one, many) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`;
// Page Settings' line under the search preview.
export const statsLine = (s) => `${n(s.words, 'word', 'words')}, ${s.minutes} min read, ${n(s.pictures, 'picture', 'pictures')}, ${n(s.links, 'link', 'links')}`;

// The published page with Reading time on: the model to draw, whose first Text block with a heading carries the
// 'n min read' line right after that heading. Off, or a page with no heading: the same model.
export function withReadingTime(model) {
  if (!model?.readingTime) return model;
  const first = shownBlocks(model).find((b) => b.type === 'text' && /<\/h[1-6]\s*>/i.test(b.html || ''));
  if (!first) return model;
  const line = `<p class="sqsrte-small fe-reading-time">${readingStats(model).minutes} min read</p>`;
  const html = first.html.replace(/<\/h[1-6]\s*>/i, (end) => end + line);
  const swap = (list) => list?.map((s) => (s.blocks?.includes(first) ? { ...s, blocks: s.blocks.map((b) => (b === first ? { ...b, html } : b)) } : s));
  return { ...model, sections: swap(model.sections) };
}
