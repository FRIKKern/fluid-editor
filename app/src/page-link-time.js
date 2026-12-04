// A Content Link card's reading line (page-link.js, ours, as blogs' link cards show): '4 min read' for the linked page,
// counted from the words of its last Save (Text, Markdown, Quote and Accordion blocks) at 230 words a minute, rounded up,
// at least 1 (md-count.js), with '· 12 pictures' after it when the page has more than three. A page of under 50 words
// shows none. The few words follow the page's language (English, Norwegian, German, French, Spanish; else English).
import { mdWordCount, readingMinutes } from './md-count.js';
import { quoteOf } from './render.js';

const plain = (html) => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ');
const blocksOf = (model) => (model?.sections || []).flatMap((s) => (s.blocks || []).flatMap((b) => [b, ...(b.children || [])]));
function blockWords(b) {
  if (b.type === 'text') return mdWordCount(plain(b.html));
  if (b.type === 'markdown') return mdWordCount(b.text || '');
  if (b.type === 'accordion') return (b.items || []).reduce((n, it) => n + mdWordCount(`${it.title || ''} ${plain(it.description)}`), 0);
  if (b.standin === 'quote') { const q = quoteOf(b); return mdWordCount(`${q.quote} ${q.source || ''}`); }
  return 0;
}
export const pageWords = (model) => blocksOf(model).reduce((n, b) => n + blockWords(b), 0);
export const readMinutes = (words) => readingMinutes(words);
const pictures = (model) => blocksOf(model).filter((b) => b.type === 'image' && typeof b.src === 'string' && b.src).length;

// [minutes read, pictures] per language; Norwegian in any of its tags reads Bokmål.
const T = {
  en: ['{n} min read', '{n} pictures'],
  nb: ['{n} min lesing', '{n} bilder'],
  de: ['{n} Min. Lesezeit', '{n} Bilder'],
  fr: ['{n} min de lecture', '{n} images'],
  es: ['{n} min de lectura', '{n} imágenes'],
};
const ALIAS = { no: 'nb', nn: 'nb' };
// '4 min read', '4 min read · 12 pictures', or '' for a page of under 50 words.
export function readingLine(model, lang) {
  const words = pageWords(model);
  if (words < 50) return '';
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0], t = T[ALIAS[base] || base] || T.en, n = pictures(model);
  return t[0].replace('{n}', readMinutes(words)) + (n > 3 ? ` · ${t[1].replace('{n}', n)}` : '');
}
