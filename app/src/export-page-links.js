// Name HTML files from page titles and use the same names for links between standalone downloads.
import { keyFor } from './model-key.js';
import { fileName } from './page-file.js';
import { madePages, sitePages } from './page-list.js';
import { postHtmlTemplate } from './form-post-html.js';

// Number colliding titles in page order.
// A model's own file (Page Not Found is 404.html) is reserved before any title is named, so a page titled 404 gets
// 404-2.html, never the real 404.html.
export function pageNames(models) {
  const seen = new Set(), own = models.map((m) => (m.file && !seen.has(m.file) ? (seen.add(m.file), m.file) : null));
  return models.map((m, i) => {
    if (own[i]) return own[i];
    const base = (m.file || fileName(m.title, 'html')).replace(/\.html$/, '');
    let name = `${base}.html`;
    for (let n = 2; seen.has(name); n++) name = `${base}-${n}.html`;
    seen.add(name);
    return name;
  });
}

function savedTitle(name, store) {
  try { return JSON.parse(store?.getItem(keyFor(name)) ?? 'null')?.title; } catch { return undefined; }
}

export function exportPageFiles(model, current) {
  let store = null;
  try { store = globalThis.localStorage ?? null; } catch { /* storage off */ }
  const pages = new Map([...sitePages(), ...madePages(store)].map(({ name, title }) => [
    name ?? '', { title: savedTitle(name, store) ?? title },
  ]));
  // Use the open page's title, including any unsaved rename. The demo (null) and /home have separate files.
  if (current !== '') pages.set(current ?? '', { title: model.title });
  const names = pageNames([...pages.values()]);
  return new Map([...pages.keys()].map((slug, i) => [slug, names[i]]));
}

const TAG_START = /<(\/?)([a-z][^\t\n\f\r />]*)/iy;
const SPACE = /[\t\n\f\r ]*/y;
const ATTR_NAME = /=?[^\t\n\f\r /=>]*/y;
const BARE_VALUE = /[^\t\n\f\r >]*/y;
const COMMENT_END = /--!?>/g;
const SCRIPT_DATA = /<!--|<\/script(?=[\t\n\f\r />])/gi;
const SCRIPT_ESCAPED = /-->|<\/?script(?=[\t\n\f\r />])/gi;
const SCRIPT_DOUBLE_ESCAPED = /-->|<\/script(?=[\t\n\f\r />])/gi;
const RAW_TEXT = new Set(['style', 'textarea', 'title', 'iframe', 'xmp']);
const VOID_HTML = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const FOREIGN_ROOT = new Set(['svg', 'math']);
const SVG_HTML = new Set(['foreignobject', 'desc', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const MATH_FOREIGN = new Set(['mglyph', 'malignmark']);
const HTML_ENCODING = /^(?:text\/html|application\/xhtml\+xml)$/i;
const HTML_BREAKOUT = new Set(('b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i '
  + 'img li listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var').split(' '));
const FONT_BREAKOUT_ATTRS = new Set(['color', 'face', 'size']);
const POST_TEMPLATE = '<template data-fe-post-source>';
const POST_START = `${POST_TEMPLATE}<textarea>\n`;
const POST_END = '</textarea></template>';

function skipSpace(html, at) {
  SPACE.lastIndex = at;
  SPACE.test(html);
  return SPACE.lastIndex;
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
      if (attribute === 'encoding') attributes.encoding ??= '';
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
    if (attribute === 'href' || attribute === 'src') attributes.links.push({ attribute, from, to });
    if (attribute === 'encoding') attributes.encoding ??= html.slice(from, to);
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

function htmlChildren(namespace, element, encoding) {
  if (namespace === 'svg') return SVG_HTML.has(element);
  return namespace === 'math' && (MATH_TEXT.has(element)
    || (element === 'annotation-xml' && HTML_ENCODING.test(encoding)));
}

function rewriteLinks(html, linkTo, decodePostSource) {
  const parts = [], scopes = [], attributes = { links: [] };
  let at = 0, copied = 0;
  const replace = (from, to, text) => {
    parts.push(html.slice(copied, from), text);
    copied = to;
  };
  while (at >= 0) {
    const open = html.indexOf('<', at);
    if (open < 0) break;
    let parent = scopes.at(-1);
    if (parent?.namespace && html.startsWith('<![CDATA[', open)) {
      const end = html.indexOf(']]>', open + 9);
      if (end < 0) break;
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

    const postSource = decodePostSource && (!parent?.namespace || parent.htmlChildren) && html.startsWith(POST_START, open);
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
    at = tagEnd(html, TAG_START.lastIndex, closing ? undefined : attributes);
    if (at < 0) break;
    const breakout = closing ? element === 'p' || element === 'br' : HTML_BREAKOUT.has(element) || attributes.htmlFont;
    if (breakout) {
      while (parent?.namespace && !parent.htmlChildren) {
        scopes.pop();
        parent = scopes.at(-1);
      }
    }
    if (closing) {
      for (let i = scopes.length - 1; i >= 0; i--) {
        if (scopes[i].element === element) { scopes.length = i; break; }
        // An HTML end tag inside an integration point cannot close its foreign ancestors.
        if (scopes[i].htmlChildren) break;
      }
      continue;
    }
    for (const { attribute, from, to } of attributes.links) {
      const next = linkTo(html.slice(from, to).trim(), attribute, element);
      if (next != null) replace(from, to, next);
    }

    const foreign = parent?.namespace;
    const mathForeignChild = foreign === 'math' && MATH_TEXT.has(parent.element) && MATH_FOREIGN.has(element);
    const annotationSvg = foreign === 'math' && parent.element === 'annotation-xml' && element === 'svg';
    const asHtml = !foreign || (parent.htmlChildren && !mathForeignChild) || annotationSvg;
    const namespace = asHtml ? (FOREIGN_ROOT.has(element) ? element : null) : foreign;
    if (namespace) {
      if (!attributes.selfClosing) scopes.push({ element, namespace, htmlChildren: htmlChildren(namespace, element, attributes.encoding) });
      continue;
    }
    if (element === 'script') {
      at = scriptEnd(html, at);
      continue;
    }
    if (!RAW_TEXT.has(element)) {
      if (scopes.length && !VOID_HTML.has(element)) scopes.push({ element, namespace });
      continue;
    }
    const endTag = new RegExp(`</${element}(?=[\\t\\n\\f\\r />])`, 'gi');
    endTag.lastIndex = at;
    const end = endTag.exec(html);
    if (!end) break;
    if (postSource && html.startsWith(POST_END, end.index)) {
      const source = html.slice(at + 1, end.index).replace(/&lt;|&amp;/g, (entity) => entity === '&lt;' ? '<' : '&');
      at = end.index + POST_END.length;
      replace(open, at, postHtmlTemplate(rewriteLinks(source, linkTo, false)));
    } else {
      at = tagEnd(html, endTag.lastIndex);
    }
  }
  return parts.length ? parts.join('') + html.slice(copied) : html;
}

// Rewrite link attributes in the page and in the separately encoded post-submit source.
export function rewriteExportLinkAttributes(html, linkTo) {
  return rewriteLinks(html, linkTo, true);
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
