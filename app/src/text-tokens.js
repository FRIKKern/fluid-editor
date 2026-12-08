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
const EMPTY_FORMATTING_KEYS = 64;
const WITHOUT_RECONSTRUCTION = new Set([...CLOSES_P, ...TABLE_PART, ...TEMPLATE_HEAD, ...RUBY_PART, 'body', 'frameset', 'head',
  'html', 'iframe', 'noembed', 'noscript', 'param', 'source', 'textarea', 'track'].filter((name) => name !== 'xmp'));

const formattingKey = (name, attributes) => JSON.stringify([name, [...attributes].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)]);

function previousInRange(range, entry, field = 'previous') {
  const history = entry.history;
  let low = 0, high = history?.length ?? 0;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (history[mid].revision <= range.revision) low = mid + 1;
    else high = mid;
  }
  const previous = low < (history?.length ?? 0) ? history[low][field] : entry[field];
  return previous?.order > range.after ? previous : null;
}

// One list per marker. A reconstruction can reopen its detached suffix as a single stack entry:
// the nodes in that suffix are all HTML formatting elements and introduce no scope boundaries.
class FormattingList {
  constructor(previous = null) {
    this.previous = previous;
    this.byName = new Map();
    this.byKey = new Map();
    this.emptyKeys = new Set();
    this.lastFrame = null;
    this.ranges = [];
    this.last = null;
    this.order = 0;
    this.revision = 0;
    this.active = true;
  }

  append(name, key) {
    const matches = this.byKey.get(key);
    if (matches?.length === 3) this.remove(matches[0]);
    const sameName = this.byName.get(name) ?? null;
    const entry = { name, key, list: this, previous: this.last, next: null, sameName, nextName: null,
      frame: null, reconstructed: null, order: ++this.order, history: null, removed: false };
    if (sameName) sameName.nextName = entry;
    if (this.last) this.last.next = entry;
    this.last = entry;
    this.byName.set(name, entry);
    if (matches) {
      if (!matches.length) this.emptyKeys.delete(key);
      matches.push(entry);
    } else this.byKey.set(key, [entry]);
    return entry;
  }

  setLinks(entry, previous, sameName) {
    if (entry.previous === previous && entry.sameName === sameName) return;
    // An open range retains its original wrappers, including any evicted by Noah's Ark.
    if (this.ranges.length) {
      (entry.history ??= []).push({ revision: ++this.revision, previous: entry.previous, sameName: entry.sameName });
    }
    entry.previous = previous;
    entry.sameName = sameName;
  }

  unlink(entry) {
    if (entry.previous) entry.previous.next = entry.next;
    if (entry.next) this.setLinks(entry.next, entry.previous, entry.next.sameName);
    else this.last = entry.previous;
  }

  remove(entry) {
    if (entry.removed) return;
    entry.removed = true;
    this.unlink(entry);
    if (entry.sameName) entry.sameName.nextName = entry.nextName;
    if (entry.nextName) this.setLinks(entry.nextName, entry.nextName.previous, entry.sameName);
    else this.byName.set(entry.name, entry.sameName);
    const matches = this.byKey.get(entry.key);
    matches.splice(matches.indexOf(entry), 1);
    if (!matches.length) {
      // Reusing a recent bucket avoids delete/reinsert churn in the large attribute map.
      this.emptyKeys.add(entry.key);
      if (this.emptyKeys.size > EMPTY_FORMATTING_KEYS) {
        const oldest = this.emptyKeys.values().next().value;
        this.emptyKeys.delete(oldest);
        this.byKey.delete(oldest);
      }
    }
  }

  moveAfter(entry, after) {
    if (entry.previous === after) return;
    // The subject moves past the retained open wrappers. Those slots are explicit
    // frames, so rotating their order leaves every open range's bounds intact.
    let order = entry.order;
    for (let crossed = entry.next; ; crossed = crossed.next) {
      const nextOrder = crossed.order;
      crossed.order = order;
      order = nextOrder;
      if (crossed === after) break;
    }
    entry.order = order;
    this.unlink(entry);
    this.setLinks(entry, after, entry.sameName);
    entry.next = after.next;
    if (after.next) this.setLinks(after.next, entry, after.next.sameName);
    else this.last = entry;
    after.next = entry;
  }

  attachFrame(frame, previous = this.lastFrame) {
    const next = previous?.nextFormat ?? null;
    frame.previousFormat = previous;
    frame.nextFormat = next;
    if (previous) previous.nextFormat = frame;
    if (next) next.previousFormat = frame;
    else this.lastFrame = frame;
  }

  detachFrame({ previousFormat: previous, nextFormat: next }) {
    if (previous) previous.nextFormat = next;
    if (next) next.previousFormat = previous;
    else this.lastFrame = previous;
  }

  openFrame(entry) {
    if (entry.frame) return entry.frame;
    if (entry.removed) return null;
    if (entry.reconstructed?.open) return entry.reconstructed;
    const order = entry.order, newest = this.ranges.at(-1);
    if (!(order <= newest?.range.last.order)) return null;
    if (order > newest.range.after) {
      entry.reconstructed = newest;
      return newest;
    }
    let low = 0, high = this.ranges.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (this.ranges[mid].range.last.order < order) low = mid + 1;
      else high = mid;
    }
    const frame = this.ranges[low];
    if (frame?.range && order > frame.range.after) {
      entry.reconstructed = frame;
      return frame;
    }
    return null;
  }

  detachedSuffix() {
    let after = 0;
    for (let frame = this.lastFrame; frame; frame = frame.previousFormat) {
      if (frame.range) {
        const range = frame.range;
        while (range.live?.removed) range.live = previousInRange(range, range.live);
        if (range.live) after = range.live.order;
      } else if (!frame.formatting.removed) after = frame.formatting.order;
      if (after) break;
    }
    const names = new Map();
    for (const [name, entry] of this.byName) if (entry?.order > after) names.set(name, entry);
    return { list: this, last: this.last, live: this.last, after, revision: this.revision, names };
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
  // Links skip the holes left by adoption. Cached boundaries refer to frames, so moving
  // the furthest block within an edited interval leaves its descendants' caches valid.
  const contexts = [], htmlNames = new Map(), foreignNames = new Map();
  const slot = (frame) => frame?.index ?? -1;
  const namedFrame = (link) => link?.frame ?? link;
  const openIndex = (name) => namedFrame(htmlNames.get(name))?.index;
  const unlinkName = ({ name, previousName: previous, nextName: next }, names) => {
    if (previous) previous.nextName = next;
    if (next) next.previousName = previous;
    else if (previous) names.set(name, previous);
    else names.delete(name);
  };
  const linkName = (link, previous, next, names) => {
    link.previousName = previous;
    link.nextName = next;
    if (previous) previous.nextName = link;
    if (next) next.previousName = link;
    else names.set(link.name, link);
  };
  let templates = 0, formOpen = false;
  let activeFormatting = new FormattingList();
  const clearFormatting = () => {
    activeFormatting.active = false;
    activeFormatting = activeFormatting.previous ?? new FormattingList();
  };
  const forgetFrame = (frame) => {
    frame.open = false;
    const { templateMode, formatting, range, nameLinks } = frame;
    const names = frame.namespace ? foreignNames : htmlNames;
    if (templateMode) templates--;
    if (formatting) {
      formatting.frame = null;
      formatting.list.detachFrame(frame);
    }
    if (range) {
      range.list.detachFrame(frame);
      range.list.ranges.pop();
      for (const link of nameLinks) unlinkName(link, names);
    } else unlinkName(frame, names);
  };
  const pop = () => {
    const frame = contexts.at(-1), parent = frame.below;
    forgetFrame(frame);
    if (parent) parent.above = null;
    contexts.length = slot(parent) + 1;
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
    if (parent && index > slot(parent.buttonScope)) popThrough(index);
  };
  const generateImpliedEnds = (except) => {
    for (let current; (current = contexts.at(-1)) && !current.namespace &&
      current.name !== except && IMPLIED_END.has(current.name); ) pop();
  };
  const push = (name, namespace = null, integration = null, formatting = null, range = null, savedMode = null) => {
    const parent = contexts.at(-1), index = contexts.length;
    const scopeMarker = namespace === 'svg' ? SVG_HTML.has(name) : namespace === 'math'
      ? MATH_TEXT.has(name) || name === 'annotation-xml' : HTML_SCOPE.has(name);
    const templateMode = !namespace && name === 'template' ? savedMode ?? 'template' : null;
    if (templateMode) templates++;
    const frame = { index, name, namespace, integration, templateMode, formatting, range, open: true, above: null, below: parent };
    const special = scopeMarker || (!namespace && HTML_SPECIAL.has(name));
    const stopsList = special && (namespace || (name !== 'address' && name !== 'div' && name !== 'p'));
    const tableRoot = !namespace && (name === 'table' || name === 'template');
    frame.boundary = namespace && parent?.namespace ? parent.boundary : frame;
    frame.scope = scopeMarker ? frame : parent?.scope;
    frame.special = special ? frame : parent?.special;
    frame.buttonScope = scopeMarker || (!namespace && name === 'button') ? frame : parent?.buttonScope;
    frame.listScope = scopeMarker || (!namespace && (name === 'ol' || name === 'ul')) ? frame : parent?.listScope;
    frame.listBoundary = stopsList ? frame : parent?.listBoundary;
    frame.heading = !namespace && HEADING.test(name) ? frame : parent?.heading;
    frame.tableRoot = tableRoot ? frame : parent?.tableRoot;
    frame.tablePart = tableRoot || (!namespace && TABLE_PART.has(name)) ? frame : parent?.tablePart;
    frame.verbatim = parent?.verbatim || (namespace && (name === 'script' || name === 'style'));
    const names = namespace ? foreignNames : htmlNames;
    // A single element doubles as its name link. A range may represent several names.
    if (range) {
      frame.nameLinks = [];
      for (const tag of range.names.keys()) {
        const link = { name: tag, frame };
        linkName(link, names.get(tag), null, names);
        frame.nameLinks.push(link);
      }
    } else linkName(frame, names.get(name), null, names);
    if (parent) parent.above = frame;
    contexts.push(frame);
    if (formatting) {
      formatting.frame = frame;
      formatting.list.attachFrame(frame);
    }
    if (range) {
      range.list.attachFrame(frame);
      range.list.ranges.push(frame);
    }
  };
  const reconstructFormatting = () => {
    if (!activeFormatting.last || activeFormatting.openFrame(activeFormatting.last)) return;
    const range = activeFormatting.detachedSuffix();
    push(range.last.name, null, null, null, range);
  };
  const restoreFrame = ({ name, namespace, integration, formatting, range, templateMode }) => {
    push(name, namespace, integration, formatting, range, templateMode);
  };
  const expandRanges = (first) => {
    const suffix = contexts.slice(first).filter(Boolean);
    popThrough(first);
    const start = contexts.length;
    for (const frame of suffix) {
      if (!frame.range) {
        restoreFrame(frame);
        continue;
      }
      const entries = [];
      for (let entry = frame.range.last; entry; entry = previousInRange(frame.range, entry)) entries.push(entry);
      for (const entry of entries.reverse()) push(entry.name, null, null, entry);
    }
    return contexts[start];
  };
  const popFormattingThrough = (frame, entry) => {
    popThrough(frame.index);
    if (!frame.range) return;
    const { range } = frame;
    const last = previousInRange(range, entry);
    if (!last) return;
    const names = new Map();
    for (const [name, newest] of range.names) {
      let match = newest;
      while (match && match.order > last.order) match = previousInRange(range, match, 'sameName');
      if (match) names.set(name, match);
    }
    push(last.name, null, null, null, { ...range, last, live: last, names });
  };
  const adoptFormatting = (subject, block) => {
    let kept;
    let distance = 0;
    for (let frame = block.below; frame !== subject; frame = frame.below) {
      contexts[frame.index] = null;
      distance++;
      const entry = frame.formatting;
      if (entry?.list === activeFormatting && !entry.removed) {
        if (distance <= 3) {
          (kept ??= []).push(frame);
          continue;
        }
        activeFormatting.remove(entry);
      }
      forgetFrame(frame);
    }
    if (kept) {
      const bookmark = kept[0];
      activeFormatting.detachFrame(subject);
      activeFormatting.attachFrame(subject, bookmark);
      activeFormatting.moveAfter(subject.formatting, bookmark.formatting);
    }
    let previous = subject;
    while (previous.nextName && namedFrame(previous.nextName).index < block.index) previous = previous.nextName;
    if (previous !== subject) {
      unlinkName(subject, htmlNames);
      linkName(subject, previous, previous.nextName, htmlNames);
    }

    // Pack the retained wrappers, block and replacement into the right end of the edited
    // interval. The open stack above the furthest block stays in place.
    let below = subject.below;
    const above = block.above;
    contexts[subject.index] = null;
    subject.scope = block.scope;
    subject.buttonScope = block.buttonScope;
    subject.listScope = block.listScope;
    subject.special = block.special;
    subject.listBoundary = block.listBoundary;
    subject.heading = block.heading;
    subject.tableRoot = block.tableRoot;
    subject.tablePart = block.tablePart;
    subject.verbatim = block.verbatim;
    subject.formatting.adopted = true;
    let index = block.index - (kept?.length ?? 0) - 1;
    for (let i = (kept?.length ?? 0) - 1; i >= 0; i--) {
      const frame = kept[i];
      frame.below = below;
      if (below) below.above = frame;
      frame.index = index;
      contexts[index++] = frame;
      below = frame;
    }
    block.below = below;
    if (below) below.above = block;
    block.index = index;
    contexts[index++] = block;
    block.above = subject;
    subject.below = block;
    subject.index = index;
    contexts[index] = subject;
    subject.above = above;
    if (above) above.below = subject;
  };
  const closeFormatting = (name) => {
    const top = contexts.at(-1);
    const current = top?.formatting ?? top?.range?.last;
    if (current?.name === name && (!current.list.active || current.removed)) {
      popFormattingThrough(top, top.range?.last);
      return;
    }
    // Adoption changes the tree, but only these stack and list changes affect token rewriting.
    for (let iteration = 0; iteration < 8; iteration++) {
      const entry = activeFormatting.byName.get(name);
      const parent = contexts.at(-1);
      if (!entry) {
        const index = openIndex(name);
        if (index >= slot(parent?.special)) {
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
      if (frame.index <= slot(parent.scope)) return;
      if (slot(parent.special) < frame.index) {
        popFormattingThrough(frame, entry);
        activeFormatting.remove(entry);
        return;
      }
      if (frame.range) expandRanges(frame.index);
      // The first special element above the subject is the furthest block.
      let block = entry.frame.above;
      while (block.special !== block) {
        if (block.range) block = expandRanges(block.index);
        block = block.above;
      }
      adoptFormatting(entry.frame, block);
    }
  };
  const closeColumns = (name) => {
    const current = contexts.at(-1);
    if (current?.name === 'colgroup' && !current.namespace &&
        name !== 'col' && name !== 'template' && name !== 'html') pop();
  };
  const tableMode = () => {
    const part = contexts.at(-1)?.tablePart;
    return part?.templateMode ?? part?.name;
  };
  const inTable = () => {
    const mode = tableMode();
    return mode === 'table' || mode === 'tr' || TABLE_GROUP.has(mode);
  };
  const closeTable = () => {
    const root = slot(contexts.at(-1)?.tableRoot);
    const table = openIndex('table');
    if (table >= root) {
      popTableThrough(table);
      return;
    }
    // Caption, row and row group modes close their own elements in table scope
    // before reprocessing </table>. Cell mode requires a table in scope first.
    if (tableMode() === 'caption') {
      const caption = openIndex('caption');
      if (caption > root) popTableThrough(caption);
      return;
    }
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
    const template = contexts.at(-1)?.tableRoot;
    const root = slot(template);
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
        const foreignIndex = namedFrame(foreignNames.get(name))?.index;
        if (parent?.namespace && foreignIndex >= slot(parent.boundary)) {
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
            if (index >= slot(parent?.tableRoot)) popTableThrough(index);
          } else if (name === 'form' && !templates) {
            const wasOpen = formOpen;
            formOpen = false;
            if (wasOpen && index > slot(parent?.scope)) {
              generateImpliedEnds();
              // Remove the form itself from the stack and keep its still-open descendants.
              const descendants = contexts.slice(index + 1);
              popThrough(index);
              for (const frame of descendants) if (frame) restoreFrame(frame);
            }
          } else {
            const target = HEADING.test(name) ? slot(parent?.heading) : index;
            const scope = name === 'li' ? slot(parent?.listScope) + 1 : SCOPED_END.has(name) || name === 'form' || HEADING.test(name)
              ? slot(parent?.scope) : slot(parent?.special);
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
              if (item >= 0 && item >= slot(parent?.listBoundary)) popThrough(item);
            }
            if (CLOSES_P.has(name)) closeParagraph();
            parent = contexts.at(-1);
            const select = openIndex('select');
            const inSelect = select >= slot(parent?.scope);
            const hiddenInTable = name === 'input' && inTable() && attributes?.get('type')?.toLowerCase() === 'hidden';
            if (name === 'option' || name === 'optgroup') {
              if (inSelect) generateImpliedEnds(name === 'option' ? 'optgroup' : undefined);
              else if (parent?.name === 'option' && !parent.namespace) pop();
            } else if (name === 'hr' && inSelect) {
              generateImpliedEnds();
            } else if (inSelect && (name === 'select' || (name === 'input' && !hiddenInTable))) {
              popThrough(select);
              insert = name !== 'select';
            } else if (name === 'button' && openIndex(name) > slot(parent?.scope)) {
              popThrough(openIndex(name));
            } else if (HEADING.test(name) && parent && !parent.namespace && HEADING.test(parent.name)) {
              pop();
            } else if (RUBY_PART.has(name) && openIndex('ruby') > slot(parent?.scope)) {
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
            if (name === 'nobr' && openIndex(name) > slot(contexts.at(-1)?.scope)) {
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
