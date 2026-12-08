// A .html or .htm file dropped from the computer on a section (text-drop.js) becomes a Text block. Its <title> and head are
// left out; its main element is taken when it has one, else its articles, else its body, so a saved web page brings its
// article, not its menus. Scripts, styles, forms, frames and inline event attributes are cut out as text first, then the rest
// goes through the cleanup a paste from a web page gets (paste.js): headings, paragraphs, lists, quotes, bold, italic, safe
// links. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const DROP = /^(?:noscript|template|head|frameset|object|form|select|button|svg|math|canvas|audio|video)$/;
const RAW = /^(?:script|style|title|textarea|iframe)$/;
const VOID = /^(?:embed|frame|input|link|meta|base)$/;
const HEAD = /^(?:html|head|base|basefont|bgsound|link|meta|title|noscript|noframes|style|script|template)$/;
const TAG = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][\w:-]*)(?=[\t\n\f\r />])((?:"[^"]*"|'[^']*'|[^"'<>])*)>/gi;
const ATTR = /[\t\n\f\r ]*([^\t\n\f\r =/>]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"[^"]*"|'[^']*'|[^\t\n\f\r >]+))?/g;

function withoutDropped(source) {
  const tags = new RegExp(TAG), dropped = [], parts = [];
  let at = 0;
  for (let m = tags.exec(source); m; m = tags.exec(source)) {
    const [tag, close, name, attrs] = m;
    const lower = name?.toLowerCase();
    // A saved page may omit </head> before the body or its first element.
    if (lower && !close && dropped.length === 1 && dropped[0] === 'head' && !HEAD.test(lower)) dropped.pop();
    if (!dropped.length) parts.push(source.slice(at, m.index));
    at = tags.lastIndex;
    if (!name) continue;
    if (RAW.test(lower)) {
      if (!close) {
        const end = new RegExp(`</${lower}(?=[\\t\\n\\f\\r />])[^>]*>`, 'gi');
        end.lastIndex = at;
        at = tags.lastIndex = end.test(source) ? end.lastIndex : source.length;
      }
    } else if (DROP.test(lower)) {
      if (close) {
        const i = dropped.lastIndexOf(lower);
        if (i >= 0) dropped.length = i;
      } else if (!(/^(?:svg|math)$/.test(lower) && tag.endsWith('/>'))) dropped.push(lower);
    } else if (!dropped.length && !VOID.test(lower)) {
      parts.push(close ? tag : `<${name}${attrs.replace(ATTR, (attr, key) => /^on[a-z]/i.test(key) ? '' : attr)}>`);
    }
  }
  if (!dropped.length) parts.push(source.slice(at));
  return parts.join('');
}

function regions(source, name) {
  const parts = [];
  let start = 0, depth = 0;
  for (const m of source.matchAll(TAG)) {
    if (m[2]?.toLowerCase() !== name) continue;
    if (!m[1]) {
      if (depth++ === 0) start = m.index + m[0].length;
    } else if (depth && --depth === 0) parts.push(source.slice(start, m.index));
  }
  if (depth) parts.push(source.slice(start));
  return parts;
}

// The file's article as html with the unsafe parts cut out; with a document, the Text block's html (cleaned as a paste).
export function htmlFileBody(doc, text) {
  const source = withoutDropped(String(text || ''));
  const main = regions(source, 'main')[0];
  const articles = main === undefined ? regions(source, 'article') : [];
  const s = (main ?? (articles.length ? articles.join('\n') : regions(source, 'body')[0]) ?? source).trim();
  if (!doc) return s;
  return s ? cleanPaste(doc, s, '').filter((n) => n.textContent.trim()).map((n) => n.outerHTML).join('') : '';
}
