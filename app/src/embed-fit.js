import { HTML_NAMED_REFERENCES } from './html-named-references.js';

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
const HTML_FORMATTING = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const FORMATTING_MARKERS = new Set(['applet', 'marquee', 'object', 'caption', 'template', ...TABLE_CELLS]);
const IGNORE_START = new Set(['html', 'head', 'body', 'frame', 'frameset']);
const IMPLIED_END = new Set('dd dt li optgroup option p rb rp rt rtc'.split(' '));
const RUBY_PARTS = new Set(['rb', 'rp', 'rt', 'rtc']);
const NO_FORMATTING_RECONSTRUCTION = new Set(['param', 'source', 'track', ...TEMPLATE_HEAD_START, ...RUBY_PARTS]);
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
      const name = lower(html.slice(nameStart, nameEnd)).replaceAll('\0', '\ufffd');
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

const ATTRIBUTE_REF = /&#(?:[xX]([\da-fA-F]+)|(\d+));?|&([A-Za-z][\dA-Za-z]*;?)/g;
const C1_REPLACEMENTS = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

function formattingKey(attrs) {
  if (!attrs.size) return '';
  // Compare parsed attributes irrespective of source order, quoting, or character references.
  const values = [...attrs.keys()].sort().map((key) => {
    const value = attrs.get(key).value.replace(/\r\n?/g, '\n').replaceAll('\0', '\ufffd');
    const decoded = value.replace(ATTRIBUTE_REF, (ref, hex, dec, named, at) => {
      if (named) {
        if (!named.endsWith(';') && value[at + ref.length] === '=') return ref;
        return Object.hasOwn(HTML_NAMED_REFERENCES, named) ? HTML_NAMED_REFERENCES[named] : ref;
      }
      const code = hex ? parseInt(hex, 16) : Number(dec);
      if (!code || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return '\ufffd';
      if (code >= 0x80 && code <= 0x9f) return C1_REPLACEMENTS[code - 0x80];
      return String.fromCodePoint(code);
    });
    return [key, decoded];
  });
  return JSON.stringify(values);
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
  const lastHtml = new Map(), lastForeign = new Map();
  // Formatting markers belong to the active list independently of the open stack.
  const formattingList = (outer) => ({ outer, names: new Map(), matches: new Map(), openNames: new Map() });
  let formatting = formattingList(), revision = 0;
  let top = null, mode = 'body', form = null;
  const linkName = (names, slot, next) => {
    const previous = next ? next.previous : names.get(slot.name);
    slot.previous = previous;
    slot.next = next;
    if (previous) previous.next = slot;
    if (next) next.previous = slot;
    else names.set(slot.name, slot);
  };
  const unlinkName = (names, { name, previous, next }) => {
    if (previous) previous.next = next;
    if (next) next.previous = previous;
    else if (previous) names.set(name, previous);
    else names.delete(name);
  };
  const linkOpen = (slot, record, next) => {
    slot.active = { name: slot.name, slot, record };
    linkName(record.entry.list.openNames, slot.active, next);
  };
  const unlinkOpen = (slot) => {
    if (!slot.active) return;
    unlinkName(slot.active.record.entry.list.openNames, slot.active);
    slot.active = null;
  };
  const unlink = (element) => {
    const { namespace, below, above, slice } = element;
    if (below) below.above = above;
    if (above) above.below = below;
    else top = below;
    if (slice) {
      for (const slot of slice.slots) {
        unlinkOpen(slot);
        unlinkName(lastHtml, slot);
      }
    } else {
      unlinkOpen(element);
      unlinkName(namespace ? lastForeign : lastHtml, element);
    }
    element.below = element.above = element.previous = element.next = null;
    element.open = false;
  };
  const popAbove = (stop) => {
    while (top !== stop) unlink(top);
  };
  const insert = (element, parent, depth, successors, activeSuccessors, above = parent?.above ?? null) => {
    const { name, namespace, point, slice } = element;
    const special = namespace
      ? point !== null || (namespace === 'math' && name === 'annotation-xml')
      : HTML_SPECIAL.has(name);
    const scopeBoundary = namespace ? special : HTML_SCOPE.has(name);
    const names = namespace ? lastForeign : lastHtml;
    // Scope indexes stay valid when adoption moves formatting across a block.
    element.depth = depth;
    element.special = special;
    element.htmlDepth = namespace ? parent?.htmlDepth ?? -1 : depth;
    element.specialDepth = special ? depth : parent?.specialDepth ?? -1;
    element.scopeDepth = scopeBoundary ? depth : parent?.scopeDepth ?? -1;
    element.buttonScopeDepth = scopeBoundary || (!namespace && name === 'button') ? depth : parent?.buttonScopeDepth ?? -1;
    element.listScopeDepth = scopeBoundary || (!namespace && (name === 'ol' || name === 'ul')) ? depth : parent?.listScopeDepth ?? -1;
    element.tableScope = !namespace && HTML_TABLE_SCOPE.has(name) ? element : parent?.tableScope;
    element.tableContext = !namespace && (TABLE_MODES.has(name) || name === 'template') ? element : parent?.tableContext;
    element.listItemBoundary = special && (namespace || (name !== 'address' && name !== 'div' && name !== 'p'))
      ? depth : parent?.listItemBoundary ?? -1;
    element.below = parent;
    element.above = above;
    if (element.above) element.above.below = element;
    else top = element;
    if (parent) parent.above = element;
    if (slice) {
      for (const slot of slice.slots) {
        slot.depth = depth;
        linkName(lastHtml, slot);
        if (slot.cursor) linkOpen(slot, slot.cursor);
      }
    } else {
      linkName(names, element, successors?.get(name));
      if (element.formattingEntry) linkOpen(element, element.formattingEntry.record, activeSuccessors?.get(name));
    }
    element.open = true;
  };
  const push = (element) => insert(element, top, (top?.depth ?? -1) + 1);
  const removeAt = (element) => {
    const above = [];
    while (top !== element) {
      above.push(top);
      unlink(top);
    }
    unlink(element);
    while (above.length) push(above.pop());
  };
  const setPredecessor = (record, previous) => {
    // Open slices keep reading the links from the revision that reconstructed them.
    record.link = { previous, previousName: record.previousName, revision: ++revision, older: record.link };
  };
  const linkFormatting = (entry, previous) => {
    const list = entry.list;
    entry.next = previous?.next;
    // Keep order positions for closed snapshots, even after a live entry moves or is removed.
    const after = entry.next ? previous.record : list.lastRecord;
    const next = after?.nextRecord;
    let rank = next ? (after.rank + next.rank) / 2 : (after?.rank ?? 0) + 1;
    if (rank === after?.rank || rank === next?.rank) {
      let index = 0;
      for (let record = list.firstRecord; record; record = record.nextRecord) record.rank = ++index;
      rank = (after.rank + next.rank) / 2;
    }
    const record = { entry, rank, nextRecord: next, previousName: entry.previousName?.record };
    if (after) after.nextRecord = record;
    else list.firstRecord = record;
    if (!next) list.lastRecord = record;
    entry.record = record;
    entry.previous = previous;
    setPredecessor(record, previous?.record);
    if (entry.next) {
      entry.next.previous = entry;
      setPredecessor(entry.next.record, record);
    } else list.last = entry;
    if (previous) previous.next = entry;
  };
  const unlinkFormatting = (entry) => {
    const { previous, next, list } = entry;
    entry.record.retiredAt = ++revision;
    if (previous) previous.next = next;
    if (next) {
      next.previous = previous;
      setPredecessor(next.record, previous?.record);
    } else list.last = previous;
  };
  const removeFormatting = (entry) => {
    unlinkFormatting(entry);
    const { element, list, key, previousName, nextName } = entry;
    if (previousName) previousName.nextName = nextName;
    if (nextName) {
      nextName.previousName = previousName;
      nextName.record.previousName = previousName?.record;
      setPredecessor(nextName.record, nextName.previous?.record);
    } else if (previousName) list.names.set(element.name, previousName);
    else list.names.delete(element.name);
    const byKey = list.matches.get(element.name);
    const matches = byKey.get(key);
    matches.splice(matches.indexOf(entry), 1);
    if (!matches.length) byKey.delete(key);
    if (element.open) unlinkOpen(element);
    element.formattingEntry = null;
    entry.record = null;
  };
  const pushHtml = (name, attrs) => {
    const element = { name, namespace: null, point: null };
    if (FORMATTING_MARKERS.has(name)) formatting = formattingList(formatting);
    if (HTML_FORMATTING.has(name)) {
      const list = formatting, key = formattingKey(attrs);
      // Keep repeated additions and deletions of one tag out of other tags' attribute maps.
      let byKey = list.matches.get(name);
      if (!byKey) {
        byKey = new Map();
        list.matches.set(name, byKey);
      }
      const matches = byKey.get(key) ?? [];
      // Noah's Ark: keep at most three matching entries since the last marker.
      if (matches.length === 3) removeFormatting(matches[0]);
      const entry = { element, list, key, previousName: list.names.get(name) };
      linkFormatting(entry, list.last);
      if (entry.previousName) entry.previousName.nextName = entry;
      list.names.set(name, entry);
      matches.push(entry);
      byKey.set(key, matches);
      element.formattingEntry = entry;
    }
    push(element);
  };
  const clearFormatting = () => {
    formatting.cleared = true;
    formatting = formatting.outer ?? formattingList();
  };
  const activeRecord = (record) => record.entry.record === record && !record.entry.list.cleared;
  const cloneFormatting = (entry) => {
    const old = entry.element;
    const clone = { ...old };
    old.formattingEntry = null;
    old.open = false;
    entry.element = clone;
    return clone;
  };
  const openFormatting = (name) => {
    for (let active; (active = formatting.openNames.get(name));) {
      const { slot } = active;
      if (!slot.slice) return active;
      // A Noah's Ark eviction removes the active entry while its open element stays.
      const boundary = slot.slice.before?.rank ?? 0;
      let record = active.record;
      while (record && record.rank > boundary && record.entry.record !== record) record = record.previousName;
      if (record && record.rank > boundary) {
        slot.cursor = active.record = record;
        return active;
      }
      slot.cursor = null;
      unlinkOpen(slot);
    }
  };
  const linksAt = (record, snapshot) => {
    let link = record.link;
    while (link.revision > snapshot) link = link.older;
    return link;
  };
  const trimSliceSlot = (slot, last) => {
    const { record: start, slice: { revision: snapshot } } = slot;
    let record = start, firstSkipped;
    // An existing record's same-name chain can only lose members. Reuse the skipped
    // suffix from an earlier snapshot and walk past any members it has since lost.
    while (record?.rank > last.rank) {
      const cached = record.trimmed;
      if (cached && cached.revision <= snapshot && cached.firstSkipped.rank > last.rank) {
        firstSkipped = cached.firstSkipped;
        record = cached.record;
        while (record?.retiredAt <= snapshot) record = linksAt(record, snapshot).previousName;
      } else {
        firstSkipped = record;
        record = linksAt(record, snapshot).previousName;
      }
    }
    start.trimmed = { revision: snapshot, firstSkipped, record };
    return record;
  };
  const trimSliceThrough = (slice, target) => {
    const last = linksAt(target, slice.revision).previous;
    if (last === slice.before) {
      unlink(slice.element);
      return;
    }
    // Keep the prefix virtual and update its indexes in place.
    const boundary = slice.before?.rank ?? 0;
    for (let i = slice.slots.length - 1; i >= 0; i--) {
      const slot = slice.slots[i];
      if (slot.record.rank <= last.rank) continue;
      const record = trimSliceSlot(slot, last);
      if (!record || record.rank <= boundary) {
        unlinkOpen(slot);
        unlinkName(lastHtml, slot);
        slice.slots.splice(i, 1);
      } else {
        slot.record = record;
        if (slot.active) slot.cursor = slot.active.record = record;
      }
    }
    slice.last = last;
    slice.element.name = last.entry.element.name;
  };
  const popSliceThrough = (slice, target) => {
    popAbove(slice.element);
    trimSliceThrough(slice, target);
  };
  const materialize = (slice, target) => {
    const { element, before, last, revision: snapshot, slots } = slice;
    const successors = new Map(slots.map((slot) => [slot.name, slot.next]));
    const activeSuccessors = new Map(slots.map((slot) => [slot.name, slot.active?.next]));
    const { below, above, depth } = element, records = [];
    for (let record = last; record !== before; record = linksAt(record, snapshot).previous) {
      records.push(record);
      if (record === target) break;
    }
    if (target) trimSliceThrough(slice, target);
    else unlink(element);
    let parent = element.open ? element : below, first;
    while (records.length) {
      const record = records.pop(), { entry } = record;
      const member = activeRecord(record) ? cloneFormatting(entry) : { name: entry.element.name, namespace: null, point: null };
      insert(member, parent, depth, successors, activeSuccessors, above);
      first ??= member;
      parent = member;
    }
    return target ? first : parent;
  };
  const popThrough = (element) => {
    if (element.slice) popSliceThrough(element.slice, element.record);
    else popAbove(element.below);
  };
  const reconstructFormatting = () => {
    const { last, names } = formatting;
    if (!last || openFormatting(last.element.name)?.record === last.record) return;
    let before;
    for (const name of names.keys()) {
      const record = openFormatting(name)?.record;
      if (record && (!before || record.rank > before.rank)) before = record;
    }
    // All members are ordinary HTML elements with the same scope boundaries. Index
    // only the latest member of each name until a stack operation reaches the slice.
    const slice = { before, last: last.record, revision, slots: [] };
    for (const [name, entry] of names) {
      if (entry.record.rank > (before?.rank ?? 0)) {
        slice.slots.push({ name, slice, record: entry.record, cursor: entry.record });
      }
    }
    const element = { name: last.element.name, namespace: null, point: null, slice };
    slice.element = element;
    push(element);
  };
  const resetMode = () => {
    const context = top?.tableContext;
    mode = context?.name === 'template' ? context.mode : TABLE_MODES.get(context?.name) ?? 'body';
  };
  const inScope = (name, boundary = top?.scopeDepth ?? -1) => (lastHtml.get(name)?.depth ?? -Infinity) >= boundary;
  const latestHtml = (names) => {
    let latest;
    for (const name of names) {
      const element = lastHtml.get(name);
      if (element && (!latest || element.depth > latest.depth)) latest = element;
    }
    return latest;
  };
  const closeParagraph = () => {
    const paragraph = lastHtml.get('p');
    if (paragraph && paragraph.depth > top.buttonScopeDepth) popThrough(paragraph);
  };
  const implyEnds = (except) => {
    while (top) {
      const { name, namespace } = top;
      if (namespace || name === except || !IMPLIED_END.has(name)) break;
      unlink(top);
    }
  };
  const closeFormatting = (entry) => {
    for (let iteration = 0; iteration < 8; iteration++) {
      const element = entry.element;
      if (top.specialDepth <= element.depth) {
        popThrough(element);
        removeFormatting(entry);
        return;
      }
      // The block is the first special element above the formatting element. Only
      // the three nodes nearest it can survive the inner loop as active formatting.
      let block = element.above;
      while (!block.special) block = block.above;
      let distance = 0, bookmark;
      for (let node = block.below; node !== element;) {
        if (node.slice) node = materialize(node.slice);
        const below = node.below;
        const active = node.formattingEntry?.list.cleared ? null : node.formattingEntry;
        if (++distance > 3 || !active) {
          if (active) removeFormatting(active);
          unlink(node);
        } else {
          const clone = cloneFormatting(active);
          clone.below.above = clone;
          clone.above.below = clone;
          if (clone.previous) clone.previous.next = clone;
          if (clone.next) clone.next.previous = clone;
          else lastHtml.set(clone.name, clone);
          clone.active.slot = clone;
          bookmark ??= active;
        }
        node = below;
      }
      if (bookmark) {
        // The moved entry is already the latest of its name and matching attributes.
        unlinkFormatting(entry);
        linkFormatting(entry, bookmark);
      }
      // Share the block's depth to keep the untouched suffix and its indexes intact.
      unlink(element);
      insert(cloneFormatting(entry), block, block.depth);
    }
  };
  const activeFormatting = (name) => formatting.names.get(name);
  const adoptFormatting = (name, replace = false) => {
    let poppedInactive = false;
    if (top?.name === name && !top.namespace) {
      const last = top.slice?.last;
      const active = last ? activeRecord(last) : top.formattingEntry && !top.formattingEntry.list.cleared;
      if (!active) {
        if (last) popSliceThrough(top.slice, last);
        else unlink(top);
        if (!replace) return true;
        poppedInactive = true;
      }
    }
    const entry = activeFormatting(name);
    if (!entry) return false;
    const { element } = entry;
    const open = element.open ? element : openFormatting(name)?.slot;
    if (open?.active?.record !== entry.record) {
      removeFormatting(entry);
      return true;
    }
    const close = !poppedInactive && open.depth >= top.scopeDepth;
    if (close && open.slice && top.specialDepth <= open.depth) {
      popSliceThrough(open.slice, entry.record);
      removeFormatting(entry);
    } else if (close || replace) {
      const original = open.slice ? materialize(open.slice, entry.record) : open;
      if (close) closeFormatting(entry);
      if (replace) {
        // Clean up the original anchor, even if adoption left a clone open.
        if (original.open) removeAt(original);
        if (original.formattingEntry) removeFormatting(original.formattingEntry);
      }
    }
    return true;
  };
  const closeAt = (name, nextMode) => {
    popThrough(lastHtml.get(name));
    if (FORMATTING_MARKERS.has(name)) clearFormatting();
    mode = nextMode;
  };
  const tableTag = (name, closing, attrs, template) => {
    const interior = TABLE_INTERIOR.has(name), cell = TABLE_CELLS.includes(name), group = TABLE_GROUPS.includes(name);
    // An implicit close reprocesses the token one level out in the table.
    while (mode !== 'body') {
      const scope = top?.tableScope, boundary = scope?.depth ?? -1;
      if (mode === 'template') {
        if (closing || TEMPLATE_HEAD_START.has(name)) return closing;
        mode = !interior ? 'body' : name === 'col' ? 'columns' : cell ? 'row' : name === 'tr' ? 'row-group' : 'table';
        template.mode = mode;
        continue;
      }
      if (mode === 'columns') {
        if (name === 'col' || (!closing && name === 'html') || top.name !== 'colgroup') return true;
        closeAt('colgroup', 'table');
        if (closing && name === 'colgroup') return true;
        continue;
      }
      if (mode === 'cell' || mode === 'caption') {
        const inCell = mode === 'cell', current = top.tableContext.name;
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
          const row = lastHtml.get('tr');
          popAbove(row && row.depth >= boundary ? row : scope ?? null);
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
          popAbove(current ? lastHtml.get(current) : scope ?? null);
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
        popThrough(lastHtml.get('table'));
        resetMode();
        if (closing) return true;
        continue;
      }
      if (interior) {
        if (closing) return true;
        popAbove(scope ?? null);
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
    let parent = top;
    if (tag.index > dataStart && (!parent?.namespace || parent.point)) {
      const data = html.slice(dataStart, tag.index).replaceAll('</>', '').replaceAll('\0', '');
      if (mode === 'columns' && parent?.name === 'colgroup' && /[^\t\n\f\r ]/.test(decodeAscii(data))) {
        closeAt('colgroup', 'table');
      }
      const tableText = TABLE_MODES.has(top?.name) && !top?.namespace &&
        (mode === 'table' || mode === 'row' || mode === 'row-group');
      if (data && mode !== 'columns' && (!tableText || /[^\t\n\f\r ]/.test(decodeAscii(data)))) reconstructFormatting();
      parent = top;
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
      if (cdata && parent.point && /[^\0]/.test(html.slice(from, end))) reconstructFormatting();
      TAG.lastIndex = end + (cdata ? 3 : 1);
      continue;
    }

    const closing = tag[1] === '/', name = lower(tag[2]);
    const attrs = !closing && (HTML_FORMATTING.has(name) || name === 'iframe' || name === 'annotation-xml' || name === 'input') ? new Map() : null;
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
        unlink(top);
        parent = top;
      }
    }
    if (parent?.namespace && !breakout) {
      if (closing) {
        const match = lastForeign.get(name);
        if (match && match.depth > parent.htmlDepth) {
          // Foreign end tags can match through SVG and MathML up to the nearest HTML element.
          popThrough(match);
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

    const template = lastHtml.get('template');
    if (name === 'template') {
      if (!closing) {
        pushHtml(name);
        mode = top.mode = 'template';
      } else if (template) {
        popThrough(template);
        clearFormatting();
        resetMode();
      }
      continue;
    }
    if (mode !== 'body' && tableTag(name, closing, attrs, template)) continue;
    parent = top;

    if (closing) {
      if (name === 'br') {
        reconstructFormatting();
        continue;
      }
      if (name === 'p') {
        closeParagraph();
        continue;
      }
      const match = HEADINGS.has(name) ? latestHtml(HEADINGS) : lastHtml.get(name);
      if (name === 'form' && !template) {
        const target = form;
        form = null;
        if (!target || match !== target || match.depth < parent.scopeDepth) continue;
        implyEnds();
        removeAt(match);
        continue;
      }
      if (HTML_FORMATTING.has(name) && adoptFormatting(name)) continue;
      if (!match) continue;
      let boundary = parent.specialDepth;
      if (name === 'li') boundary = parent.listScopeDepth;
      else if (HTML_IN_SCOPE_END.has(name) || HEADINGS.has(name) || name === 'form') boundary = parent.scopeDepth;
      if (match.depth >= boundary) {
        popThrough(match);
        if (FORMATTING_MARKERS.has(name)) clearFormatting();
      }
      continue;
    }

    if (IGNORE_START.has(name) || TABLE_INTERIOR.has(name)) continue;
    if (name === 'svg' || name === 'math') {
      reconstructFormatting();
      if (!bounds.selfClosing) push({ name, namespace: name, point: null });
      continue;
    }
    const newForm = name === 'form' && !template;
    if (newForm && form) continue;
    if (P_CLOSERS.has(name)) {
      if (name === 'li' || name === 'dd' || name === 'dt') {
        const item = name === 'li' ? lastHtml.get('li') : latestHtml(['dd', 'dt']);
        if (item && item.depth >= parent.listItemBoundary) popThrough(item);
      }
      closeParagraph();
      parent = top;
      if (name === 'plaintext') break;
      if (HEADINGS.has(name) && parent && !parent.namespace && HEADINGS.has(parent.name)) {
        unlink(top);
      }
    }
    // Select children use the normal body rules, including raw text and form ends.
    if (inScope('select')) {
      if (name === 'select' || name === 'input') {
        popThrough(lastHtml.get('select'));
        if (name === 'select') continue;
      } else if (name === 'option' || name === 'optgroup' || name === 'hr') {
        implyEnds(name === 'option' ? 'optgroup' : undefined);
      }
    } else if ((name === 'option' || name === 'optgroup') && parent?.name === 'option' && !parent.namespace) {
      unlink(top);
    }
    if (name === 'button' && inScope('button')) popThrough(lastHtml.get('button'));
    if (name === 'a' && activeFormatting('a')) adoptFormatting('a', true);
    if (name === 'nobr') {
      reconstructFormatting();
      if (inScope('nobr')) {
        const nobr = lastHtml.get('nobr');
        if (!adoptFormatting('nobr') && nobr.depth >= top.specialDepth) popThrough(nobr);
        reconstructFormatting();
      }
    } else if (name === 'xmp' || (!P_CLOSERS.has(name) && !RAW_TEXT.has(name) && !NO_FORMATTING_RECONSTRUCTION.has(name))) {
      reconstructFormatting();
    }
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
      pushHtml(name, attrs);
      if (newForm) form = top;
      if (name === 'table') mode = 'table';
    }
  }
  return parts.length ? parts.join('') + html.slice(copied) : html;
}
