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
const HTML_VOID = new Set('area base basefont bgsound br col embed frame hr image img input keygen link meta param source track wbr'.split(' '));
const HTML_BODY_IGNORED = new Set(['body', 'frame', 'frameset', 'head', 'html']);
const HTML_TABLE_ONLY = new Set(['caption', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr']);
const TABLE_SECTIONS = new Set(['tbody', 'tfoot', 'thead']);
const TABLE_CONTEXT = new Set(['table', 'colgroup', 'tbody', 'tfoot', 'thead', 'tr']);
const TEMPLATE_HEAD = new Set('base basefont bgsound link meta noframes script style template title'.split(' '));
const TEMPLATE_TABLE_MODE = new Map([
  ['caption', 'table'], ['col', 'colgroup'], ['colgroup', 'table'], ['tbody', 'table'], ['tfoot', 'table'], ['thead', 'table'],
  ['tr', 'tbody'], ['td', 'tr'], ['th', 'tr'],
]);
const HTML_SCOPE_STOP = new Set('applet caption html marquee object select table td template th'.split(' '));
const HTML_SPECIAL = new Set(('address applet area article aside base basefont bgsound blockquote body br button caption center '
  + 'col colgroup dd details dir div dl dt embed fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 '
  + 'head header hgroup hr html iframe img input keygen li link listing main marquee menu meta nav noembed noframes noscript '
  + 'object ol p param plaintext pre script search section select source style summary table tbody td template textarea tfoot '
  + 'th thead title tr track ul wbr xmp').split(' '));
const HEADINGS = ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'];
const END_IN_SCOPE = new Set(('address applet article aside blockquote button center dd details dialog dir div dl dt fieldset '
  + 'figcaption figure footer form header hgroup listing main marquee menu nav object ol pre search section select summary ul').split(' '));
const FORMATTING = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const FORMATTING_MARKERS = new Set('applet caption marquee object td template th'.split(' '));
const IMPLIED_END = new Set('dd dt li optgroup option p rb rp rt rtc'.split(' '));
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
  // Indexed scope boundaries keep repeated ignored end tags from walking the foreign stack.
  const openScopes = new Map();
  const htmlScopes = [], scopeStops = [], specialScopes = [], tableScopes = [], templates = [];
  const formatting = [{ last: null, names: new Map() }];
  let templateStart, form;
  // A form removed from the middle keeps its index until the entries above it are popped.
  const remove = (index) => {
    const entry = scopes[index];
    entry.removed = true;
    if (entry.parent !== undefined) scopes[entry.parent].child = entry.child;
    if (entry.child !== undefined) scopes[entry.child].parent = entry.parent;
    if (entry.format) entry.format.element = null;
    if (formatting.at(-1).marker === index) formatting.pop();
    if (openScopes.get(entry.name) === index) {
      let previous = entry.previous;
      while (scopes[previous]?.removed) previous = scopes[previous].previous;
      if (previous === undefined) openScopes.delete(entry.name);
      else openScopes.set(entry.name, previous);
    }
    while (scopes[htmlScopes.at(-1)]?.removed) htmlScopes.pop();
    while (scopes[scopeStops.at(-1)]?.removed) scopeStops.pop();
    while (scopes[specialScopes.at(-1)]?.removed) specialScopes.pop();
    while (scopes[tableScopes.at(-1)]?.removed) tableScopes.pop();
    while (scopes.at(-1)?.removed) scopes.pop();
  };
  const pop = () => remove(scopes.length - 1);
  const clearTo = (index) => { while (scopes.length - 1 > index) pop(); };
  const pushScope = (name, foreign, attrs = '', format) => {
    const index = scopes.length, parent = scopes.at(-1);
    const integration = integrationPoint(foreign, name, attrs);
    const entry = { name, foreign, integration, index, previous: openScopes.get(name), parent: parent?.index,
      child: undefined, removed: false, specialDepth: specialScopes.length, format };
    if (parent) parent.child = index;
    scopes.push(entry);
    openScopes.set(name, index);
    if (foreign) {
      if (integration || (foreign === 'math' && name === 'annotation-xml')) { scopeStops.push(index); specialScopes.push(index); }
    } else {
      htmlScopes.push(index);
      if (HTML_SCOPE_STOP.has(name)) scopeStops.push(index);
      if (HTML_SPECIAL.has(name)) specialScopes.push(index);
      if (name === 'table' || HTML_TABLE_ONLY.has(name)) tableScopes.push(index);
      if (FORMATTING_MARKERS.has(name)) formatting.push({ marker: index, last: null, names: new Map() });
      if (name === 'template') entry.templateMode = 'initial';
      if (format) format.element = entry;
    }
    return entry;
  };
  const addFormatting = (entry) => {
    const group = formatting.at(-1);
    const format = { name: entry.name, element: entry, before: group.last, after: null, sameName: group.names.get(entry.name) };
    if (group.last) group.last.after = format;
    group.last = format;
    group.names.set(entry.name, format);
    entry.format = format;
  };
  const forgetFormatting = (format) => {
    const group = formatting.at(-1);
    if (format.before) format.before.after = format.after;
    if (format.after) format.after.before = format.before;
    else group.last = format.before;
    format.forgotten = true;
    if (group.names.get(format.name) === format) {
      let previous = format.sameName;
      while (previous?.forgotten) previous = previous.sameName;
      group.names.set(format.name, previous);
    }
  };
  const reconstructFormatting = () => {
    const missing = [];
    for (let format = formatting.at(-1).last; format && !format.element; format = format.before) missing.push(format);
    while (missing.length) {
      const format = missing.pop();
      pushScope(format.name, null, '', format);
    }
  };
  const reconstructForText = () => {
    const current = scopes.at(-1);
    if (!current?.foreign || current.integration) reconstructFormatting();
  };
  const exitForeign = () => {
    while (scopes.at(-1)?.foreign && !scopes.at(-1).integration) pop();
  };
  const htmlIndex = (name) => {
    const index = openScopes.get(name);
    return index !== undefined && !scopes[index].foreign ? index : -1;
  };
  const tableContext = () => {
    const index = tableScopes.at(-1) ?? -1;
    const template = templates.at(-1) ?? -1;
    return index > template ? scopes[index].name : scopes[template]?.templateMode;
  };
  const startInTable = (name) => {
    const template = templates.at(-1) ?? -1;
    if (tableContext() === 'initial' && !TEMPLATE_HEAD.has(name)) {
      scopes[template].templateMode = TEMPLATE_TABLE_MODE.get(name) ?? 'body';
    }
    if (tableContext() === 'colgroup' && name !== 'col' && name !== 'html' && name !== 'template') {
      const colgroup = htmlIndex('colgroup');
      if (colgroup <= template) return true;
      clearTo(colgroup - 1);
    }
    let table = htmlIndex('table');
    if (table <= template) {
      if (!TABLE_CONTEXT.has(scopes[template]?.templateMode)) return false;
      if (name === 'table' && TABLE_CONTEXT.has(tableContext())) return true;
      table = template;
    }
    if (name === 'table' && TABLE_CONTEXT.has(tableContext())) { clearTo(table - 1); return false; }
    if (name === 'col') {
      if (tableContext() !== 'colgroup') { clearTo(table); pushScope('colgroup', null); }
    } else if (name === 'caption' || name === 'colgroup' || TABLE_SECTIONS.has(name)) {
      clearTo(table);
    } else if (name === 'tr' || name === 'td' || name === 'th') {
      let section = Math.max(htmlIndex('tbody'), htmlIndex('thead'), htmlIndex('tfoot'), template);
      if (section === template && table === template && tableContext() === 'table') section--;
      if (section < table) { clearTo(table); section = pushScope('tbody', null).index; }
      if (name === 'tr') clearTo(section);
      else {
        let row = htmlIndex('tr');
        if (row < section && section === template && tableContext() === 'tr') row = template;
        if (row < section) { clearTo(section); row = pushScope('tr', null).index; }
        clearTo(row);
      }
    }
    return false;
  };
  const endScope = (name) => {
    if (name === 'body' || name === 'html' || name === 'br') return -1;
    if (name === 'template') return templates.at(-1) ?? -1;
    const index = htmlIndex(name), stop = scopeStops.at(-1) ?? -1;
    if (name === 'p') return index >= Math.max(stop, htmlIndex('button')) ? index : -1;
    if (name === 'li') return index >= Math.max(stop, htmlIndex('ol'), htmlIndex('ul')) ? index : -1;
    if (HEADINGS.includes(name)) {
      const heading = Math.max(...HEADINGS.map(htmlIndex));
      return heading >= stop ? heading : -1;
    }
    if (END_IN_SCOPE.has(name)) return index >= stop ? index : -1;
    if (name === 'table' || HTML_TABLE_ONLY.has(name)) return index >= htmlIndex('table') ? index : -1;
    // The in-body rule for other end tags stops at the first special element.
    return index >= (specialScopes.at(-1) ?? -1) ? index : -1;
  };
  const closeFormatting = (format) => {
    const element = format.element;
    if (!element) { forgetFormatting(format); return; }
    if (element.index < (scopeStops.at(-1) ?? -1)) return;
    // The adoption agency keeps special blocks open when it removes their formatting ancestor.
    let previousBlock = element.index, blocks = 0;
    for (let i = element.specialDepth; i < specialScopes.length && blocks < 8; i++) {
      const block = scopes[specialScopes[i]];
      if (block.removed) continue;
      let distance = 0;
      for (let parent = block.parent; parent > previousBlock;) {
        const entry = scopes[parent];
        parent = entry.parent;
        if (++distance <= 3 && entry.format) continue;
        if (entry.format) forgetFormatting(entry.format);
        remove(entry.index);
      }
      previousBlock = block.index;
      blocks++;
    }
    forgetFormatting(format);
    if (!blocks) clearTo(element.index - 1);
    else {
      if (blocks < 8) clearTo(previousBlock);
      remove(element.index);
    }
  };
  let scanned = 0;
  for (let tag; (tag = tags.exec(html)); scanned = tags.lastIndex) {
    const at = tag.index;
    if (at > scanned) reconstructForText();
    const parent = scopes.at(-1);
    if (!tag[2]) {
      if (tag[0] === '<![CDATA[') {
        // An integration point keeps its foreign namespace, even when its child tags parse as HTML.
        const foreign = parent?.foreign;
        const end = html.indexOf(foreign ? ']]>' : '>', tags.lastIndex);
        if (foreign && end !== tags.lastIndex) reconstructForText();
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
      const match = openScopes.get(name);
      const foreignEnd = scopes.at(-1)?.foreign && match !== undefined && match > (htmlScopes.at(-1) ?? -1);
      const format = !foreignEnd && formatting.at(-1).names.get(name);
      if (format) {
        closeFormatting(format);
        if (markup && !templates.length) yield { name, at, end: tags.lastIndex, closing: true };
        continue;
      }
      let scope = foreignEnd ? match : endScope(name);
      const removesForm = !foreignEnd && name === 'form' && !templates.length;
      if (removesForm) {
        // Outside a template, </form> clears the pointer even when its element is out of scope or already popped.
        const element = form;
        form = undefined;
        scope = element && scopes[element.index] === element && !element.removed
          && element.index >= (scopeStops.at(-1) ?? -1) ? element.index : -1;
      }
      if (scope < (templates.at(-1) ?? 0)) {
        if (markup && !templates.length) yield { at, end: tags.lastIndex };
        continue;
      }
      if (templates.length && scope === templates.at(-1)) {
        templates.pop();
        if (!templates.length && markup) yield { at: templateStart, end: tags.lastIndex };
      } else if (markup && !templates.length) {
        yield { name, at, end: tags.lastIndex, closing: true };
      }
      if (removesForm) {
        while (!scopes.at(-1).foreign && IMPLIED_END.has(scopes.at(-1).name)) pop();
        remove(scope);
      } else {
        clearTo(scope - 1);
      }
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
    const tableIgnored = !foreign && startInTable(name);
    if (tableIgnored) {
      if (markup && !templates.length) yield { at, end: tags.lastIndex };
      continue;
    }
    if (!foreign && FOREIGN_ROOT.has(name)) foreign = name;
    const selfClosing = foreign ? selfCloses(attrs) : HTML_VOID.has(name);
    const current = scopes.at(-1);
    const inBody = current && (current.foreign || (current.name !== 'html' && current.name !== 'head'));
    // Ignored tags in an HTML child must not block its closing tag and keep the scanner in HTML.
    const tableForm = !foreign && name === 'form' && TABLE_CONTEXT.has(tableContext());
    if (tableForm && !form && !templates.length) form = {};
    // In table mode a form is either ignored or inserted and immediately popped, leaving its pointer set.
    const template = templates.at(-1) ?? -1;
    const ignored = !foreign && ((name === 'form' && (tableForm || (form && !templates.length)))
      || (HTML_BODY_IGNORED.has(name) && (inBody || (name === 'html' && current)))
      || (HTML_TABLE_ONLY.has(name) && htmlIndex('table') <= template && !TABLE_CONTEXT.has(scopes[template]?.templateMode)));

    let styleBody = '';
    if (RAW.has(name) && !selfClosing && (!foreign || (styleText && name === 'style'))) {
      const start = tags.lastIndex;
      const close = rawClose(html, name, start, foreign);
      const end = close ? afterTag(html, close.index + close[0].length) : -1;
      tags.lastIndex = end < 0 ? html.length : end;
      if (name === 'style') styleBody = html.slice(start, close?.index ?? html.length);
    } else if (!selfClosing && !ignored) {
      if (!foreign && FORMATTING.has(name)) reconstructFormatting();
      const entry = pushScope(name, foreign, attrs);
      if (!foreign && name === 'form' && !templates.length) form = entry;
      if (!foreign && FORMATTING.has(name)) addFormatting(entry);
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
