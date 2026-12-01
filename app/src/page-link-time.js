// A Content Link card's reading line (ours, as blogs' link cards show): '4 min read' from the linked page's last Save, its
// Text, Markdown, Quote and Accordion words at 230 words a minute (md-count.js), and '· 12 pictures' when it has more
// than three. A page of under 50 words gets none. The few words follow the language, as the form messages do
// (form-words.js): English, Norwegian, German, French and Spanish; any other reads English.
import { mdWordCount, readingMinutes } from './md-count.js';
import { quoteOf } from './render.js';

const plain = (html) => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ');
const blocksOf = (model) => (model?.sections || []).flatMap((s) => (s.blocks || []).flatMap((b) => [b, ...(b.children || [])]));
function wordsOf(b) {
  if (b.type === 'text') return mdWordCount(plain(b.html));
  if (b.type === 'markdown') return mdWordCount(b.text || '');
  if (b.type === 'accordion') return (b.items || []).reduce((n, it) => n + mdWordCount(`${it.title || ''} ${plain(it.description)}`), 0);
  if (b.standin === 'quote') { const q = quoteOf(b); return mdWordCount(`${q.quote} ${q.source || ''}`); }
  return 0;
}
export const pageWords = (model) => blocksOf(model).reduce((n, b) => n + wordsOf(b), 0);
export const readMinutes = (words) => readingMinutes(words);
const pictureCount = (model) => blocksOf(model).filter((b) => b.type === 'image' && b.src).length;

// [min read, pictures] per language; Norwegian in any of its tags reads Bokmål.
const T = { en: ['min read', 'pictures'], nb: ['min lesing', 'bilder'], de: ['Min. Lesezeit', 'Bilder'], fr: ['min de lecture', 'images'], es: ['min de lectura', 'imágenes'] };
const ALIAS = { no: 'nb', nn: 'nb' };
// '4 min read', '4 min read · 12 pictures', or '' for a page of under 50 words.
export function readingLine(model, lang) {
  const words = pageWords(model);
  if (words < 50) return '';
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0], t = T[ALIAS[base] || base] || T.en, pics = pictureCount(model);
  return `${readMinutes(words)} ${t[0]}${pics > 3 ? ` · ${pics} ${t[1]}` : ''}`;
}
