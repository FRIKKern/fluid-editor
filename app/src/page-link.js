// Content Link (the Page Link block): one of the site's page routes drawn as a card, the whole card a link to it as
// the header's nav links go (/about; Home is /). The card holds the page's first picture where its last Save has one of
// the user's own (imported pages carry none), its title and its description: the page's own, else its first words
// (pageDescription). A page the site no longer has draws Page not found. Ours: the oracle's card was not read.
import { pageRoutes } from './page-list.js';
import { keyFor } from './model-key.js';
import { safeUrl } from './markdown.js';
import { pageDescription } from './render.js';
import { readingLine } from './page-link-time.js';
import { PAGE as ABOUT } from './pages/about.js';
import { PAGE as CONTACT } from './pages/contact.js';
import { PAGE as HOME } from './pages/home.js';
import { PAGE as SERVICES } from './pages/services.js';

const IMPORTED = { about: ABOUT, contact: CONTACT, home: HOME, services: SERVICES };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const pageLinkHref = (name) => (name === 'home' ? '/' : `/${name}`);
// The page's model: its last Save in this browser, else its import.
function modelOf(name, store) {
  try { const raw = store?.getItem(keyFor(name)); if (raw) return JSON.parse(raw); } catch {}
  return IMPORTED[name] || null;
}
const firstPicture = (m) => {
  for (const s of m?.sections || []) for (const b of s.blocks || []) {
    const src = b.type === 'image' && typeof b.src === 'string' ? b.src : '';
    if (src && (/^data:image\//i.test(src) || safeUrl(src))) return { src, alt: b.alt || '' };
  }
  return null;
};
// The page a Content Link draws: { name, href, title, description, picture, read }, or null when the site has no such
// page. read is its reading line in lang, the language of the page the card is on (page-link-time.js), or ''.
export function pageLinkOf(name, store = globalThis.localStorage, lang = 'en') {
  const page = name && pageRoutes(store).find((p) => p.slug === name);
  if (!page) return null;
  const m = modelOf(page.name, store) || {};
  return { name, href: pageLinkHref(name), title: m.title || page.title, description: pageDescription(m), picture: firstPicture(m), read: readingLine(m, lang) };
}
// model: the page the card is on, for its language (standin-tiles.js tileHtml).
export function pageLinkHtml(b, published, model) {
  const p = pageLinkOf(b.linkPage, globalThis.localStorage, model?.lang);
  if (!p) return '<div class="page-link-card page-link-missing">Page not found</div>';
  const pic = p.picture ? `<span class="page-link-thumb"><img src="${esc(p.picture.src)}" alt="${esc(p.picture.alt)}"></span>` : '';
  return `<a class="page-link-card${pic ? ' has-thumb' : ''}" href="${esc(p.href)}">${pic}<span class="page-link-text"><span class="page-link-title">${esc(p.title)}</span>${p.description ? `<span class="page-link-desc">${esc(p.description)}</span>` : ''}${p.read ? `<span class="page-link-time">${esc(p.read)}</span>` : ''}</span></a>`;
}
