// Export Site's image sitemap (ours, not read on the oracle): each page's <url> in sitemap.xml also lists the pictures the
// page shows, as <image:image><image:loc>, so search engines find them. A picture written as a file in the .zip
// (export-pictures.js) gets its full address under the site; a web address stays as it is. Left out: data: pictures kept
// inside the page, decorative section backgrounds (no alt text), and pictures in a section hidden at every width.
// One picture used twice is listed once; at most 1,000 per page, as search engines read.
import { xmlText } from './sitemap-xml.js';

export const IMAGE_NS = 'http://www.google.com/schemas/sitemap-image/1.1';
const MAX = 1000;
// The page's own address, as export-sitemap.js's pageAddress (kept here so the two modules do not import each other).
const addressOf = (base, name) => `${base.replace(/\/+$/, '')}/${name.toWellFormed().replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/')}`;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00A0' };
const unesc = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (all, dec, hex, name) => {
  if (!dec && !hex) return Object.hasOwn(ENTITIES, name.toLowerCase()) ? ENTITIES[name.toLowerCase()] : all;
  const cp = dec ? Number(dec) : parseInt(hex, 16);
  return cp > 0 && cp <= 0x10FFFF && !(cp >= 0xD800 && cp <= 0xDFFF) ? String.fromCodePoint(cp) : '\uFFFD';
});

const TAGS = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][\w:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^"'<>])*)>/gi;
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'xmp']);
const FOREIGN_ROOTS = new Set(['svg', 'math']);
const SVG_HTML = new Set(['desc', 'foreignobject']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const NAMESPACE_SCOPES = new Set([...FOREIGN_ROOTS, ...SVG_HTML, ...MATH_TEXT, 'annotation-xml']);
const ATTR = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
function selfClosing(raw) {
  if (!raw.endsWith('/')) return false;
  // A trailing slash can belong to an unquoted attribute value.
  for (const attr of raw.matchAll(ATTR)) {
    if (attr.index + attr[0].length === raw.length) return false;
  }
  return true;
}
function attrsOf(text) {
  const out = new Map();
  for (const [, name, quoted, single, bare] of text.matchAll(ATTR)) {
    const key = name.toLowerCase();
    if (!out.has(key)) out.set(key, unesc(quoted ?? single ?? bare ?? ''));
  }
  return out;
}

function childNamespace(kind, raw, namespace) {
  if (namespace === 'svg' && SVG_HTML.has(kind)) return null;
  if (namespace === 'math') {
    if (MATH_TEXT.has(kind)) return null;
    if (kind === 'annotation-xml' && /^(?:text\/html|application\/xhtml\+xml)$/i.test(attrsOf(raw).get('encoding'))) return null;
  }
  return namespace;
}

// The full addresses of the pictures page `name` (its exported text) shows, in page order, each once.
export function pageImages(base, name, text) {
  if (typeof base !== 'string' || typeof name !== 'string' || !name || typeof text !== 'string') return [];
  const page = addressOf(base, name), seen = new Set(), hidden = [];
  const tags = new RegExp(TAGS), scopes = [];
  for (let match; (match = tags.exec(text));) {
    const [, closing, tag, raw] = match;
    const kind = tag?.toLowerCase();
    const namespace = scopes.at(-1)?.namespace;
    if (!closing && RAW_TEXT.has(kind)) {
      // HTML raw-text elements stay open through their end tag even with a trailing slash.
      if (namespace && selfClosing(raw)) continue;
      const close = new RegExp(`</${kind}\\s*>`, 'gi');
      close.lastIndex = tags.lastIndex;
      if (!close.test(text)) break;
      tags.lastIndex = close.lastIndex;
      continue;
    }
    if (NAMESPACE_SCOPES.has(kind) && (scopes.length || FOREIGN_ROOTS.has(kind))) {
      if (closing) {
        const start = scopes.findLastIndex((scope) => scope.kind === kind);
        if (start !== -1) scopes.length = start;
      } else {
        const elementNamespace = namespace || (FOREIGN_ROOTS.has(kind) ? kind : null);
        if (!elementNamespace || !selfClosing(raw)) scopes.push({ kind, namespace: childNamespace(kind, raw, elementNamespace) });
      }
      continue;
    }
    if (kind === 'section') {
      if (closing) hidden.pop();
      else {
        // A section hidden on mobile and on desktop (section-view-hide.js), or marked hidden, shows nowhere.
        const attrs = attrsOf(raw), classes = (attrs.get('class') || '').split(/\s+/);
        hidden.push(hidden.at(-1) || attrs.has('hidden') || (classes.includes('section-hide--mobile') && classes.includes('section-hide--desktop')));
      }
      continue;
    }
    if (kind !== 'img' || closing || hidden.at(-1)) continue;
    const attrs = attrsOf(raw);
    const src = (attrs.get('src') || '').trim();
    if (!src || /^data:/i.test(src)) continue;
    if (/(^|\s)section-background-image(\s|$)/.test(attrs.get('class') || '') && !(attrs.get('alt') || '').trim()) continue;
    let url;
    try { url = new URL(src, page); } catch { continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    seen.add(url.href);
    if (seen.size >= MAX) break;
  }
  return [...seen];
}

// The <image:image> tags for a page's picture addresses, '' for none.
export const imageTags = (urls) => Array.isArray(urls)
  ? urls.filter((url) => typeof url === 'string' && url.trim()).map((url) => `<image:image><image:loc>${xmlText(url)}</image:loc></image:image>`).join('')
  : '';
