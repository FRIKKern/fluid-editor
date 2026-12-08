// Text tokens (ours, not read on the oracle): a Text block can hold {year}, {site} and {page}, which the published page,
// Export HTML, the page description and Export Markdown write as the current year, the header's site title and the page's
// title (its SEO Title when set). {{year}} writes a literal {year}; an unknown name such as {foo} stays as typed, and so does
// a token inside <code> or <pre>. The canvas keeps the typed token, since its edit reads the drawn text back as the block's.
// An exported page writes the year it was exported; TOKEN_SCRIPT brings it up to date when the visitor's clock is later.
// {days until DATE} and {countdown DATE} are text-until.js's.
import { fillUntil, UNTIL_SCRIPT } from './text-until.js';

const NAMES = ['year', 'site', 'page'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tidy = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const TOKEN = new RegExp(`\\{\\{(${NAMES.join('|')})\\}\\}|\\{(${NAMES.join('|')})\\}`, 'g');
// Find tag names and text. Scan attributes separately so each tag is consumed in one pass.
const HTML = /<!--|<!|<\?|<(\/?)([a-z][^\t\n\f\r />]*)|<\/|([^<]+)/gi;
const RAW_TEXT = new Set(['style', 'textarea', 'title', 'iframe', 'noembed', 'noframes', 'noscript', 'xmp', 'plaintext']);
const SVG_HTML = new Set(['desc', 'foreignobject', 'title']);
const MATH_TEXT = new Set(['mi', 'mo', 'mn', 'ms', 'mtext']);
const HTML_NO_CHILDREN = new Set('area base basefont bgsound body br col embed frame frameset head hr html img image input keygen link meta param source track wbr'.split(' '));
const FOREIGN_BREAKOUT = new Set('b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i img li listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var'.split(' '));
const CLOSES_P = new Set('address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li listing main menu nav ol p plaintext pre search section summary table ul xmp'.split(' '));
const HTML_SCOPE = new Set('applet caption html marquee object table td template th'.split(' '));
const HTML_SPECIAL = new Set('address applet area article aside base basefont bgsound blockquote body br button caption center col colgroup dd details dir div dl dt embed fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hgroup hr html iframe img input keygen li link listing main marquee menu meta nav noembed noframes noscript object ol p param plaintext pre script search section select source style summary table tbody td template textarea tfoot th thead title tr track ul wbr xmp'.split(' '));
const SCOPED_END = new Set('address applet article aside blockquote button center dd details dialog dir div dl dt fieldset figcaption figure footer header hgroup listing main marquee menu nav object ol pre search section select summary ul'.split(' '));
const IMPLIED_END = new Set('dd dt li optgroup option p rb rp rt rtc'.split(' '));
const HEADING = /^h[1-6]$/;
const TABLE_GROUP = new Set(['tbody', 'tfoot', 'thead']);
const TABLE_PART = new Set(['caption', 'col', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr']);
const TABLE_CELL = new Set(['td', 'th']);
const TEMPLATE_HEAD = new Set('base basefont bgsound link meta noframes script style template title'.split(' '));
const FORMATTING = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const FORMATTING_MARKER = new Set('applet caption marquee object td template th'.split(' '));

// Only ASCII references can match the parser's type and encoding keywords.
// Of the named references, only slash and plus occur in those keywords.
const decodeKeyword = (value = '') => value.replace(
  /&(?:sol;|plus;|#(?:[xX]([0-9a-fA-F]+)|([0-9]+));?)/g, (ref, hex, decimal) => {
    if (ref === '&sol;') return '/';
    if (ref === '&plus;') return '+';
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    return code < 128 ? String.fromCharCode(code) : ref;
  },
);

// A quote opens a quoted value only immediately after the attribute's equals sign and optional whitespace.
const tagEnd = (source, start, attributes) => {
  const attr = /[\t\n\f\r /]*(?:(>)|([^\t\n\f\r />][^\t\n\f\r /=>]*)(?:[\t\n\f\r ]*(=)[\t\n\f\r ]*)?)/y;
  const value = /"[^"]*"|'[^']*'|[^"'\t\n\f\r >][^\t\n\f\r >]*/y;
  attr.lastIndex = start;
  for (let hit; (hit = attr.exec(source)); ) {
    if (hit[1]) return { end: attr.lastIndex, selfClosing: hit[0].endsWith('/>') };
    let data = '';
    if (hit[3] && source[attr.lastIndex] !== '>') {
      value.lastIndex = attr.lastIndex;
      const match = value.exec(source);
      if (!match) break;
      data = match[0];
      if (attributes && (data[0] === '"' || data[0] === "'")) data = data.slice(1, -1);
      attr.lastIndex = value.lastIndex;
    }
    if (attributes) {
      const name = hit[2].toLowerCase();
      if (!attributes.has(name)) attributes.set(name, data);
    }
  }
  return { end: source.length, selfClosing: false };
};

// In escaped script data, <script starts double escaping. </script there returns to escaped data.
const scriptEnd = (source, start) => {
  const markers = /<!(?=--)|-->|<(\/?)script(?=[\t\n\f\r />])/gi;
  markers.lastIndex = start;
  let state = 'data';
  for (let hit; (hit = markers.exec(source)); ) {
    if (hit[0] === '<!') {
      if (state === 'data') state = 'escaped';
    } else if (hit[0] === '-->') {
      state = 'data';
    } else if (hit[1]) {
      if (state !== 'doubleEscaped') return tagEnd(source, markers.lastIndex).end;
      state = 'escaped';
    } else if (state === 'escaped') {
      state = 'doubleEscaped';
    }
  }
  return source.length;
};

const rawTextEnd = (source, start, name) => {
  if (name === 'plaintext') return source.length;
  const close = new RegExp(`</${name}(?=[\\t\\n\\f\\r />])`, 'gi');
  close.lastIndex = start;
  return close.test(source) ? tagEnd(source, close.lastIndex).end : source.length;
};

const commentEnd = (source, start) => {
  // These short endings are recognized only immediately after the opening delimiter.
  if (source[start] === '>') return start + 1;
  if (source.startsWith('->', start)) return start + 2;
  const close = /--!?>/g;
  close.lastIndex = start;
  return close.test(source) ? close.lastIndex : source.length;
};

// The values a page's tokens take: this year, the header's title and the page's SEO Title or Title.
export const tokenCtx = (model, year = new Date().getFullYear()) => ({ year, site: tidy(model?.header?.title), page: tidy(model?.seoTitle) || tidy(model?.title) });

// The block's html with its tokens filled. The year is a <span data-token="year"> so TOKEN_SCRIPT can find it; a token
// whose value is empty stays as typed.
export function fillTokens(html, ctx) {
  const source = String(html ?? ''), parts = new RegExp(HTML);
  // Track open elements to keep the tokenizer's current namespace across implied closes.
  // Index closing tags by name so a stray closing tag never rescans the stack.
  const contexts = [], openNames = new Map(), foreignNames = new Map();
  let templates = 0, formOpen = false;
  let activeFormatting = [];
  const pop = () => {
    const { name, namespace, previous, formatting, formattingScope } = contexts.pop();
    if (!namespace && name === 'template') templates--;
    if (formatting) formatting.open = false;
    if (formattingScope) activeFormatting = formattingScope;
    const names = namespace ? foreignNames : openNames;
    if (previous === undefined) names.delete(name);
    else names.set(name, previous);
  };
  const popThrough = (index) => { while (contexts.length > index) pop(); };
  const closeParagraph = () => {
    const parent = contexts.at(-1), index = openNames.get('p');
    if (parent && index >= parent.buttonScope) popThrough(index);
  };
  const generateImpliedEnds = (except) => {
    for (let current; (current = contexts.at(-1)) && !current.namespace &&
      current.name !== except && IMPLIED_END.has(current.name); ) pop();
  };
  const push = (name, namespace = null, integration = null, formatting = null) => {
    const parent = contexts.at(-1), index = contexts.length;
    const boundary = parent && !!parent.namespace === !!namespace ? parent.boundary : index;
    const scopeMarker = namespace === 'svg' ? SVG_HTML.has(name) : namespace === 'math'
      ? MATH_TEXT.has(name) || name === 'annotation-xml' : HTML_SCOPE.has(name);
    const scope = scopeMarker ? index + 1 : parent?.scope ?? 0;
    const special = scopeMarker || (!namespace && HTML_SPECIAL.has(name)) ? index : parent?.special ?? -1;
    const buttonScope = !namespace && name === 'button' ? index + 1 : Math.max(scope, parent?.buttonScope ?? 0);
    const listScope = !namespace && (name === 'ol' || name === 'ul') ? index + 1 : Math.max(scope, parent?.listScope ?? 0);
    const stopsList = special === index && (namespace || (name !== 'address' && name !== 'div' && name !== 'p'));
    const listBoundary = stopsList ? index : parent?.listBoundary ?? 0;
    const heading = !namespace && HEADING.test(name) ? index : parent?.heading ?? -1;
    const tableRoot = !namespace && (name === 'table' || name === 'template') ? index : parent?.tableRoot ?? -1;
    const tablePart = tableRoot === index || (!namespace && TABLE_PART.has(name)) ? index : parent?.tablePart ?? -1;
    const verbatim = parent?.verbatim || (namespace && (name === 'script' || name === 'style'));
    const templateMode = !namespace && name === 'template' ? 'template' : null;
    if (templateMode) templates++;
    const formattingScope = !namespace && FORMATTING_MARKER.has(name) ? activeFormatting : null;
    if (formattingScope) activeFormatting = [];
    if (formatting) formatting.open = true;
    const names = namespace ? foreignNames : openNames;
    contexts.push({ name, namespace, integration, boundary, scope, buttonScope, listScope, special, listBoundary, heading,
      tableRoot, tablePart, templateMode, verbatim, formatting, formattingScope, previous: names.get(name) });
    names.set(name, index);
  };
  const reconstructFormatting = () => {
    let i = activeFormatting.length;
    while (i && !activeFormatting[i - 1].open) i--;
    for (; i < activeFormatting.length; i++) {
      const entry = activeFormatting[i];
      push(entry.name, null, null, entry);
    }
  };
  const forgetFormatting = (name, canClose) => {
    const index = activeFormatting.findLastIndex((entry) => entry.name === name);
    if (index >= 0 && (canClose || !activeFormatting[index].open)) activeFormatting.splice(index, 1);
  };
  const closeColumns = (name) => {
    const current = contexts.at(-1);
    if (current?.name === 'colgroup' && !current.namespace &&
        name !== 'col' && name !== 'template' && name !== 'html') pop();
  };
  const tableMode = () => {
    const part = contexts[contexts.at(-1)?.tablePart];
    return part?.templateMode ?? part?.name;
  };
  const inTable = () => {
    const mode = tableMode();
    return mode === 'table' || mode === 'tr' || TABLE_GROUP.has(mode);
  };
  const prepareTableStart = (name) => {
    closeColumns(name);
    const root = contexts.at(-1)?.tableRoot ?? -1;
    const template = contexts[root];
    if (template?.templateMode === 'template' && !TEMPLATE_HEAD.has(name)) {
      // A template can supply the table context without inserting that table, row group or row.
      if (TABLE_CELL.has(name)) template.templateMode = 'tr';
      else if (name === 'tr') template.templateMode = 'tbody';
      else if (name === 'col') template.templateMode = 'colgroup';
      else template.templateMode = TABLE_PART.has(name) ? 'table' : 'body';
    }
    const mode = template?.templateMode;
    if (mode === 'colgroup') return name === 'col' || name === 'html' || name === 'template';
    if (TABLE_PART.has(name)) {
      if (root < 0 || mode === 'body' || mode === 'template') return false;
      if (name === 'col' && contexts.at(-1)?.name === 'colgroup') return true;
      if (mode === 'tr') {
        const cell = TABLE_CELL.has(name);
        if (cell || TABLE_CELL.has(tableMode())) popThrough(root + 1);
        return cell;
      }
      const group = Math.max(openNames.get('tbody') ?? -1, openNames.get('thead') ?? -1, openNames.get('tfoot') ?? -1);
      const row = openNames.get('tr') ?? -1;
      if (TABLE_CELL.has(name) || name === 'tr') {
        // Clearing back to the active table, row group or row also closes any open cell.
        if (name !== 'tr' && row > root) popThrough(row + 1);
        else {
          popThrough(Math.max(group, root) + 1);
          if (group < root && mode !== 'tbody') push('tbody');
          if (name !== 'tr') push('tr');
        }
      } else {
        if (mode === 'tbody') {
          if (row > root) popThrough(row);
          return false;
        }
        popThrough(root + 1);
        if (name === 'col') push('colgroup');
      }
    } else if (name === 'table' && inTable()) {
      if (mode) return false;
      popThrough(root);
    }
    return true;
  };
  let inCode = 0, end = 0, out = '';
  for (let hit; (hit = parts.exec(source)); ) {
    const [part, closing, tag, text] = hit;
    out += source.slice(end, hit.index);
    end = parts.lastIndex;
    if (text && contexts.at(-1)?.name === 'colgroup' && /[^\t\n\f\r ]/.test(text)) closeColumns('');
    if (tag) {
      const name = tag.toLowerCase();
      const attributes = !closing && (name === 'annotation-xml' || name === 'font' || name === 'input') ? new Map() : null;
      const { end: afterTag, selfClosing } = tagEnd(source, end, attributes);
      end = afterTag;
      let parent = contexts.at(-1);
      const breakout = closing ? name === 'br' || name === 'p' : FOREIGN_BREAKOUT.has(name) ||
        (name === 'font' && (attributes.has('color') || attributes.has('face') || attributes.has('size')));
      if (breakout) {
        while (parent?.namespace && !parent.integration) {
          pop();
          parent = contexts.at(-1);
        }
      }
      if (name === 'code' || name === 'pre') inCode = Math.max(0, inCode + (closing ? -1 : 1));
      if (closing) {
        const index = openNames.get(name);
        const foreignIndex = foreignNames.get(name);
        if (parent?.namespace && foreignIndex >= parent.boundary) {
          popThrough(foreignIndex);
        } else if (parent) {
          if (name !== 'colgroup') closeColumns(name);
          parent = contexts.at(-1);
          if (name === 'p') closeParagraph();
          else if (name === 'template' && index !== undefined) popThrough(index);
          else if (name === 'table' || TABLE_PART.has(name)) {
            if (index >= parent?.tableRoot) popThrough(index);
          } else if (name === 'form' && !templates) {
            const wasOpen = formOpen;
            formOpen = false;
            if (wasOpen && index >= parent?.scope) {
              generateImpliedEnds();
              // Remove the form itself from the stack and keep its still-open descendants.
              const descendants = contexts.slice(index + 1);
              popThrough(index);
              for (const { name, namespace, integration, formatting } of descendants) push(name, namespace, integration, formatting);
            }
          } else {
            const target = HEADING.test(name) ? parent?.heading : index;
            const scope = name === 'li' ? parent?.listScope : SCOPED_END.has(name) || name === 'form' || HEADING.test(name)
              ? parent?.scope - 1 : parent?.special;
            const canClose = target >= 0 && target >= scope;
            if (FORMATTING.has(name)) forgetFormatting(name, canClose);
            if (canClose) popThrough(target);
          }
        }
      } else {
        const htmlChild = parent?.integration === 'html' ||
          (parent?.integration === 'math' && name !== 'mglyph' && name !== 'malignmark') ||
          (parent?.namespace === 'math' && parent.name === 'annotation-xml' && name === 'svg');
        const namespace = (!htmlChild && parent?.namespace) || (name === 'svg' || name === 'math' ? name : null);
        if (!namespace || htmlChild || !parent?.namespace) {
          let insert = prepareTableStart(name);
          parent = contexts.at(-1);
          if (!namespace && name === 'form') {
            // The in-table rule inserts and immediately pops the form, keeping its pointer.
            insert = (templates || !formOpen) && !inTable();
            if (!templates) formOpen = true;
          }
          if (insert && !namespace) {
            if (name === 'li' || name === 'dd' || name === 'dt') {
              const item = name === 'li' ? openNames.get('li') : Math.max(openNames.get('dd') ?? -1, openNames.get('dt') ?? -1);
              if (item >= parent?.listBoundary) popThrough(item);
            }
            if (CLOSES_P.has(name)) closeParagraph();
            parent = contexts.at(-1);
            const select = openNames.get('select');
            const inSelect = select >= parent?.scope;
            const hiddenInTable = name === 'input' && inTable() && decodeKeyword(attributes.get('type')).toLowerCase() === 'hidden';
            if (name === 'option' || name === 'optgroup') {
              if (inSelect) generateImpliedEnds(name === 'option' ? 'optgroup' : undefined);
              else if (parent?.name === 'option' && !parent.namespace) pop();
            } else if (name === 'hr' && inSelect) {
              generateImpliedEnds();
            } else if (inSelect && (name === 'select' || (name === 'input' && !hiddenInTable))) {
              popThrough(select);
              insert = name !== 'select';
            } else if (name === 'button' && openNames.get(name) >= parent?.scope) {
              popThrough(openNames.get(name));
            } else if (name === 'a' || name === 'nobr') {
              // If there is no intervening special element, adoption pops the old formatting element.
              const previous = openNames.get(name);
              const canClose = previous > parent?.special;
              forgetFormatting(name, canClose);
              if (canClose) popThrough(previous);
            } else if (HEADING.test(name) && parent && !parent.namespace && HEADING.test(parent.name)) {
              pop();
            } else if ((name === 'rb' || name === 'rt' || name === 'rp' || name === 'rtc') && openNames.get('ruby') >= parent?.scope) {
              generateImpliedEnds(name === 'rt' || name === 'rp' ? 'rtc' : undefined);
            }
            if (insert && (name === 'select' || (name === 'input' && !hiddenInTable))) {
              reconstructFormatting();
            }
          }
          if (!insert) {
            parts.lastIndex = end;
            out += source.slice(hit.index, end);
            continue;
          }
        }
        if (!namespace && name === 'script') end = scriptEnd(source, end);
        else if (!namespace && RAW_TEXT.has(name)) end = rawTextEnd(source, end, name);
        else if (namespace ? !selfClosing : !HTML_NO_CHILDREN.has(name)) {
          const htmlIntegration = (namespace === 'svg' && SVG_HTML.has(name)) ||
            (namespace === 'math' && name === 'annotation-xml' &&
              /^(?:text\/html|application\/xhtml\+xml)$/i.test(decodeKeyword(attributes.get('encoding'))));
          const integration = htmlIntegration ? 'html' : namespace === 'math' && MATH_TEXT.has(name) ? 'math' : null;
          const formatting = !namespace && FORMATTING.has(name) ? { name } : null;
          if (formatting) activeFormatting.push(formatting);
          push(name, namespace, integration, formatting);
        }
      }
      parts.lastIndex = end;
      out += source.slice(hit.index, end);
    } else if (!text) {
      if (part === '<!--') {
        end = commentEnd(source, end);
      } else {
        // Integration points are foreign elements themselves, even when their child tags are HTML.
        const cdata = part === '<!' && contexts.at(-1)?.namespace && source.startsWith('[CDATA[', end);
        const close = cdata ? ']]>' : '>';
        const at = source.indexOf(close, cdata ? end + 7 : end);
        end = at < 0 ? source.length : at + close.length;
      }
      parts.lastIndex = end;
      out += source.slice(hit.index, end);
    } else if (inCode || contexts.at(-1)?.verbatim || !text.includes('{')) {
      out += text;
    } else {
      out += fillUntil(text, ctx?.now).replace(TOKEN, (t, lit, name) => {
        if (lit) return `{${lit}}`;
        const v = tidy(ctx?.[name]);
        if (!v) return t;
        return name === 'year' ? `<span data-token="year">${esc(v)}</span>` : esc(v);
      });
    }
  }
  return out + source.slice(end);
}

// The published page's and the file's: a year older than the visitor's clock is brought up to date.
export const TOKEN_SCRIPT = `for (const s of document.querySelectorAll('[data-token="year"]')) { const y = new Date().getFullYear(); if (y > Number(s.textContent)) s.textContent = String(y); }
${UNTIL_SCRIPT}`;
