// A small DOM for plain-Node checks of code written for the browser's DOM (paste.js cleanPaste), with no install.
// It builds a tree from HTML the way a browser does for well-formed clipboard HTML, and only that far:
//   kept      elements, text, comments; void elements; raw text in script, style, title, textarea, xmp, iframe,
//             noembed, noframes; a newline right after <pre> or <textarea> dropped; entities decoded (html-entities.js)
//   implied   a block start closes an open <p>; <li> closes an open <li>, <tr> an open <tr>, <td>/<th> an open cell;
//             an end tag closes up to its open element and is dropped when none is open; html, head and body tags are
//             dropped and their content goes in body, so a <meta> or <title> before the body is in body here
//   not done  the adoption agency (misnested marks), table foster parenting and implied tbody, foreign content rules
// Elements give tagName in upper case, attributes in the order set, style parsed from the style attribute (camelCase
// names, values as written), className, children, append, after, insertBefore, remove, contains, normalize, textContent,
// outerHTML and innerHTML (serialized as a browser does: &amp; &lt; &gt; &nbsp; in text, &amp; &quot; &nbsp; in
// attributes), and querySelector, matches and closest for one tag name or a comma list of them, and
// querySelector(':scope > tag'). MiniRange and MiniSelection hold one range each, as paste.js insertPaste uses them:
// boundaries compared in tree order, extractContents and deleteContents (cloning the partly held elements),
// insertNode; a range is not moved when the tree changes under it, as a browser's live range is. Browser behaviour
// itself stays with the browser checks (npm run paste-check in CI's browser-checks).
import { decodeHtmlEntities } from '../../app/src/html-entities.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'title', 'textarea', 'xmp', 'iframe', 'noembed', 'noframes']);
const CLOSES_P = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer', 'form',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul', 'li', 'dd', 'dt']);
const IGNORED = new Set(['html', 'head', 'body']);

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\u00a0/g, '&nbsp;');
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/\u00a0/g, '&nbsp;');
const camel = (name) => name.trim().toLowerCase().replace(/-([a-z])/g, (_, c) => c.toUpperCase());

class Node {
  constructor(ownerDocument) { this.ownerDocument = ownerDocument; this.parentNode = null; this.childNodes = []; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get firstChild() { return this.childNodes[0] ?? null; }
  get lastChild() { return this.childNodes.at(-1) ?? null; }
  get children() { return this.childNodes.filter((c) => c.nodeType === 1); }
  get firstElementChild() { return this.children[0] ?? null; }
  get lastElementChild() { return this.children.at(-1) ?? null; }
  get childElementCount() { return this.children.length; }
  get textContent() { return this.childNodes.map((c) => (c.nodeType === 8 ? '' : c.textContent)).join(''); }
  set textContent(v) { this.replaceChildren(); if (String(v)) this.append(String(v)); }
  remove() { if (this.parentNode) { const at = this.parentNode.childNodes.indexOf(this); this.parentNode.childNodes.splice(at, 1); this.parentNode = null; } }
  append(...nodes) { this.insertAt(null, nodes); }
  // Put the nodes (a fragment gives its children, a string a text) before `ref`, or at the end when ref is null.
  insertAt(ref, nodes) {
    for (const n of nodes) {
      if (n instanceof Fragment) { this.insertAt(ref, [...n.childNodes]); continue; }
      const node = typeof n === 'string' ? new Text(this.ownerDocument, n) : n;
      node.remove();
      node.parentNode = this;
      const at = ref ? this.childNodes.indexOf(ref) : -1;
      if (at < 0) this.childNodes.push(node); else this.childNodes.splice(at, 0, node);
    }
  }
  insertBefore(node, ref) { this.insertAt(ref, [node]); return node; }
  after(...nodes) { if (this.parentNode) this.parentNode.insertAt(this.parentNode.childNodes[this.parentNode.childNodes.indexOf(this) + 1] ?? null, nodes); }
  contains(n) { for (let at = n; at; at = at.parentNode) if (at === this) return true; return false; }
  closest(sel) { for (let at = this; at; at = at.parentElement) if (at.nodeType === 1 && at.matches(sel)) return at; return null; }
  replaceChildren(...nodes) { for (const c of [...this.childNodes]) c.remove(); this.append(...nodes); }
  normalize() {
    for (const c of [...this.childNodes]) {
      if (c.nodeType === 1) c.normalize();
      else if (c.nodeType === 3 && !c.data) c.remove();
    }
    for (let k = this.childNodes.length - 1; k > 0; k--) {
      const a = this.childNodes[k - 1], b = this.childNodes[k];
      if (a.nodeType === 3 && b.nodeType === 3) { a.data += b.data; b.remove(); }
    }
  }
  querySelector(sel) { return find(this, sel); }
  matches(sel) { return this.nodeType === 1 && tagList(sel).has(this.localName); }
  get innerHTML() { return this.childNodes.map(serialize).join(''); }
}

class Text extends Node {
  constructor(doc, data) { super(doc); this.nodeType = 3; this.data = String(data); }
  get nodeValue() { return this.data; }
  get textContent() { return this.data; }
  set textContent(v) { this.data = String(v); }
  get length() { return this.data.length; }
}
class Comment extends Node {
  constructor(doc, data) { super(doc); this.nodeType = 8; this.data = data; }
}
class Fragment extends Node {
  constructor(doc) { super(doc); this.nodeType = 11; }
}
const shallow = (el) => { const c = new Element(el.ownerDocument, el.localName); for (const [k, v] of el.attrs) c.attrs.set(k, v); return c; };
class Element extends Node {
  constructor(doc, name) {
    super(doc);
    this.nodeType = 1;
    this.localName = name.toLowerCase();
    this.tagName = name.toUpperCase();
    this.attrs = new Map();
  }
  getAttribute(k) { return this.attrs.get(k.toLowerCase()) ?? null; }
  hasAttribute(k) { return this.attrs.has(k.toLowerCase()); }
  setAttribute(k, v) { this.attrs.set(k.toLowerCase(), String(v)); }
  removeAttribute(k) { this.attrs.delete(k.toLowerCase()); }
  get className() { return this.getAttribute('class') ?? ''; }
  set className(v) { this.setAttribute('class', v); }
  get style() {
    const st = {};
    for (const decl of (this.getAttribute('style') ?? '').split(';')) {
      const at = decl.indexOf(':');
      if (at > 0) st[camel(decl.slice(0, at))] = decl.slice(at + 1).trim();
    }
    return st;
  }
  get outerHTML() { return serialize(this); }
}

function serialize(n) {
  if (n.nodeType === 3) return n.parentNode?.nodeType === 1 && RAW.has(n.parentNode.localName) ? n.data : escText(n.data);
  if (n.nodeType === 8) return `<!--${n.data}-->`;
  if (n.nodeType !== 1) return n.innerHTML;
  const attrs = [...n.attrs].map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
  return VOID.has(n.localName) ? `<${n.localName}${attrs}>` : `<${n.localName}${attrs}>${n.innerHTML}</${n.localName}>`;
}

// A selector of tag names only (p, h1, ul), the one kind this DOM reads besides ':scope > tag'.
function tagList(sel) {
  if (!/^[\w:-]+(\s*,\s*[\w:-]+)*$/.test(sel.trim())) throw new Error(`mini-dom: selector ${JSON.stringify(sel)} is not supported`);
  return new Set(sel.split(',').map((s) => s.trim().toLowerCase()));
}
function find(root, sel) {
  const direct = sel.match(/^:scope\s*>\s*([\w:-]+)$/);
  if (direct) return root.children.find((c) => c.localName === direct[1].toLowerCase()) ?? null;
  const names = tagList(sel);
  for (const c of root.children) {
    if (names.has(c.localName)) return c;
    const deep = find(c, sel);
    if (deep) return deep;
  }
  return null;
}

export class MiniDocument {
  constructor() { this.body = new Element(this, 'body'); this.body.parentNode = null; }
  createElement(name) { return new Element(this, name); }
  createTextNode(data) { return new Text(this, data); }
  createDocumentFragment() { return new Fragment(this); }
  createComment(data) { return new Comment(this, data); }
  createRange() { return new MiniRange(this); }
}

// Where a boundary sits in the tree: child indexes from the top down to its node, then its offset. A shorter list that
// is the start of a longer one comes first, as (el, k) comes before anything inside el's child k.
const place = (node, offset) => {
  const path = [offset];
  for (let at = node; at.parentNode; at = at.parentNode) path.unshift(at.parentNode.childNodes.indexOf(at));
  return path;
};
const order = (a, b) => {
  for (let k = 0; k < Math.min(a.length, b.length); k++) if (a[k] !== b[k]) return a[k] < b[k] ? -1 : 1;
  return Math.sign(a.length - b.length);
};
// A text boundary as an element one: the text is split there and the boundary goes between the two parts.
const splitText = (node, offset) => {
  if (node.nodeType !== 3) return [node, offset];
  const rest = new Text(node.ownerDocument, node.data.slice(offset));
  node.data = node.data.slice(0, offset);
  node.after(rest);
  return [node.parentNode, node.parentNode.childNodes.indexOf(rest)];
};

export class MiniRange {
  static START_TO_START = 0;
  static START_TO_END = 1;
  static END_TO_END = 2;
  static END_TO_START = 3;
  constructor(doc) { this.doc = doc; this.startContainer = this.endContainer = doc.body; this.startOffset = this.endOffset = 0; }
  get collapsed() { return this.startContainer === this.endContainer && this.startOffset === this.endOffset; }
  setStart(node, offset) { this.startContainer = node; this.startOffset = offset; if (order(place(node, offset), place(this.endContainer, this.endOffset)) > 0) this.setEnd(node, offset); }
  setEnd(node, offset) { this.endContainer = node; this.endOffset = offset; if (order(place(this.startContainer, this.startOffset), place(node, offset)) > 0) { this.startContainer = node; this.startOffset = offset; } }
  setStartAfter(node) { this.setStart(node.parentNode, node.parentNode.childNodes.indexOf(node) + 1); }
  collapse(toStart = false) {
    if (toStart) { this.endContainer = this.startContainer; this.endOffset = this.startOffset; } else { this.startContainer = this.endContainer; this.startOffset = this.endOffset; }
  }
  selectNodeContents(node) {
    this.startContainer = this.endContainer = node;
    this.startOffset = 0;
    this.endOffset = node.nodeType === 3 ? node.data.length : node.childNodes.length;
  }
  compareBoundaryPoints(how, other) {
    const mine = how === 0 || how === 3 ? place(this.startContainer, this.startOffset) : place(this.endContainer, this.endOffset);
    const theirs = how === 0 || how === 1 ? place(other.startContainer, other.startOffset) : place(other.endContainer, other.endOffset);
    return order(mine, theirs);
  }
  toString() { return this.collapsed ? '' : this.cloneText(); }
  cloneText() {
    const from = place(this.startContainer, this.startOffset), to = place(this.endContainer, this.endOffset);
    let out = '';
    const walk = (n) => {
      if (n.nodeType === 3) {
        const at = place(n, 0), end = place(n, n.data.length);
        if (order(end, from) <= 0 || order(at, to) >= 0) return;
        const a = n === this.startContainer ? this.startOffset : 0, b = n === this.endContainer ? this.endOffset : n.data.length;
        out += n.data.slice(a, b);
      } else n.childNodes.forEach(walk);
    };
    let top = this.startContainer;
    while (top.parentNode) top = top.parentNode;
    walk(top);
    return out;
  }
  // Take what the range holds out of the tree into a fragment; elements it holds only part of are cloned (with their
  // attributes) around the part. The range ends collapsed where the contents were.
  extractContents() {
    const frag = new Fragment(this.doc);
    if (this.collapsed) return frag;
    let [ec, eo] = splitText(this.endContainer, this.endOffset);
    const [sc, so] = splitText(this.startContainer, this.startOffset);
    // Splitting the start's text put a node before an end in the same parent: the end moves with it, as a live range's would.
    if (this.startContainer.nodeType === 3 && ec === sc && eo >= so) eo++;
    let ca = sc;
    while (!ca.contains(ec)) ca = ca.parentNode;
    // The child of ca holding a boundary, and a clone of the part of it on the range's side.
    const side = (node, offset, start) => {
      if (node === ca) return [null, null];
      let part = shallow(node);
      part.append(...(start ? node.childNodes.slice(offset) : node.childNodes.slice(0, offset)));
      while (node.parentNode !== ca) {
        const up = node.parentNode, k = up.childNodes.indexOf(node), wrap = shallow(up);
        if (start) wrap.append(part, ...up.childNodes.slice(k + 1)); else wrap.append(...up.childNodes.slice(0, k), part);
        part = wrap;
        node = up;
      }
      return [node, part];
    };
    const [left, leftPart] = side(sc, so, true);
    const [right, rightPart] = side(ec, eo, false);
    const from = left ? ca.childNodes.indexOf(left) + 1 : so;
    const to = right ? ca.childNodes.indexOf(right) : eo;
    const middle = ca.childNodes.slice(from, to);
    frag.append(...[leftPart, ...middle, rightPart].filter(Boolean));
    const at = left ? ca.childNodes.indexOf(left) + 1 : so;
    this.startContainer = this.endContainer = ca;
    this.startOffset = this.endOffset = at;
    return frag;
  }
  deleteContents() { this.extractContents(); }
  // Put a node (a fragment gives its children) at the start; a collapsed range then holds what went in, as a browser's does.
  insertNode(node) {
    const [parent, offset] = splitText(this.startContainer, this.startOffset);
    const count = node instanceof Fragment ? node.childNodes.length : 1;
    parent.insertAt(parent.childNodes[offset] ?? null, [node]);
    this.startContainer = parent;
    this.startOffset = offset;
    if (this.collapsed || order(place(this.endContainer, this.endOffset), place(parent, offset + count)) < 0) { this.endContainer = parent; this.endOffset = offset + count; }
  }
}

export class MiniSelection {
  constructor() { this.range = null; }
  get rangeCount() { return this.range ? 1 : 0; }
  get isCollapsed() { return !this.range || this.range.collapsed; }
  get anchorNode() { return this.range?.startContainer ?? null; }
  get anchorOffset() { return this.range?.startOffset ?? 0; }
  getRangeAt() { return this.range; }
  addRange(r) { this.range = r; }
  removeAllRanges() { this.range = null; }
  collapse(node, offset) { const r = new MiniRange(node.ownerDocument); r.setStart(node, offset); r.collapse(true); this.range = r; }
  toString() { return this.range ? this.range.toString() : ''; }
}

// Each part stops where the next must start, so no characters can be taken two ways: a tag name runs to a space, / or >,
// its attributes start at that space or / and take quoted values whole. A tag left open (no >) is text, in linear time.
const TOKEN = /<!--([\s\S]*?)(?:-->|$)|<[!?]([^>]*)>?|<\/([a-z][^\s/>]*)(?:[\s/][^>]*)?>|<([a-z][^\s/>]*)([\s/](?:"[^"]*"|'[^']*'|[^"'>])*)?>|([^<]+|<)/gi;
const ATTR = /([^\s=/>"']+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g;

// Parse html into a new document's body, as DOMParser.parseFromString(html, 'text/html') would for clipboard HTML.
export function parseHtml(html) {
  const doc = new MiniDocument();
  const stack = [doc.body];
  const top = () => stack.at(-1);
  const closeTo = (name) => { const k = stack.findLastIndex((e) => e.localName === name); if (k > 0) stack.length = k; };
  const open = (name) => stack.some((e, k) => k > 0 && e.localName === name);
  const src = String(html ?? '');
  const re = new RegExp(TOKEN);
  for (let m = re.exec(src); m; m = re.exec(src)) {
    let [, comment, bogus, end, start, attrs, text] = m;
    if (comment !== undefined) top().append(doc.createComment(comment));
    else if (bogus !== undefined) top().append(doc.createComment(bogus));
    else if (end !== undefined) { const name = end.toLowerCase(); if (!IGNORED.has(name) && open(name)) closeTo(name); }
    else if (start !== undefined) {
      const name = start.toLowerCase();
      if (IGNORED.has(name)) continue;
      if (CLOSES_P.has(name) && open('p')) closeTo('p');
      if (name === 'li' && open('li')) closeTo('li');
      if (name === 'tr' && open('tr')) closeTo('tr');
      if ((name === 'td' || name === 'th') && (open('td') || open('th'))) closeTo(open('td') ? 'td' : 'th');
      const el = doc.createElement(name);
      for (const [, key, raw] of (attrs || '').matchAll(ATTR)) {
        if (el.hasAttribute(key)) continue;
        const v = raw === undefined ? '' : /^(["']).*\1$/s.test(raw) ? raw.slice(1, -1) : raw;
        el.setAttribute(key, decodeHtmlEntities(v));
      }
      top().append(el);
      if (VOID.has(name)) continue;
      if (RAW.has(name)) {
        const close = new RegExp(`</${name}[\\s/>]`, 'ig');
        close.lastIndex = re.lastIndex;
        const hit = close.exec(src);
        const body = src.slice(re.lastIndex, hit ? hit.index : src.length);
        const value = name === 'textarea' || name === 'title' ? decodeHtmlEntities(body) : body;
        if (value) el.append(name === 'textarea' ? value.replace(/^\n/, '') : value);
        re.lastIndex = hit ? src.indexOf('>', hit.index) + 1 || src.length : src.length;
        continue;
      }
      stack.push(el);
    } else {
      const t = top();
      // A < with no > after it starts no tag, nor does any later one: the rest is text, read once.
      if (text === '<' && src.indexOf('>', m.index) < 0) { text = src.slice(m.index); re.lastIndex = src.length; }
      let value = decodeHtmlEntities(text);
      if (t.localName === 'pre' && !t.childNodes.length) value = value.replace(/^\n/, '');
      if (value) t.append(value);
    }
  }
  return doc;
}

// A DOMParser for globalThis in a check: parseFromString gives a document whose body holds the parsed HTML.
export class MiniDOMParser {
  parseFromString(html) { return parseHtml(html); }
}
