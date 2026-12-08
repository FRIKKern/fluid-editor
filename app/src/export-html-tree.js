// Track the HTML tree-builder state that can change tokenization, without building a DOM.
const tags = (names) => new Set(names.split(' '));
const FOREIGN_ROOT = tags('svg math');
const SVG_HTML = tags('foreignobject desc title');
const MATH_TEXT = tags('mi mo mn ms mtext');
const MATH_FOREIGN = tags('mglyph malignmark');
const HTML_ENCODING = /^(?:text\/html|application\/xhtml\+xml)$/i;
const HTML_BREAKOUT = tags('b big blockquote body br center code dd div dl dt em embed h1 h2 h3 h4 h5 h6 head hr i '
  + 'img li listing menu meta nobr ol p pre ruby s small span strong strike sub sup table tt u ul var');
export const RAW_TEXT = tags('style textarea title iframe xmp noembed noframes noscript');
export const FORMATTING = tags('a b big code em font i nobr s small strike strong tt u');
const VOID_HTML = tags('area base basefont bgsound br col embed hr img input keygen link meta param source track wbr');
const SCOPE = tags('applet caption html marquee object select table td template th');
const TABLE_SCOPE = tags('html table template');
const SPECIAL = new Set([...SCOPE, ...VOID_HTML, ...RAW_TEXT, ...tags('address article aside blockquote body button '
  + 'center dd details dir div dl dt fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header '
  + 'hgroup li listing main menu nav ol p plaintext pre script search section summary tbody tfoot thead tr ul')]);
const SCOPED_END = tags('address applet article aside blockquote button center dd details dialog dir div dl dt fieldset '
  + 'figcaption figure footer h1 h2 h3 h4 h5 h6 header hgroup li listing main marquee menu nav object ol p pre search '
  + 'section select summary ul');
const IMPLIED_END = tags('dd dt li optgroup option p rb rp rt rtc');
const MARKER = tags('applet caption marquee object td template th');
const P_CLOSING = tags('address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption '
  + 'figure footer form h1 h2 h3 h4 h5 h6 header hgroup hr li listing main menu nav ol p plaintext pre search section '
  + 'summary table ul xmp');
const LIST_EXCEPTIONS = tags('address div p');
const SECTION = tags('tbody tfoot thead');
const CELL = tags('td th');
const TABLE_START = tags('caption col colgroup tbody td tfoot th thead tr');
const TABLE_END = new Set([...TABLE_START, 'table']);
const TABLE_TEXT = tags('table tbody tfoot thead tr');
const TEMPLATE_HEAD = tags('base basefont bgsound link meta noframes script style template title');
const NO_RECONSTRUCT = tags('base basefont bgsound link meta param source track hr textarea iframe noembed noframes '
  + 'noscript script style title rb rtc rp rt');
const HEADING = /^h[1-6]$/;
const HTML_NODE = Symbol(), GENERAL = Symbol(), TABLE = Symbol(), SPECIAL_NODE = Symbol(), LIST = Symbol();
const HEADINGS = Symbol(), DESCRIPTION = Symbol(), TABLE_MODE = Symbol();
const TABLE_MODES = new Map([['table', 'table'], ['caption', 'caption'], ['colgroup', 'column'], ['tr', 'row'],
  ...[...SECTION].map((tag) => [tag, 'section']), ...[...CELL].map((tag) => [tag, 'cell']), ['template', 'template']]);

// The stack and its per-tag/scope indexes are linked. Adoption can move one entry past a
// block in place while every other descendant keeps its index and stack position.
class OpenElements {
  top = null;
  latest = new Map();
  earliest = new Map();

  find(key) { return this.latest.get(key)?.node; }

  link(node, key, before = this.latest.get(key)) {
    const after = before ? before.after : this.earliest.get(key);
    const link = { key, node, before, after };
    if (before) before.after = link;
    else this.earliest.set(key, link);
    if (after) after.before = link;
    else this.latest.set(key, link);
    node.links.set(key, link);
  }

  insert(node, below) {
    node.below = below;
    node.above = below?.above;
    if (below) below.above = node;
    if (node.above) node.above.below = node;
    else this.top = node;
    node.open = true;
  }

  push(tag, namespace, encoding) {
    const special = namespace === 'svg' ? SVG_HTML.has(tag)
      : namespace === 'math' ? MATH_TEXT.has(tag) || tag === 'annotation-xml' : SPECIAL.has(tag);
    const htmlChildren = namespace === 'svg' ? special
      : namespace === 'math' && (MATH_TEXT.has(tag) || (tag === 'annotation-xml' && HTML_ENCODING.test(encoding)));
    const node = { tag, namespace, htmlChildren, order: (this.top?.order ?? 0) + 2, links: new Map() };
    this.insert(node, this.top);
    if (namespace) {
      this.link(node, 'foreign:' + tag);
      if (special) this.link(node, GENERAL);
    } else {
      this.link(node, tag);
      this.link(node, HTML_NODE);
      if (SCOPE.has(tag)) this.link(node, GENERAL);
      if (TABLE_SCOPE.has(tag)) this.link(node, TABLE);
      if (HEADING.test(tag)) this.link(node, HEADINGS);
      if (tag === 'dd' || tag === 'dt') this.link(node, DESCRIPTION);
      if (TABLE_MODES.has(tag)) {
        node.mode = TABLE_MODES.get(tag);
        this.link(node, TABLE_MODE);
      }
    }
    if (special) {
      this.link(node, SPECIAL_NODE);
      if (namespace || !LIST_EXCEPTIONS.has(tag)) this.link(node, LIST);
    }
    return node;
  }

  remove(node) {
    if (node.below) node.below.above = node.above;
    if (node.above) node.above.below = node.below;
    else this.top = node.below;
    for (const { key, before, after } of node.links.values()) {
      if (before) before.after = after;
      else if (after) this.earliest.set(key, after);
      else this.earliest.delete(key);
      if (after) after.before = before;
      else if (before) this.latest.set(key, before);
      else this.latest.delete(key);
    }
    node.links.clear();
    node.open = false;
    node.below = node.above = null;
  }

  pop() { this.remove(this.top); }

  popTo(node) {
    while (this.top && this.top !== node) this.pop();
  }

  popThrough(node) {
    this.popTo(node);
    this.pop();
  }

  moveFormatting(node, block, beforeTag) {
    // Formatting entries inserted at the same block share an order value. Scope
    // comparisons only compare them to a boundary, never to each other.
    this.remove(node);
    node.order = block.order + 1;
    this.insert(node, block);
    this.link(node, HTML_NODE, block.links.get(HTML_NODE));
    this.link(node, node.tag, beforeTag ?? null);
  }
}

class ActiveFormatting {
  first = null;
  last = null;
  tags = new Map();
  signatures = new Map();
  outer = null;

  insert(entry, after = this.last) {
    entry.prev = after;
    entry.next = after?.next ?? (after ? null : this.first);
    if (entry.prev) entry.prev.next = entry;
    else this.first = entry;
    if (entry.next) entry.next.prev = entry;
    else this.last = entry;
  }

  unlink(entry) {
    if (entry.prev) entry.prev.next = entry.next;
    else this.first = entry.next;
    if (entry.next) entry.next.prev = entry.prev;
    else this.last = entry.prev;
  }

  add(node, signature) {
    const { tag } = node;
    const group = this.signatures.get(signature) ?? [];
    if (group.length === 3) this.remove(group[0]);
    const prevTag = this.tags.get(tag);
    const entry = { tag, node, signature, group, prevTag, nextTag: null, list: this };
    if (prevTag) prevTag.nextTag = entry;
    this.tags.set(tag, entry);
    this.signatures.set(signature, group);
    group.push(entry);
    node.formatting = entry;
    this.insert(entry);
  }

  remove(entry) {
    this.unlink(entry);
    const { tag, prevTag, nextTag, group, signature } = entry;
    if (prevTag) prevTag.nextTag = nextTag;
    if (nextTag) nextTag.prevTag = prevTag;
    else if (prevTag) this.tags.set(tag, prevTag);
    else this.tags.delete(tag);
    group.splice(group.indexOf(entry), 1);
    if (!group.length) this.signatures.delete(signature);
    entry.node.formatting = null;
    entry.node = null;
  }

  mark() {
    const inner = new ActiveFormatting();
    inner.outer = this;
    return inner;
  }
}

const order = (node) => node?.order ?? -1;
const tableWhitespace = /^(?:[\t\n\f\r \0]|&#(?:0*(?:9|10|12|13|32)|[xX]0*(?:9|[aAcCdD]|20));?|&(?:Tab|NewLine);)*$/;

export class ExportHtmlTree extends OpenElements {
  formatting = new ActiveFormatting();
  form = null;

  inScope(key, boundary = GENERAL) {
    const node = this.find(key);
    return node && node.order >= order(this.find(boundary)) ? node : null;
  }

  closeScoped(key, boundary = GENERAL) {
    const node = this.inScope(key, boundary);
    if (node) this.popThrough(node);
  }

  clearFormatting() {
    while (this.formatting.last) this.formatting.remove(this.formatting.last);
    this.formatting = this.formatting.outer ?? this.formatting;
  }

  reconstruct() {
    let entry = this.formatting.last;
    if (!entry || entry.node.open) return;
    while (entry.prev && !entry.prev.node.open) entry = entry.prev;
    for (; entry; entry = entry.next) {
      entry.node = this.push(entry.tag);
      entry.node.formatting = entry;
    }
  }

  impliedEnds(except) {
    while (this.top && !this.top.namespace && this.top.tag !== except && IMPLIED_END.has(this.top.tag)) this.pop();
  }

  closeP() {
    const p = this.inScope('p');
    if (p && p.order > order(this.find('button'))) this.popThrough(p);
  }

  adopt(tag) {
    const list = this.formatting;
    if (this.top?.tag === tag && !this.top.namespace && !this.top.formatting) {
      this.pop();
      return;
    }
    const entry = list.tags.get(tag);
    if (!entry) {
      this.genericEnd(tag);
      return;
    }
    const node = entry.node;
    if (!node.open) {
      list.remove(entry);
      return;
    }
    if (node.order < order(this.find(GENERAL))) return;

    for (let pass = 0; pass < 8; pass++) {
      let block = node.above;
      while (block && !block.links.has(SPECIAL_NODE)) block = block.above;
      if (!block) {
        this.popThrough(node);
        list.remove(entry);
        return pass > 0;
      }

      // The nodes scanned before the block are removed, except for at most three
      // active formatting entries per pass. The unvisited suffix stays linked.
      let bookmark = entry, inner = 0;
      for (let other = block.below; other !== node; ) {
        const previous = other.below;
        if (++inner > 3 || !other.formatting) {
          if (other.formatting) other.formatting.list.remove(other.formatting);
          this.remove(other);
        } else if (bookmark === entry) {
          bookmark = other.formatting;
        }
        other = previous;
      }
      let beforeTag = node.links.get(tag).before;
      for (let other = node.above; other !== block; other = other.above) {
        if (other.tag === tag) beforeTag = other.links.get(tag);
      }
      this.moveFormatting(node, block, beforeTag);
      if (bookmark !== entry) {
        list.unlink(entry);
        list.insert(entry, bookmark);
      }
      entry.group.splice(entry.group.indexOf(entry), 1);
      entry.group.push(entry);
    }
    return true;
  }

  genericEnd(tag) {
    this.closeScoped(tag, SPECIAL_NODE);
  }

  characters(text) {
    if (!text || (this.top?.namespace && !this.top.htmlChildren)) return;
    const mode = this.find(TABLE_MODE);
    if (mode?.mode === 'column') {
      if (tableWhitespace.test(text) || this.top !== mode || mode.tag !== 'colgroup') return;
      this.pop();
    }
    if ((!this.top?.namespace && TABLE_TEXT.has(this.top?.tag) && tableWhitespace.test(text))
      || /^\0+$/.test(text)) return;
    this.reconstruct();
  }

  start(tag, attributes) {
    let parent = this.top;
    const mathText = parent?.namespace === 'math' && MATH_TEXT.has(parent.tag);
    const annotationSvg = parent?.namespace === 'math' && parent.tag === 'annotation-xml' && tag === 'svg';
    let foreign = parent?.namespace && ((!parent.htmlChildren && !annotationSvg) || (mathText && MATH_FOREIGN.has(tag)));
    if (foreign && (HTML_BREAKOUT.has(tag) || attributes.htmlFont)) {
      do {
        this.pop();
        parent = this.top;
      } while (parent?.namespace && !parent.htmlChildren);
      foreign = false;
    }
    if (foreign) {
      if (!attributes.selfClosing) this.push(tag, parent.namespace, attributes.encoding);
      return 'element';
    }
    return this.startHtml(tag, attributes);
  }

  startHtml(tag, attributes) {
    // Reprocess a structural table token as its cell, row, section, or column
    // group closes. Each iteration either consumes the token or removes a context.
    for (let context = this.find(TABLE_MODE); context; context = this.find(TABLE_MODE)) {
      const { mode } = context;
      if (tag === 'template') break;
      if (mode === 'template') {
        if (TEMPLATE_HEAD.has(tag)) break;
        context.mode = TABLE_START.has(tag) ? (tag === 'col' ? 'column'
          : CELL.has(tag) ? 'row' : tag === 'tr' ? 'section' : 'table') : 'body';
        continue;
      }
      if (mode === 'column') {
        if (tag === 'col' || tag === 'html') return 'element';
        if (context.tag === 'template' || this.top !== context) return 'ignored';
        this.pop();
        continue;
      }
      if (mode === 'cell' || mode === 'caption') {
        if (!TABLE_START.has(tag)) break;
        this.popThrough(context);
        this.clearFormatting();
        continue;
      }
      if (mode === 'body') break;

      if (tag === 'table') {
        const table = this.inScope('table', TABLE);
        if (!table) return 'ignored';
        this.endHtml(tag);
        continue;
      }
      if (tag === 'form') {
        if (this.form || this.find('template')) return 'ignored';
        this.form = { open: false };
        return 'element';
      }
      if (tag === 'input' && attributes.hiddenInput) return 'element';
      if (!TABLE_START.has(tag)) break;

      if (mode === 'row') {
        if (CELL.has(tag)) {
          this.popTo(context);
          this.push(tag);
          this.formatting = this.formatting.mark();
          return 'element';
        }
        if (context.tag === 'template') return 'ignored';
        this.popThrough(context);
        continue;
      }
      if (mode === 'section') {
        if (tag === 'tr' || CELL.has(tag)) {
          this.popTo(context);
          this.push('tr');
          if (tag === 'tr') return 'element';
          continue;
        }
        if (context.tag === 'template') return 'ignored';
        this.popThrough(context);
        continue;
      }
      this.popTo(context);
      if (CELL.has(tag) || tag === 'tr') {
        this.push('tbody');
        continue;
      }
      this.push(tag === 'col' ? 'colgroup' : tag);
      if (tag === 'caption') this.formatting = this.formatting.mark();
      return 'element';
    }
    return this.startBody(tag, attributes);
  }

  startBody(tag, attributes) {
    if (TABLE_START.has(tag) || tag === 'head' || tag === 'frame' || tag === 'frameset') return 'ignored';
    if (tag === 'html' || tag === 'body') return 'element';
    if (tag === 'form' && this.form && !this.find('template')) return 'ignored';
    if (tag === 'li' || tag === 'dd' || tag === 'dt') this.closeScoped(tag === 'li' ? 'li' : DESCRIPTION, LIST);
    if (tag === 'button') this.closeScoped('button');
    if (P_CLOSING.has(tag)) this.closeP();
    if (HEADING.test(tag) && this.top && !this.top.namespace && HEADING.test(this.top.tag)) this.pop();
    if (tag === 'select' || tag === 'input') {
      const select = this.inScope('select');
      if (select) {
        this.popThrough(select);
        if (tag === 'select') return 'ignored';
      }
    }
    if (tag === 'option' || tag === 'optgroup' || tag === 'hr') {
      if (this.inScope('select')) this.impliedEnds(tag === 'option' ? 'optgroup' : undefined);
      else if (tag !== 'hr' && !this.top?.namespace && this.top?.tag === 'option') this.pop();
    }
    if ((tag === 'rb' || tag === 'rtc' || tag === 'rp' || tag === 'rt') && this.inScope('ruby')) {
      this.impliedEnds(tag === 'rp' || tag === 'rt' ? 'rtc' : undefined);
    }
    if (tag === 'a') {
      const previous = this.formatting.tags.get('a');
      if (previous && !this.adopt('a')) {
        if (previous.node?.open) this.remove(previous.node);
        if (previous.node) this.formatting.remove(previous);
      }
    }
    if ((!P_CLOSING.has(tag) || tag === 'xmp') && !NO_RECONSTRUCT.has(tag) && tag !== 'template') this.reconstruct();
    if (tag === 'nobr' && this.inScope('nobr')) {
      this.adopt('nobr');
      this.reconstruct();
    }
    if (FOREIGN_ROOT.has(tag)) {
      if (!attributes.selfClosing) this.push(tag, tag);
    } else if (RAW_TEXT.has(tag) || tag === 'script' || tag === 'plaintext') {
      return tag;
    } else if (!VOID_HTML.has(tag) && tag !== 'image') {
      const node = this.push(tag);
      if (tag === 'form' && !this.find('template')) this.form = node;
      if (MARKER.has(tag)) this.formatting = this.formatting.mark();
      if (FORMATTING.has(tag)) this.formatting.add(node, attributes.formattingKey);
    }
    return 'element';
  }

  end(tag) {
    if (this.top?.namespace) {
      if (tag === 'p' || tag === 'br') {
        while (this.top?.namespace && !this.top.htmlChildren) this.pop();
      } else {
        const foreign = this.find('foreign:' + tag);
        if (foreign && foreign.order > order(this.find(HTML_NODE))) {
          this.popThrough(foreign);
          return;
        }
      }
    }
    this.endHtml(tag);
  }

  endHtml(tag) {
    if (tag === 'template') {
      const template = this.find(tag);
      if (template) {
        this.popThrough(template);
        this.clearFormatting();
      }
      return;
    }
    for (let context = this.find(TABLE_MODE); context; context = this.find(TABLE_MODE)) {
      const { mode } = context;
      if (mode === 'template') return;
      if (mode === 'body') break;
      if (mode === 'column') {
        if (tag === 'col' || context.tag === 'template' || this.top !== context) return;
        this.pop();
        if (tag === 'colgroup') return;
        continue;
      }
      if (tag === 'body' || tag === 'html') return;
      if (!TABLE_END.has(tag)) break;
      if (!this.inScope(tag, TABLE)) return;
      if (mode === 'caption' || mode === 'cell') {
        if (tag !== context.tag && tag !== 'table' && !(mode === 'cell' && (tag === 'tr' || SECTION.has(tag)))) return;
        this.popThrough(context);
        this.clearFormatting();
        if (tag === context.tag) return;
        continue;
      }
      if (tag === 'table' || (mode === 'row' && SECTION.has(tag)) || tag === context.tag) {
        if (context.tag === 'template') return;
        this.popThrough(context);
        if (tag === context.tag) return;
        continue;
      }
      return;
    }

    if (tag === 'p') this.closeP();
    else if (tag === 'br') this.reconstruct();
    else if (FORMATTING.has(tag)) this.adopt(tag);
    else if (tag === 'form') {
      if (this.find('template')) this.closeScoped(tag);
      else {
        const form = this.form;
        this.form = null;
        if (form?.open && form.order >= order(this.find(GENERAL))) {
          this.impliedEnds();
          this.remove(form);
        }
      }
    } else if (SCOPED_END.has(tag)) {
      const node = this.inScope(HEADING.test(tag) ? HEADINGS : tag);
      if (node && (tag !== 'li' || node.order > Math.max(order(this.find('ul')), order(this.find('ol'))))) {
        this.popThrough(node);
        if (MARKER.has(tag)) this.clearFormatting();
      }
    } else {
      this.genericEnd(tag);
    }
  }
}
