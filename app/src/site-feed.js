// Export Site's feed (ours; site builders offer a feed of what changed): with a site address the zip also holds
// feed.xml, an Atom feed of the site's shown pages, newest Save first. Each entry is a page: its SEO Title
// (page-seo-title.js), its description (render.js), its full address, its last Save and its first picture with an
// address. A page hidden from search engines and Page Not Found are left out. Every page's head names the feed, so a
// feed reader finds it from any page. Without an address there is no feed, as a feed needs full addresses.
import { pageDescription } from './render.js';
import { pageSeoTitle } from './page-seo-title.js';
import { pageImages } from './sitemap-images.js';
import { pageAddress, savedTime } from './export-sitemap.js';
import { xmlText } from './sitemap-xml.js';

// A character XML 1.0 forbids (a pasted control, U+FFFE, a lone surrogate) becomes U+FFFD, as in sitemap.xml, so the
// feed stays well-formed and a feed reader still reads it.
const esc = (s) => xmlText(s, '\uFFFD');
const hidden = (text) => typeof text === 'string' && /<meta name="robots" content="[^"]*noindex/.test(text);
const stamp = (t) => (typeof t === 'number' && Number.isFinite(t) ? new Date(t).toISOString() : typeof t === 'string' ? t : '');
const when = (s) => Date.parse(s) || 0;
const IMAGE_TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml' };
const imageType = (url) => IMAGE_TYPES[(/\.(\w+)(?:[?#]|$)/.exec(url)?.[1] || '').toLowerCase()];

// The feed's entries for the exported files [{ name, text, time? }]: the nth .html file is models[n]'s page. A page
// marked noindex, in its model or its file, and 404.html are left out. Newest Save first; a page never saved goes last.
export function feedEntries(files, models, base) {
  const pages = files.filter((f) => f.name.endsWith('.html'));
  return pages.flatMap((f, i) => {
    const m = models[i];
    if (!m || m.noindex || m.hideFromSearch || f.name === '404.html' || hidden(f.text)) return [];
    return [{ title: pageSeoTitle(m), summary: pageDescription(m), href: pageAddress(base, f.name), updated: stamp(f.time), image: pageImages(base, f.name, f.text)[0] || '' }];
  }).sort((a, b) => when(b.updated) - when(a.updated));
}

// feed.xml: the site's name as the feed's title and author, its address as the feed's id. An entry with no Save time
// reads as updated now.
export function feedXml(site, base, entries, now = new Date()) {
  const at = now.toISOString();
  const latest = entries.map((e) => e.updated).filter(when).sort((a, b) => when(b) - when(a))[0] || at;
  const rows = entries.map((e) => {
    const type = e.image && imageType(e.image);
    return `  <entry>
    <title>${esc(e.title)}</title>
    <link href="${esc(e.href)}"/>
    <id>${esc(e.href)}</id>
    <updated>${esc(e.updated || at)}</updated>${e.summary ? `\n    <summary>${esc(e.summary)}</summary>` : ''}${e.image ? `\n    <link rel="enclosure"${type ? ` type="${type}"` : ''} href="${esc(e.image)}"/>` : ''}
  </entry>
`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(site)}</title>
  <link href="${esc(base)}/"/>
  <link rel="self" href="${esc(base)}/feed.xml"/>
  <id>${esc(base)}/</id>
  <updated>${esc(latest)}</updated>
  <author><name>${esc(site)}</name></author>
${rows.join('')}</feed>
`;
}

// The tag in each page's head that names the feed.
export const feedLink = (base) => `<link rel="alternate" type="application/atom+xml" href="${esc(base)}/feed.xml">`;

// The exported files with feed.xml after them and the feed named in each page's head. names[i] is page i's name (null
// for the demo), for its last Save (export-sitemap.js).
export function withFeed(files, models, base, site, names = [], store = globalThis.localStorage) {
  const timed = files.filter((f) => f.name.endsWith('.html')).map((f, i) => ({ ...f, time: i < names.length ? savedTime(names[i], store) : undefined }));
  const link = feedLink(base);
  const out = files.map((f) => (f.name.endsWith('.html') && typeof f.text === 'string' && f.text.includes('</head>') && !f.text.includes(link) ? { ...f, text: f.text.replace('</head>', `${link}\n</head>`) } : f));
  return [...out, { name: 'feed.xml', text: feedXml(site, base, feedEntries(timed, models, base)) }];
}
