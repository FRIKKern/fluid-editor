const HTML_COMMENT = /<!--(?:>|->|[\s\S]*?(?:--!?>|$))/;
const BOGUS_COMMENT = /(?:<\?|<!)[^>]*(?:>|$)/;
const TAG = new RegExp(String.raw`${HTML_COMMENT.source}|<!\[CDATA\[|${BOGUS_COMMENT.source}|<(\/?)([a-zA-Z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>`, 'g');
export const FOREIGN_COMMENT_OR_CDATA = new RegExp(String.raw`${HTML_COMMENT.source}|<!\[CDATA\[([\s\S]*?)(?:\]\]>|$)|${BOGUS_COMMENT.source}`, 'gi');
const RAW = new Map('script style textarea title iframe xmp noembed noframes noscript'.split(' ').map((name) => {
  const close = String.raw`</${name}(?=[\t\n\f\r />])`;
  return [name, { html: new RegExp(close, 'gi'), foreign: new RegExp(`(${FOREIGN_COMMENT_OR_CDATA.source})|${close}`, 'gi') }];
}));
const FOREIGN_ROOT = new Set(['svg', 'math']);
const SVG_HTML = new Set(['foreignobject', 'desc']);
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

// After a raw-text end tag name, only quotes that start an attribute value can hide the final >.
const END_TAG_ATTR = /[\t\n\f\r /]+|[^\t\n\f\r />][^\t\n\f\r />=]*(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"[^"]*(?:"|$)|'[^']*(?:'|$)|[^\t\n\f\r >"'][^\t\n\f\r >]*))?/y;
function afterEndTag(html, at) {
  END_TAG_ATTR.lastIndex = at;
  while (END_TAG_ATTR.test(html)) at = END_TAG_ATTR.lastIndex;
  return html[at] === '>' ? at + 1 : html.length;
}

function selfCloses(attrs) {
  if (!attrs.endsWith('/')) return false;
  // The slash can belong to an unquoted attribute value.
  const last = [...attrs.matchAll(HTML_ATTR)].at(-1);
  return !last?.[4] || last.index + last[0].length < attrs.length;
}

function hasHtmlChildren(foreign, name, attrs) {
  if (foreign === 'svg') return SVG_HTML.has(name);
  if (foreign !== 'math') return false;
  return MATH_TEXT.has(name) || (name === 'annotation-xml'
    && /^(?:text\/html|application\/xhtml\+xml)$/i.test(htmlAttrs(attrs).get('encoding')?.value));
}

// Opening tags and their attributes, plus the raw text of style elements for picture restoration.
// With markup, also report closing tags and skipped spans so callers can read the text between tokens.
export function* htmlTags(html, { markup = false } = {}) {
  const tags = new RegExp(TAG);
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
    const attrs = tag[3], root = FOREIGN_ROOT.has(name);
    const selfClosing = (foreign || root) && selfCloses(attrs);
    if (!selfClosing && (root || hasHtmlChildren(foreign, name, attrs))) {
      scopes.push({ name, foreign: root ? name : null, previous: openScopes.get(name) });
      openScopes.set(name, scopes.length - 1);
    }

    let styleBody = '';
    if (RAW.has(name) && !selfClosing) {
      const start = tags.lastIndex;
      const close = rawClose(html, name, start, foreign);
      tags.lastIndex = close ? afterEndTag(html, close.index + close[0].length) : html.length;
      if (name === 'style') styleBody = html.slice(start, close?.index ?? html.length);
    }
    const opensTemplate = name === 'template' && !selfClosing;
    if (!templates) {
      if (markup && opensTemplate) templateStart = at;
      else yield { name, text: tag[0], attrs, at, end: tags.lastIndex, styleBody, foreign: Boolean(foreign) };
    }
    if (opensTemplate) templates++;
    if (name === 'plaintext' && !foreign) break;
  }
  if (markup && templates) yield { at: templateStart, end: html.length };
}

export const HTML_ATTR = /\s([^\s=/<>"']+)(?:\s*=\s*(?:(["'])([\s\S]*?)\2|([^\s<>"']+)))?/g;

export function htmlAttrs(text) {
  const out = new Map();
  for (const [, raw, quote, value, bare] of text.matchAll(HTML_ATTR)) {
    const key = raw.toLowerCase();
    if (!out.has(key)) out.set(key, { quote, value: value ?? bare ?? '' });
  }
  return out;
}
