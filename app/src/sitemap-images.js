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
const addressOf = (base, name) => `${base.replace(/\/+$/, '')}/${name.toWellFormed().replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/')}`;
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
const HTML_DOCTYPE = /^<!doctype[\t\n\f\r ]+html(?:[\t\n\f\r ]+system[\t\n\f\r ]+(?:"about:legacy-compat"|'about:legacy-compat'))?[\t\n\f\r ]*>$/i;
const asciiLower = (s) => s.replace(/[A-Z]/g, (letter) => letter.toLowerCase());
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
const TABLE_MODES = new Map([
  ['table', 'table'], ['caption', 'caption'], ['colgroup', 'column group'],
  ['tbody', 'table body'], ['thead', 'table body'], ['tfoot', 'table body'],
  ['tr', 'row'], ['td', 'cell'], ['th', 'cell'], ['template', 'template'],
]);
const TEMPLATE_HEAD_START = new Set(['base', 'basefont', 'bgsound', 'link', 'meta', 'noframes', 'script', 'style', 'template', 'title']);
const IMPLIED_END = new Set(['dd', 'dt', 'li', 'optgroup', 'option', 'p', 'rb', 'rp', 'rt', 'rtc']);
const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const LIST_ITEM_START = new Set(['li', 'dd', 'dt']);
const LIST_ITEM_EXCEPTIONS = new Set(['address', 'div', 'p']);
const RUBY_TEXT = new Set(['rb', 'rp', 'rt', 'rtc']);
const CLOSE_PARAGRAPH = new Set([...BLOCK_END, ...HEADINGS, 'dd', 'dt', 'form', 'hr', 'li', 'p', 'xmp']);
const ATTRIBUTE_TAGS = new Set(['annotation-xml', 'font', 'img', 'input', 'section']);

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
      const name = asciiLower(text.slice(nameStart, nameEnd));
      if (!attrs.has(name)) attrs.set(name, unesc(text.slice(valueStart, valueEnd)));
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
  const page = addressOf(base, name), seen = new Set();
  const scopes = [], htmlOpen = new Map(), foreignOpen = new Map();
  let form, initial = true, standardsMode = false;
  const pushScope = (kind, elementNamespace = null, attrs = null) => {
    const parent = scopes.at(-1), depth = scopes.length;
    const open = elementNamespace ? foreignOpen : htmlOpen;
    const special = SPECIAL[elementNamespace ?? 'html'].has(kind);
    const boundsScope = elementNamespace ? special : HTML_SCOPE_BOUNDARY.has(kind);
    const tableMode = elementNamespace ? undefined : TABLE_MODES.get(kind);
    let hidden = parent?.hidden ?? false;
    if (!elementNamespace && kind === 'section' && !hidden) {
      const classes = (attrs.get('class') || '').split(ASCII_SPACE);
      hidden = attrs.has('hidden') || (classes.includes('section-hide--mobile') && classes.includes('section-hide--desktop'));
    }
    const entry = {
      kind, elementNamespace, childrenNamespace: childNamespace(kind, attrs, elementNamespace), hidden, previous: open.get(kind),
      htmlDepth: elementNamespace ? parent?.htmlDepth ?? -1 : depth,
      specialDepth: special ? depth : parent?.specialDepth ?? -1,
      listItemDepth: special && (elementNamespace || !LIST_ITEM_EXCEPTIONS.has(kind)) ? depth : parent?.listItemDepth ?? -1,
      scopeDepth: boundsScope ? depth : parent?.scopeDepth ?? -1,
      tableDepth: tableMode ? depth : parent?.tableDepth ?? -1,
      tableMode,
    };
    scopes.push(entry);
    open.set(kind, depth);
    return entry;
  };
  const popScope = () => {
    const { kind, previous, elementNamespace } = scopes.pop();
    const open = elementNamespace ? foreignOpen : htmlOpen;
    if (previous === undefined) open.delete(kind);
    else open.set(kind, previous);
    while (scopes.at(-1)?.removed) scopes.pop();
  };
  const popThrough = (opening) => {
    while (scopes.length > opening) popScope();
  };
  const popImplied = (except) => {
    while (
      scopes.at(-1)?.elementNamespace === null &&
      scopes.at(-1).kind !== except &&
      IMPLIED_END.has(scopes.at(-1).kind)
    ) popScope();
  };
  const liveDepth = (depth, field) => {
    // A form can leave the middle of the stack. Shortcut references to removed forms as they are encountered.
    const entry = scopes[depth];
    if (!entry?.removed) return depth;
    while (scopes[depth]?.removed) depth = scopes[depth][field];
    entry[field] = depth;
    return depth;
  };
  const tableMode = () => scopes[scopes.at(-1)?.tableDepth]?.tableMode;
  const usesInTableRules = (mode) => mode === 'table' || mode === 'table body' || mode === 'row';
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
  for (let at = 0; at < text.length;) {
    const open = text.indexOf('<', at);
    if (open === -1) break;
    if (initial && NON_SPACE.test(text.slice(at === 0 && text[0] === '\uFEFF' ? 1 : at, open))) initial = false;
    // Non-whitespace character tokens close a real colgroup before the next tag.
    if (scopes.at(-1)?.kind === 'colgroup' && tableMode() === 'column group' &&
      NON_SPACE.test(unesc(text.slice(at, open)))) popScope();
    at = open + 1;
    const next = text[at];
    let parent = scopes.at(-1);
    if (next === '!') {
      const opener = text.startsWith('<!--', open) ? '<!--' : text.startsWith(CDATA_OPEN, open) ? CDATA_OPEN : '<!';
      at = afterDeclaration(text, open + opener.length, opener, parent?.elementNamespace);
      if (initial && /^<!doctype/i.test(text.slice(open, open + 9))) {
        // Exported pages declare the HTML doctype. A bare snippet uses quirks-mode table handling.
        standardsMode = HTML_DOCTYPE.test(text.slice(open, at));
        initial = false;
      }
      continue;
    }
    let namespace = parent?.childrenNamespace;
    const closing = next === '/';
    if (closing) at++;
    if (!ASCII_ALPHA.test(text[at] ?? '')) {
      if (closing || next === '?') at = afterTerminator(text, at, '>');
      else {
        initial = false;
        if (parent?.kind === 'colgroup' && tableMode() === 'column group') popScope();
      }
      continue;
    }
    initial = false;
    const nameStart = at++;
    while (at < text.length && !ASCII_SPACE.test(text[at]) && text[at] !== '/' && text[at] !== '>') at++;
    const kind = asciiLower(text.slice(nameStart, at));
    const attrs = !closing && ATTRIBUTE_TAGS.has(kind) ? new Map() : null;
    const tag = scanTagTail(text, at, attrs);
    if (!tag) break;
    at = tag.end;
    if (!closing && MATH_TEXT_FOREIGN.has(kind) && parent?.elementNamespace === 'math' && MATH_TEXT.has(parent.kind)) {
      namespace = 'math';
    }
    if ((closing ? parent?.elementNamespace : namespace) && exitsForeign(kind, attrs, closing)) {
      // Reprocess the tag in the nearest HTML context or integration point.
      while (scopes.at(-1)?.childrenNamespace) popScope();
      parent = scopes.at(-1);
      namespace = parent?.childrenNamespace;
    }
    if (closing) {
      // Foreign end tags look for a foreign match up to the nearest HTML element, then fall back to HTML rules.
      const foreign = parent?.elementNamespace ? foreignOpen.get(kind) ?? -1 : -1;
      if (foreign > liveDepth(parent?.htmlDepth ?? -1, 'htmlDepth')) {
        popThrough(foreign);
        continue;
      }
      if (tableMode() === 'column group' && kind !== 'template') {
        if (kind === 'col' || parent?.kind !== 'colgroup') continue;
        popScope();
        if (kind === 'colgroup') continue;
        parent = scopes.at(-1);
      }
      const opening = htmlEndOpening(kind, htmlOpen, parent?.scopeDepth ?? -1, liveDepth(parent?.specialDepth ?? -1, 'specialDepth'));
      if (kind === 'form' && !htmlOpen.has('template')) {
        const pointedForm = form;
        form = undefined;
        if (pointedForm && scopes[opening] === pointedForm) {
          popImplied();
          if (scopes.at(-1) === pointedForm) popScope();
          else {
            // Outside a template, a form end tag removes the form without closing its children.
            const below = scopes[opening - 1];
            pointedForm.removed = true;
            pointedForm.htmlDepth = liveDepth(below?.htmlDepth ?? -1, 'htmlDepth');
            pointedForm.specialDepth = liveDepth(below?.specialDepth ?? -1, 'specialDepth');
            pointedForm.listItemDepth = liveDepth(below?.listItemDepth ?? -1, 'listItemDepth');
            if (pointedForm.previous === undefined) htmlOpen.delete(kind);
            else htmlOpen.set(kind, pointedForm.previous);
          }
        }
      } else if (opening >= 0) popThrough(opening);
      continue;
    }
    if (!namespace) {
      if (!prepareTableStart(kind)) continue;
      parent = scopes.at(-1);
      if (kind === 'html' || kind === 'body') continue;
      if (usesInTableRules(tableMode())) {
        // A table-mode form sets the pointer but does not remain on the stack.
        if (kind === 'form') {
          if (!form && !htmlOpen.has('template')) form = {};
          continue;
        }
        if (kind === 'input' && asciiLower(attrs.get('type') ?? '') === 'hidden') continue;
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
      if (CLOSE_PARAGRAPH.has(kind) || (kind === 'table' && standardsMode)) {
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
      parent = scopes.at(-1);
      if (kind === 'plaintext') break;
      if (RAW_TEXT.has(kind)) {
        // HTML raw-text elements stay open through their end tag even with a trailing slash.
        at = afterRawText(text, at, kind);
        continue;
      }
    }
    // Track HTML children inside integration points so direct-child rules use the actual parent.
    const annotationSvg = kind === 'svg' && namespace === 'math' && parent.kind === 'annotation-xml';
    const elementNamespace = annotationSvg ? 'svg' : namespace || (FOREIGN_ROOTS.has(kind) ? kind : null);
    if (elementNamespace ? !tag.selfClosing : !HTML_VOID.has(kind)) {
      const entry = pushScope(kind, elementNamespace, attrs);
      if (!elementNamespace && kind === 'form' && !htmlOpen.has('template')) form = entry;
    }
    if (kind !== 'img' || parent?.hidden || htmlOpen.has('template')) continue;
    // Strip the same leading controls and spaces as URL parsing, keeping NBSP in the address.
    const src = (attrs.get('src') || '').replace(/^[\x00-\x20]+/, '');
    if (!src || /^data:/i.test(src)) continue;
    if ((attrs.get('class') || '').split(ASCII_SPACE).includes('section-background-image') && !(attrs.get('alt') || '').trim()) continue;
    let url;
    try { url = new URL(src, page); } catch { continue; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') continue;
    seen.add(url.href);
    if (seen.size >= MAX) break;
  }
  return [...seen];
}

// The <image:image> tags for a page's picture addresses, '' for none.
export const imageTags = (urls) => Array.isArray(urls)
  ? urls.filter((url) => typeof url === 'string' && url.trim()).map((url) => `<image:image><image:loc>${xmlText(url)}</image:loc></image:image>`).join('')
  : '';
