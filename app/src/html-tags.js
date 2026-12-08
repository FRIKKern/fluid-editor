const COMMENT = /<!--(?:>|->|[\s\S]*?(?:--!?>|$))/;
const TAG = new RegExp(String.raw`${COMMENT.source}|<!\[CDATA\[|<(\/?)([a-z][\w:.-]*)(?=[\s/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>`, 'gi');
export const FOREIGN_COMMENT_OR_CDATA = new RegExp(String.raw`${COMMENT.source}|<!\[CDATA\[([\s\S]*?)(?:\]\]>|$)`, 'gi');
const RAW = new Map('script style textarea title iframe xmp noembed noframes noscript'.split(' ').map((name) => {
  const close = `</${name}(?=[\\s/>])[^>]*>`;
  return [name, { html: new RegExp(close, 'gi'), foreign: new RegExp(`(${FOREIGN_COMMENT_OR_CDATA.source})|${close}`, 'gi') }];
}));
const FOREIGN_ROOT = new Set(['svg', 'math']);
const SVG_HTML = new Set(['foreignobject', 'desc']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);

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
      const scope = scopes.findLastIndex((entry) => entry.name === name);
      if (scope >= 0) scopes.length = scope;
      continue;
    }
    const attrs = tag[3], root = FOREIGN_ROOT.has(name);
    const selfClosing = (foreign || root) && selfCloses(attrs);
    if (!selfClosing) {
      if (root) scopes.push({ name, foreign: name });
      else if (hasHtmlChildren(foreign, name, attrs)) scopes.push({ name, foreign: null });
    }

    let styleBody = '';
    const end = RAW.get(name)?.[foreign ? 'foreign' : 'html'];
    if (end && !selfClosing) {
      const start = tags.lastIndex;
      end.lastIndex = start;
      let close;
      do { close = end.exec(html); } while (close?.[1]);
      tags.lastIndex = close ? end.lastIndex : html.length;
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
