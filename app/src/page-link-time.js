// A Content Link card's reading line (ours, as blogs' link cards show): the linked page's reading time from the words of
// its last Save (Text, Markdown, Quote and Accordion), at 230 words a minute rounded up, at least 1 min, and its picture
// count when it has more than three. A page of under 50 words gets no line. The words follow the language given (the
// page's own, from Page Settings' Language): English, Norwegian, German, French and Spanish; any other reads English.
const ENTITY = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const textOf = (html) => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (_, e) => ENTITY[e]);
const count = (s) => String(s || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
// The words a page's blocks hold.
export function pageWords(model) {
  let n = 0;
  for (const s of model?.sections || []) for (const b of s.blocks || []) {
    if (b.type === 'text') n += count(textOf(b.html));
    else if (b.type === 'markdown') n += count(b.text);
    else if (b.type === 'accordion') for (const it of b.items || []) n += count(it.title) + count(it.description);
    else if (b.standin === 'quote') n += count(b.quote) + count(b.source);
  }
  return n;
}
export const readMinutes = (words) => Math.max(1, Math.ceil(words / 230));
const pictures = (model) => {
  let n = 0;
  for (const s of model?.sections || []) for (const b of s.blocks || []) if (b.type === 'image' && typeof b.src === 'string' && b.src) n++;
  return n;
};
const WORDS = { en: ['{n} min read', '{n} pictures'], nb: ['{n} min lesing', '{n} bilder'], de: ['{n} Min. Lesezeit', '{n} Bilder'], fr: ['{n} min de lecture', '{n} images'], es: ['{n} min de lectura', '{n} imágenes'] };
const ALIAS = { no: 'nb', nn: 'nb' };
export function readingLine(model, lang) {
  const words = pageWords(model);
  if (words < 50) return '';
  const base = String(lang || model?.lang || '').toLowerCase().split(/[-_]/)[0];
  const [time, pics] = WORDS[ALIAS[base] || base] || WORDS.en, p = pictures(model);
  return time.replace('{n}', readMinutes(words)) + (p > 3 ? ` · ${pics.replace('{n}', p)}` : '');
}
