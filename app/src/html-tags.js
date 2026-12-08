import { decodeHtmlAttribute } from './html-attribute-entities.js';

const HTML_COMMENT = /<!--(?:>|->|[\s\S]*?(?:--!?>|$))/;
const BOGUS_COMMENT = /(?:<\?|<!)[^>]*(?:>|$)/;
const TAG_START = new RegExp(String.raw`${HTML_COMMENT.source}|<!\[CDATA\[|${BOGUS_COMMENT.source}|<(\/?)([a-zA-Z][^\t\n\f\r />]*)`, 'g');
export const FOREIGN_COMMENT_OR_CDATA = new RegExp(String.raw`${HTML_COMMENT.source}|<!\[CDATA\[([\s\S]*?)(?:\]\]>|$)|${BOGUS_COMMENT.source}`, 'gi');
const RAW = new Map('script style textarea title iframe xmp noembed noframes noscript'.split(' ').map((name) => {
  const close = String.raw`</${name}(?=[\t\n\f\r />])`;
  return [name, { html: new RegExp(close, 'gi'), foreign: new RegExp(`(${FOREIGN_COMMENT_OR_CDATA.source})|${close}`, 'gi') }];
}));
const FOREIGN_ROOT = new Set(['svg', 'math']);
const SVG_HTML = new Set(['foreignobject', 'desc', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const MATH_TEXT_FOREIGN = new Set(['mglyph', 'malignmark']);
const HTML_VOID = new Set('area base basefont bgsound br col embed hr image img input keygen link meta param source track wbr'.split(' '));
const HTML_BODY_IGNORED = new Set(['body', 'frame', 'frameset', 'head', 'html']);
const HTML_TABLE_ONLY = new Set(['caption', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr']);
const FOREIGN_BREAKOUT = new Set(('b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i img li '
  + 'listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var').split(' '));

// Leave the dashes of <!-- unread so that <!--> can immediately return to script data.
const SCRIPT_MARKER = /<!(?=--)|<\/?script(?=[\t\n\f\r />])|-->/gi;
function scriptClose(html, start) {
  SCRIPT_MARKER.lastIndex = start;
  let state = 'data';
  for (let marker; (marker = SCRIPT_MARKER.exec(html));) {
    switch (marker[0][1]) {
      case '!':
        if (state === 'data') state = 'escaped';
        break;
      case '-':
        state = 'data';
        break;
      case '/':
        if (state !== 'double-escaped') return marker;
        state = 'escaped';
        break;
      default:
        if (state === 'escaped') state = 'double-escaped';
    }
  }
  return null;
}

function rawClose(html, name, start, foreign) {
  if (name === 'script' && !foreign) return scriptClose(html, start);
  const end = RAW.get(name)[foreign ? 'foreign' : 'html'];
  end.lastIndex = start;
  let close;
  do { close = end.exec(html); } while (close?.[1]);
  return close;
}

// After a quoted value, the next attribute can start immediately. Quotes in an unquoted value
// are ordinary characters, and an unclosed quoted value consumes the rest of the input.
export const HTML_ATTR = /([^\t\n\f\r />][^\t\n\f\r />=]*)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:(["'])(.*?)\2|([^\t\n\f\r >"'][^\t\n\f\r >]*)|(?=>|$)|"[^"]*$|'[^']*$))?/gs;
const TAG_FIELD = new RegExp(String.raw`[\t\n\f\r /]+|${HTML_ATTR.source}`, 'sy');
function afterTag(html, at) {
  TAG_FIELD.lastIndex = at;
  while (TAG_FIELD.test(html)) at = TAG_FIELD.lastIndex;
  return html[at] === '>' ? at + 1 : -1;
}

export function selfCloses(attrs) {
  if (!attrs.endsWith('/')) return false;
  // The slash can belong to an unquoted attribute value.
  const last = [...attrs.matchAll(HTML_ATTR)].at(-1);
  return !last?.[4] || last.index + last[0].length < attrs.length;
}

function integrationPoint(foreign, name, attrs) {
  if (foreign === 'math' && MATH_TEXT.has(name)) return 'math-text';
  if (foreign === 'svg' && SVG_HTML.has(name)) return 'html';
  if (foreign === 'math' && name === 'annotation-xml'
    && /^(?:text\/html|application\/xhtml\+xml)$/i.test(decodeHtmlAttribute(htmlAttrs(attrs).get('encoding')?.value ?? ''))) return 'html';
  return null;
}

// Opening tags and their attributes. With styleText, also read SVG and MathML style bodies as CSS for picture restoration.
// With markup, also report closing tags and skipped spans so callers can read the text between tokens.
export function* htmlTags(html, { markup = false, styleText = false } = {}) {
  const tags = new RegExp(TAG_START);
  const scopes = [];
  // Each name points to its nearest open scope. Popping a scope restores the previous index for that name.
  const openScopes = new Map();
  let htmlScope = -1;
  const pop = () => {
    const entry = scopes.pop();
    htmlScope = entry.parentHtml;
    if (entry.previous === undefined) openScopes.delete(entry.name);
    else openScopes.set(entry.name, entry.previous);
  };
  const exitForeign = () => {
    while (scopes.at(-1)?.foreign && !scopes.at(-1).integration) pop();
  };
  const templates = [];
  let templateStart;
  for (let tag; (tag = tags.exec(html));) {
    const parent = scopes.at(-1);
    const at = tag.index;
    if (!tag[2]) {
      if (tag[0] === '<![CDATA[') {
        // An integration point keeps its foreign namespace, even when its child tags parse as HTML.
        const foreign = parent?.foreign;
        const end = html.indexOf(foreign ? ']]>' : '>', tags.lastIndex);
        tags.lastIndex = end < 0 ? html.length : end + (foreign ? 3 : 1);
      }
      if (markup && !templates.length) yield { at, end: tags.lastIndex };
      continue;
    }
    const fieldsStart = tags.lastIndex;
    const tagEnd = afterTag(html, fieldsStart);
    if (tagEnd < 0) break;
    tags.lastIndex = tagEnd;
    const name = tag[2].toLowerCase();
    if (tag[1]) {
      if (parent?.foreign && (name === 'p' || name === 'br')) exitForeign();
      const scope = openScopes.get(name);
      // Foreign end tags match only as far as the first HTML element. In-body handling cannot close a foreign tag.
      if (scope !== undefined && scope < htmlScope && scopes[scope].foreign) {
        if (markup && !templates.length) yield { at, end: tags.lastIndex };
        continue;
      }
      if (templates.length && scope === templates.at(-1)) {
        templates.pop();
        if (!templates.length && markup) yield { at: templateStart, end: tags.lastIndex };
      } else if (markup && !templates.length) {
        yield { name, at, end: tags.lastIndex, closing: true };
      }
      if (scope !== undefined && scope >= (templates.at(-1) ?? 0)) while (scopes.length > scope) pop();
      continue;
    }
    const attrs = html.slice(fieldsStart, tagEnd - 1);
    let foreign = parent?.foreign;
    if (parent?.integration && !(parent.integration === 'math-text' && MATH_TEXT_FOREIGN.has(name))) foreign = null;
    if (foreign === 'math' && parent.name === 'annotation-xml' && name === 'svg') foreign = null;
    if (foreign && (FOREIGN_BREAKOUT.has(name) || (name === 'font' && [...htmlAttrs(attrs).keys()].some((attr) => /^(?:color|face|size)$/.test(attr))))) {
      exitForeign();
      foreign = null;
    }
    if (!foreign && FOREIGN_ROOT.has(name)) foreign = name;
    const selfClosing = foreign ? selfCloses(attrs) : HTML_VOID.has(name);
    // In-body tokens that leave the stack alone must also leave the adjusted current node foreign.
    const ignored = !foreign && scopes.at(-1)?.foreign
      && (HTML_BODY_IGNORED.has(name) || (HTML_TABLE_ONLY.has(name) && !openScopes.has('table')));

    let styleBody = '';
    if (RAW.has(name) && !selfClosing && (!foreign || (styleText && name === 'style'))) {
      const start = tags.lastIndex;
      const close = rawClose(html, name, start, foreign);
      const end = close ? afterTag(html, close.index + close[0].length) : -1;
      tags.lastIndex = end < 0 ? html.length : end;
      if (name === 'style') styleBody = html.slice(start, close?.index ?? html.length);
    } else if (!selfClosing && !ignored) {
      scopes.push({ name, foreign, integration: integrationPoint(foreign, name, attrs), previous: openScopes.get(name), parentHtml: htmlScope });
      openScopes.set(name, scopes.length - 1);
      if (!foreign) htmlScope = scopes.length - 1;
    }
    const opensTemplate = name === 'template' && !foreign;
    if (!templates.length) {
      if (markup && opensTemplate) templateStart = at;
      else yield { name, text: html.slice(at, tagEnd), attrs, at, end: tags.lastIndex, styleBody, foreign: Boolean(foreign) };
    }
    if (opensTemplate) templates.push(scopes.length - 1);
    if (name === 'plaintext' && !foreign) break;
  }
  if (markup && templates.length) yield { at: templateStart, end: html.length };
}

export function htmlAttrs(text) {
  const out = new Map();
  for (const [, raw, quote, value, bare] of text.matchAll(HTML_ATTR)) {
    const key = raw.toLowerCase();
    if (!out.has(key)) out.set(key, { quote, value: value ?? bare ?? '' });
  }
  return out;
}
