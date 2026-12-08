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
const HTML_NO_CHILDREN = new Set('area base br col embed hr img image input keygen link meta param source track wbr body head html'.split(' '));
const FOREIGN_BREAKOUT = new Set('b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i img li listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var'.split(' '));
const CLOSES_P = new Set('address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li listing main menu nav ol p plaintext pre search section summary table ul xmp'.split(' '));
const HTML_SCOPE = new Set('applet caption html marquee object table td template th'.split(' '));
// Of the HTML special elements, only open elements other than address, div and p can stop a list item close.
const LIST_BOUNDARY = new Set('applet article aside blockquote button caption center colgroup dd details dir dl dt fieldset figcaption figure footer form frameset h1 h2 h3 h4 h5 h6 header hgroup li listing main marquee menu nav noscript object ol pre search section select summary table tbody td template tfoot th thead tr ul'.split(' '));
const IMPLIED_END = new Set('dd dt li optgroup option p rb rp rt rtc'.split(' '));
const HEADING = /^h[1-6]$/;

// The only named references in the two ASCII encoding labels are the slash and plus.
const htmlEncoding = (value = '') => /^(?:text\/html|application\/xhtml\+xml)$/i.test(value.replace(
  /&(?:sol;|plus;|#(?:[xX]([0-9a-fA-F]+)|([0-9]+));?)/g, (ref, hex, decimal) => {
    if (ref === '&sol;') return '/';
    if (ref === '&plus;') return '+';
    const code = hex ? parseInt(hex, 16) : Number(decimal);
    return code < 128 ? String.fromCharCode(code) : ref;
  },
));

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
  // Track open elements inside SVG and MathML to keep the tokenizer's current namespace.
  // Index closing tags by name so a stray closing tag never rescans the stack.
  const contexts = [], openNames = new Map();
  let templates = 0, formOpen = false;
  const pop = () => {
    const { name, namespace, previous } = contexts.pop();
    if (!namespace && name === 'template') templates--;
    if (previous === undefined) openNames.delete(name);
    else openNames.set(name, previous);
  };
  const popThrough = (index) => { while (contexts.length > index) pop(); };
  const closeParagraph = () => {
    const parent = contexts.at(-1), index = openNames.get('p');
    if (parent && !parent.namespace && index >= parent.buttonScope) popThrough(index);
  };
  const generateImpliedEnds = (except) => {
    for (let current; (current = contexts.at(-1)) && !current.namespace &&
      current.name !== except && IMPLIED_END.has(current.name); ) pop();
  };
  let inCode = 0, end = 0, out = '';
  for (let hit; (hit = parts.exec(source)); ) {
    const [part, closing, tag, text] = hit;
    out += source.slice(end, hit.index);
    end = parts.lastIndex;
    if (tag) {
      const name = tag.toLowerCase();
      const attributes = !closing && (name === 'annotation-xml' || name === 'font') ? new Map() : null;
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
        if (!parent && name === 'template' && templates) templates--;
        if (!parent?.namespace && name === 'form' && !templates) formOpen = false;
        if (name === 'p' && !parent?.namespace) closeParagraph();
        else if (parent && index >= parent.boundary) popThrough(index);
      } else {
        const htmlChild = parent?.integration === 'html' ||
          (parent?.integration === 'math' && name !== 'mglyph' && name !== 'malignmark') ||
          (parent?.namespace === 'math' && parent.name === 'annotation-xml' && name === 'svg');
        const namespace = (!htmlChild && parent?.namespace) || (name === 'svg' || name === 'math' ? name : null);
        if (!namespace && name === 'form' && !templates) {
          // Nested form starts are ignored before they can close a paragraph.
          if (formOpen) {
            parts.lastIndex = end;
            out += source.slice(hit.index, end);
            continue;
          }
          formOpen = true;
        }
        if (!namespace && name === 'template') templates++;
        if (!namespace && parent && !parent.namespace) {
          if (name === 'li' || name === 'dd' || name === 'dt') {
            const item = name === 'li' ? openNames.get('li') : Math.max(openNames.get('dd') ?? -1, openNames.get('dt') ?? -1);
            if (item >= parent.listBoundary) popThrough(item);
          }
          if (CLOSES_P.has(name)) closeParagraph();
          parent = contexts.at(-1);
          if (!parent.namespace) {
            const inSelect = openNames.get('select') >= parent.scope;
            if (name === 'option' || name === 'optgroup') {
              if (inSelect) generateImpliedEnds(name === 'option' ? 'optgroup' : undefined);
              else if (parent.name === 'option') pop();
            } else if (name === 'hr' && inSelect) {
              generateImpliedEnds();
            } else if (name === 'button' && openNames.get(name) >= parent.scope) {
              popThrough(openNames.get(name));
            } else if (HEADING.test(name) && HEADING.test(parent.name)) {
              pop();
            } else if ((name === 'rb' || name === 'rt' || name === 'rp' || name === 'rtc') && openNames.get('ruby') >= parent.scope) {
              generateImpliedEnds(name === 'rt' || name === 'rp' ? 'rtc' : undefined);
            }
          }
          parent = contexts.at(-1);
        }
        if (!namespace && name === 'script') end = scriptEnd(source, end);
        else if (!namespace && RAW_TEXT.has(name)) end = rawTextEnd(source, end, name);
        else if (namespace ? !selfClosing : parent && !HTML_NO_CHILDREN.has(name)) {
          const htmlIntegration = (namespace === 'svg' && SVG_HTML.has(name)) ||
            (namespace === 'math' && name === 'annotation-xml' && htmlEncoding(attributes.get('encoding')));
          const integration = htmlIntegration ? 'html' : namespace === 'math' && MATH_TEXT.has(name) ? 'math' : null;
          const boundary = parent && !!parent.namespace === !!namespace ? parent.boundary : contexts.length;
          const scope = HTML_SCOPE.has(name) ? contexts.length + 1 : Math.max(boundary, parent?.scope ?? 0);
          const buttonScope = name === 'button' ? contexts.length + 1 : Math.max(scope, parent?.buttonScope ?? 0);
          const listBoundary = LIST_BOUNDARY.has(name) ? contexts.length : Math.max(boundary, parent?.listBoundary ?? 0);
          const verbatim = parent?.verbatim || (namespace && (name === 'script' || name === 'style'));
          contexts.push({ name, namespace, integration, boundary, scope, buttonScope, listBoundary, verbatim, previous: openNames.get(name) });
          openNames.set(name, contexts.length - 1);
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
