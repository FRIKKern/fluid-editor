export const HTML_COMMENT = /<!--(?:>|->|[\s\S]*?(?:--!?>|$))/;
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

// Opening tags with offsets and attributes, plus the raw text of style elements for picture restoration.
// Comments, CDATA, raw bodies and template contents are never scanned for opening tags.
export function* htmlTags(html) {
  const tags = new RegExp(TAG);
  const scopes = [];
  // Each name points to its nearest open scope. Popping a scope restores the previous index for that name.
  const openScopes = new Map();
  let templates = 0;
  for (let tag; (tag = tags.exec(html));) {
    const foreign = scopes.at(-1)?.foreign;
    if (tag[0] === '<![CDATA[') {
      const end = html.indexOf(foreign ? ']]>' : '>', tags.lastIndex);
      tags.lastIndex = end < 0 ? html.length : end + (foreign ? 3 : 1);
      continue;
    }
    if (!tag[2]) continue;
    const name = tag[2].toLowerCase();
    if (tag[1]) {
      if (name === 'template' && templates) templates--;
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
    const end = RAW.get(name)?.[foreign ? 'foreign' : 'html'];
    if (end && !selfClosing) {
      const start = tags.lastIndex;
      end.lastIndex = start;
      let close;
      do { close = end.exec(html); } while (close?.[1]);
      tags.lastIndex = close ? afterEndTag(html, end.lastIndex) : html.length;
      if (name === 'style') styleBody = html.slice(start, close?.index ?? html.length);
    }
    if (!templates) yield { name, text: tag[0], attrs, at: tag.index, styleBody, foreign: Boolean(foreign) };
    if (name === 'template' && !selfClosing) templates++;
    if (name === 'plaintext' && !foreign) return;
  }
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
