// Ours: alt text words an Image block already holds, offered under its 'No alt text' note (alt-hint.js), best first:
// its Title, its Caption's first sentence, and the words of the page it links to. Each is cut to 125 letters at a word;
// equal ones are offered once and a bare camera file name (IMG_2041) not at all.

export const ALT_MAX = 125;

// Words from a file name: no extension, no copy counter (_2, -1, " (3)"), separators to spaces, one capital.
// 'sunset-over-oslo_2.jpg' → 'Sunset over oslo', 'IMG_2041.JPG' → 'Img 2041'. alt-hint.js offers them.
export const altFromName = (name) => {
  let s = String(name || '').normalize('NFC').split(/[/\\]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '');
  // A " (3)" counter and the spaces before it go by trimEnd, not /\s*\(\d{1,2}\)$/: V8 retries that at every space of
  // a run, so a name holding a long run of spaces took time with the square of its length. trimEnd cuts the same spaces.
  const paren = /\(\d{1,2}\)$/.exec(s);
  const bare = paren ? s.slice(0, paren.index).trimEnd() : s.replace(/[-_ ]\d{1,2}$/, '');
  if (/[\p{L}]/u.test(bare)) s = bare;
  s = s.replace(/[\s_.+\-–—]+/g, ' ').replace(/[^\p{L}\p{N}' &,]+/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

// Text cut to n letters at a word, no space at either end.
export const cutWords = (text, n = ALT_MAX) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const head = s.slice(0, n + 1), at = head.lastIndexOf(' ');
  return (at > 0 ? head.slice(0, at) : s.slice(0, n)).trimEnd();
};

// A name a camera or phone gives a file, not words about the picture: IMG_2041, DSC0001, PXL_20240501_101112, 2041 (2).
export const isCameraName = (text) => {
  const s = String(text || '').trim().replace(/\.[a-z0-9]{1,5}$/i, '');
  return s !== '' && /^(?:img|image|dsc[nf]?|_dsc|pxl|mvimg|gopr|dji|photo|pic|screenshot|screen shot|p)?[\s_-]*\d[\d\s_.:-]*(?:\(\d+\))?$/i.test(s);
};

const firstSentence = (text) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return (/^.*?[.!?](?=\s|$)/.exec(s) || [s])[0];
};

// Words for a link: the site page's title from pageTitle(href), else the last part of another site's address.
const linkWords = (href, pageTitle) => {
  if (!href) return '';
  const own = typeof pageTitle === 'function' ? pageTitle(href) : '';
  if (own) return own;
  if (!/^https?:\/\//i.test(href)) return '';
  try {
    const last = new URL(href).pathname.split('/').filter(Boolean).pop();
    return last ? altFromName(decodeURIComponent(last)) : '';
  } catch { return ''; }
};

// Up to three suggestions for a block's alt text; none equal to each other or to the file-name words offered already.
export function altSuggestions(block, pageTitle) {
  const b = block || {};
  const seen = new Set([altFromName(b.filename).toLowerCase()].filter(Boolean)), out = [];
  for (const raw of [b.title || b.posterTitle, firstSentence(b.caption || b.description), linkWords(b.href, pageTitle)]) {
    const s = cutWords(raw);
    if (!s || isCameraName(s) || seen.has(s.toLowerCase())) continue;
    seen.add(s.toLowerCase()); out.push(s);
  }
  return out.slice(0, 3);
}
