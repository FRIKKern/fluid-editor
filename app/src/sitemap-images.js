// Export Site's image sitemap (ours, not read on the oracle): each page's <url> in sitemap.xml also lists the pictures the
// page shows, as <image:image><image:loc>, so search engines find them. A picture written as a file in the .zip
// (export-pictures.js) gets its full address under the site; a web address stays as it is. Left out: data: pictures kept
// inside the page, decorative section backgrounds (no alt text), and pictures in a section hidden at every width.
// One picture used twice is listed once; at most 1,000 per page, as search engines read.
import { HTML_NAMED_REFERENCES } from './html-named-references.js';
import { xmlText } from './sitemap-xml.js';

export const IMAGE_NS = 'http://www.google.com/schemas/sitemap-image/1.1';
const MAX = 1000;
// The page's own address, as export-sitemap.js's pageAddress (kept here so the two modules do not import each other).
// The base's last slashes are cut by a walk back, not /\/+$/, which V8 retries at every slash of a run inside the
// address: a site address with 40,000 slashes in its path took about 0.7 s for each page.
const trimSlashes = (s) => { let end = s.length; while (end && s[end - 1] === '/') end--; return s.slice(0, end); };
const addressOf = (base, name) => `${trimSlashes(base)}/${name.toWellFormed().replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/')}`;
const WINDOWS_1252 = {
  0x80: 0x20AC, 0x82: 0x201A, 0x83: 0x0192, 0x84: 0x201E, 0x85: 0x2026, 0x86: 0x2020, 0x87: 0x2021,
  0x88: 0x02C6, 0x89: 0x2030, 0x8A: 0x0160, 0x8B: 0x2039, 0x8C: 0x0152, 0x8E: 0x017D,
  0x91: 0x2018, 0x92: 0x2019, 0x93: 0x201C, 0x94: 0x201D, 0x95: 0x2022, 0x96: 0x2013, 0x97: 0x2014,
  0x98: 0x02DC, 0x99: 0x2122, 0x9A: 0x0161, 0x9B: 0x203A, 0x9C: 0x0153, 0x9E: 0x017E, 0x9F: 0x0178,
};
const unesc = (s) => s.replace(/&(?:#(?:(\d+)|[xX]([\da-fA-F]+));?|([A-Za-z][A-Za-z0-9]*;?))/g,
  (all, dec, hex, name, at) => {
    if (name) {
      // An attribute keeps a semicolonless reference literal before an ASCII letter, digit, or '='.
      // The match already includes every following letter or digit, so only '=' needs a separate check.
      if (!name.endsWith(';') && s[at + all.length] === '=') return all;
      return Object.hasOwn(HTML_NAMED_REFERENCES, name) ? HTML_NAMED_REFERENCES[name] : all;
    }
    const cp = dec ? Number(dec) : parseInt(hex, 16);
    if (cp === 0 || cp > 0x10FFFF || (cp >= 0xD800 && cp <= 0xDFFF)) return '\uFFFD';
    return String.fromCodePoint(WINDOWS_1252[cp] ?? cp);
  });

const ASCII_ALPHA = /[A-Za-z]/;
const ASCII_SPACE = /[\t\n\f\r ]/;
const NON_SPACE = /[^\t\n\f\r ]/;
const FRAMESET_TEXT = /[^\x00\t\n\f\r ]/;
const asciiLower = (s) => s.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
// https://html.spec.whatwg.org/multipage/parsing.html#the-initial-insertion-mode
const QUIRKS_PUBLIC_IDS = new Set(['-//w3o//dtd w3 html strict 3.0//en//', '-/w3c/dtd html 4.0 transitional/en', 'html']);
const QUIRKS_PUBLIC_PREFIXES = [
  '+//silmaril//dtd html pro v0r11 19970101//',
  '-//as//dtd html 3.0 aswedit + extensions//',
  '-//advasoft ltd//dtd html 3.0 aswedit + extensions//',
  '-//ietf//dtd html 2.0 level 1//',
  '-//ietf//dtd html 2.0 level 2//',
  '-//ietf//dtd html 2.0 strict level 1//',
  '-//ietf//dtd html 2.0 strict level 2//',
  '-//ietf//dtd html 2.0 strict//',
  '-//ietf//dtd html 2.0//',
  '-//ietf//dtd html 2.1e//',
  '-//ietf//dtd html 3.0//',
  '-//ietf//dtd html 3.2 final//',
  '-//ietf//dtd html 3.2//',
  '-//ietf//dtd html 3//',
  '-//ietf//dtd html level 0//',
  '-//ietf//dtd html level 1//',
  '-//ietf//dtd html level 2//',
  '-//ietf//dtd html level 3//',
  '-//ietf//dtd html strict level 0//',
  '-//ietf//dtd html strict level 1//',
  '-//ietf//dtd html strict level 2//',
  '-//ietf//dtd html strict level 3//',
  '-//ietf//dtd html strict//',
  '-//ietf//dtd html//',
  '-//metrius//dtd metrius presentational//',
  '-//microsoft//dtd internet explorer 2.0 html strict//',
  '-//microsoft//dtd internet explorer 2.0 html//',
  '-//microsoft//dtd internet explorer 2.0 tables//',
  '-//microsoft//dtd internet explorer 3.0 html strict//',
  '-//microsoft//dtd internet explorer 3.0 html//',
  '-//microsoft//dtd internet explorer 3.0 tables//',
  '-//netscape comm. corp.//dtd html//',
  '-//netscape comm. corp.//dtd strict html//',
  "-//o'reilly and associates//dtd html 2.0//",
  "-//o'reilly and associates//dtd html extended 1.0//",
  "-//o'reilly and associates//dtd html extended relaxed 1.0//",
  '-//sq//dtd html 2.0 hotmetal + extensions//',
  '-//softquad software//dtd hotmetal pro 6.0::19990601::extensions to html 4.0//',
  '-//softquad//dtd hotmetal pro 4.0::19971010::extensions to html 4.0//',
  '-//spyglass//dtd html 2.0 extended//',
  '-//sun microsystems corp.//dtd hotjava html//',
  '-//sun microsystems corp.//dtd hotjava strict html//',
  '-//w3c//dtd html 3 1995-03-24//',
  '-//w3c//dtd html 3.2 draft//',
  '-//w3c//dtd html 3.2 final//',
  '-//w3c//dtd html 3.2//',
  '-//w3c//dtd html 3.2s draft//',
  '-//w3c//dtd html 4.0 frameset//',
  '-//w3c//dtd html 4.0 transitional//',
  '-//w3c//dtd html experimental 19960712//',
  '-//w3c//dtd html experimental 970421//',
  '-//w3c//dtd w3 html//',
  '-//w3o//dtd w3 html 3.0//',
  '-//webtechs//dtd mozilla html 2.0//',
  '-//webtechs//dtd mozilla html//',
];
const HTML_401_PUBLIC_PREFIXES = ['-//w3c//dtd html 4.01 frameset//', '-//w3c//dtd html 4.01 transitional//'];
const XHTML_PUBLIC_PREFIXES = ['-//w3c//dtd xhtml 1.0 frameset//', '-//w3c//dtd xhtml 1.0 transitional//'];
const DOCTYPE_NAME = /^[\t\n\f\r ]*([^\t\n\f\r ]+)[\t\n\f\r ]*/;
const DOCTYPE_ID = /^[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)')[\t\n\f\r ]*/;

function doctypeMode(declaration, terminated) {
  const name = DOCTYPE_NAME.exec(declaration);
  if (asciiLower(name?.[1] ?? '') !== 'html') return 'quirks';
  let rest = declaration.slice(name[0].length);
  const keyword = asciiLower(rest.slice(0, 6));
  let publicId = '', systemId = '';
  if (keyword === 'public') {
    const identifier = DOCTYPE_ID.exec(rest.slice(6));
    if (!identifier) return 'quirks';
    publicId = asciiLower(identifier[1] ?? identifier[2]);
    rest = rest.slice(6 + identifier[0].length);
  } else if (keyword === 'system') {
    rest = rest.slice(6);
  }
  if (rest || keyword === 'system') {
    if (keyword !== 'public' && keyword !== 'system') return 'quirks';
    const identifier = DOCTYPE_ID.exec(rest);
    if (!identifier) return 'quirks';
    systemId = asciiLower(identifier[1] ?? identifier[2]);
    // Only a bogus tail after a complete system identifier can end at EOF without forcing quirks.
    terminated ||= identifier[0].length < rest.length;
  }
  if (!terminated || systemId === 'http://www.ibm.com/data/dtd/v11/ibmxhtml1-transitional.dtd' ||
    QUIRKS_PUBLIC_IDS.has(publicId) || QUIRKS_PUBLIC_PREFIXES.some(prefix => publicId.startsWith(prefix))) return 'quirks';
  // HTML 4.01 treats an empty system identifier like a missing one for this decision.
  if (HTML_401_PUBLIC_PREFIXES.some(prefix => publicId.startsWith(prefix))) return systemId ? 'limited-quirks' : 'quirks';
  if (XHTML_PUBLIC_PREFIXES.some(prefix => publicId.startsWith(prefix))) return 'limited-quirks';
  return 'no-quirks';
}

const CDATA_OPEN = '<![CDATA[';
const RAW_TEXT = new Set(['script', 'style', 'textarea', 'title', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript']);
const SCRIPT_DATA = /<!--|<\/script(?=[\t\n\f\r />])/gi;
const SCRIPT_ESCAPED = /-->|<\/?script(?=[\t\n\f\r />])/gi;
const SCRIPT_DOUBLE_ESCAPED = /-->|<\/script(?=[\t\n\f\r />])/gi;
const HTML_VOID = new Set('area base basefont bgsound br col embed frame hr img input keygen link meta param source track wbr'.split(' '));
const FOREIGN_ROOTS = new Set(['svg', 'math']);
const FOREIGN_BREAKOUT = new Set([
  'b', 'big', 'blockquote', 'body', 'br', 'center', 'code', 'dd', 'div', 'dl', 'dt', 'em', 'embed', 'h1', 'h2', 'h3',
  'h4', 'h5', 'h6', 'head', 'hr', 'i', 'img', 'li', 'listing', 'menu', 'meta', 'nobr', 'ol', 'p', 'pre', 'ruby', 's',
  'small', 'span', 'strong', 'strike', 'sub', 'sup', 'table', 'tt', 'u', 'ul', 'var',
]);
const SVG_HTML = new Set(['desc', 'foreignobject', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const MATH_TEXT_FOREIGN = new Set(['mglyph', 'malignmark']);
// The HTML parser's special category, by element namespace.
const SPECIAL = {
  html: new Set(('address applet area article aside base basefont bgsound blockquote body br button caption center col colgroup dd ' +
    'details dir div dl dt embed fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hgroup hr ' +
    'html iframe img input keygen li link listing main marquee menu meta nav noembed noframes noscript object ol p param plaintext ' +
    'pre script search section select source style summary table tbody td template textarea tfoot th thead title tr track ul wbr xmp').split(' ')),
  math: new Set([...MATH_TEXT, 'annotation-xml']),
  svg: SVG_HTML,
};
// A dedicated end tag may pass special elements, but only within its scope.
const HTML_SCOPE_BOUNDARY = new Set(['applet', 'caption', 'html', 'marquee', 'object', 'select', 'table', 'td', 'template', 'th']);
const BLOCK_END = ('address article aside blockquote center details dialog dir div dl fieldset figcaption figure ' +
  'footer header hgroup listing main menu nav ol pre search section summary ul').split(' ');
const HTML_SCOPED_END = new Set([...BLOCK_END, 'applet', 'button', 'dd', 'dt', 'form', 'marquee', 'object', 'select']);
const TABLE_INTERIOR = ['caption', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr'];
const TABLE_START = new Set([...TABLE_INTERIOR, 'col']);
const TABLE_END = new Set([...TABLE_INTERIOR, 'table']);
const FOSTER_TARGETS = new Set(['table', 'tbody', 'tfoot', 'thead', 'tr']);
const PREVENT_FRAMESET = new Set('applet area body br button dd dt embed hr iframe img keygen li listing marquee object pre select table template textarea wbr xmp'.split(' '));
const TABLE_MODES = new Map([
  ['table', 'table'], ['caption', 'caption'], ['colgroup', 'column group'],
  ['tbody', 'table body'], ['thead', 'table body'], ['tfoot', 'table body'],
  ['tr', 'row'], ['td', 'cell'], ['th', 'cell'], ['template', 'template'],
]);
const TEMPLATE_HEAD_START = new Set(['base', 'basefont', 'bgsound', 'link', 'meta', 'noframes', 'script', 'style', 'template', 'title']);
const BEFORE_BODY_START = new Set([...TEMPLATE_HEAD_START, 'head', 'html', 'noscript']);
const IMPLIED_END = new Set(['dd', 'dt', 'li', 'optgroup', 'option', 'p', 'rb', 'rp', 'rt', 'rtc']);
const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const LIST_ITEM_START = new Set(['li', 'dd', 'dt']);
const LIST_ITEM_EXCEPTIONS = new Set(['address', 'div', 'p']);
const RUBY_TEXT = new Set(['rb', 'rp', 'rt', 'rtc']);
const CLOSE_PARAGRAPH = new Set([...BLOCK_END, ...HEADINGS, 'dd', 'dt', 'form', 'hr', 'li', 'p', 'xmp']);
const FORMATTING = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const FORMATTING_MARKERS = new Set(['applet', 'caption', 'marquee', 'object', 'td', 'template', 'th']);
// In-body start tags reconstruct by default. Explicit insertion rules can skip that step.
const NO_RECONSTRUCTION = new Set([
  ...CLOSE_PARAGRAPH, ...TABLE_START, ...TEMPLATE_HEAD_START, ...RUBY_TEXT, ...RAW_TEXT,
  'frame', 'head', 'param', 'source', 'table', 'track',
].filter(kind => kind !== 'xmp'));
const ATTRIBUTE_TAGS = new Set([...FORMATTING, 'annotation-xml', 'image', 'img', 'input', 'section']);

const formattingList = (previous = null) => ({
  previous, first: null, last: null, lastOpen: null, matches: new Map(), kinds: new Map(), slices: [], revision: 0,
});

function setFormattingLinks(entry, previous, previousKind) {
  if (entry.previous === previous && entry.previousKind === previousKind) return;
  // A reconstructed stack slice sees the links as they were when it opened. In particular, an
  // entry evicted by Noah's Ark still occupies its original place on the open stack.
  (entry.history ??= []).push({ revision: ++entry.list.revision, previous: entry.previous, previousKind: entry.previousKind });
  entry.previous = previous;
  entry.previousKind = previousKind;
}

function formattingLinkAt(entry, field, revision) {
  const history = entry.history;
  let low = 0, high = history?.length ?? 0;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (history[mid].revision <= revision) low = mid + 1;
    else high = mid;
  }
  return low < (history?.length ?? 0) ? history[low][field] : entry[field];
}

function liveFormatting(entry) {
  if (!entry?.removed) return entry;
  let live = entry.livePrevious;
  while (live?.removed) live = live.livePrevious;
  entry.livePrevious = live;
  return live;
}

function scanTagTail(text, at, attrs) {
  while (at < text.length) {
    while (ASCII_SPACE.test(text[at])) at++;
    if (text[at] === '>') return { end: at + 1, selfClosing: false };
    if (text[at] === '/') {
      if (text[++at] === '>') return { end: at + 1, selfClosing: true };
      continue;
    }
    if (at === text.length) break;

    // An unexpected '=' at the start of an attribute is part of its name.
    const nameStart = at++;
    while (at < text.length && !ASCII_SPACE.test(text[at]) && text[at] !== '/' && text[at] !== '>' && text[at] !== '=') at++;
    const nameEnd = at;
    while (ASCII_SPACE.test(text[at])) at++;
    let valueStart = at, valueEnd = at;
    if (text[at] === '=') {
      at++;
      while (ASCII_SPACE.test(text[at])) at++;
      const quote = text[at];
      if (quote === '"' || quote === "'") {
        valueStart = at + 1;
        valueEnd = text.indexOf(quote, valueStart);
        if (valueEnd === -1) return;
        at = valueEnd + 1;
      } else {
        // Quotes, slashes and '<' belong to an unquoted value once it starts.
        valueStart = at;
        while (at < text.length && !ASCII_SPACE.test(text[at]) && text[at] !== '>') at++;
        valueEnd = at;
      }
    }
    if (attrs) {
      const name = asciiLower(text.slice(nameStart, nameEnd)).replaceAll('\x00', '\uFFFD');
      if (!attrs.has(name)) {
        const value = text.slice(valueStart, valueEnd).replace(/\r\n?/g, '\n').replaceAll('\x00', '\uFFFD');
        attrs.set(name, unesc(value));
      }
    }
  }
}

function childNamespace(kind, attrs, namespace) {
  if (namespace === 'svg' && SVG_HTML.has(kind)) return null;
  if (namespace === 'math') {
    if (MATH_TEXT.has(kind)) return null;
    if (kind === 'annotation-xml' && /^(?:text\/html|application\/xhtml\+xml)$/i.test(attrs.get('encoding'))) return null;
  }
  return namespace;
}

function exitsForeign(kind, attrs, closing) {
  if (closing) return kind === 'br' || kind === 'p';
  if (kind !== 'font') return FOREIGN_BREAKOUT.has(kind);
  return attrs.has('color') || attrs.has('face') || attrs.has('size');
}

function afterTerminator(text, start, terminator) {
  const end = text.indexOf(terminator, start);
  return end === -1 ? text.length : end + terminator.length;
}

function afterDeclaration(text, start, opener, elementNamespace) {
  if (opener === '<!--') {
    // Empty comments may close abruptly right after the opener.
    if (text[start] === '>') return start + 1;
    if (text.startsWith('->', start)) return start + 2;
    const close = /--!?>/g;
    close.lastIndex = start;
    return close.test(text) ? close.lastIndex : text.length;
  }
  // The current element's namespace controls CDATA, even when the element accepts HTML children.
  return afterTerminator(text, start, elementNamespace && opener === CDATA_OPEN ? ']]>' : '>');
}

function afterScript(text, at) {
  let state = SCRIPT_DATA;
  for (;;) {
    state.lastIndex = at;
    const token = state.exec(text)?.[0];
    if (!token) return text.length;
    at = state.lastIndex;
    if (token === '<!--') {
      state = SCRIPT_ESCAPED;
      at -= 2; // The opener's dashes also count toward the exit in <!-->.
    } else if (token === '-->') {
      state = SCRIPT_DATA;
    } else if (state === SCRIPT_DOUBLE_ESCAPED) {
      state = SCRIPT_ESCAPED;
    } else if (token[1] !== '/') {
      state = SCRIPT_DOUBLE_ESCAPED;
    } else {
      return scanTagTail(text, at)?.end ?? text.length;
    }
  }
}

function afterRawText(text, start, kind) {
  if (kind === 'script') return afterScript(text, start);
  const close = new RegExp(`</${kind}(?=[\\t\\n\\f\\r />])`, 'gi');
  close.lastIndex = start;
  return close.test(text) ? scanTagTail(text, close.lastIndex)?.end ?? text.length : text.length;
}

function htmlEndOpening(kind, open, scopeDepth, specialDepth = -1) {
  if (kind === 'html' || kind === 'body') return -1;
  if (kind === 'template') return open.get(kind) ?? -1;
  let opening = open.get(kind) ?? -1;
  let boundary = scopeDepth;
  if (HEADINGS.includes(kind)) opening = Math.max(...HEADINGS.map((heading) => open.get(heading) ?? -1));
  else if (kind === 'p') boundary = Math.max(boundary, open.get('button') ?? -1);
  else if (kind === 'li') boundary = Math.max(boundary, open.get('ol') ?? -1, open.get('ul') ?? -1);
  else if (TABLE_END.has(kind)) boundary = Math.max(open.get('table') ?? -1, open.get('template') ?? -1);
  else if (!HTML_SCOPED_END.has(kind)) boundary = specialDepth;
  return opening >= boundary ? opening : -1;
}

// The full addresses of the pictures page `name` (its exported text) shows, in page order, each once.
export function pageImages(base, name, text) {
  if (typeof base !== 'string' || typeof name !== 'string' || !name || typeof text !== 'string') return [];
  const page = addressOf(base, name), rootSite = { order: [], hidden: false };
  const scopes = [], htmlOpen = new Map(), foreignOpen = new Map();
  let formatting = formattingList();
  let formattingOrder = 0;
  let form, initial = true, documentMode = 'quirks', bodyStarted = false, framesetOk = true;
  const startBody = () => {
    if (bodyStarted || htmlOpen.has('template')) return;
    bodyStarted = framesetOk = true;
  };
  const attachScope = (entry) => {
    const { kind, elementNamespace } = entry;
    const parent = scopes.at(-1), depth = scopes.length;
    const open = elementNamespace ? foreignOpen : htmlOpen;
    const special = SPECIAL[elementNamespace ?? 'html'].has(kind);
    const boundsScope = elementNamespace ? special : HTML_SCOPE_BOUNDARY.has(kind);
    entry.depth = depth;
    const { slice } = entry;
    entry.previous = slice ? new Map() : open.get(kind);
    entry.htmlDepth = elementNamespace ? parent?.htmlDepth ?? -1 : depth;
    entry.specialDepth = special ? depth : parent?.specialDepth ?? -1;
    entry.listItemDepth = special && (elementNamespace || !LIST_ITEM_EXCEPTIONS.has(kind)) ? depth : parent?.listItemDepth ?? -1;
    entry.scopeDepth = boundsScope ? depth : parent?.scopeDepth ?? -1;
    if (boundsScope) entry.formattingLimit = formatting.lastOpen?.order ?? -1;
    entry.tableDepth = entry.tableMode ? depth : parent?.tableDepth ?? -1;
    scopes.push(entry);
    if (slice) {
      slice.before = slice.list.lastOpen;
      for (const name of slice.kinds.keys()) {
        entry.previous.set(name, open.get(name));
        open.set(name, depth);
      }
      slice.list.slices.push(entry);
      slice.list.lastOpen = liveFormatting(slice.last);
    } else {
      open.set(kind, depth);
      if (entry.activeFormat) {
        entry.activeFormat.scope = entry;
        entry.activeFormat.list.lastOpen = entry.activeFormat;
      }
    }
  };
  const pushScope = (kind, elementNamespace = null, attrs = null, site = scopes.at(-1)?.site ?? rootSite) => {
    const tableMode = elementNamespace ? undefined : TABLE_MODES.get(kind);
    let fosterSite;
    if (tableMode === 'template') site = { order: null, hidden: site.hidden }; // Template contents are inert.
    if (tableMode === 'table' && site.order) {
      // Keep two runs in the enclosing order. Later fostered siblings go before all table contents.
      const { order, hidden } = site;
      fosterSite = { order: [], hidden };
      site = { order: [], hidden };
      order.push(fosterSite.order, site.order);
    }
    if (!elementNamespace && kind === 'section' && !site.hidden) {
      const classes = (attrs.get('class') || '').split(ASCII_SPACE);
      if (attrs.has('hidden') || (classes.includes('section-hide--mobile') && classes.includes('section-hide--desktop'))) {
        site = { order: site.order, hidden: true };
      }
    }
    const entry = { kind, elementNamespace, childrenNamespace: childNamespace(kind, attrs, elementNamespace), site, tableMode };
    if (fosterSite) entry.fosterSite = fosterSite;
    attachScope(entry);
    if (!elementNamespace && FORMATTING_MARKERS.has(kind)) formatting = formattingList(formatting);
    return entry;
  };
  const restoreOpening = (open, kind, previous) => {
    const prior = liveDepth(previous, 'previous');
    if (prior === undefined) open.delete(kind);
    else open.set(kind, prior);
  };
  const popScope = (clearMarker = true) => {
    const { kind, previous, elementNamespace, activeFormat, slice } = scopes.pop();
    const open = elementNamespace ? foreignOpen : htmlOpen;
    if (slice) {
      for (const [name, depth] of previous) restoreOpening(open, name, depth);
      slice.list.slices.pop();
      slice.list.lastOpen = liveFormatting(slice.before);
    } else {
      restoreOpening(open, kind, previous);
      if (activeFormat) {
        activeFormat.scope = null;
        activeFormat.list.lastOpen = liveFormatting(activeFormat.previous);
      }
      if (clearMarker && !elementNamespace && FORMATTING_MARKERS.has(kind)) formatting = formatting.previous;
    }
    while (scopes.at(-1)?.removed) scopes.pop();
  };
  const popThrough = (opening, clearMarkers = true) => {
    while (scopes.length > opening) popScope(clearMarkers);
  };
  const popImplied = (except) => {
    while (
      scopes.at(-1)?.elementNamespace === null &&
      scopes.at(-1).kind !== except &&
      IMPLIED_END.has(scopes.at(-1).kind)
    ) popScope();
  };
  const liveDepth = (depth, field) => {
    // A form or an anchor can leave the middle of the stack. Shortcut references to removed entries.
    const entry = scopes[depth];
    if (!entry?.removed) return depth;
    while (scopes[depth]?.removed) depth = scopes[depth][field];
    entry[field] = depth;
    return depth;
  };
  const removeHtmlScope = (entry) => {
    if (scopes.at(-1) === entry) {
      popScope();
      return;
    }
    const below = scopes[entry.depth - 1];
    entry.removed = true;
    entry.htmlDepth = liveDepth(below?.htmlDepth ?? -1, 'htmlDepth');
    entry.specialDepth = liveDepth(below?.specialDepth ?? -1, 'specialDepth');
    entry.listItemDepth = liveDepth(below?.listItemDepth ?? -1, 'listItemDepth');
    if (htmlOpen.get(entry.kind) !== entry.depth) return;
    restoreOpening(htmlOpen, entry.kind, entry.previous);
  };
  const tableMode = () => scopes[scopes.at(-1)?.tableDepth]?.tableMode;
  const usesInTableRules = (mode) => mode === 'table' || mode === 'table body' || mode === 'row';
  const fosterInsertionSite = (parent) => {
    if (parent?.elementNamespace !== null || !FOSTER_TARGETS.has(parent.kind)) return parent?.site ?? rootSite;
    const table = htmlOpen.get('table') ?? -1, template = htmlOpen.get('template') ?? -1;
    if (template > table) return scopes[template].site;
    const tableScope = scopes[table];
    return tableScope?.fosterSite ?? tableScope?.site ?? rootSite;
  };
  const unlinkFormatting = (entry) => {
    const { list, previous, next } = entry;
    if (next) setFormattingLinks(next, previous, next.previousKind);
    else list.last = previous;
    if (previous) previous.next = next;
    else list.first = next;
  };
  const linkFormatting = (entry, previous, next = null) => {
    setFormattingLinks(entry, previous, entry.previousKind);
    entry.next = next;
    if (previous) previous.next = entry;
    else entry.list.first = entry;
    if (next) setFormattingLinks(next, entry, next.previousKind);
    else entry.list.last = entry;
  };
  const unlinkFormattingKind = (entry) => {
    const { kind, list, previousKind, nextKind } = entry;
    if (previousKind) previousKind.nextKind = nextKind;
    if (nextKind) setFormattingLinks(nextKind, nextKind.previous, previousKind);
    else if (previousKind) list.kinds.set(kind, previousKind);
    else list.kinds.delete(kind);
  };
  const removeFormatting = (entry) => {
    const { key, list, scope } = entry;
    unlinkFormatting(entry);
    unlinkFormattingKind(entry);
    const matches = list.matches.get(key);
    matches.splice(matches.indexOf(entry), 1);
    if (!matches.length) list.matches.delete(key);
    if (scope) scope.activeFormat = null;
    entry.scope = null;
    entry.removed = true;
    entry.livePrevious = entry.previous;
    if (list.lastOpen === entry) list.lastOpen = liveFormatting(entry.previous);
  };
  const rememberFormatting = (kind, attrs, scope) => {
    const key = kind + JSON.stringify([...attrs.keys()].sort().map(name => [name, attrs.get(name)]));
    // Noah's Ark evicts the oldest matching token within the current marker's list.
    const matches = formatting.matches.get(key) ?? [];
    if (matches.length === 3) removeFormatting(matches[0]);
    const previous = formatting.last, previousKind = formatting.kinds.get(kind);
    const entry = { kind, key, scope, list: formatting, order: formattingOrder++, previous, previousKind, next: null, nextKind: null };
    linkFormatting(entry, previous);
    scope.activeFormat = entry;
    formatting.lastOpen = entry;
    formatting.matches.set(key, matches);
    matches.push(entry);
    if (previousKind) previousKind.nextKind = entry;
    formatting.kinds.set(kind, entry);
  };
  const hasDetachedFormatting = () => formatting.last !== formatting.lastOpen;
  const reconstructFormatting = (foster) => {
    if (!hasDetachedFormatting()) return;
    // Open entries are a prefix of this marker's list. The detached suffix is one stack
    // slice of non-special HTML nodes, with the same insertion site for all its wrappers.
    const { first, last, lastOpen, revision } = formatting;
    const start = lastOpen ? lastOpen.next : first;
    const kinds = new Map();
    for (const [kind, entry] of formatting.kinds) {
      if (entry.order >= start.order) kinds.set(kind, entry);
    }
    const parent = scopes.at(-1);
    const site = foster ? fosterInsertionSite(parent) : parent?.site ?? rootSite;
    const slice = { startOrder: start.order, last, kinds, list: formatting, revision };
    attachScope({ kind: last.kind, elementNamespace: null, childrenNamespace: null, site, slice });
  };
  const isOpenFormatting = (entry) => entry.order <= (entry.list.lastOpen?.order ?? -1);
  const sliceScope = (entry) => {
    const { slices } = entry.list;
    let low = 0, high = slices.length;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      if (slices[mid].slice.last.order < entry.order) low = mid + 1;
      else high = mid;
    }
    return slices[low];
  };
  const previousInSlice = (slice, entry, field = 'previous') => {
    const previous = formattingLinkAt(entry, field, slice.revision);
    return previous?.order >= slice.startOrder ? previous : null;
  };
  const attachFormattingPrefix = (scope, entry) => {
    const { slice } = scope;
    const last = previousInSlice(slice, entry);
    if (!last) return;
    const kinds = new Map(slice.kinds);
    for (const [kind, tail] of kinds) {
      let previous = tail;
      while (previous && previous.order >= entry.order) previous = previousInSlice(slice, previous, 'previousKind');
      if (previous) kinds.set(kind, previous);
      else kinds.delete(kind);
    }
    attachScope({ ...scope, kind: last.kind, slice: { ...slice, last, kinds } });
  };
  const cutFormatting = (scope, entry) => {
    popThrough(scope.depth);
    if (scope.slice) attachFormattingPrefix(scope, entry);
  };
  const moveFormattingAfter = (entry, bookmark) => {
    // The adoption agency moves the entry forward across the inner nodes that stayed active.
    let order = entry.order, previousKind = entry.previousKind;
    for (let next = entry.next; next; next = next.next) {
      [next.order, order] = [order, next.order];
      if (next.kind === entry.kind) previousKind = next;
      if (next === bookmark) break;
    }
    entry.order = order;
    if (previousKind !== entry.previousKind) {
      unlinkFormattingKind(entry);
      const nextKind = previousKind.nextKind;
      setFormattingLinks(entry, entry.previous, previousKind);
      entry.nextKind = nextKind;
      previousKind.nextKind = entry;
      if (nextKind) setFormattingLinks(nextKind, nextKind.previous, entry);
      else entry.list.kinds.set(entry.kind, entry);
    }
    unlinkFormatting(entry);
    linkFormatting(entry, bookmark, bookmark.next);
    entry.list.matches.get(entry.key).sort((a, b) => a.order - b.order);
  };
  const formattingScope = (entry, site) => ({
    kind: entry.kind, elementNamespace: null, childrenNamespace: null, site, activeFormat: entry.removed ? null : entry,
  });
  const adoptFormatting = (active, scope, blockDepth) => {
    const inner = [];
    let count = 0;
    for (let i = blockDepth - 1; i >= scope.depth; i--) {
      const node = scopes[i];
      if (node.removed) continue;
      if (node.slice) {
        for (let entry = node.slice.last; entry && entry !== active; entry = previousInSlice(node.slice, entry)) {
          if (++count > 3) {
            if (!entry.removed) removeFormatting(entry);
          } else if (!entry.removed) inner.push(formattingScope(entry, node.site));
        }
      } else if (i > scope.depth) {
        count++;
        if (node.activeFormat) {
          if (count > 3) removeFormatting(node.activeFormat);
          else inner.push(node);
        }
      }
    }
    // Formatting wrappers share their parent's image run. Rebuild the open stack around the block
    // without reinserting any image runs that are already in that tree position.
    const suffix = scopes.slice(blockDepth).filter(entry => !entry.removed);
    cutFormatting(scope, active);
    if (inner.length) moveFormattingAfter(active, inner[0].activeFormat);
    for (const entry of inner.reverse()) attachScope(entry);
    const [block, ...children] = suffix;
    attachScope(block);
    attachScope(formattingScope(active, block.site));
    for (const entry of children) attachScope(entry);
  };
  const closeFormatting = (kind) => {
    const parent = scopes.at(-1);
    if (parent?.elementNamespace === null && parent.kind === kind && !parent.activeFormat) {
      if (!parent.slice || parent.slice.last.removed) {
        cutFormatting(parent, parent.slice?.last);
        return;
      }
    }
    for (let iteration = 0; iteration < 8; iteration++) {
      const current = scopes.at(-1);
      const boundary = current?.scopeDepth ?? -1;
      const active = formatting.kinds.get(kind);
      if (!active) {
        const special = liveDepth(current?.specialDepth ?? -1, 'specialDepth');
        const depth = htmlEndOpening(kind, htmlOpen, boundary, special);
        if (depth >= 0) cutFormatting(scopes[depth], scopes[depth].slice?.kinds.get(kind));
        return;
      }
      if (!isOpenFormatting(active)) {
        removeFormatting(active);
        return;
      }
      // Reject virtual nodes below the boundary by list order before looking up their slice.
      if (!active.scope && active.order <= (scopes[boundary]?.formattingLimit ?? -1)) return;
      const scope = active.scope ?? sliceScope(active);
      const { depth } = scope;
      if (depth < boundary) return;
      const special = liveDepth(current?.specialDepth ?? -1, 'specialDepth');
      if (special < depth) {
        cutFormatting(scope, active);
        removeFormatting(active);
        return;
      }
      let blockDepth = depth + 1;
      while (scopes[blockDepth].removed || scopes[blockDepth].specialDepth !== blockDepth) blockDepth++;
      adoptFormatting(active, scope, blockDepth);
    }
  };
  const removeVirtualAnchor = (scope, anchor) => {
    // An out-of-scope predecessor can leave the middle of the stack. Keep both sides
    // of its slice and the scopes above it in their original order.
    const { slice, depth } = scope;
    const suffix = scopes.slice(depth + 1).filter(entry => !entry.removed);
    popThrough(depth, false);
    attachFormattingPrefix(scope, anchor);
    if (anchor !== slice.last) {
      const kinds = new Map([...slice.kinds].filter(([, entry]) => entry.order > anchor.order));
      attachScope({ ...scope, slice: { ...slice, startOrder: anchor.order + 1, kinds } });
    }
    for (const node of suffix) attachScope(node);
  };
  // Clearing a table context also pops any fostered elements still on the stack above it.
  const prepareTableStart = (kind) => {
    const cell = kind === 'td' || kind === 'th';
    for (;;) {
      const depth = scopes.at(-1)?.tableDepth;
      const context = scopes[depth];
      let mode = context?.tableMode;
      if (mode === 'template') {
        if (TEMPLATE_HEAD_START.has(kind)) return true;
        if (kind === 'col') mode = 'column group';
        else if (cell) mode = 'row';
        else if (kind === 'tr') mode = 'table body';
        else mode = TABLE_START.has(kind) ? 'table' : 'body';
        context.tableMode = mode;
      }
      const inTemplate = context?.kind === 'template';
      if (mode === 'column group') {
        if (kind === 'col' || kind === 'html' || kind === 'template') return true;
        if (inTemplate) return false;
        popThrough(depth);
      } else if (kind === 'table' && usesInTableRules(mode)) {
        const table = htmlOpen.get('table') ?? -1;
        if (table <= (htmlOpen.get('template') ?? -1)) return false;
        popThrough(table);
      } else if (!TABLE_START.has(kind)) {
        return true;
      } else if (mode === 'cell' || mode === 'caption') {
        popThrough(depth);
      } else if (mode === 'row' && cell) {
        popThrough(depth + 1);
        return true;
      } else if (mode === 'table body' && (cell || kind === 'tr')) {
        popThrough(depth + 1);
        if (!cell) return true;
        pushScope('tr');
      } else if (mode === 'table') {
        popThrough(depth + 1);
        if (cell || kind === 'tr') pushScope('tbody');
        else {
          if (kind === 'col') pushScope('colgroup');
          return true;
        }
      } else if ((mode === 'row' || mode === 'table body') && !inTemplate) {
        popThrough(depth);
      } else {
        return false;
      }
    }
  };
  const reconstructForText = (characters, cdata = false) => {
    const parent = scopes.at(-1);
    if (parent?.childrenNamespace || !hasDetachedFormatting()) return;
    const foster = usesInTableRules(tableMode());
    // Table modes insert whitespace directly when the current node is a table or row container.
    if (foster && parent?.elementNamespace === null && FOSTER_TARGETS.has(parent.kind) &&
      !FRAMESET_TEXT.test(cdata ? characters : unesc(characters))) return;
    if (/[^\x00]/.test(characters)) reconstructFormatting(foster);
  };
  const processCharacters = (characters, cdata = false) => {
    const parent = scopes.at(-1);
    if (cdata && parent?.childrenNamespace) {
      if (framesetOk && FRAMESET_TEXT.test(characters)) framesetOk = false;
      return;
    }
    const inColumnGroup = tableMode() === 'column group';
    if (framesetOk || !bodyStarted || inColumnGroup) {
      const decoded = cdata ? characters : unesc(characters);
      if (NON_SPACE.test(decoded)) {
        if (framesetOk || !bodyStarted) {
          initial = false;
          startBody();
          if (FRAMESET_TEXT.test(decoded)) framesetOk = false;
        }
        // Non-whitespace closes a real colgroup before the next token.
        if (inColumnGroup && parent?.kind === 'colgroup') popScope();
      }
    }
    if (tableMode() !== 'column group') reconstructForText(characters, cdata);
  };
  for (let at = text[0] === '\uFEFF' ? 1 : 0; at < text.length;) {
    const open = text.indexOf('<', at);
    if (open === -1) break;
    if (open > at) processCharacters(text.slice(at, open));
    at = open + 1;
    const next = text[at];
    let parent = scopes.at(-1);
    if (next === '!') {
      const opener = text.startsWith('<!--', open) ? '<!--' : text.startsWith(CDATA_OPEN, open) ? CDATA_OPEN : '<!';
      const start = open + opener.length;
      at = afterDeclaration(text, start, opener, parent?.elementNamespace);
      if (initial && opener === '<!' && /^doctype/i.test(text.slice(start, start + 7))) {
        const terminated = text[at - 1] === '>';
        documentMode = doctypeMode(text.slice(start + 7, terminated ? at - 1 : at), terminated);
        initial = false;
      }
      if (opener === CDATA_OPEN && parent?.elementNamespace) {
        const end = text.endsWith(']]>', at) ? at - 3 : at;
        if (end > start) processCharacters(text.slice(start, end), true);
      }
      continue;
    }
    let namespace = parent?.childrenNamespace;
    let closing = next === '/';
    if (closing) at++;
    if (!ASCII_ALPHA.test(text[at] ?? '')) {
      if (closing || next === '?') at = afterTerminator(text, at, '>');
      else {
        initial = false;
        startBody();
        framesetOk = false;
        if (parent?.kind === 'colgroup' && tableMode() === 'column group') popScope();
        reconstructForText('<');
      }
      continue;
    }
    initial = false;
    const nameStart = at++;
    while (at < text.length && !ASCII_SPACE.test(text[at]) && text[at] !== '/' && text[at] !== '>') at++;
    let kind = asciiLower(text.slice(nameStart, at));
    const attrs = !closing && ATTRIBUTE_TAGS.has(kind) ? new Map() : null;
    const tag = scanTagTail(text, at, attrs);
    if (!tag) break;
    at = tag.end;
    if (!closing && MATH_TEXT_FOREIGN.has(kind) && parent?.elementNamespace === 'math' && MATH_TEXT.has(parent.kind)) {
      namespace = 'math';
    }
    if (!closing && kind === 'svg' && parent?.elementNamespace === 'math' && parent.kind === 'annotation-xml') namespace = null;
    if ((closing ? parent?.elementNamespace : namespace) && exitsForeign(kind, attrs, closing)) {
      // Reprocess the tag in the nearest HTML context or integration point.
      while (scopes.at(-1)?.childrenNamespace) popScope();
      parent = scopes.at(-1);
      namespace = parent?.childrenNamespace;
    }
    if (closing && kind === 'br') closing = false;
    if (closing) {
      // Foreign end tags look for a foreign match up to the nearest HTML element, then fall back to HTML rules.
      const foreign = parent?.elementNamespace ? foreignOpen.get(kind) ?? -1 : -1;
      if (foreign > liveDepth(parent?.htmlDepth ?? -1, 'htmlDepth')) {
        popThrough(foreign);
        continue;
      }
      if (kind === 'body' || kind === 'html') startBody();
      if (tableMode() === 'column group' && kind !== 'template') {
        if (kind === 'col' || parent?.kind !== 'colgroup') continue;
        popScope();
        if (kind === 'colgroup') continue;
        parent = scopes.at(-1);
      }
      if (FORMATTING.has(kind)) {
        closeFormatting(kind);
        continue;
      }
      const opening = htmlEndOpening(kind, htmlOpen, parent?.scopeDepth ?? -1, liveDepth(parent?.specialDepth ?? -1, 'specialDepth'));
      if (kind === 'template' && opening >= 0) {
        // The template close pops the stack first, then clears exactly the newest marker.
        popThrough(opening, false);
        formatting = formatting.previous;
      } else if (kind === 'form' && !htmlOpen.has('template')) {
        const pointedForm = form;
        form = undefined;
        if (pointedForm && scopes[opening] === pointedForm) {
          popImplied();
          // Outside a template, a form end tag removes the form without closing its children.
          removeHtmlScope(pointedForm);
        }
      } else if (opening >= 0) popThrough(opening);
      continue;
    }
    let foster = false;
    if (!namespace) {
      if (kind === 'image') kind = 'img';
      if (!prepareTableStart(kind)) continue;
      parent = scopes.at(-1);
      if (kind === 'frameset') {
        // An accepted frameset replaces the implicit body. The remaining modes only allow frame content and raw noframes.
        if ((!bodyStarted || framesetOk) && !htmlOpen.has('template')) break;
        continue;
      }
      if (!bodyStarted && !BEFORE_BODY_START.has(kind)) startBody();
      if (framesetOk && (PREVENT_FRAMESET.has(kind) || (kind === 'input' && asciiLower(attrs.get('type') ?? '') !== 'hidden'))) {
        framesetOk = false;
      }
      if (kind === 'html' || kind === 'body' || (kind === 'head' && (bodyStarted || htmlOpen.has('template')))) continue;
      if (usesInTableRules(tableMode())) {
        // A table-mode form sets the pointer but does not remain on the stack.
        if (kind === 'form') {
          if (!form && !htmlOpen.has('template')) form = {};
          continue;
        }
        if (kind === 'input' && asciiLower(attrs.get('type') ?? '') === 'hidden') continue;
        foster = kind !== 'template' && !TABLE_START.has(kind);
      }
      if (kind === 'select' || kind === 'input') {
        const select = htmlEndOpening('select', htmlOpen, parent?.scopeDepth ?? -1);
        if (select >= 0) {
          popThrough(select);
          if (kind === 'select') continue;
          parent = scopes.at(-1);
        }
      }
      if (kind === 'form' && form && !htmlOpen.has('template')) continue;
      if (LIST_ITEM_START.has(kind)) {
        // Start tags use the nearest special boundary, with three HTML exceptions.
        // The explicit li end tag uses list-item scope instead.
        const item = kind === 'li' ? htmlOpen.get('li') ?? -1 : Math.max(htmlOpen.get('dd') ?? -1, htmlOpen.get('dt') ?? -1);
        if (item >= 0 && item >= liveDepth(parent?.listItemDepth ?? -1, 'listItemDepth')) popThrough(item);
      } else if (kind === 'button') {
        const button = htmlEndOpening(kind, htmlOpen, parent?.scopeDepth ?? -1);
        if (button >= 0) popThrough(button);
      }
      if (CLOSE_PARAGRAPH.has(kind) || (kind === 'table' && documentMode !== 'quirks')) {
        parent = scopes.at(-1);
        const paragraph = htmlEndOpening('p', htmlOpen, parent?.scopeDepth ?? -1);
        if (paragraph >= 0) popThrough(paragraph);
      }
      parent = scopes.at(-1);
      if (HEADINGS.includes(kind) && parent?.elementNamespace === null && HEADINGS.includes(parent.kind)) popScope();
      if (kind === 'option' || kind === 'optgroup' || kind === 'hr') {
        if (htmlEndOpening('select', htmlOpen, parent?.scopeDepth ?? -1) >= 0) {
          popImplied(kind === 'option' ? 'optgroup' : undefined);
        } else if (kind !== 'hr' && parent?.elementNamespace === null && parent.kind === 'option') {
          popScope();
        }
      } else if (RUBY_TEXT.has(kind)) {
        const ruby = htmlOpen.get('ruby');
        if (ruby !== undefined && ruby >= (parent?.scopeDepth ?? -1)) popImplied(kind === 'rp' || kind === 'rt' ? 'rtc' : undefined);
      }
      if (kind === 'plaintext') break;
      if (kind === 'a') {
        const anchor = formatting.kinds.get(kind);
        if (anchor) {
          const original = anchor.scope ?? (isOpenFormatting(anchor) ? sliceScope(anchor) : null);
          closeFormatting(kind);
          if (!anchor.removed && (anchor.scope ?? (isOpenFormatting(anchor) ? sliceScope(anchor) : null)) === original) {
            removeFormatting(anchor);
            if (original?.slice) removeVirtualAnchor(original, anchor);
            else if (original) removeHtmlScope(original);
          }
        }
      }
      if (!NO_RECONSTRUCTION.has(kind)) reconstructFormatting(foster);
      if (kind === 'nobr' && htmlOpen.has(kind) && htmlOpen.get(kind) >= (scopes.at(-1)?.scopeDepth ?? -1)) {
        closeFormatting(kind);
        reconstructFormatting(foster);
      }
      if (RAW_TEXT.has(kind)) {
        // HTML raw-text elements stay open through their end tag even with a trailing slash.
        at = afterRawText(text, at, kind);
        continue;
      }
      parent = scopes.at(-1);
    }
    // Track HTML children inside integration points so direct-child rules use the actual parent.
    const elementNamespace = namespace || (FOREIGN_ROOTS.has(kind) ? kind : null);
    const site = foster ? fosterInsertionSite(parent) : parent?.site ?? rootSite;
    if (elementNamespace ? !tag.selfClosing : !HTML_VOID.has(kind)) {
      const entry = pushScope(kind, elementNamespace, attrs, site);
      if (!elementNamespace && kind === 'form' && !htmlOpen.has('template')) form = entry;
      if (!elementNamespace && FORMATTING.has(kind)) rememberFormatting(kind, attrs, entry);
    }
    if (kind !== 'img' || site.hidden || !site.order) continue;
    // Strip the same leading controls and spaces as URL parsing, keeping NBSP in the address.
    const src = (attrs.get('src') || '').replace(/^[\x00-\x20]+/, '');
    if (!src || /^data:/i.test(src)) continue;
    if ((attrs.get('class') || '').split(ASCII_SPACE).includes('section-background-image') && !(attrs.get('alt') || '').trim()) continue;
    let url;
    try { url = new URL(src, page); } catch { continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    site.order.push(url.href);
  }
  // Walk the nested table runs in tree order and stop at the cap.
  const seen = new Set(), pending = [rootSite.order.values()];
  while (pending.length && seen.size < MAX) {
    const { value, done } = pending.at(-1).next();
    if (done) pending.pop();
    else if (typeof value === 'string') seen.add(value);
    else pending.push(value.values());
  }
  return [...seen];
}

// The <image:image> tags for a page's picture addresses, '' for none.
export const imageTags = (urls) => Array.isArray(urls)
  ? urls.filter((url) => typeof url === 'string' && url.trim()).map((url) => `<image:image><image:loc>${xmlText(url)}</image:loc></image:image>`).join('')
  : '';
