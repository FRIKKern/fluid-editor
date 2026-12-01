// Ours: words an Image with no alt text can take from its own context, offered as buttons under the No alt text note
// (alt-hint.js), best first: its Title, its Caption's first sentence, the page it links to. Each is cut to 125 letters at a
// word; ones equal to an earlier one, or only a camera file name like IMG_2041, are left out. Imports nothing, so no loop.

// A camera's or phone's own name for a file: an optional maker prefix and then only digits ('IMG_2041', 'DSC0001', 'PXL 2023').
export const isCameraName = (text) => /^(?:img|dsc[nf]?|dcp|pxl|mvimg|gopr|sam|photo|image|pic|screenshot)?[\s_-]*\d[\d\s_.-]*$/i
  .test(String(text || '').trim().replace(/\.[a-z0-9]{1,5}$/i, ''));

// At most n letters, cut at a word when it can be, never ending in a space.
export const cutWords = (text, n) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const head = s.slice(0, n + 1), at = head.lastIndexOf(' ');
  return (at > 0 ? head.slice(0, at) : s.slice(0, n)).trimEnd();
};

const firstSentence = (text) => { const s = String(text || '').replace(/\s+/g, ' ').trim(); return /^.*?[.!?](?=\s|$)/.exec(s)?.[0] || s; };

// The last part of an address as words: '/our-menu/' → 'Our menu', 'https://www.bakery.no' → 'Bakery'.
const addressWords = (href) => {
  let url;
  try { url = new URL(String(href || ''), 'https://site.invalid'); } catch { return ''; }
  if (!/^https?:$/.test(url.protocol) || !href || String(href).startsWith('#')) return '';
  let part = url.pathname.split('/').filter(Boolean).pop() || (url.hostname === 'site.invalid' ? '' : url.hostname.replace(/^www\./, ''));
  try { part = decodeURIComponent(part); } catch { /* keep it as written */ }
  const s = part.replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[\s_.+\-–—]+/g, ' ').trim().toLowerCase();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

// block: an Image's fields (title or the Poster's Title, caption or the Poster's Subtitle, href); pageTitle: the title of
// the site page its link names, when it names one.
export function altSuggestions(block, pageTitle) {
  const b = block || {};
  const out = [];
  for (const raw of [b.title || b.posterTitle, firstSentence(b.caption || b.posterSubtitle), pageTitle || addressWords(b.href)]) {
    const s = cutWords(raw, 125);
    if (!s || isCameraName(s) || out.some((o) => o.toLowerCase() === s.toLowerCase())) continue;
    out.push(s);
  }
  return out.slice(0, 3);
}
