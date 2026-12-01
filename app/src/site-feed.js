// Export Site's feed (ours, not read on the oracle; site builders offer a feed of what changed): with a site address the
// zip also holds feed.xml, an Atom feed of the site's shown pages, newest Save first. Each entry: the page's SEO Title
// (page-seo-title.js), its description (render.js), its full address, its last Save (export-sitemap.js) and its first
// picture with an address (sitemap-images.js). A page marked robots noindex (hidden from search, Page Not Found) is left
// out. Every exported page names the feed in its head, so a feed reader finds it from any page.
import { pageDescription } from './render.js';
import { pageSeoTitle } from './page-seo-title.js';
import { pageAddress } from './export-sitemap.js';
import { pageImages } from './sitemap-images.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const hidden = (text) => typeof text === 'string' && /<meta name="robots" content="[^"]*noindex/.test(text);
const iso = (t) => (typeof t === 'number' && Number.isFinite(t) ? new Date(t).toISOString() : typeof t === 'string' && t ? t : '');
const typeOf = (url) => ({ png: 'image/png', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml', avif: 'image/avif' })[/\.(\w+)(?:[?#]|$)/.exec(url)?.[1]?.toLowerCase()] || 'image/jpeg';

// The feed's entries for the .html files [{ name, text, time? }] (files[i] is models[i]'s page): a noindex page left out,
// newest Save first, a page never saved last. { title, summary, href, updated, picture? } each.
export function feedEntries(files, models, base) {
  const pages = files.filter((f) => f.name.endsWith('.html'));
  return pages.map((f, i) => ({ f, m: models[i] })).filter(({ f, m }) => m && !hidden(f.text)).map(({ f, m }) => {
    const picture = pageImages(base, f.name, f.text)[0];
    return { title: pageSeoTitle(m), summary: pageDescription(m), href: pageAddress(base, f.name), updated: iso(f.time), ...(picture ? { picture } : {}) };
  }).sort((a, b) => (b.updated || '').localeCompare(a.updated || ''));
}

// feed.xml for the site named `site` at `base`. An entry with no Save time takes the feed's own (the newest, else now).
export function feedXml(site, base, entries, now = new Date().toISOString()) {
  const newest = entries.map((e) => e.updated).filter(Boolean).sort().pop() || now;
  const items = entries.map((e) => `  <entry>
    <title>${esc(e.title)}</title>
    <link href="${esc(e.href)}"/>
    <id>${esc(e.href)}</id>
    <updated>${esc(e.updated || newest)}</updated>${e.summary ? `\n    <summary>${esc(e.summary)}</summary>` : ''}${e.picture ? `\n    <link rel="enclosure" type="${typeOf(e.picture)}" href="${esc(e.picture)}"/>` : ''}
  </entry>\n`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(site || 'Site')}</title>
  <link href="${esc(base)}/"/>
  <link rel="self" type="application/atom+xml" href="${esc(base)}/feed.xml"/>
  <id>${esc(base)}/</id>
  <updated>${esc(newest)}</updated>
${items}</feed>
`;
}

// The head tag naming the feed.
export const feedLink = (base) => `<link rel="alternate" type="application/atom+xml" title="Feed" href="${esc(base)}/feed.xml">`;

// The exported files with an address: each page's head names the feed, then feed.xml. names[i] is models[i]'s page name,
// times[i] its last Save.
export function withFeed(files, models, base, site, times = []) {
  const pages = files.filter((f) => f.name.endsWith('.html'));
  for (const f of pages) if (typeof f.text === 'string' && f.text.includes('</head>')) f.text = f.text.replace('</head>', `${feedLink(base)}\n</head>`);
  const entries = feedEntries(pages.map((f, i) => ({ ...f, time: times[i] })), models, base);
  return [...files, { name: 'feed.xml', text: feedXml(site, base, entries) }];
}
