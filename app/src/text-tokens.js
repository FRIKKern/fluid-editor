// Text tokens (ours, not read on the oracle): a Text block can hold {year}, {site} and {page}, which the published page,
// Export HTML, the page description and Export Markdown write as the current year, the header's site title and the page's
// title (its SEO Title when set). {{year}} writes a literal {year}; an unknown name such as {foo} stays as typed, and so does
// a token inside <code> or <pre>. The canvas keeps the typed token, since its edit reads the drawn text back as the block's.
// An exported page writes the year it was exported; TOKEN_SCRIPT brings it up to date when the visitor's clock is later.
// {days until DATE} and {countdown DATE} are text-until.js's.
import { fillUntil, UNTIL_SCRIPT } from './text-until.js';
import { decodeAttribute } from './html-character-references.js';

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
const HTML_SCOPE = new Set('applet caption html marquee object select table td template th'.split(' '));
const HTML_SPECIAL = new Set('address applet area article aside base basefont bgsound blockquote body br button caption center col colgroup dd details dir div dl dt embed fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hgroup hr html iframe img input keygen li link listing main marquee menu meta nav noembed noframes noscript object ol p param plaintext pre script search section select source style summary table tbody td template textarea tfoot th thead title tr track ul wbr xmp'.split(' '));
const SCOPED_END = new Set('address applet article aside blockquote button center dd details dialog dir div dl dt fieldset figcaption figure footer header hgroup listing main marquee menu nav object ol pre search section select summary ul'.split(' '));
const IMPLIED_END = new Set('dd dt li optgroup option p rb rp rt rtc'.split(' '));
const HEADING = /^h[1-6]$/;
const TABLE_GROUP = new Set(['tbody', 'tfoot', 'thead']);
const TABLE_PART = new Set(['caption', 'col', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr']);
const TABLE_CELL = new Set(['td', 'th']);
const RUBY_PART = new Set(['rb', 'rp', 'rt', 'rtc']);
const TEMPLATE_HEAD = new Set('base basefont bgsound link meta noframes script style template title'.split(' '));
const FORMATTING = new Set('a b big code em font i nobr s small strike strong tt u'.split(' '));
const FORMATTING_MARKER = new Set('applet caption marquee object td template th'.split(' '));
const WITHOUT_RECONSTRUCTION = new Set([...CLOSES_P, ...TABLE_PART, ...TEMPLATE_HEAD, ...RUBY_PART, 'body', 'frameset', 'head',
  'html', 'iframe', 'noembed', 'noscript', 'param', 'source', 'textarea', 'track'].filter((name) => name !== 'xmp'));

const formattingKey = (name, attributes) => JSON.stringify([name, [...attributes].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)]);

// One list per marker. A reconstruction can reopen its detached suffix as a single stack entry:
// the nodes in that suffix are all HTML formatting elements and introduce no scope boundaries.
class FormattingList {
  constructor(previous = null) {
    this.previous = previous;
    this.byName = new Map();
    this.byKey = new Map();
    this.frames = [];
    this.ranges = [];
    this.last = null;
    this.clock = 0;
    this.active = true;
  }

  append(name, key) {
    const matches = this.byKey.get(key);
    if (matches?.length === 3) this.remove(matches[0]);
    const sameName = this.byName.get(name);
    const entry = { name, key, list: this, previous: this.last, next: null, sameName, nextName: null, frame: null };
    this.record(entry);
    if (sameName) sameName.nextName = entry;
    if (this.last) this.last.next = entry;
    this.last = entry;
    this.byName.set(name, entry);
    if (matches) matches.push(entry);
    else this.byKey.set(key, [entry]);
    return entry;
  }

  record(entry) {
    entry.record = { entry, previous: entry.previous?.record, sameName: this.byName.get(entry.name)?.record,
      order: ++this.clock, removed: Infinity };
  }

  unlink(entry) {
    if (entry.previous) entry.previous.next = entry.next;
    if (entry.next) entry.next.previous = entry.previous;
    else this.last = entry.previous;
  }

  remove(entry) {
    if (entry.record.removed !== Infinity) return;
    entry.record.removed = ++this.clock;
    this.unlink(entry);
    if (entry.sameName) entry.sameName.nextName = entry.nextName;
    if (entry.nextName) entry.nextName.sameName = entry.sameName;
    else if (entry.sameName) this.byName.set(entry.name, entry.sameName);
    else this.byName.delete(entry.name);
    const matches = this.byKey.get(entry.key);
    matches.splice(matches.indexOf(entry), 1);
    if (!matches.length) this.byKey.delete(entry.key);
  }

  // Adoption can change the order of the list. The affected open ranges are expanded before this.
  moveAfter(entry, after) {
    this.unlink(entry);
    entry.previous = after;
    entry.next = after.next;
    if (after.next) after.next.previous = entry;
    else this.last = entry;
    after.next = entry;
    const entries = [];
    for (let item = this.last; item; item = item.previous) entries.push(item);
    this.byName.clear();
    this.byKey.clear();
    for (const item of entries.reverse()) {
      this.record(item);
      item.sameName = this.byName.get(item.name);
      if (item.sameName) item.sameName.nextName = item;
      item.nextName = null;
      this.byName.set(item.name, item);
      const matches = this.byKey.get(item.key);
      if (matches) matches.push(item);
      else this.byKey.set(item.key, [item]);
    }
  }

  openFrame(entry) {
    if (entry.frame) return entry.frame;
    if (entry.reconstructed?.open) return entry.reconstructed;
    const order = entry.record.order;
    if (!(order <= this.ranges.at(-1)?.range.last.order)) return null;
    let low = 0, high = this.ranges.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (this.ranges[mid].range.last.order < order) low = mid + 1;
      else high = mid;
    }
    const frame = this.ranges[low];
    if (frame?.range && order > frame.range.after && entry.record.removed > frame.range.version) {
      entry.reconstructed = frame;
      return frame;
    }
    return null;
  }

  detachedSuffix() {
    if (!this.last || this.openFrame(this.last)) return null;
    let after = 0;
    for (let i = this.frames.length - 1; i >= 0; i--) {
      const frame = this.frames[i];
      if (frame.range) {
        const range = frame.range;
        while (range.live?.order > range.after && range.live.removed !== Infinity) range.live = range.live.previous;
        if (range.live?.order > range.after) after = range.live.order;
      } else if (frame.formatting.record.removed === Infinity) after = frame.formatting.record.order;
      if (after) break;
    }
    const names = new Map();
    for (const [name, { record }] of this.byName) if (record.order > after) names.set(name, record);
    return { list: this, last: this.last.record, live: this.last.record, after, version: this.clock, names };
  }
}

// A quote opens a quoted value only immediately after the attribute's equals sign and optional whitespace.
const tagEnd = (source, start, attributes) => {
  if (source[start] === '>') return { end: start + 1, selfClosing: false };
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
      const name = hit[2].replace(/[A-Z\0]/g, (c) => c === '\0' ? '\ufffd' : c.toLowerCase());
      if (!attributes.has(name)) attributes.set(name, decodeAttribute(data));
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
  // Leave a slot after each frame so adoption can move a formatting frame past a block
  // without changing the indices cached by its descendants.
  const contexts = [], htmlNames = new Map(), foreignNames = new Map();
  const namedFrame = (names, name) => {
    let frame = names.get(name);
    if (frame?.open === false) {
      do { frame = frame.previous; } while (frame?.open === false);
      if (frame) names.set(name, frame);
      else names.delete(name);
    }
    return frame;
  };
  const openIndex = (name) => namedFrame(htmlNames, name)?.index;
  const nextSlot = () => contexts.length ? contexts.length + 1 : 0;
  let templates = 0, formOpen = false;
  let activeFormatting = new FormattingList();
  const clearFormatting = () => {
    activeFormatting.active = false;
    activeFormatting = activeFormatting.previous ?? new FormattingList();
  };
  const pop = () => {
    const frame = contexts.pop();
    while (contexts.length && !contexts.at(-1)) contexts.pop();
    frame.open = false;
    const { name, namespace, previous, formatting, range } = frame;
    if (!namespace && name === 'template') templates--;
    if (formatting) {
      formatting.frame = null;
      formatting.list.frames.pop();
    }
    if (range) {
      range.list.frames.pop();
      range.list.ranges.pop();
    }
    const names = namespace ? foreignNames : htmlNames;
    if (range) {
      for (const [tag, prior] of previous) {
        if (prior === undefined) names.delete(tag);
        else names.set(tag, prior);
      }
    } else {
      if (previous === undefined) names.delete(name);
      else names.set(name, previous);
    }
  };
  const popThrough = (index) => { while (contexts.length > index) pop(); };
  const popTableThrough = (index) => {
    while (contexts.length > index) {
      const current = contexts.at(-1);
      if (!current.namespace && (TABLE_CELL.has(current.name) || current.name === 'caption')) clearFormatting();
      pop();
    }
  };
  const closeParagraph = () => {
    const parent = contexts.at(-1), index = openIndex('p');
    if (parent && index >= parent.buttonScope) popThrough(index);
  };
  const generateImpliedEnds = (except) => {
    for (let current; (current = contexts.at(-1)) && !current.namespace &&
      current.name !== except && IMPLIED_END.has(current.name); ) pop();
  };
  const push = (name, namespace = null, integration = null, formatting = null, range = null, savedMode = null) => {
    const parent = contexts.at(-1), index = nextSlot();
    const boundary = namespace && parent?.namespace ? parent.boundary : index;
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
    const templateMode = !namespace && name === 'template' ? savedMode ?? 'template' : null;
    if (templateMode) templates++;
    const names = namespace ? foreignNames : htmlNames;
    const previous = range ? [...range.names.keys()].map((tag) => [tag, namedFrame(names, tag)]) : namedFrame(names, name);
    const frame = { index, name, namespace, integration, boundary, scope, buttonScope, listScope, special, listBoundary,
      heading, tableRoot, tablePart, templateMode, verbatim, formatting, range, previous, open: true };
    if (range) for (const tag of range.names.keys()) names.set(tag, frame);
    else names.set(name, frame);
    if (parent) contexts.push(null);
    contexts.push(frame);
    if (formatting) {
      formatting.frame = frame;
      formatting.list.frames.push(frame);
    }
    if (range) {
      range.list.frames.push(frame);
      range.list.ranges.push(frame);
    }
  };
  const reconstructFormatting = () => {
    const range = activeFormatting.detachedSuffix();
    if (range) push(range.last.entry.name, null, null, null, range);
  };
  const restoreFrame = ({ name, namespace, integration, formatting, range, templateMode }) => {
    push(name, namespace, integration, formatting, range, templateMode);
  };
  const expandRanges = (first) => {
    const suffix = contexts.slice(first).filter(Boolean);
    popThrough(first);
    const start = nextSlot();
    for (const frame of suffix) {
      if (!frame.range) {
        restoreFrame(frame);
        continue;
      }
      const { last, version, after } = frame.range;
      const entries = [];
      for (let record = last; record?.order > after; record = record.previous) {
        if (record.removed > version) entries.push(record.entry);
      }
      for (const entry of entries.reverse()) push(entry.name, null, null, entry);
    }
    return start;
  };
  const popFormattingThrough = (frame, record) => {
    popThrough(frame.index);
    if (!frame.range) return;
    const { range } = frame;
    let last = record.previous;
    while (last?.order > range.after && last.removed <= range.version) last = last.previous;
    if (!(last?.order > range.after)) return;
    const names = new Map();
    for (const [name, newest] of range.names) {
      let match = newest;
      while (match?.order > range.after && (match.order > last.order || match.removed <= range.version)) match = match.sameName;
      if (match?.order > range.after) names.set(name, match);
    }
    push(last.entry.name, null, null, null, { ...range, last, live: last, names });
  };
  const moveFormattingPastBlock = (frame, block) => {
    // The intervening HTML frames have no cached scope boundaries or formatting entries.
    // Name lookups discard their closed frames lazily. The subject crosses no same-name frame.
    for (let i = frame.index + 1; i < block.index; i++) {
      if (contexts[i]) contexts[i].open = false;
      contexts[i] = null;
    }
    contexts[frame.index] = null;
    const { boundary, scope, buttonScope, listScope, special, listBoundary, heading, tableRoot, tablePart, verbatim } = block;
    Object.assign(frame, { index: block.index + 1, boundary, scope, buttonScope, listScope, special, listBoundary,
      heading, tableRoot, tablePart, verbatim });
    contexts[frame.index] = frame;
    frame.formatting.adopted = true;
  };
  const closeFormatting = (name) => {
    const top = contexts.at(-1);
    const current = top?.formatting ?? top?.range?.last.entry;
    if (current?.name === name && (!current.list.active || current.record.removed !== Infinity)) {
      popFormattingThrough(top, top.range?.last);
      return;
    }
    // Adoption changes the tree, but only these stack and list changes affect token rewriting.
    let replacement, bookmark;
    for (let iteration = 0; iteration < 8; iteration++) {
      const entry = activeFormatting.byName.get(name);
      const parent = contexts.at(-1);
      if (!entry) {
        const index = openIndex(name);
        if (index >= (parent?.special ?? -1)) {
          const target = contexts[index];
          popFormattingThrough(target, target.range?.names.get(name));
        }
        return;
      }
      const frame = activeFormatting.openFrame(entry);
      if (!frame) {
        activeFormatting.remove(entry);
        return;
      }
      if (frame.index < parent.scope) return;
      if (parent.special < frame.index) {
        popFormattingThrough(frame, entry.record);
        activeFormatting.remove(entry);
        return;
      }
      if (frame.range) expandRanges(frame.index);
      const index = entry.frame.index;
      // The first special element above the subject is the furthest block.
      let block = index + 1, plain = true;
      for (; contexts[block]?.special !== block; block++) {
        const candidate = contexts[block];
        if (!candidate) continue;
        if (candidate.range) block = expandRanges(block);
        if (candidate.namespace || candidate.formatting || candidate.range) plain = false;
      }
      if (plain && !contexts[block].namespace && !contexts[block + 1]) {
        moveFormattingPastBlock(entry.frame, contexts[block]);
        continue;
      }
      const kept = [];
      for (let i = block - 1, distance = 0; i > index; i--) {
        const candidate = contexts[i];
        if (!candidate) continue;
        distance++;
        const other = candidate.formatting;
        if (other?.list !== activeFormatting || other.record.removed !== Infinity) continue;
        if (distance <= 3) kept.push(candidate);
        else activeFormatting.remove(other);
      }
      const suffix = contexts.slice(block).filter(Boolean);
      popThrough(index);
      for (let i = kept.length - 1; i >= 0; i--) restoreFrame(kept[i]);
      restoreFrame(suffix[0]);
      push(name, null, null, entry);
      entry.adopted = true;
      for (let i = 1; i < suffix.length; i++) restoreFrame(suffix[i]);
      if (kept.length) {
        replacement = entry;
        bookmark = kept[0].formatting;
      }
    }
    // Earlier iterations keep operating on the same entry. Only a surviving replacement needs its bookmark.
    if (bookmark) {
      if (activeFormatting.ranges.length) expandRanges(activeFormatting.ranges[0].index);
      activeFormatting.moveAfter(replacement, bookmark);
    }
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
  const closeTable = () => {
    const root = contexts.at(-1)?.tableRoot;
    const table = openIndex('table');
    if (table >= root) {
      popTableThrough(table);
      return;
    }
    // In a template, in-row and in-table-body can run without an open table.
    // Each closes its own element in table scope before reprocessing the end tag.
    if (tableMode() === 'tr') {
      const row = openIndex('tr');
      if (!(row > root)) return;
      popTableThrough(row);
    }
    const mode = tableMode();
    if (TABLE_GROUP.has(mode)) {
      const group = openIndex(mode);
      if (group > root) popTableThrough(group);
    }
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
        if (cell || TABLE_CELL.has(tableMode())) popTableThrough(root + 1);
        return cell;
      }
      const group = Math.max(openIndex('tbody') ?? -1, openIndex('thead') ?? -1, openIndex('tfoot') ?? -1);
      const row = openIndex('tr') ?? -1;
      if (TABLE_CELL.has(name) || name === 'tr') {
        // Clearing back to the active table, row group or row also closes any open cell.
        if (name !== 'tr' && row > root) popTableThrough(row + 1);
        else {
          popTableThrough(Math.max(group, root) + 1);
          if (group < root && mode !== 'tbody') push('tbody');
          if (name !== 'tr') push('tr');
        }
      } else {
        if (mode === 'tbody') {
          if (row > root) popTableThrough(row);
          return false;
        }
        popTableThrough(root + 1);
        if (name === 'col') push('colgroup');
      }
    } else if (name === 'table' && inTable()) {
      if (mode) return false;
      popTableThrough(root);
    }
    return true;
  };
  const processCharacters = (text) => {
    const current = contexts.at(-1);
    if (current?.name === 'colgroup') {
      if (!/[^\t\n\f\r ]/.test(text)) return;
      closeColumns('');
    }
    if ((!current?.namespace || current.integration) && /[^\0]/.test(text) &&
        (!inTable() || /[^\t\n\f\r ]/.test(text))) reconstructFormatting();
  };
  let inCode = 0, end = 0, out = '';
  for (let hit; (hit = parts.exec(source)); ) {
    const [part, closing, tag, text] = hit;
    if (hit.index > end) processCharacters(source.slice(end, hit.index));
    out += source.slice(end, hit.index);
    end = parts.lastIndex;
    if (text) processCharacters(text);
    if (tag) {
      const name = tag.toLowerCase();
      const attributes = !closing && source[end] !== '>' &&
        (FORMATTING.has(name) || name === 'annotation-xml' || name === 'input') ? new Map() : null;
      const { end: afterTag, selfClosing } = tagEnd(source, end, attributes);
      end = afterTag;
      let parent = contexts.at(-1);
      const breakout = closing ? name === 'br' || name === 'p' : FOREIGN_BREAKOUT.has(name) ||
        (name === 'font' && (attributes?.has('color') || attributes?.has('face') || attributes?.has('size')));
      if (breakout) {
        while (parent?.namespace && !parent.integration) {
          pop();
          parent = contexts.at(-1);
        }
      }
      if (name === 'code' || name === 'pre') inCode = Math.max(0, inCode + (closing ? -1 : 1));
      if (closing) {
        const index = openIndex(name);
        const foreignIndex = foreignNames.get(name)?.index;
        if (parent?.namespace && foreignIndex >= parent.boundary) {
          popThrough(foreignIndex);
        } else if (parent) {
          if (name !== 'colgroup') closeColumns(name);
          parent = contexts.at(-1);
          if (name === 'p') closeParagraph();
          else if (name === 'br') reconstructFormatting();
          else if (FORMATTING.has(name)) closeFormatting(name);
          else if (name === 'template' && index !== undefined) {
            popThrough(index);
            clearFormatting();
          }
          else if (name === 'table') closeTable();
          else if (TABLE_PART.has(name)) {
            if (index >= parent?.tableRoot) popTableThrough(index);
          } else if (name === 'form' && !templates) {
            const wasOpen = formOpen;
            formOpen = false;
            if (wasOpen && index >= parent?.scope) {
              generateImpliedEnds();
              // Remove the form itself from the stack and keep its still-open descendants.
              const descendants = contexts.slice(index + 1);
              popThrough(index);
              for (const frame of descendants) if (frame) restoreFrame(frame);
            }
          } else {
            const target = HEADING.test(name) ? parent?.heading : index;
            const scope = name === 'li' ? parent?.listScope : SCOPED_END.has(name) || name === 'form' || HEADING.test(name)
              ? parent?.scope - 1 : parent?.special;
            if (target >= 0 && target >= scope) {
              popThrough(target);
              if (FORMATTING_MARKER.has(name)) clearFormatting();
            }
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
              const item = name === 'li' ? openIndex('li') : Math.max(openIndex('dd') ?? -1, openIndex('dt') ?? -1);
              if (item >= parent?.listBoundary) popThrough(item);
            }
            if (CLOSES_P.has(name)) closeParagraph();
            parent = contexts.at(-1);
            const select = openIndex('select');
            const inSelect = select >= parent?.scope - 1;
            const hiddenInTable = name === 'input' && inTable() && attributes?.get('type')?.toLowerCase() === 'hidden';
            if (name === 'option' || name === 'optgroup') {
              if (inSelect) generateImpliedEnds(name === 'option' ? 'optgroup' : undefined);
              else if (parent?.name === 'option' && !parent.namespace) pop();
            } else if (name === 'hr' && inSelect) {
              generateImpliedEnds();
            } else if (inSelect && (name === 'select' || (name === 'input' && !hiddenInTable))) {
              popThrough(select);
              insert = name !== 'select';
            } else if (name === 'button' && openIndex(name) >= parent?.scope) {
              popThrough(openIndex(name));
            } else if (HEADING.test(name) && parent && !parent.namespace && HEADING.test(parent.name)) {
              pop();
            } else if (RUBY_PART.has(name) && openIndex('ruby') >= parent?.scope) {
              generateImpliedEnds(name === 'rt' || name === 'rp' ? 'rtc' : undefined);
            }
            if (name === 'a') {
              const previous = activeFormatting.byName.get(name);
              if (previous) {
                previous.adopted = false;
                closeFormatting(name);
                if (!previous.adopted) {
                  const frame = activeFormatting.openFrame(previous);
                  if (frame) {
                    if (frame.range) expandRanges(frame.index);
                    const index = previous.frame.index;
                    const descendants = contexts.slice(index + 1);
                    popThrough(index);
                    for (const item of descendants) if (item) restoreFrame(item);
                  }
                  activeFormatting.remove(previous);
                }
              }
            }
            if (insert && !hiddenInTable && !WITHOUT_RECONSTRUCTION.has(name)) {
              reconstructFormatting();
            }
            if (name === 'nobr' && openIndex(name) >= contexts.at(-1)?.scope) {
              closeFormatting(name);
              reconstructFormatting();
            }
          } else if (insert && namespace && (!parent?.namespace || htmlChild)) {
            reconstructFormatting();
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
          const encoding = name === 'annotation-xml' && attributes?.get('encoding')?.toLowerCase();
          const htmlIntegration = (namespace === 'svg' && SVG_HTML.has(name)) ||
            (namespace === 'math' && (encoding === 'text/html' || encoding === 'application/xhtml+xml'));
          const integration = htmlIntegration ? 'html' : namespace === 'math' && MATH_TEXT.has(name) ? 'math' : null;
          if (!namespace && FORMATTING_MARKER.has(name)) activeFormatting = new FormattingList(activeFormatting);
          const formatting = !namespace && FORMATTING.has(name)
            ? activeFormatting.append(name, attributes?.size ? formattingKey(name, attributes) : name) : null;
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
        if (cdata) processCharacters(source.slice(end + 7, at < 0 ? source.length : at));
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
