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

function hasHtmlChildren(foreign, name, attrs) {
  if (foreign === 'svg') return SVG_HTML.has(name);
  if (foreign !== 'math') return false;
  return MATH_TEXT.has(name) || (name === 'annotation-xml'
    && /^(?:text\/html|application\/xhtml\+xml)$/i.test(decodeHtmlAttribute(htmlAttrs(attrs).get('encoding')?.value ?? '')));
}

// Opening tags and their attributes. With styleText, also read SVG and MathML style bodies as CSS for picture restoration.
// With markup, also report closing tags and skipped spans so callers can read the text between tokens.
export function* htmlTags(html, { markup = false, styleText = false } = {}) {
  const tags = new RegExp(TAG_START);
  const scopes = [];
  // Each name points to its nearest open scope. Popping a scope restores the previous index for that name.
  const openScopes = new Map();
  let templates = 0, templateStart;
  for (let tag; (tag = tags.exec(html));) {
    const foreign = scopes.at(-1)?.foreign;
    const at = tag.index;
    if (!tag[2]) {
      if (tag[0] === '<![CDATA[') {
        const end = html.indexOf(foreign ? ']]>' : '>', tags.lastIndex);
        tags.lastIndex = end < 0 ? html.length : end + (foreign ? 3 : 1);
      }
      if (markup && !templates) yield { at, end: tags.lastIndex };
      continue;
    }
    const fieldsStart = tags.lastIndex;
    const tagEnd = afterTag(html, fieldsStart);
    if (tagEnd < 0) break;
    tags.lastIndex = tagEnd;
    const name = tag[2].toLowerCase();
    if (tag[1]) {
      if (name === 'template' && templates) {
        if (!--templates && markup) yield { at: templateStart, end: tags.lastIndex };
      } else if (markup && !templates) {
        yield { name, at, end: tags.lastIndex, closing: true };
      }
      const scope = openScopes.get(name);
      if (scope === undefined) continue;
      while (scopes.length > scope) {
        const entry = scopes.pop();
        if (entry.previous === undefined) openScopes.delete(entry.name);
        else openScopes.set(entry.name, entry.previous);
      }
      continue;
    }
    const attrs = html.slice(fieldsStart, tagEnd - 1), root = FOREIGN_ROOT.has(name);
    const selfClosing = (foreign || root) && selfCloses(attrs);
    if (!selfClosing && (root || hasHtmlChildren(foreign, name, attrs))) {
      scopes.push({ name, foreign: root ? name : null, previous: openScopes.get(name) });
      openScopes.set(name, scopes.length - 1);
    }

    let styleBody = '';
    if (RAW.has(name) && !selfClosing && (!foreign || (styleText && name === 'style'))) {
      const start = tags.lastIndex;
      const close = rawClose(html, name, start, foreign);
      const end = close ? afterTag(html, close.index + close[0].length) : -1;
      tags.lastIndex = end < 0 ? html.length : end;
      if (name === 'style') styleBody = html.slice(start, close?.index ?? html.length);
    }
    const opensTemplate = name === 'template' && !selfClosing;
    if (!templates) {
      if (markup && opensTemplate) templateStart = at;
      else yield { name, text: html.slice(at, tagEnd), attrs, at, end: tags.lastIndex, styleBody, foreign: Boolean(foreign) };
    }
    if (opensTemplate) templates++;
    if (name === 'plaintext' && !foreign) break;
  }
  if (markup && templates) yield { at: templateStart, end: html.length };
}

export function htmlAttrs(text) {
  const out = new Map();
  for (const [, raw, quote, value, bare] of text.matchAll(HTML_ATTR)) {
    const key = raw.toLowerCase();
    if (!out.has(key)) out.set(key, { quote, value: value ?? bare ?? '' });
  }
  return out;
}
