// Export Site's address (ours, not read on the oracle; a static site's standard files): a press on Export Site first asks
// for the site's address (https://example.com, kept in this browser). Without one the zip is written as before. With one,
// every page's head gets <link rel="canonical"> and og:url to its full address, and the zip also holds sitemap.xml (each
// page's address, its last Save as lastmod; a page whose file carries robots noindex left out) and robots.txt, which
// allows all and names the sitemap. An address that is not http or https is refused under the field. Under it, URL
// Mappings (url-mappings.js): each line checked as typed, a bad one named under the box, and Export waits for none.
import { keyFor } from './model-key.js';
import { parseUrlMappings, keptMappings, keepMappings } from './url-mappings.js';
import { pageImages, imageTags, IMAGE_NS } from './sitemap-images.js';
import { pageVideos, videoTags, VIDEO_NS } from './sitemap-videos.js';
import { xmlText } from './sitemap-xml.js';
import { encodeFilePath, exportAttributes, exportHead, isExportPath } from './export-folders.js';

const ADDRESS_KEY = 'fluid-editor:site-address:v1';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The typed address with no trailing slash, '' for none, null when it is not an http or https address.
export function siteAddress(typed) {
  const t = String(typed || '').trim();
  if (!t) return '';
  try {
    const u = new URL(t);
    if ((u.protocol !== 'http:' && u.protocol !== 'https:') || !u.host) return null;
    // The slashes at the end are cut by a walk back, not /\/+$/, which V8 retried at every / of a run that does not end
    // the address, each time reading to the run's end: a path of many slashes then a letter took the square of its length.
    const a = `${u.origin}${u.pathname}`;
    let end = a.length;
    while (end > 0 && a.charCodeAt(end - 1) === 47) end--;
    return a.slice(0, end);
  } catch { return null; }
}

// A page file's full address: index.html is the site's root, about/index.html is base/about/ (Folders, export-folders.js).
// Each path segment is percent-encoded (café.html is caf%C3%A9.html), so sitemap.xml, canonical links and the feed hold
// ASCII addresses only; sitemap-images.js also encodes each path segment.
export const pageAddress = (base, name) => `${base}/${encodeFilePath(name.replace(/(^|\/)index\.html$/, '$1'))}`;
const hidden = (text) => typeof text === 'string' && exportHead(text).tags.some((tag) => {
  if (tag.name !== 'meta') return false;
  const attrs = exportAttributes(tag);
  return attrs.get('name')?.toLowerCase() === 'robots' && attrs.get('content')?.toLowerCase().split(/[,\s]+/).includes('noindex');
});
const validTime = (t) => typeof t === 'number' && Number.isFinite(new Date(t).getTime());
const lastmod = (t) => validTime(t) ? new Date(t).toISOString() : typeof t === 'string' ? t : '';
const htmlFiles = (files) => files.filter((f) => typeof f?.name === 'string' && f.name.endsWith('.html'));

// sitemap.xml for the .html files [{ name, text?, time? }]: one <url> each, a file marked noindex left out; each <url>
// also lists the pictures its page shows (sitemap-images.js) and, from models[n] (the nth file's page), its videos
// (sitemap-videos.js); xmlns:video is declared only when some page has one.
export function sitemapXml(base, files, models = []) {
  const pages = htmlFiles(files);
  let videos = false;
  const urls = pages.flatMap((f, i) => {
    if (!isExportPath(f.name) || hidden(f.text)) return [];
    const url = pageAddress(base, f.name), folder = url.slice(0, url.lastIndexOf('/'));
    const mod = lastmod(f.time), vids = videoTags(pageVideos(folder, models[i]), '�');
    videos ||= !!vids;
    return [`  <url><loc>${xmlText(url, '�')}</loc>${mod ? `<lastmod>${xmlText(mod, '�')}</lastmod>` : ''}${imageTags(pageImages(base, f.name, f.text))}${vids}</url>`];
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="${IMAGE_NS}"${videos ? ` xmlns:video="${VIDEO_NS}"` : ''}>\n${urls.join('\n')}${urls.length ? '\n' : ''}</urlset>\n`;
}
export const robotsTxt = (base) => `User-agent: *\nAllow: /\n\nSitemap: ${base}/sitemap.xml`;

export function canonicalLink(tags) {
  for (const tag of tags) {
    if (tag.name !== 'link') continue;
    const attrs = exportAttributes(tag);
    if (attrs.get('rel')?.toLowerCase().split(/\s+/).includes('canonical')) return attrs;
  }
  return null;
}

// The page's text with its canonical address and og:url in the head; a page that already names one keeps its own.
export function withCanonical(html, url) {
  const head = typeof html === 'string' ? exportHead(html) : null;
  if (head?.end == null || canonicalLink(head.tags)) return html;
  const tags = `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">\n`;
  return html.slice(0, head.end) + tags + html.slice(head.end);
}

// A page's last Save in this browser (save-versions.js keeps them newest first), else none.
export function savedTime(name, store = globalThis.localStorage) {
  try { const at = JSON.parse(store.getItem(`${keyFor(name)}:saves`) || '[]')[0]?.at; return validTime(at) ? at : undefined; } catch { return undefined; }
}

// The exported files with an address: each page canonical, then sitemap.xml and robots.txt. names[i] is page i's name
// (null for the demo), for its Save time; models[i] is page i's model, for its videos.
export function withSitemap(files, base, names = [], store = globalThis.localStorage, models = []) {
  const pages = htmlFiles(files);
  pages.forEach((f, i) => {
    if (isExportPath(f.name)) f.text = withCanonical(f.text, pageAddress(base, f.name));
    f.time = i < names.length ? savedTime(names[i], store) : undefined;
  });
  const out = [...files, { name: 'sitemap.xml', text: sitemapXml(base, pages, models) }, { name: 'robots.txt', text: robotsTxt(base) }];
  for (const f of pages) delete f.time;
  return out;
}

export const keptAddress = () => { try { return localStorage.getItem(ADDRESS_KEY) || ''; } catch { return ''; } };
export const keepAddress = (a) => { try { if (a) localStorage.setItem(ADDRESS_KEY, a); else localStorage.removeItem(ADDRESS_KEY); } catch {} };

// The dialog (page-settings.css): resolves to { address ('' for none), mappings } on Export, null on Cancel or Escape.
// pages: the exported pages' files, which no old path may name.
export function askSiteAddress({ back, pages = [] } = {}) {
  return new Promise((resolve) => {
    if (document.querySelector('.page-settings')) { resolve(null); return; }
    const host = document.createElement('div');
    host.className = 'page-settings';
    host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="xs-head"><h2 class="ps-head" id="xs-head">Export Site</h2>
<label class="ps-label">Site address<input type="url" class="ps-title" data-k="address" value="${esc(keptAddress())}" placeholder="https://example.com" autocomplete="off" aria-describedby="xs-why"></label>
<p class="ps-count ps-why" id="xs-why" aria-live="polite">With an address the zip also holds sitemap.xml, robots.txt and feed.xml.</p>
<label class="ps-label">URL Mappings<textarea class="ps-desc" data-k="mappings" rows="3" placeholder="/old-about -> /about 301" spellcheck="false" autocomplete="off" aria-describedby="xs-map-why">${esc(keptMappings())}</textarea></label>
<p class="ps-count ps-why" id="xs-map-why" aria-live="polite">One a line: /old-path -> /new-path 301 (or 302).</p>
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Export</button></div></div>`;
    document.body.append(host);
    const field = host.querySelector('[data-k="address"]'), why = host.querySelector('#xs-why');
    const box = host.querySelector('[data-k="mappings"]'), mapWhy = host.querySelector('#xs-map-why'), mapTip = mapWhy.textContent;
    const close = (value) => { host.remove(); back?.focus?.(); resolve(value); };
    const checkMappings = () => {
      const got = parseUrlMappings(box.value, pages);
      mapWhy.textContent = got.errors.length ? got.errors.join('; ') : mapTip;
      if (got.errors.length) box.setAttribute('aria-invalid', 'true'); else box.removeAttribute('aria-invalid');
      return got;
    };
    box.addEventListener('input', checkMappings);
    if (box.value) checkMappings();
    const go = () => {
      const a = siteAddress(field.value);
      if (a === null) { why.textContent = 'Use an address starting with http:// or https://'; field.setAttribute('aria-invalid', 'true'); field.focus(); return; }
      const { mappings, errors } = checkMappings();
      if (errors.length) { box.focus(); return; }
      keepAddress(a); keepMappings(box.value); close({ address: a, mappings });
    };
    host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b) { if (b.dataset.ps === 'save') go(); else close(null); } });
    host.addEventListener('keydown', (e) => {
      e.stopPropagation(); // the dialog's keys are its own
      if (e.key === 'Escape') { e.preventDefault(); close(null); return; }
      if (e.key === 'Enter' && e.target === field) { e.preventDefault(); go(); return; }
      if (e.key !== 'Tab') return;
      const all = [...host.querySelectorAll('input, textarea, button')], at = all.indexOf(document.activeElement);
      e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
    });
    field.focus();
  });
}
