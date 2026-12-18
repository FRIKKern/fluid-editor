// A .html or .htm file dropped from the computer on a section (text-drop.js) becomes a Text block. Its <title> and head are
// left out; its main element is taken when it has one, else its articles, else its body, so a saved web page brings its
// article, not its menus. Scripts, styles, forms, frames and inline event attributes are cut out as text first, then the rest
// goes through the cleanup a paste from a web page gets (paste.js): headings, paragraphs, lists, quotes, bold, italic, safe
// links. Ours, not read on the oracle.
import { cleanPaste } from './paste.js';

export const isHtmlFile = (f) => !!f && (/\.html?$/i.test(f.name || '') || f.type === 'text/html');

const DROP = /^(?:noscript|template|head|frameset|object|form|select|button|svg|math|canvas|audio|video)$/;
const RAW = /^(?:script|style|title|textarea|iframe|xmp|noembed|noframes)$/;
const VOID = /^(?:embed|frame|input|link|meta|base)$/;
const HEAD = /^(?:html|head|base|basefont|bgsound|link|meta|title|noscript|noframes|style|script|template)$/;
const FOREIGN = /^(?:svg|math)$/;
const TAG_START = /<!--|<!\[CDATA\[|<(\/?)([a-z][\w:-]*)(?=[\t\n\f\r />])/gi;
const SPACE = /[\t\n\f\r ]/;
const ATTR_END = /[\t\n\f\r =/<>]/;
const RAW_CLOSE_ATTR_END = /[\t\n\f\r =/>]/;
const VALUE_END = /[\t\n\f\r >]/;
const AT_ATTRIBUTE = 1, IN_KEY = 2, IN_VALUE = 4;

function skipSpaces(source, at) {
  while (SPACE.test(source[at])) at++;
  return at;
}

function alreadyScanned(states, at, state) {
  if (!states) return false;
  if (states[at] & state) return true;
  states[at] |= state;
  return false;
}

function readTag(source, match, at, scan) {
  const [prefix, slash, tagName] = match;
  const name = tagName.toLowerCase(), close = !!slash;
  // A stray '<' in a raw-text end tag's attribute name still belongs to that tag.
  const rawClose = close && RAW.test(name);
  const attrEnd = rawClose ? RAW_CLOSE_ATTR_END : ATTR_END;
  // A successful tag advances the matcher past all its marked positions. Reaching a mark again
  // means this parser state already failed, even if the current tag started inside a prior value:
  // the walk from a position and state is the same for every tag of one kind, so each position is
  // walked once and a long run of '<a x=' with no '>' reads in linear time.
  const states = scan && (rawClose ? (scan.rawCloseStates ??= new Uint8Array(source.length))
    : (scan.tagStates ??= new Uint8Array(source.length)));
  let html = prefix, removed = false;
  while (at < source.length) {
    if (alreadyScanned(states, at, AT_ATTRIBUTE)) return null;
    const start = at;
    at = skipSpaces(source, at);
    const char = source[at];
    if ((!rawClose && char === '<') || at === source.length) return null;
    const separator = removed && start === at && char !== '>' ? ' ' : '';
    const selfClosing = source.startsWith('/>', at);
    if (char === '>' || selfClosing) {
      const end = at + (selfClosing ? 2 : 1);
      return { index: match.index, end, name, close, selfClosing, html: html + separator + source.slice(start, end) };
    }
    if (char === '/') {
      html += separator + source.slice(start, ++at);
      removed = false;
      continue;
    }

    const keyStart = at++;
    while (at < source.length) {
      if (alreadyScanned(states, at, IN_KEY)) return null;
      if (attrEnd.test(source[at])) break;
      at++;
    }
    const keyEnd = at;
    const equals = skipSpaces(source, at);
    let openQuote = -1;
    if (source[equals] === '=') {
      at = skipSpaces(source, equals + 1);
      const quote = source[at];
      const quoted = quote === '"' || quote === "'";
      const endQuote = quoted ? source.indexOf(quote, at + 1) : -1;
      if (endQuote >= 0) at = endQuote + 1;
      else {
        if (quoted) openQuote = at;
        while (at < source.length) {
          if (alreadyScanned(states, at, IN_VALUE)) return null;
          if (VALUE_END.test(source[at])) break;
          at++;
        }
      }
    }
    if (rawClose) continue; // Raw closing tags are discarded, so their attributes never need to be rendered.
    removed = /^on[a-z]/i.test(source.slice(keyStart, keyEnd));
    if (!removed) {
      // Keep an unmatched quote as a literal character so the next parse sees the same tag end.
      html += separator + (openQuote < 0 ? source.slice(start, at)
        : `${source.slice(start, openQuote)}&#${source.charCodeAt(openQuote)};${source.slice(openQuote + 1, at)}`);
    }
  }
  return null;
}

function nextTag(source, scan, foreign = false, inRawText = false) {
  const { starts } = scan;
  for (let match = starts.exec(source); match; match = starts.exec(source)) {
    if (match[0] === '<!--') {
      const close = source.indexOf('-->', starts.lastIndex);
      const end = starts.lastIndex = close < 0 ? source.length : close + 3;
      return { index: match.index, end };
    }
    if (!match[2]) {
      if (foreign && match[0] === '<![CDATA[') {
        const close = source.indexOf(']]>', starts.lastIndex);
        starts.lastIndex = close < 0 ? source.length : close + 3;
      }
      continue;
    }
    const tag = readTag(source, match, starts.lastIndex, inRawText ? null : scan);
    if (tag) {
      starts.lastIndex = tag.end;
      return tag;
    }
    // A raw-text closing candidate can only fail at EOF. Its attributes may contain other apparent closes.
    if (inRawText) return null;
  }
  return null;
}

function withoutDroppedOnce(source) {
  const tags = { starts: new RegExp(TAG_START) }, dropped = [], openDepths = Object.create(null), parts = [];
  let at = 0, foreignDepth = 0;
  const closeDropped = (name) => {
    const depth = openDepths[name];
    if (depth === undefined) return;
    // Each frame restores the previous depth for its name when popped.
    while (dropped.length > depth) {
      const top = dropped.pop();
      openDepths[top.name] = top.previousDepth;
      if (FOREIGN.test(top.name)) foreignDepth--;
    }
  };
  for (let tag = nextTag(source, tags, foreignDepth > 0); tag; tag = nextTag(source, tags, foreignDepth > 0)) {
    const { index, end, name, close, selfClosing, html } = tag;
    // A saved page may omit </head> before the body or its first element.
    if (name && !close && dropped.length === 1 && dropped[0].name === 'head' && !HEAD.test(name)) closeDropped('head');
    if (!dropped.length) parts.push(source.slice(at, index));
    at = end;
    if (!name) continue;
    if (RAW.test(name)) {
      const foreignEnd = selfClosing && foreignDepth > 0;
      if (!close && !foreignEnd) {
        const closing = new RegExp(`<!\\[CDATA\\[|<(\\/)(${name})(?=[\\t\\n\\f\\r />])`, 'gi');
        closing.lastIndex = at;
        at = tags.starts.lastIndex = nextTag(source, { starts: closing }, foreignDepth > 0, true)?.end ?? source.length;
      }
    } else if (DROP.test(name)) {
      if (close) {
        closeDropped(name);
      } else {
        const foreign = FOREIGN.test(name);
        if (selfClosing && foreign) continue;
        const previousDepth = openDepths[name];
        openDepths[name] = dropped.length;
        dropped.push({ name, previousDepth });
        if (foreign) foreignDepth++;
      }
    } else if (!dropped.length && !VOID.test(name)) {
      parts.push(html);
    }
  }
  if (!dropped.length) parts.push(source.slice(at));
  return parts.join('');
}

function withoutDropped(source) {
  // Removals can join fragments into new tags or attributes. Only use a result that has stopped changing.
  for (let pass = 0; pass < 4; pass++) {
    const clean = withoutDroppedOnce(source);
    if (clean === source) return clean;
    source = clean;
  }
  return withoutDroppedOnce(source) === source ? source : '';
}

function regions(source, name) {
  const tags = { starts: new RegExp(TAG_START) }, parts = [];
  let start = 0, depth = 0;
  for (let tag = nextTag(source, tags); tag; tag = nextTag(source, tags)) {
    if (tag.name !== name) continue;
    if (!tag.close) {
      if (depth++ === 0) start = tag.end;
    } else if (depth && --depth === 0) parts.push(source.slice(start, tag.index));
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
