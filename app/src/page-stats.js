// Reading stats (ours, not read on the oracle). Page Settings shows, under the search preview, the page's words, reading
// time, pictures and links, counted from the blocks shown on desktop in its shown sections: the words of Text, Quote,
// Accordion, Button, Markdown and Code blocks (a Stack's blocks too), Image blocks with a picture, and the links in Text
// blocks and Buttons. Reading time is the words at 230 a minute, rounded up, never under 1.
// The Reading time switch (model.readingTime) puts 'n min read' under the page's first heading on the published page
// (page.html) and Export HTML, in the paragraph's colour at a smaller size; render.js renderPage adds it.
export const WORDS_A_MINUTE = 230;

const plain = (html) => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/&[a-z0-9#]+;/gi, '');
const count = (text) => String(text || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const blocksOf = (list) => (list || []).filter((b) => !b.layout?.desktop?.hidden).flatMap((b) => (b.type === 'stack' ? [b, ...blocksOf(b.children)] : [b]));

// { words, minutes, pictures, links } of the page as published on desktop.
export function readingStats(model) {
  let words = 0, pictures = 0, links = 0;
  for (const s of model?.sections || []) {
    if (s.hidden) continue;
    for (const b of blocksOf(s.blocks)) {
      if (b.standin === 'quote') words += count(b.quote) + count(b.source);
      else if (b.type === 'text') { words += count(plain(b.html)); links += (String(b.html || '').match(/<a\b[^>]*\bhref=/gi) || []).length; }
      else if (b.type === 'accordion') for (const it of b.items || []) words += count(it.title) + count(it.description);
      else if (b.type === 'button') { words += count(b.label); if (String(b.href || '').trim()) links++; }
      else if (b.type === 'markdown') words += count(b.text);
      else if (b.type === 'code') words += count(b.html != null ? plain(b.html) : b.code);
      else if (b.type === 'image' && b.src) pictures++;
    }
  }
  return { words, minutes: Math.max(1, Math.ceil(words / WORDS_A_MINUTE)), pictures, links };
}

const n = (k, one) => `${k.toLocaleString('en-US')} ${one}${k === 1 ? '' : 's'}`;
// Page Settings' line: '1,240 words, 6 min read, 8 pictures, 14 links'.
export const statsLine = ({ words, minutes, pictures, links }) => `${n(words, 'word')}, ${minutes} min read, ${n(pictures, 'picture')}, ${n(links, 'link')}`;

// The published page's line, put after its first heading (an Accordion's titles are not one); the page as it was when the
// switch is off or it has no heading.
export function withReadingTime(html, model) {
  if (!model?.readingTime) return html;
  const line = `<p class="fe-read-time" style="font-size:.8em;margin:.3em 0 1em">${readingStats(model).minutes} min read</p>`;
  return html.replace(/<(h[1-6])\b(?![^>]*accordion)[^>]*>[\s\S]*?<\/\1>/i, (h) => h + line);
}
