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
const TABLE_GROUPS = ['tbody', 'tfoot', 'thead'];
const TABLE_CELLS = ['td', 'th'];
const TABLE_INTERIOR = new Set(['caption', 'col', 'colgroup', 'tr', ...TABLE_GROUPS, ...TABLE_CELLS]);
const TABLE_MODES = new Map([
  ['table', 'table'], ['caption', 'caption'], ['colgroup', 'columns'], ['tr', 'row'],
  ...TABLE_GROUPS.map((name) => [name, 'row-group']),
  ...TABLE_CELLS.map((name) => [name, 'cell']),
]);
const TEMPLATE_HEAD_START = new Set('base basefont bgsound link meta noframes script style template title'.split(' '));
const HTML_FORMATTING_END = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const FORMATTING_MARKERS = new Set(['applet', 'marquee', 'object', 'caption', 'template', ...TABLE_CELLS]);
const IGNORE_START = new Set(['html', 'head', 'body', 'frame', 'frameset']);
const IMPLIED_END = new Set('dd dt li optgroup option p rb rp rt rtc'.split(' '));
const RUBY_PARTS = new Set(['rb', 'rp', 'rt', 'rtc']);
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

function decodeAscii(value) {
  return value.replace(/&#(?:[xX]([\da-fA-F]+)|(\d+));?|&(sol|plus|Tab|NewLine);/g, (ref, hex, dec, named) => {
    if (named) return { sol: '/', plus: '+', Tab: '\t', NewLine: '\n' }[named];
    const code = hex ? parseInt(hex, 16) : Number(dec);
    return code > 0 && code < 128 ? String.fromCharCode(code) : ref;
  });
}

function integrationPoint(namespace, name, attrs) {
  if (namespace === 'svg' && SVG_HTML.has(name)) return 'html';
  if (namespace !== 'math') return null;
  if (MATH_TEXT.has(name)) return 'math-text';
  if (name !== 'annotation-xml') return null;
  // Only character references that can contribute to these ASCII MIME types matter here.
  const type = lower(decodeAscii(attrs.get('encoding')?.value ?? ''));
  return type === 'text/html' || type === 'application/xhtml+xml' ? 'html' : null;
}

export function fitFrames(value) {
  const html = String(value ?? ''), parts = [];
  // Track HTML children of integration points too, so their end tags stay in their own scope.
  const open = [], lastHtml = new Map(), lastForeign = new Map();
  let mode = 'body', form = null;
  const popTo = (length) => {
    while (open.length > length) {
      const { name, namespace, previous } = open.pop();
      const names = namespace ? lastForeign : lastHtml;
      if (previous === undefined) names.delete(name);
      else names.set(name, previous);
    }
  };
  const push = (element) => {
    // Index names and scope boundaries so end tags never rescan a deep stack.
    const { name, namespace, point } = element;
    const parent = open.at(-1), depth = open.length;
    const special = namespace
      ? point !== null || (namespace === 'math' && name === 'annotation-xml')
      : HTML_SPECIAL.has(name);
    const scopeBoundary = namespace ? special : HTML_SCOPE.has(name);
    const names = namespace ? lastForeign : lastHtml;
    element.scopeStart = parent && Boolean(parent.namespace) === Boolean(namespace) ? parent.scopeStart : depth;
    element.specialDepth = special ? depth : parent?.specialDepth ?? -1;
    element.scopeDepth = scopeBoundary ? depth : parent?.scopeDepth ?? -1;
    element.buttonScopeDepth = scopeBoundary || (!namespace && name === 'button') ? depth : parent?.buttonScopeDepth ?? -1;
    element.listScopeDepth = scopeBoundary || (!namespace && (name === 'ol' || name === 'ul')) ? depth : parent?.listScopeDepth ?? -1;
    element.tableScopeDepth = !namespace && HTML_TABLE_SCOPE.has(name) ? depth : parent?.tableScopeDepth ?? -1;
    element.tableContext = !namespace && (TABLE_MODES.has(name) || name === 'template') ? depth : parent?.tableContext;
    element.formattingMarker = !namespace && FORMATTING_MARKERS.has(name) ? depth : parent?.formattingMarker ?? -1;
    element.listItemBoundary = special && (namespace || (name !== 'address' && name !== 'div' && name !== 'p'))
      ? depth : parent?.listItemBoundary ?? -1;
    element.previous = names.get(name);
    open.push(element);
    names.set(name, depth);
  };
  const removeAt = (depth) => {
    const above = open.slice(depth + 1);
    popTo(depth);
    for (const element of above) push(element);
  };
  const pushHtml = (name) => push({ name, namespace: null, point: null });
  const resetMode = () => {
    const context = open[open.at(-1)?.tableContext];
    mode = context?.name === 'template' ? context.mode : TABLE_MODES.get(context?.name) ?? 'body';
  };
  const inScope = (name, boundary = open.at(-1)?.scopeDepth ?? -1) => {
    const depth = lastHtml.get(name);
    return depth !== undefined && depth >= boundary;
  };
  const closeParagraph = () => {
    const paragraph = lastHtml.get('p');
    if (paragraph !== undefined && paragraph > open.at(-1).buttonScopeDepth) popTo(paragraph);
  };
  const implyEnds = (except) => {
    while (open.length) {
      const { name, namespace } = open.at(-1);
      if (namespace || name === except || !IMPLIED_END.has(name)) break;
      popTo(open.length - 1);
    }
  };
  const closeFormatting = (depth) => {
    const blocks = [];
    let special = open.at(-1).specialDepth;
    // The adoption agency rule can move the formatting element past a special block
    // up to eight times. A final iteration with no block pops the remaining suffix.
    while (special > depth && blocks.length < 8) {
      blocks.push(special);
      special = open[special - 1].specialDepth;
    }
    if (blocks.length === 8) return;
    const keep = [];
    let from = depth + 1;
    for (const block of blocks.reverse()) {
      for (let i = Math.max(from, block - 3); i < block; i++) {
        if (!open[i].namespace && HTML_FORMATTING_END.has(open[i].name)) keep.push(open[i]);
      }
      keep.push(open[block]);
      from = block + 1;
    }
    popTo(depth);
    for (const element of keep) push(element);
  };
  const closeAt = (name, nextMode) => {
    popTo(lastHtml.get(name));
    mode = nextMode;
  };
  const tableTag = (name, closing, attrs, template) => {
    const interior = TABLE_INTERIOR.has(name), cell = TABLE_CELLS.includes(name), group = TABLE_GROUPS.includes(name);
    // An implicit close reprocesses the token one level out in the table.
    while (mode !== 'body') {
      const boundary = open.at(-1)?.tableScopeDepth ?? -1;
      if (mode === 'template') {
        if (closing || TEMPLATE_HEAD_START.has(name)) return closing;
        mode = !interior ? 'body' : name === 'col' ? 'columns' : cell ? 'row' : name === 'tr' ? 'row-group' : 'table';
        template.mode = mode;
        continue;
      }
      if (mode === 'columns') {
        if (name === 'col' || (!closing && name === 'html') || open.at(-1).name !== 'colgroup') return true;
        closeAt('colgroup', 'table');
        if (closing && name === 'colgroup') return true;
        continue;
      }
      if (mode === 'cell' || mode === 'caption') {
        const inCell = mode === 'cell', current = open[open.at(-1).tableContext].name;
        if (closing) {
          if (name !== 'table' && !interior) return false;
          if (!inCell && name !== current && name !== 'table') return true;
          if (inCell && name !== current && ((!group && name !== 'table' && name !== 'tr') || !inScope(name, boundary))) return true;
        } else if (!interior) {
          return false;
        }
        closeAt(current, inCell ? 'row' : 'table');
        if (closing && name === current) return true;
        continue;
      }
      if (mode === 'row') {
        if (!closing && cell) {
          popTo(Math.max(boundary, lastHtml.get('tr') ?? -1) + 1);
          pushHtml(name);
          mode = 'cell';
          return true;
        }
        if ((!closing && interior) || (closing && (name === 'tr' || name === 'table' || group))) {
          if (!inScope('tr', boundary) || (closing && group && !inScope(name, boundary))) return true;
          closeAt('tr', 'row-group');
          if (closing && name === 'tr') return true;
          continue;
        }
      }
      if (mode === 'row-group') {
        const current = TABLE_GROUPS.find((tag) => inScope(tag, boundary));
        if (!closing && (name === 'tr' || cell)) {
          popTo((current ? lastHtml.get(current) : boundary) + 1);
          pushHtml('tr');
          mode = 'row';
          if (name === 'tr') return true;
          continue;
        }
        if ((!closing && interior) || (closing && (name === 'table' || group))) {
          if (!current || (closing && group && name !== current)) return true;
          closeAt(current, 'table');
          if (closing && group) return true;
          continue;
        }
      }
      // In table, also used as the fallback in a row or row group.
      if (name === 'table') {
        if (!inScope('table', boundary)) return true;
        popTo(lastHtml.get('table'));
        resetMode();
        if (closing) return true;
        continue;
      }
      if (interior) {
        if (closing) return true;
        popTo(boundary + 1);
        if (name === 'tr' || cell) {
          pushHtml('tbody');
          mode = 'row-group';
          continue;
        }
        pushHtml(name === 'col' ? 'colgroup' : name);
        mode = name === 'col' ? 'columns' : TABLE_MODES.get(name);
        return true;
      }
      if (!closing && name === 'form') {
        // The table form is immediately removed from the stack, but keeps the pointer.
        if (!template && !form) form = { name };
        return true;
      }
      return !closing && name === 'input' && lower(decodeAscii(attrs.get('type')?.value ?? '')) === 'hidden';
    }
    return false;
  };
  let copied = 0;
  TAG.lastIndex = 0;
  for (let dataStart = 0, tag; (tag = TAG.exec(html)); dataStart = TAG.lastIndex) {
    const from = TAG.lastIndex;
    let parent = open.at(-1);
    if (mode === 'columns' && parent?.name === 'colgroup' && tag.index > dataStart &&
      /[^\t\n\f\r ]/.test(decodeAscii(html.slice(dataStart, tag.index).replaceAll('</>', '')))) {
      closeAt('colgroup', 'table');
      parent = open.at(-1);
    }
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
    const attrs = !closing && (name === 'iframe' || name === 'annotation-xml' || name === 'font' || name === 'input') ? new Map() : null;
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
    if (parent?.namespace && !breakout) {
      if (closing) {
        const match = lastForeign.get(name);
        if (match !== undefined && match >= parent.scopeStart) {
          // Foreign end tags can match through SVG and MathML up to the nearest HTML element.
          popTo(match);
          continue;
        }
      } else if (!htmlStart) {
        if (!bounds.selfClosing) {
          const namespace = parent.namespace;
          push({ name, namespace, point: integrationPoint(namespace, name, attrs) });
        }
        continue;
      }
    }

    const templateDepth = lastHtml.get('template'), template = open[templateDepth];
    if (name === 'template') {
      if (!closing) {
        pushHtml(name);
        mode = open.at(-1).mode = 'template';
      } else if (template) {
        popTo(templateDepth);
        resetMode();
      }
      continue;
    }
    if (mode !== 'body' && tableTag(name, closing, attrs, template)) continue;
    parent = open.at(-1);

    if (closing) {
      if (name === 'p') {
        closeParagraph();
        continue;
      }
      const match = HEADINGS.has(name)
        ? Math.max(...Array.from(HEADINGS, (heading) => lastHtml.get(heading) ?? -1))
        : lastHtml.get(name) ?? -1;
      if (name === 'form' && !template) {
        const target = form;
        form = null;
        if (!target || open[match] !== target || match < parent.scopeDepth) continue;
        implyEnds();
        removeAt(match);
        continue;
      }
      if (match < 0) continue;
      if (HTML_FORMATTING_END.has(name)) {
        if (match >= parent.scopeDepth) closeFormatting(match);
        continue;
      }
      let boundary = parent.specialDepth;
      if (name === 'li') boundary = parent.listScopeDepth;
      else if (HTML_IN_SCOPE_END.has(name) || HEADINGS.has(name) || name === 'form') boundary = parent.scopeDepth;
      if (match >= boundary) popTo(match);
      continue;
    }

    if (IGNORE_START.has(name) || TABLE_INTERIOR.has(name)) continue;
    if (name === 'svg' || name === 'math') {
      if (!bounds.selfClosing) push({ name, namespace: name, point: null });
      continue;
    }
    const newForm = name === 'form' && !template;
    if (newForm && form) continue;
    if (P_CLOSERS.has(name)) {
      if (name === 'li' || name === 'dd' || name === 'dt') {
        const item = name === 'li' ? lastHtml.get('li') ?? -1 : Math.max(lastHtml.get('dd') ?? -1, lastHtml.get('dt') ?? -1);
        if (item >= 0 && item >= parent.listItemBoundary) popTo(item);
      }
      closeParagraph();
      parent = open.at(-1);
      if (name === 'plaintext') break;
      if (HEADINGS.has(name) && parent && !parent.namespace && HEADINGS.has(parent.name)) {
        popTo(open.length - 1);
      }
    }
    // Select children use the normal body rules, including raw text and form ends.
    if (inScope('select')) {
      if (name === 'select' || name === 'input' || name === 'textarea') {
        popTo(lastHtml.get('select'));
        if (name === 'select') continue;
      } else if (name === 'option' || name === 'optgroup' || name === 'hr') {
        implyEnds(name === 'option' ? 'optgroup' : undefined);
      }
    } else if ((name === 'option' || name === 'optgroup') && parent?.name === 'option' && !parent.namespace) {
      popTo(open.length - 1);
    }
    if (name === 'button' && inScope('button')) popTo(lastHtml.get('button'));
    if (name === 'a') {
      const anchor = lastHtml.get('a'), current = open.at(-1);
      if (anchor !== undefined && anchor > current.formattingMarker) {
        if (anchor >= current.scopeDepth) closeFormatting(anchor);
        else removeAt(anchor);
      }
    }
    if (name === 'nobr' && inScope('nobr')) closeFormatting(lastHtml.get('nobr'));
    if (RUBY_PARTS.has(name) && inScope('ruby')) implyEnds(name === 'rp' || name === 'rt' ? 'rtc' : undefined);

    if (name === 'iframe') {
      const fitted = fittedAttrs(html, from, bounds, attrs);
      if (fitted !== null) {
        parts.push(html.slice(copied, from), fitted);
        copied = bounds.end;
      }
    }
    if (RAW_TEXT.has(name)) {
      // Find one matching close prefix, then scan for its end once, including when the rest is unfinished.
      const closeFrom = rawTextClose(html, name, TAG.lastIndex);
      if (closeFrom === -1) break;
      const close = scanTag(html, closeFrom);
      if (!close) break;
      TAG.lastIndex = close.end + 1;
    } else if (!HTML_VOID.has(name)) {
      pushHtml(name);
      if (newForm) form = open.at(-1);
      if (name === 'table') mode = 'table';
    }
  }
  return parts.length ? parts.join('') + html.slice(copied) : html;
}
