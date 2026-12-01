// A Content Link card's reading line (ours, as blogs' link cards show): '4 min read' from the linked page's last Save,
// counted from its Text, Markdown, Quote and Accordion words at 230 words a minute (md-count.js), and its picture count
// when it has more than three, '4 min read · 12 pictures'. A page of under 50 words gets none. The few words follow the
// page's language (English, Norwegian, German, French, Spanish, as the form messages do); any other reads English.
import { mdWordCount, readingMinutes } from './md-count.js';

const plain = (html) => String(html || '').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ');
function blockWords(b) {
  if (b?.type === 'text') return mdWordCount(plain(b.html));
  if (b?.type === 'markdown') return mdWordCount(b.text || '');
  if (b?.standin === 'quote' || b?.type === 'quote') return mdWordCount(`${b.quote || ''} ${b.source || ''}`);
  if (b?.type === 'accordion') return (b.items || []).reduce((n, it) => n + mdWordCount(`${it?.title || ''} ${plain(it?.description)}`), 0);
  return 0;
}
const eachBlock = (model, fn) => {
  const walk = (b) => { fn(b); for (const c of b?.children || []) walk(c); };
  for (const s of model?.sections || []) for (const b of s?.blocks || []) walk(b);
};
// The page's words, counted as a reader reads them.
export function pageWords(model) {
  let n = 0;
  eachBlock(model, (b) => { n += blockWords(b); });
  return n;
}
export const readMinutes = (words) => readingMinutes(words);
const pictures = (model) => { let n = 0; eachBlock(model, (b) => { if (b?.type === 'image' && b.src) n++; }); return n; };

const T = {
  en: ['min read', 'pictures'], nb: ['min lesing', 'bilder'], de: ['Min. Lesezeit', 'Bilder'],
  fr: ['min de lecture', 'images'], es: ['min de lectura', 'imágenes'],
};
const ALIAS = { no: 'nb', nn: 'nb' };
// '4 min read', '4 min read · 12 pictures', or '' for a page of under 50 words.
export function readingLine(model, lang) {
  const words = pageWords(model);
  if (words < 50) return '';
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0], t = T[ALIAS[base] || base] || T.en, pics = pictures(model);
  return `${readMinutes(words)} ${t[0]}${pics > 3 ? ` · ${pics} ${t[1]}` : ''}`;
}
