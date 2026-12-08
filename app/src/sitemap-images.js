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

const TAGS = /<!--|<!\[CDATA\[|<!|<(\/?)([a-z][\w:-]*)(?=[\s/>])((?:"[^"]*"|'[^']*'|[^"'<>])*)>/gi;
const CDATA_OPEN = '<![CDATA[';
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'xmp']);
const HTML_VOID = new Set('area base basefont bgsound br col embed frame hr img input keygen link meta param source track wbr'.split(' '));
const FOREIGN_ROOTS = new Set(['svg', 'math']);
const FOREIGN_BREAKOUT = new Set([
  'b', 'big', 'blockquote', 'body', 'br', 'center', 'code', 'dd', 'div', 'dl', 'dt', 'em', 'embed', 'h1', 'h2', 'h3',
  'h4', 'h5', 'h6', 'head', 'hr', 'i', 'img', 'li', 'listing', 'menu', 'meta', 'nobr', 'ol', 'p', 'pre', 'ruby', 's',
  'small', 'span', 'strong', 'strike', 'sub', 'sup', 'table', 'tt', 'u', 'ul', 'var',
]);
const SVG_HTML = new Set(['desc', 'foreignobject', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const MATH_TEXT_FOREIGN = new Set(['mglyph', 'malignmark']);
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

function exitsForeign(kind, raw, closing) {
  if (closing) return kind === 'br' || kind === 'p';
  if (kind !== 'font') return FOREIGN_BREAKOUT.has(kind);
  const attrs = attrsOf(raw);
  return attrs.has('color') || attrs.has('face') || attrs.has('size');
}

function afterDeclaration(text, start, opener, namespace) {
  if (opener === '<!--') {
    // Empty comments may close abruptly right after the opener.
    if (text[start] === '>') return start + 1;
    if (text.startsWith('->', start)) return start + 2;
    const close = /--!?>/g;
    close.lastIndex = start;
    return close.test(text) ? close.lastIndex : text.length;
  }
  // HTML treats CDATA as a bogus comment.
  const terminator = namespace && opener === CDATA_OPEN ? ']]>' : '>';
  const end = text.indexOf(terminator, start);
  return end === -1 ? text.length : end + terminator.length;
}

function afterEndTag(text, start) {
  // Consume the tail of the first matching end tag, one attribute at a time. A quoted value can contain '>'.
  const part = /[\t\n\f\r /]*(?:(>)|[^\t\n\f\r />][^\t\n\f\r />=]*[\t\n\f\r ]*(=[\t\n\f\r ]*)?)/y;
  const value = /"[^"]*"|'[^']*'|[^"'\t\n\f\r >][^\t\n\f\r >]*|(?=>)/y;
  part.lastIndex = start;
  for (let match; (match = part.exec(text));) {
    if (match[1]) return part.lastIndex;
    if (match[2]) {
      value.lastIndex = part.lastIndex;
      if (!value.test(text)) break;
      part.lastIndex = value.lastIndex;
    }
  }
  return text.length;
}

function afterRawText(text, start, kind) {
  const close = new RegExp(`</${kind}(?=[\\t\\n\\f\\r />])`, 'gi');
  close.lastIndex = start;
  return close.test(text) ? afterEndTag(text, close.lastIndex) : text.length;
}

// The full addresses of the pictures page `name` (its exported text) shows, in page order, each once.
export function pageImages(base, name, text) {
  if (typeof base !== 'string' || typeof name !== 'string' || !name || typeof text !== 'string') return [];
  const page = addressOf(base, name), seen = new Set(), hidden = [];
  const tags = new RegExp(TAGS), scopes = [], openAt = new Map();
  let integrationDepth = 0;
  const popScope = () => {
    const { kind, previous, outerIntegrationDepth } = scopes.pop();
    if (previous === undefined) openAt.delete(kind);
    else openAt.set(kind, previous);
    integrationDepth = outerIntegrationDepth;
  };
  for (let match; (match = tags.exec(text));) {
    const [, closing, tag, raw] = match;
    const kind = tag?.toLowerCase();
    let parent = scopes.at(-1);
    let namespace = parent?.childrenNamespace;
    if (match[0][1] === '!') {
      tags.lastIndex = afterDeclaration(text, tags.lastIndex, match[0], namespace);
      continue;
    }
    if (!closing && MATH_TEXT_FOREIGN.has(kind) && parent?.elementNamespace === 'math' && MATH_TEXT.has(parent.kind)) {
      namespace = 'math';
    }
    if (namespace && exitsForeign(kind, raw, closing)) {
      // Reprocess the tag in the nearest HTML context or integration point.
      while (scopes.at(-1)?.childrenNamespace) popScope();
      parent = scopes.at(-1);
      namespace = parent?.childrenNamespace;
    }
    if (!namespace && !closing && RAW_TEXT.has(kind)) {
      // HTML raw-text elements stay open through their end tag even with a trailing slash.
      tags.lastIndex = afterRawText(text, tags.lastIndex, kind);
      continue;
    }
    if (!namespace && kind === 'section') {
      if (closing) hidden.pop();
      else {
        // A section hidden on mobile and on desktop (section-view-hide.js), or marked hidden, shows nowhere.
        const attrs = attrsOf(raw), classes = (attrs.get('class') || '').split(/\s+/);
        hidden.push(hidden.at(-1) || attrs.has('hidden') || (classes.includes('section-hide--mobile') && classes.includes('section-hide--desktop')));
      }
    }
    if (closing) {
      // A close can match the integration point itself, or an element opened inside it.
      // Check the nearest match in constant time and walk only when removing scopes.
      const opening = openAt.get(kind);
      if (opening !== undefined && opening >= integrationDepth) {
        while (scopes.length > opening) popScope();
      }
      continue;
    }
    // Track HTML children inside integration points so direct-child rules use the actual parent.
    const annotationSvg = kind === 'svg' && namespace === 'math' && parent.kind === 'annotation-xml';
    const elementNamespace = annotationSvg ? 'svg' : namespace || (FOREIGN_ROOTS.has(kind) ? kind : null);
    if (elementNamespace ? !selfClosing(raw) : parent && !HTML_VOID.has(kind)) {
      const childrenNamespace = childNamespace(kind, raw, elementNamespace);
      const depth = scopes.length;
      scopes.push({
        kind, elementNamespace, childrenNamespace,
        previous: openAt.get(kind), outerIntegrationDepth: integrationDepth,
      });
      openAt.set(kind, depth);
      if (elementNamespace && !childrenNamespace) integrationDepth = depth;
    }
    if (kind !== 'img' || hidden.at(-1)) continue;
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
