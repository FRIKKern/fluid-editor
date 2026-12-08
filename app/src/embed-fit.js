// An iframe pasted into an Embed, Code or Markdown block (a video or map from a site's Share box) keeps the
// shape its width and height attributes give it as site.css narrows it to the block: aspect-ratio from those
// two numbers, and height auto so the ratio draws. A style of its own comes after and wins. Ours.
// Consume whole tags and HTML raw-text elements so iframe-looking text stays text.
const TAG = /<(\/?)([A-Za-z][^\t\n\f\r />]*)|<!--|<!\[CDATA\[|<[!?]|<\/(?!>)/g;
const COMMENT_END = /--!?>/g;
const SCRIPT_DATA = /<!--|<\/script(?=[\t\n\f\r />])/gi;
const SCRIPT_ESCAPED = /-->|<\/?script(?=[\t\n\f\r />])/gi;
const SCRIPT_DOUBLE_ESCAPED = /-->|<\/script(?=[\t\n\f\r />])/gi;
const SPACE = /[\t\n\f\r ]/;
const ATTR_NAME_END = /[\t\n\f\r =/>]/;
const ATTR_VALUE_END = /[\t\n\f\r >]/;
const RAW_TEXT = new Set('iframe script style textarea title xmp noembed noframes noscript'.split(' '));
const HTML_VOID = new Set('area base basefont bgsound br col embed frame hr image img input keygen link meta param source track wbr'.split(' '));
const HTML_SPECIAL = new Set(('address applet area article aside base basefont bgsound blockquote body br button caption ' +
  'center col colgroup dd details dialog dir div dl dt embed fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 ' +
  'head header hgroup hr html iframe img input li link listing main marquee menu meta nav noembed noframes noscript object ol p ' +
  'param plaintext pre script search section select source style summary table tbody td template textarea tfoot th thead title tr track ul wbr xmp').split(' '));
const HTML_IN_SCOPE_END = new Set(('address applet article aside blockquote button center dd details dialog dir div dl dt ' +
  'fieldset figcaption figure footer header hgroup listing main marquee menu nav object ol pre search section select summary ul').split(' '));
const HTML_TABLE_END = new Set('caption table tbody td tfoot th thead tr'.split(' '));
const HTML_FORMATTING_END = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const HTML_CURRENT_END = new Set(['body', 'form', 'html', 'optgroup', 'option']);
const SVG_HTML = new Set(['foreignobject', 'desc', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const BREAKOUT = new Set(('b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i img li ' +
  'listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var').split(' '));
const P_CLOSERS = new Set(('address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption ' +
  'figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li listing main menu nav ol p plaintext pre search section summary table ul xmp').split(' '));
const HTML_SCOPE = new Set('applet caption html marquee object select table td template th'.split(' '));
const HTML_TABLE_SCOPE = new Set(['html', 'table', 'template']);
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);
const lower = (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase());

// These are all WHATWG named references that expand to characters accepted by a dimension.
const DIMENSION_ENTITIES = new Map([
  ['MediumSpace', '\u205f'], ['NewLine', '\n'], ['NonBreakingSpace', '\u00a0'], ['Tab', '\t'],
  ['ThickSpace', '\u205f\u200a'], ['ThinSpace', '\u2009'], ['VeryThinSpace', '\u200a'],
  ['emsp13', '\u2004'], ['emsp14', '\u2005'], ['emsp', '\u2003'], ['ensp', '\u2002'],
  ['hairsp', '\u200a'], ['nbsp', '\u00a0'], ['numsp', '\u2007'], ['period', '.'],
  ['puncsp', '\u2008'], ['thinsp', '\u2009'],
]);
const DIMENSION_REF = /&#(?:[xX]([\da-fA-F]+)|(\d+));?|&([A-Za-z][\dA-Za-z]*);|&nbsp(?![\dA-Za-z=])/g;

function dimension(raw = '') {
  const value = raw.replace(DIMENSION_REF, (ref, hex, dec, named) => {
    if (named) return DIMENSION_ENTITIES.get(named) ?? ref;
    if (ref === '&nbsp') return '\u00a0';
    const code = hex ? parseInt(hex, 16) : Number(dec);
    // Invalid scalars and the C1 replacement characters all fail the dimension grammar.
    return code <= 0x10ffff ? String.fromCodePoint(code) : '\ufffd';
  });
  return /^\s*\d+(?:\.\d+)?(?:px)?\s*$/i.test(value) ? parseFloat(value) : 0;
}

function skipSpace(html, at) {
  while (SPACE.test(html[at])) at++;
  return at;
}

function scanTag(html, from, attrs) {
  let at = from, attrsEnd = from;
  while (at < html.length) {
    const start = at;
    at = skipSpace(html, at);
    if (at === html.length) break;
    if (html[at] === '>') return { end: at, attrsEnd, selfClosing: false };
    if (html[at] === '/') {
      if (html[++at] === '>') return { end: at, attrsEnd, selfClosing: true };
      continue;
    }

    // An initial '=' is part of the name. Quotes in a name or unquoted value are literal.
    const nameStart = at++;
    while (at < html.length && !ATTR_NAME_END.test(html[at])) at++;
    const nameEnd = at, equal = skipSpace(html, at);
    let quote, value = '';
    if (html[equal] === '=') {
      at = skipSpace(html, equal + 1);
      const first = html[at];
      if (first === '"' || first === "'") {
        const end = html.indexOf(first, at + 1);
        if (end === -1) return null;
        quote = first;
        if (attrs) value = html.slice(at + 1, end);
        at = end + 1;
      } else {
        const valueStart = at;
        while (at < html.length && !ATTR_VALUE_END.test(html[at])) at++;
        if (attrs) value = html.slice(valueStart, at);
      }
    }
    if (attrs) {
      const name = lower(html.slice(nameStart, nameEnd));
      if (!attrs.has(name)) attrs.set(name, { start, end: at, value, quote });
    }
    attrsEnd = at;
  }
  return null;
}

function scriptClose(html, from) {
  // Each state searches only for the next transition or the outer close.
  let state = SCRIPT_DATA;
  for (;;) {
    state.lastIndex = from;
    if (!state.test(html)) return -1;
    from = state.lastIndex;
    const last = html[from - 1];
    if (last === '-') {
      state = SCRIPT_ESCAPED;
      // The dashes in <!-- also count toward -->, as in <!-->.
      from -= 2;
    } else if (last === '>') {
      state = SCRIPT_DATA;
    } else if (state === SCRIPT_DOUBLE_ESCAPED) {
      state = SCRIPT_ESCAPED;
    } else if (state === SCRIPT_ESCAPED && html[from - '<script'.length] === '<') {
      state = SCRIPT_DOUBLE_ESCAPED;
    } else {
      return from;
    }
  }
}

function rawTextClose(html, name, from) {
  if (name === 'script') return scriptClose(html, from);
  const close = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])`, 'gi');
  close.lastIndex = from;
  return close.test(html) ? close.lastIndex : -1;
}

function fittedAttrs(html, from, tag, attrs) {
  const w = dimension(attrs.get('width')?.value), h = dimension(attrs.get('height')?.value), ratio = w / h;
  if (!(ratio > 0 && Number.isFinite(ratio))) return null;
  const style = attrs.get('style'), quote = style?.quote ?? '"';
  const own = style?.quote ? style.value : style?.value.replaceAll('"', '&quot;');
  const fit = ` style=${quote}aspect-ratio: ${w} / ${h}; height: auto;${own ? ` ${own}` : ''}${quote}`;
  return html.slice(from, style?.start ?? tag.attrsEnd) + fit + html.slice(style?.end ?? tag.attrsEnd, tag.end);
}

function integrationPoint(namespace, name, attrs) {
  if (namespace === 'svg' && SVG_HTML.has(name)) return 'html';
  if (namespace !== 'math') return null;
  if (MATH_TEXT.has(name)) return 'math-text';
  if (name !== 'annotation-xml') return null;
  // Only character references that can contribute to these ASCII MIME types matter here.
  const encoding = (attrs.get('encoding')?.value ?? '').replace(/&#(?:[xX]([\da-fA-F]+)|(\d+));?|&(sol|plus);/g, (ref, hex, dec, named) => {
    if (named) return named === 'sol' ? '/' : '+';
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code < 128 ? String.fromCharCode(code) : ref;
  });
  const type = lower(encoding);
  return type === 'text/html' || type === 'application/xhtml+xml' ? 'html' : null;
}

export function fitFrames(value) {
  const html = String(value ?? ''), parts = [];
  // Track HTML children of integration points too, so their end tags stay in their own scope.
  const open = [], lastHtml = new Map(), lastForeign = new Map();
  const popTo = (length) => {
    while (open.length > length) {
      const { name, namespace, previous } = open.pop();
      const names = namespace ? lastForeign : lastHtml;
      if (previous === undefined) names.delete(name);
      else names.set(name, previous);
    }
  };
  const closeParagraph = () => {
    const paragraph = lastHtml.get('p');
    if (paragraph !== undefined && paragraph > open.at(-1).buttonScopeDepth) popTo(paragraph);
  };
  let copied = 0, formOpen = false;
  TAG.lastIndex = 0;
  for (let tag; (tag = TAG.exec(html));) {
    const from = TAG.lastIndex;
    let parent = open.at(-1);
    if (tag[0] === '<!--') {
      if (html[from] === '>') TAG.lastIndex = from + 1;
      else if (html.startsWith('->', from)) TAG.lastIndex = from + 2;
      else {
        COMMENT_END.lastIndex = from;
        if (!COMMENT_END.test(html)) break;
        TAG.lastIndex = COMMENT_END.lastIndex;
      }
      continue;
    }
    if (!tag[2]) {
      // CDATA follows the adjusted current node's namespace, including at integration points.
      const cdata = tag[0] === '<![CDATA[' && parent?.namespace;
      const end = html.indexOf(cdata ? ']]>' : '>', from);
      if (end === -1) break;
      TAG.lastIndex = end + (cdata ? 3 : 1);
      continue;
    }

    const closing = tag[1] === '/', name = lower(tag[2]);
    const attrs = !closing && (name === 'iframe' || name === 'annotation-xml' || name === 'font') ? new Map() : null;
    const bounds = scanTag(html, from, attrs);
    if (!bounds) break;
    TAG.lastIndex = bounds.end + 1;

    const htmlStart = parent?.point === 'html' ||
      (parent?.point === 'math-text' && name !== 'mglyph' && name !== 'malignmark') ||
      (parent?.namespace === 'math' && parent.name === 'annotation-xml' && name === 'svg');
    const breakout = closing ? name === 'br' || name === 'p' : !htmlStart &&
      (BREAKOUT.has(name) || (name === 'font' && (attrs.has('color') || attrs.has('face') || attrs.has('size'))));
    if (breakout) {
      while (parent?.namespace && !parent.point) {
        popTo(open.length - 1);
        parent = open.at(-1);
      }
    }
    if (closing) {
      const foreignMatch = lastForeign.get(name);
      if (parent?.namespace && !breakout && foreignMatch !== undefined && foreignMatch >= parent.scopeStart) {
        // Foreign end tags can match through SVG and MathML up to the nearest HTML element.
        popTo(foreignMatch);
        continue;
      }
      // With no foreign match, apply the HTML end-tag rules to the same stack.
      if (name === 'p') {
        closeParagraph();
        continue;
      }
      const formInTemplate = name === 'form' && lastHtml.has('template');
      if (name === 'form' && !formInTemplate) formOpen = false;
      const match = HEADINGS.has(name)
        ? Math.max(...Array.from(HEADINGS, (heading) => lastHtml.get(heading) ?? -1))
        : lastHtml.get(name) ?? -1;
      if (match < 0) continue;
      let boundary = parent.specialDepth;
      if (name === 'template') boundary = 0;
      else if (name === 'li') boundary = parent.listScopeDepth;
      else if (HTML_IN_SCOPE_END.has(name) || HEADINGS.has(name) || formInTemplate) boundary = parent.scopeDepth;
      else if (HTML_TABLE_END.has(name)) boundary = parent.tableScopeDepth;
      else if (HTML_FORMATTING_END.has(name)) boundary = parent.namespace ? parent.scopeDepth : parent.scopeStart;
      else if (HTML_CURRENT_END.has(name)) {
        if (!parent.namespace) boundary = parent.scopeStart;
        // Outside a template, the form end tag removes only the form. Body and html end tags leave the stack in place.
        else if (name === 'form' || name === 'body' || name === 'html') continue;
      }
      if (match >= boundary) popTo(match);
      continue;
    }

    const foreign = parent?.namespace && !htmlStart && !breakout;
    const namespace = foreign ? parent.namespace : name === 'svg' || name === 'math' ? name : null;
    if (!namespace && P_CLOSERS.has(name)) {
      if (name === 'form' && !lastHtml.has('template')) {
        if (formOpen) continue;
        formOpen = true;
      }
      if (name === 'li' || name === 'dd' || name === 'dt') {
        const item = name === 'li' ? lastHtml.get('li') ?? -1 : Math.max(lastHtml.get('dd') ?? -1, lastHtml.get('dt') ?? -1);
        if (item >= 0 && item >= parent.listItemBoundary) popTo(item);
      }
      closeParagraph();
      parent = open.at(-1);
      if (name === 'plaintext') break;
      if (HEADINGS.has(name) && parent && !parent.namespace && HEADINGS.has(parent.name)) {
        popTo(open.length - 1);
        parent = open.at(-1);
      }
    }
    if (!namespace && name === 'iframe') {
      const fitted = fittedAttrs(html, from, bounds, attrs);
      if (fitted !== null) {
        parts.push(html.slice(copied, from), fitted);
        copied = bounds.end;
      }
    }
    if (!namespace && RAW_TEXT.has(name)) {
      // Find one matching close prefix, then scan for its end once, including when the rest is unfinished.
      const closeFrom = rawTextClose(html, name, TAG.lastIndex);
      if (closeFrom === -1) break;
      const close = scanTag(html, closeFrom);
      if (!close) break;
      TAG.lastIndex = close.end + 1;
    } else if (namespace ? !bounds.selfClosing : !HTML_VOID.has(name)) {
      // Index the nearest name so unmatched end tags never rescan a deep stack.
      const scopeStart = parent && Boolean(parent.namespace) === Boolean(namespace) ? parent.scopeStart : open.length;
      const point = integrationPoint(namespace, name, attrs);
      const special = namespace
        ? point !== null || (namespace === 'math' && name === 'annotation-xml')
        : HTML_SPECIAL.has(name);
      const depth = open.length;
      const specialDepth = special ? depth : parent?.specialDepth ?? -1;
      // Cache scope boundaries so a reprocessed end tag can search across namespaces in constant time.
      const scopeBoundary = namespace ? special : HTML_SCOPE.has(name);
      const scopeDepth = scopeBoundary ? depth : parent?.scopeDepth ?? -1;
      const buttonScopeDepth = scopeBoundary || (!namespace && name === 'button') ? depth : parent?.buttonScopeDepth ?? -1;
      const listScopeDepth = scopeBoundary || (!namespace && (name === 'ol' || name === 'ul')) ? depth : parent?.listScopeDepth ?? -1;
      const tableScopeDepth = !namespace && HTML_TABLE_SCOPE.has(name) ? depth : parent?.tableScopeDepth ?? -1;
      const listItemBoundary = special && (namespace || (name !== 'address' && name !== 'div' && name !== 'p'))
        ? depth : parent?.listItemBoundary ?? -1;
      const names = namespace ? lastForeign : lastHtml;
      open.push({
        name, namespace, scopeStart, point, specialDepth, scopeDepth, buttonScopeDepth, listScopeDepth, tableScopeDepth,
        listItemBoundary, previous: names.get(name),
      });
      names.set(name, depth);
    }
  }
  return parts.length ? parts.join('') + html.slice(copied) : html;
}
