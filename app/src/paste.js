// Paste cleanup (E5), the rules the oracle's text editor applies (parity/findings/PASTE.json):
//   blocks   p, div -> <p>; h1-h4 stay; h5, h6 -> <p>; ul/ol -> data-rte-list="default" with
//            li > p; blockquote -> blockquote > p; pre -> pre > code (whitespace kept);
//            a table -> one <p> with the cell text run together
//   inline   b, strong -> <strong>; i, em -> <em>; u stays; s, strike, del -> line-through span; a style
//            on any tag does the same, weight 500 up (PASTE.json, samples, marks by style), and b or i set to normal are none;
//            a keeps target and href only, and the href only when safeUrl passes it; br stays; mark gets the editor's highlight style;
//            img is dropped; every other tag (span, font, code, sup, sub, o:p) keeps only its text
//   text     inline styles, classes and alignment are dropped; runs of white space collapse
//   plain    one <p> per line; empty lines are dropped
// Ours, not read on the oracle (scripts/cases/search/paste-cleanup.mjs checks them in plain Node):
//   unsafe   script, style, frames, objects, svg, math, media, form fields, noscript, template and head tags go with their
//            text, in a table and a pre too; an a whose href safeUrl refuses (javascript:, data:, vbscript:) or that has
//            none keeps only its words; no attribute is copied but an a's target and href and a list's marker class;
//            a list with no items gives nothing, and a paste into a paragraph splits it only for lists that have items
//   wrapper  an inline tag holding whole blocks, as Google Docs' <b id="docs-internal-guid-..."> holds every paragraph,
//            gives its blocks, not one run-together paragraph, its own marks on each block's words
//   word     Word's list paragraphs (style mso-list: lN levelN) next to each other become one list, numbered when the
//            marker Word wrote reads as a number or letter, every level as one item; the marker (mso-list: Ignore) goes
//   fallback HTML that cleans to no words (a lone picture, a style) pastes the plain text instead; \r alone ends a line too

import { MARK_STYLE as MARK, safeUrl } from './markdown.js';

const STRIKE = 'text-decoration: line-through;';
const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'TABLE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER']);
// Tags whose text is never page text: code, styles, frames, embedded documents and pictures, form fields, head tags.
const DROP_TAGS = new Set(['IMG', 'SCRIPT', 'STYLE', 'TITLE', 'TEXTAREA', 'IFRAME', 'XMP', 'NOEMBED', 'NOFRAMES', 'NOSCRIPT', 'TEMPLATE', 'HEAD',
  'META', 'LINK', 'OBJECT', 'EMBED', 'SELECT', 'BUTTON', 'SVG', 'MATH', 'CANVAS', 'AUDIO', 'VIDEO']);
// Word's list marker (a bullet or "1." it writes before the words) sits in a span styled mso-list: Ignore.
const WORD_MARKER = /mso-list:\s*ignore/i;
const dropped = (node) => node.nodeType === 1 && (DROP_TAGS.has(node.tagName.toUpperCase()) || WORD_MARKER.test(node.getAttribute('style') || ''));
// The words of a node with the dropped tags left out, for a table or a pre that keeps only its text.
const textOf = (node) => (node.nodeType === 3 ? node.textContent : node.nodeType !== 1 || dropped(node) ? '' : [...node.childNodes].map(textOf).join(''));

// A style carries a mark on any tag, and a b or i set to normal has none. Weight 500 up is bold.
const WEIGHT = /^(bold(er)?|[5-9]\d\d)$/;
function inline(doc, node, out) {
  if (node.nodeType === 3) { out.push(doc.createTextNode(node.textContent.replace(/\s+/g, ' '))); return; }
  if (node.nodeType !== 1) return;
  const tag = node.tagName.toUpperCase();
  if (tag === 'BR') { out.push(doc.createElement('br')); return; }
  if (dropped(node)) return;
  const nodes = [];
  for (const c of node.childNodes) inline(doc, c, nodes);
  out.push(...marked(doc, node, tag, nodes));
}
// The nodes wrapped in the marks the tag or its style gives, and in a link when its href is safe.
function marked(doc, node, tag, nodes) {
  const wrap = (el) => { el.append(...nodes); nodes = [el]; };
  const st = node.style, deco = st?.textDecoration || '';
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || deco.includes('line-through')) { const s = doc.createElement('span'); s.setAttribute('style', STRIKE); wrap(s); }
  if (tag === 'U' || deco.includes('underline')) wrap(doc.createElement('u'));
  if (st?.fontStyle ? st.fontStyle === 'italic' : tag === 'I' || tag === 'EM') wrap(doc.createElement('em'));
  if (st?.fontWeight ? WEIGHT.test(st.fontWeight) : tag === 'B' || tag === 'STRONG') wrap(doc.createElement('strong'));
  if (tag === 'MARK') { const m = doc.createElement('mark'); m.setAttribute('style', MARK); wrap(m); }
  const href = tag === 'A' ? node.getAttribute('href') : null;
  if (href && safeUrl(href)) {
    const a = doc.createElement('a');
    if (node.getAttribute('target')) a.setAttribute('target', node.getAttribute('target'));
    a.setAttribute('href', href);
    wrap(a);
  }
  return nodes;
}

// Trim a block's edges and drop the space left where two spaces met across tags.
function tidy(el) {
  el.normalize();
  const texts = [];
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType === 3) texts.push(c); else walk(c); } };
  walk(el);
  for (const t of texts) t.textContent = t.textContent.replace(/ {2,}/g, ' ');
  let prevSpace = true;
  for (const t of texts) {
    let v = t.textContent;
    if (prevSpace) v = v.replace(/^ /, '');
    t.textContent = v;
    if (v) prevSpace = v.endsWith(' ');
  }
  for (let k = texts.length - 1; k >= 0; k--) { const t = texts[k]; if (!t.textContent) continue; t.textContent = t.textContent.replace(/ $/, ''); break; }
  return el;
}

function block(doc, tag, nodes) {
  const el = doc.createElement(tag);
  el.append(...nodes);
  return tidy(el);
}

// An inline tag (not a link) with a block inside it, as Google Docs wraps a whole copy in one <b>.
// A loop, not a call per level, so a deep nest of spans cannot run out of stack.
function holdsBlock(node) {
  const todo = [...node.childNodes];
  while (todo.length) {
    const c = todo.pop();
    if (c.nodeType !== 1 || dropped(c)) continue;
    if (BLOCK_TAGS.has(c.tagName.toUpperCase())) return true;
    todo.push(...c.childNodes);
  }
  return false;
}
const wrapper = (node, tag) => node.nodeType === 1 && tag !== 'A' && !BLOCK_TAGS.has(tag) && !dropped(node) && holdsBlock(node);
// A wrapper's own marks go on the words of each paragraph, heading, list item and quote it holds; a pre keeps its text bare.
function carryMarks(doc, node, tag, out) {
  const homes = (b) => (b.matches('p, h1, h2, h3, h4') ? [b] : b.matches('ul, ol, blockquote, li') ? [...b.children].flatMap(homes) : []);
  for (const home of out.flatMap(homes)) if (home.childNodes.length) home.append(...marked(doc, node, tag, [...home.childNodes]));
  return out;
}
// A Word list paragraph: its list and level from the style, and whether its marker reads as a number or letter.
const wordItem = (node, tag) => {
  if (tag !== 'P') return null;
  const m = (node.getAttribute('style') || '').match(/mso-list:\s*(l\d+)\s+level\d+/i);
  if (!m) return null;
  let mark = '';
  const seek = (n) => { for (const c of n.childNodes) { if (mark || c.nodeType !== 1) continue; if (WORD_MARKER.test(c.getAttribute('style') || '')) mark = c.textContent.trim(); else seek(c); } };
  seek(node);
  return { list: m[1].toLowerCase(), ordered: /^\(?(?:\d+|[a-z]|[ivxlcdm]+)[.)]/i.test(mark) };
};
const between = (node) => node.nodeType === 8 || (node.nodeType === 3 && !node.textContent.trim());

// Turn the children of `root` into a list of top-level blocks. `wraps` counts the wrappers opened on the way here: past
// MAX_WRAPS a wrapper's words run together as before, so a deep nest cannot run out of stack (Chrome's parser stops at 512).
const MAX_WRAPS = 256;
function blocks(doc, root, wraps = 0) {
  const out = [];
  let loose = [];
  let word = null; // the Word list being filled: { key, el }
  const flush = () => { if (loose.length) { const p = block(doc, 'p', loose); if (p.textContent.trim() || p.querySelector('br')) out.push(p); loose = []; } };
  for (const node of root.childNodes) {
    const tag = node.nodeType === 1 ? node.tagName.toUpperCase() : '';
    const item = wordItem(node, tag);
    if (item) {
      flush();
      const key = `${item.list} ${item.ordered}`;
      if (word?.key !== key) {
        const el = doc.createElement(item.ordered ? 'ol' : 'ul');
        el.setAttribute('data-rte-list', 'default');
        out.push(el);
        word = { key, el };
      }
      const li = doc.createElement('li');
      const a = []; for (const c of node.childNodes) inline(doc, c, a);
      li.append(block(doc, 'p', a));
      word.el.append(li);
      continue;
    }
    if (word && between(node)) continue;
    word = null;
    if (wraps < MAX_WRAPS && wrapper(node, tag)) { flush(); out.push(...carryMarks(doc, node, tag, blocks(doc, node, wraps + 1))); continue; }
    if (!BLOCK_TAGS.has(tag)) { inline(doc, node, loose); continue; }
    flush();
    if (/^H[1-4]$/.test(tag)) { const a = []; for (const c of node.childNodes) inline(doc, c, a); out.push(block(doc, tag.toLowerCase(), a)); continue; }
    if (tag === 'PRE') { const pre = doc.createElement('pre'); const code = doc.createElement('code'); code.textContent = textOf(node); pre.append(code); out.push(pre); continue; }
    if (tag === 'TABLE') { out.push(block(doc, 'p', [doc.createTextNode(textOf(node).replace(/\s+/g, ' ').trim())])); continue; }
    if (tag === 'UL' || tag === 'OL') {
      const list = doc.createElement(tag.toLowerCase());
      list.setAttribute('data-rte-list', 'default');
      const marker = String(node.className || '').match(/\bfe-list-(?:check|arrow|dash|circled|accent)\b/g); // a list's marker class (list-markers.js) stays
      if (marker) list.className = marker.join(' ');
      for (const li of node.children) {
        if (dropped(li)) continue; // a script or style inside a list is no item
        const item = doc.createElement('li');
        const inner = blocks(doc, li);
        item.append(...(inner.length ? inner : [block(doc, 'p', [])]));
        list.append(item);
      }
      if (list.childElementCount) out.push(list); // a list with no items gives nothing
      continue;
    }
    if (tag === 'BLOCKQUOTE') { const q = doc.createElement('blockquote'); q.append(...blocks(doc, node)); out.push(q); continue; }
    if (holdsBlock(node)) { out.push(...blocks(doc, node)); continue; }
    const a = []; for (const c of node.childNodes) inline(doc, c, a);
    const p = block(doc, 'p', a);
    out.push(p);
  }
  flush();
  return out;
}

// The cleaned blocks for a paste: HTML when the clipboard has it and it holds words, else plain text.
export function cleanPaste(doc, html, text) {
  if (html) {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    const out = blocks(doc, parsed.body);
    if (out.some((n) => n.textContent.trim()) || !String(text || '').trim()) return out;
  }
  return String(text || '').split(/\r\n?|\n/).filter((line) => line.trim()).map((line) => block(doc, 'p', [doc.createTextNode(line.replace(/\s+/g, ' '))]));
}

// Cmd+Shift+V (Ctrl+Shift+V elsewhere) pastes plain words, as Chrome does in plain fields: the paste event does not say
// Shift was held, so the keydown is noted here and a paste within a second of it drops the clipboard's HTML. Any other
// keydown forgets it, so a plain Cmd+V after keeps today's cleaned paste. Ours, not read on the oracle.
let plainAt = -Infinity;
export function notePlainPaste(e) {
  const v = e.code === 'KeyV' || String(e.key).toLowerCase() === 'v';
  plainAt = v && (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey ? Date.now() : -Infinity;
}
export const plainPaste = () => Date.now() - plainAt < 1000;

// A clipboard holding one web address (http, https or mailto, nothing else) pasted over selected words
// links them, as Link > Enter would. Returns the href, or null when the paste goes on as usual.
export function linkPaste(plain, sel) {
  if (!sel?.rangeCount || sel.isCollapsed || !sel.toString().trim()) return null;
  const href = String(plain || '').trim();
  if (/\s/.test(href) || !/^(?:https?:\/\/[^/?#\s]+|mailto:[^\s@]+@[^\s@]+)/i.test(href) || !safeUrl(href)) return null;
  return href;
}

// Insert the cleaned blocks at the selection. Measured on the oracle for a paste over the whole
// content and into a paragraph or heading; other content goes after the block.
const insideParagraph = (range, root) => {
  const at = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  const p = at.closest('p, h1, h2, h3, h4');
  return p && root.contains(p) ? p : null;
};
// A paste into a paragraph (PASTESPLIT.json) or a heading (CAP-E5HEAD.json): the first block loses its
// type and joins the text before the caret, for a list that is its first item. The last block keeps its
// type and takes the text after the caret. Blocks between stay whole. The caret ends right after the
// pasted text.
const textHome = (block) => {
  if (!block.matches('ul, ol')) return block;
  const li = block.lastElementChild;
  return li.querySelector(':scope > p') || li;
};
function splitInto(doc, para, range, nodes, sel) {
  const tail = doc.createRange();
  tail.selectNodeContents(para);
  tail.setStart(range.startContainer, range.startOffset);
  const rest = [...tail.extractContents().childNodes];
  const blocks = [...nodes];
  const first = blocks[0];
  let joins;
  if (first.matches('ul, ol')) {
    const li = first.firstElementChild;
    joins = [...(li.querySelector(':scope > p') || li).childNodes];
    li.remove();
    if (!first.childElementCount) blocks.shift();
  } else {
    joins = [...first.childNodes];
    blocks.shift();
  }
  para.append(...joins);
  const home = blocks.length ? textHome(blocks.at(-1)) : para;
  // A list into a list item adds items beside it, whatever its own kind (CAP-E5WHERE.json).
  const item = para.parentElement.tagName === 'LI' ? para.parentElement : null;
  if (item && nodes.length === 1 && blocks.length && first.matches('ul, ol')) item.after(...first.children);
  else para.after(...blocks);
  const at = home.childNodes.length;
  home.append(...rest);
  sel.collapse(home, at);
}
// A selection over several blocks closes up: the first block keeps its type and takes what's left of the last.
const blockOf = (node, root) => {
  const b = (node.nodeType === 1 ? node : node.parentElement).closest('p, h1, h2, h3, h4, pre');
  return b && root.contains(b) ? b : null;
};
function closeUp(range, root, from, to) {
  const home = from.querySelector('code') ?? from;
  const at = home.childNodes.length;
  home.append(...to.childNodes);
  let gone = to;
  while (gone.parentElement !== root && gone.parentElement.children.length === 1) gone = gone.parentElement;
  gone.remove();
  range.setStart(home, at);
  range.collapse(true);
}
export function insertPaste(doc, root, sel, nodes, plain = '') {
  if (!sel.rangeCount || !nodes.length) return;
  const range = sel.getRangeAt(0);
  const all = doc.createRange();
  all.selectNodeContents(root);
  const whole = range.compareBoundaryPoints(Range.START_TO_START, all) <= 0 && range.compareBoundaryPoints(Range.END_TO_END, all) >= 0;
  const from = blockOf(range.startContainer, root), to = blockOf(range.endContainer, root);
  range.deleteContents();
  if (!whole && from && to && from !== to) closeUp(range, root, from, to);
  // Monospace takes the plain text as it is, in place (CAP-E5WHERE.json).
  if (!whole && from?.matches('pre') && plain) {
    const text = doc.createTextNode(plain);
    range.insertNode(text);
    sel.collapse(text, text.length);
    return;
  }
  if (whole || !root.textContent.trim()) {
    root.replaceChildren(...nodes);
  } else if (insideParagraph(range, root) && nodes.every((n) => n.matches('p, h1, h2, h3, h4') || (n.matches('ul, ol') && n.firstElementChild))) {
    splitInto(doc, insideParagraph(range, root), range, nodes, sel);
    return;
  } else if (nodes.length === 1 && nodes[0].tagName === 'P') {
    const kids = [...nodes[0].childNodes];
    const frag = doc.createDocumentFragment();
    frag.append(...kids);
    range.insertNode(frag);
    if (kids.length) {
      range.setStartAfter(kids.at(-1));
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
      return;
    }
  } else {
    let at = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
    while (at.parentElement && at.parentElement !== root) at = at.parentElement;
    at.after(...nodes);
  }
  sel.collapse(root, root.childNodes.length);
}
