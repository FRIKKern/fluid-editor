// Name HTML files from page titles and use the same names for links between standalone downloads.
import { keyFor } from './model-key.js';
import { fileName } from './page-file.js';
import { pageRoutes } from './page-list.js';
import { postHtmlTemplate } from './form-post-html.js';
import { ExportHtmlTree, FORMATTING, RAW_TEXT } from './export-html-tree.js';
import { exportPathKey, isExportPath, isSiteAssetPath } from './export-paths.js';

function preferredPath(file) {
  if (!isExportPath(file)) return null;
  const stem = file.replace(/\.html$/i, '');
  // A page needs a safe path in either layout. Markdown sidecars and site assets have their own names.
  if (/\.md$/i.test(file) || !isExportPath(stem) || isSiteAssetPath(file) || isSiteAssetPath(stem)) return null;
  return stem === file ? file : `${stem}.html`;
}

// Number colliding titles in page order.
// A model's own file (Page Not Found is 404.html) is reserved before any title is named, so a page titled 404 gets
// 404-2.html, never the real 404.html. Invalid or reserved explicit paths fall back to the page title.
export function pageNames(models, { home = -1 } = {}) {
  const preferred = models.map(({ file }, i) => {
    if (i === home) return 'index.html';
    const name = preferredPath(file);
    return home >= 0 && name && exportPathKey(name.split('/', 1)[0]) === 'index.html' ? null : name;
  });
  const missing = models.findLastIndex(({ file }) => file === '404.html');
  const seen = new Set(missing < 0 ? [] : ['404.html']);
  if (home >= 0) seen.add('index.html');
  const own = preferred.map((name, i) => {
    if (i === home || i === missing) return name;
    if (!name) return null;
    const key = exportPathKey(name);
    if (seen.has(key)) return null;
    seen.add(key);
    return name;
  });
  // A base's numbers below its last one are all taken (seen only grows), so its next clash counts on from there rather
  // than from 2 again: a site of thousands of pages with one title took a time that grew with the square of their count.
  const next = new Map();
  return models.map((m, i) => {
    if (own[i]) return own[i];
    const base = (preferred[i] || fileName(m.title, 'html')).replace(/\.html$/, '');
    let name = `${base}.html`;
    if (seen.has(exportPathKey(name))) {
      let n = next.get(base) ?? 2;
      for (; seen.has(exportPathKey(name = `${base}-${n}.html`)); n++);
      next.set(base, n + 1);
    }
    seen.add(exportPathKey(name));
    return name;
  });
}

function savedTitle(name, store) {
  try { return JSON.parse(store?.getItem(keyFor(name)) ?? 'null')?.title; } catch { return undefined; }
}

export function exportPageFiles(model, current) {
  let store = null;
  try { store = globalThis.localStorage ?? null; } catch { /* storage off */ }
  const routes = pageRoutes(store);
  const pages = new Map(routes.map(({ name, title }) => [
    name ?? '', { title: savedTitle(name, store) ?? title },
  ]));
  // Use the open page's title, including any unsaved rename. The demo (null) and /home have separate files.
  if (current !== '') pages.set(current ?? '', { title: model.title });
  const names = pageNames([...pages.values()]);
  const files = new Map([...pages.keys()].map((slug, i) => [slug, names[i]]));
  files.set(routes.find((page) => page.name === null).slug, files.get(''));
  return files;
}

const TAG_START = /<(\/?)([a-z][^\t\n\f\r />]*)/iy;
const SPACE = /[\t\n\f\r ]*/y;
const ATTR_NAME = /=?[^\t\n\f\r /=>]*/y;
const BARE_VALUE = /[^\t\n\f\r >]*/y;
const COMMENT_END = /--!?>/g;
const SCRIPT_DATA = /<!--|<\/script(?=[\t\n\f\r />])/gi;
const SCRIPT_ESCAPED = /-->|<\/?script(?=[\t\n\f\r />])/gi;
const SCRIPT_DOUBLE_ESCAPED = /-->|<\/script(?=[\t\n\f\r />])/gi;
const FONT_BREAKOUT_ATTRS = new Set(['color', 'face', 'size']);
const ATTRIBUTE_REF = /&(?:#([xX][\da-fA-F]+|\d+);?|([a-zA-Z][a-zA-Z\d]*);|(AMP|LT|GT|QUOT|amp|lt|gt|quot|nbsp)(?![a-zA-Z\d=]))/g;
const ATTRIBUTE_ENTITIES = new Map(Object.entries({
  amp: '&', AMP: '&', lt: '<', LT: '<', gt: '>', GT: '>', quot: '"', QUOT: '"', apos: "'", nbsp: '\u00a0',
  sol: '/', plus: '+', Tab: '\t', NewLine: '\n',
}));
const C1 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';
const POST_TEMPLATE = '<template data-fe-post-source>';
const POST_START = `${POST_TEMPLATE}<textarea>\n`;
const POST_END = '</textarea></template>';

function skipSpace(html, at) {
  SPACE.lastIndex = at;
  SPACE.test(html);
  return SPACE.lastIndex;
}

function attributeValue(value) {
  return value.replace(/\r\n?/g, '\n').replaceAll('\0', '\ufffd').replace(ATTRIBUTE_REF, (ref, number, named, legacy) => {
    if (!number) return ATTRIBUTE_ENTITIES.get(named ?? legacy) ?? ref;
    const point = Number(number.replace(/^[xX]/, '0x'));
    if (!point || point > 0x10ffff || (point >= 0xd800 && point <= 0xdfff)) return '\ufffd';
    return C1[point - 0x80] ?? String.fromCodePoint(point);
  });
}

function recordAttribute(attributes, name, value) {
  if (name === 'encoding') attributes.encoding ??= attributeValue(value);
  if (name === 'type') attributes.inputType ??= attributeValue(value);
  if (attributes.formatting && !attributes.formatting.has(name)) attributes.formatting.set(name, attributeValue(value));
}

// Consume each name, whitespace run and value once. Link ranges exclude their quotes.
function tagEnd(html, at, attributes) {
  while (at < html.length) {
    at = skipSpace(html, at);
    if (html[at] === '>') return at + 1;
    if (html[at] === '/') {
      if (html[at + 1] === '>') {
        if (attributes) attributes.selfClosing = true;
        return at + 2;
      }
      at++;
      continue;
    }
    if (at === html.length) break;
    ATTR_NAME.lastIndex = at;
    const [name] = ATTR_NAME.exec(html);
    const attribute = attributes && name.toLowerCase();
    if (attributes?.font && FONT_BREAKOUT_ATTRS.has(attribute)) attributes.htmlFont = true;
    at = skipSpace(html, ATTR_NAME.lastIndex);
    if (html[at] !== '=') {
      if (attributes) recordAttribute(attributes, attribute, '');
      continue;
    }

    let from = skipSpace(html, at + 1), to;
    const quote = html[from];
    if (quote === '"' || quote === "'") {
      to = html.indexOf(quote, ++from);
      if (to < 0) return -1;
      at = to + 1;
    } else {
      BARE_VALUE.lastIndex = from;
      BARE_VALUE.test(html);
      at = to = BARE_VALUE.lastIndex;
    }
    if (attribute === 'href' || attribute === 'src') attributes.links.push({ attribute, from, to, quoted: quote === '"' || quote === "'" });
    if (attributes && (attribute === 'encoding' || attribute === 'type' || attributes.formatting)) {
      recordAttribute(attributes, attribute, html.slice(from, to));
    }
  }
  return -1;
}

// Only the script tokenizer transitions can change where the outer element ends.
function scriptEnd(html, at) {
  let state = SCRIPT_DATA;
  while (true) {
    state.lastIndex = at;
    const token = state.exec(html)?.[0];
    if (!token) return -1;
    at = state.lastIndex;
    if (token === '<!--') {
      state = SCRIPT_ESCAPED;
      at -= 2; // The opener's two dashes can also end the escape in <!-->.
    } else if (token === '-->') {
      state = SCRIPT_DATA;
    } else if (state === SCRIPT_DOUBLE_ESCAPED) {
      state = SCRIPT_ESCAPED;
    } else if (token[1] !== '/') {
      state = SCRIPT_DOUBLE_ESCAPED;
    } else {
      return tagEnd(html, at);
    }
  }
}

function rewriteLinks(html, linkTo, normalize, inPostSource = false) {
  const parts = [], tree = new ExportHtmlTree(), attributes = { links: [] };
  let at = 0, copied = 0;
  const replace = (from, to, text) => {
    parts.push(html.slice(copied, from), text);
    copied = to;
  };
  while (at >= 0) {
    const open = html.indexOf('<', at);
    if (open < 0) break;
    if (open > at) tree.characters(html.slice(at, open));
    const parent = tree.top;
    // CDATA uses the adjusted current node's namespace, including at foreign integration points.
    if (parent?.namespace && html.startsWith('<![CDATA[', open)) {
      const end = html.indexOf(']]>', open + 9);
      if (end < 0) break;
      tree.characters(html.slice(open + 9, end));
      at = end + 3;
      continue;
    }
    if (html.startsWith('<!--', open)) {
      at = open + 4;
      if (html[at] === '>') at++;
      else if (html.startsWith('->', at)) at += 2;
      else {
        COMMENT_END.lastIndex = at;
        if (!COMMENT_END.test(html)) break;
        at = COMMENT_END.lastIndex;
      }
      continue;
    }

    const postSource = !inPostSource && (!parent?.namespace || parent.htmlChildren) && html.startsWith(POST_START, open);
    TAG_START.lastIndex = open + (postSource ? POST_TEMPLATE.length : 0);
    const tag = TAG_START.exec(html);
    if (!tag) {
      const next = html[open + 1];
      if (next === '?' || next === '!' || next === '/') {
        // A bogus comment ends at its first >, even within quotes.
        const end = html.indexOf('>', open + 2);
        if (end < 0) break;
        at = end + 1;
      } else {
        tree.characters('<');
        at = open + 1;
      }
      continue;
    }
    const [, closing, name] = tag;
    const element = name.toLowerCase();
    attributes.links.length = 0;
    attributes.selfClosing = false;
    attributes.encoding = undefined;
    attributes.font = element === 'font';
    attributes.htmlFont = false;
    attributes.inputType = undefined;
    attributes.formatting = !closing && FORMATTING.has(element) ? new Map() : null;
    at = tagEnd(html, TAG_START.lastIndex, closing ? undefined : attributes);
    if (at < 0) break;
    if (closing) {
      tree.end(element);
      continue;
    }
    attributes.hiddenInput = element === 'input' && attributes.inputType?.toLowerCase() === 'hidden';
    if (attributes.formatting) {
      attributes.formattingKey = element + JSON.stringify([...attributes.formatting].sort(([a], [b]) => a < b ? -1 : 1));
    }
    const mode = postSource ? 'textarea' : tree.start(element, attributes);
    if (mode === 'ignored') continue;
    for (const { attribute, from, to, quoted } of attributes.links) {
      const value = html.slice(from, to);
      const next = linkTo((normalize ? attributeValue(value) : value).trim(), attribute, element);
      if (next == null) continue;
      if (normalize) {
        const escaped = next.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
        // Keep the form's confirmation source formatted as authored.
        if (inPostSource) {
          const safe = quoted ? escaped : escaped.replace(/[\t\n\f\r ]/g, (c) => '&#' + c.charCodeAt(0) + ';');
          replace(from, to, safe);
        } else {
          replace(quoted ? from - 1 : from, quoted ? to + 1 : to, '"' + escaped + '"');
        }
      } else {
        replace(from, to, next);
      }
    }
    if (mode === 'script') {
      at = scriptEnd(html, at);
      continue;
    }
    if (mode === 'plaintext') break;
    if (!RAW_TEXT.has(mode)) continue;
    const endTag = new RegExp(`</${element}(?=[\\t\\n\\f\\r />])`, 'gi');
    endTag.lastIndex = at;
    const end = endTag.exec(html);
    if (!end) break;
    if (postSource && html.startsWith(POST_END, end.index)) {
      const source = html.slice(at + 1, end.index).replace(/&lt;|&amp;/g, (entity) => entity === '&lt;' ? '<' : '&');
      at = end.index + POST_END.length;
      replace(open, at, postHtmlTemplate(rewriteLinks(source, linkTo, normalize, true)));
    } else {
      at = tagEnd(html, endTag.lastIndex);
    }
  }
  return parts.length ? parts.join('') + html.slice(copied) : html;
}

// Rewrite link attributes in the page and in the separately encoded post-submit source.
// With normalize, the callback receives decoded values and returns text to be escaped as an attribute.
export function rewriteExportLinkAttributes(html, linkTo, { normalize = false } = {}) {
  return rewriteLinks(html, linkTo, normalize);
}

export function rewriteExportPageLinks(html, files) {
  return rewriteExportLinkAttributes(html, (href, attribute, element) => {
    if (element !== 'a' || attribute !== 'href') return null;
    const [path] = href.split(/[?#]/, 1);
    const slug = path === '/' ? '' : /^(?:\.?\/)?([a-z0-9-]+)\/?$/i.exec(path)?.[1].toLowerCase();
    const file = files.get(slug);
    return file ? `${file}${href.slice(path.length)}` : null;
  });
}
