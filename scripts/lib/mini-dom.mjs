// A small DOM for plain-Node checks of code written for the browser's DOM (paste.js cleanPaste), with no install.
// It builds a tree from HTML the way a browser does for well-formed clipboard HTML, and only that far:
//   kept      elements, text, comments; void elements; raw text in script, style, title, textarea, xmp, iframe,
//             noembed, noframes; a newline right after <pre> or <textarea> dropped; entities decoded (html-entities.js)
//   implied   a block start closes an open <p>; <li> closes an open <li>, <tr> an open <tr>, <td>/<th> an open cell;
//             an end tag closes up to its open element and is dropped when none is open; html, head and body tags are
//             dropped and their content goes in body, so a <meta> or <title> before the body is in body here
//   not done  the adoption agency (misnested marks), table foster parenting and implied tbody, foreign content rules
// Elements give tagName in upper case, attributes in the order set, style parsed from the style attribute (camelCase
// names, values as written), className, children, append, remove, normalize, textContent, outerHTML and innerHTML
// (serialized as a browser does: &amp; &lt; &gt; &nbsp; in text, &amp; &quot; &nbsp; in attributes), and
// querySelector and matches for one tag name or a comma list of them, and querySelector(':scope > tag'). Browser behaviour itself stays with the
// browser checks (npm run paste-check in CI's browser-checks).
import { decodeHtmlEntities } from '../../app/src/html-entities.js';

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const RAW = new Set(['script', 'style', 'title', 'textarea', 'xmp', 'iframe', 'noembed', 'noframes']);
const CLOSES_P = new Set(['address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figcaption', 'figure', 'footer', 'form',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'menu', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'ul', 'li', 'dd', 'dt']);
const IGNORED = new Set(['html', 'head', 'body']);

const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/ /g, '&nbsp;');
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/ /g, '&nbsp;');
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
  append(...nodes) {
    for (const n of nodes) {
      if (n instanceof Fragment) { this.append(...n.childNodes); continue; }
      const node = typeof n === 'string' ? new Text(this.ownerDocument, n) : n;
      node.remove();
      node.parentNode = this;
      this.childNodes.push(node);
    }
  }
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
}

const TOKEN = /<!--([\s\S]*?)(?:-->|$)|<[!?]([^>]*)>?|<\/([a-z][^\s/>]*)[^>]*>|<([a-z][^\s/>]*)((?:\s*(?:"[^"]*"|'[^']*'|[^"'>])*?)?)\s*(\/?)>|([^<]+|<)/gi;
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
    const [, comment, bogus, end, start, attrs, , text] = m;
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
