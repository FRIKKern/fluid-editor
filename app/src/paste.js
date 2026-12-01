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

import { safeUrl } from './markdown.js';

const STRIKE = 'text-decoration: line-through;';
const MARK = 'background: #7676764D; padding: 3px 0px; margin: -3px 0px; color: inherit;';
const BLOCK_TAGS = new Set(['P', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'TABLE', 'SECTION', 'ARTICLE', 'HEADER', 'FOOTER']);

// A style carries a mark on any tag, and a b or i set to normal has none. Weight 500 up is bold.
const WEIGHT = /^(bold(er)?|[5-9]\d\d)$/;
function inline(doc, node, out) {
  if (node.nodeType === 3) { out.push(doc.createTextNode(node.textContent.replace(/\s+/g, ' '))); return; }
  if (node.nodeType !== 1) return;
  const tag = node.tagName.toUpperCase();
  if (tag === 'BR') { out.push(doc.createElement('br')); return; }
  if (tag === 'IMG' || tag === 'SCRIPT' || tag === 'STYLE') return;
  let nodes = [];
  for (const c of node.childNodes) inline(doc, c, nodes);
  const wrap = (el) => { el.append(...nodes); nodes = [el]; };
  const st = node.style, deco = st?.textDecoration || '';
  if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL' || deco.includes('line-through')) { const s = doc.createElement('span'); s.setAttribute('style', STRIKE); wrap(s); }
  if (tag === 'U' || deco.includes('underline')) wrap(doc.createElement('u'));
  if (st?.fontStyle ? st.fontStyle === 'italic' : tag === 'I' || tag === 'EM') wrap(doc.createElement('em'));
  if (st?.fontWeight ? WEIGHT.test(st.fontWeight) : tag === 'B' || tag === 'STRONG') wrap(doc.createElement('strong'));
  if (tag === 'MARK') { const m = doc.createElement('mark'); m.setAttribute('style', MARK); wrap(m); }
  if (tag === 'A') {
    const a = doc.createElement('a');
    if (node.getAttribute('target')) a.setAttribute('target', node.getAttribute('target'));
    if (node.getAttribute('href') && safeUrl(node.getAttribute('href'))) a.setAttribute('href', node.getAttribute('href'));
    wrap(a);
  }
  out.push(...nodes);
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

// Turn the children of `root` into a list of top-level blocks.
function blocks(doc, root) {
  const out = [];
  let loose = [];
  const flush = () => { if (loose.length) { const p = block(doc, 'p', loose); if (p.textContent.trim() || p.querySelector('br')) out.push(p); loose = []; } };
  for (const node of root.childNodes) {
    const tag = node.nodeType === 1 ? node.tagName.toUpperCase() : '';
    if (!BLOCK_TAGS.has(tag)) { inline(doc, node, loose); continue; }
    flush();
    if (/^H[1-4]$/.test(tag)) { const a = []; for (const c of node.childNodes) inline(doc, c, a); out.push(block(doc, tag.toLowerCase(), a)); continue; }
    if (tag === 'PRE') { const pre = doc.createElement('pre'); const code = doc.createElement('code'); code.textContent = node.textContent; pre.append(code); out.push(pre); continue; }
    if (tag === 'TABLE') { out.push(block(doc, 'p', [doc.createTextNode(node.textContent.replace(/\s+/g, ' ').trim())])); continue; }
    if (tag === 'UL' || tag === 'OL') {
      const list = doc.createElement(tag.toLowerCase());
      list.setAttribute('data-rte-list', 'default');
      const marker = String(node.className || '').match(/\bfe-list-(?:check|arrow|dash|circled|accent)\b/g); // a list's marker class (list-markers.js) stays
      if (marker) list.className = marker.join(' ');
      for (const li of node.children) {
        const item = doc.createElement('li');
        const inner = blocks(doc, li);
        item.append(...(inner.length ? inner : [block(doc, 'p', [])]));
        list.append(item);
      }
      out.push(list);
      continue;
    }
    if (tag === 'BLOCKQUOTE') { const q = doc.createElement('blockquote'); q.append(...blocks(doc, node)); out.push(q); continue; }
    const inner = [...node.childNodes].some((c) => c.nodeType === 1 && BLOCK_TAGS.has(c.tagName.toUpperCase()));
    if (inner) { out.push(...blocks(doc, node)); continue; }
    const a = []; for (const c of node.childNodes) inline(doc, c, a);
    const p = block(doc, 'p', a);
    out.push(p);
  }
  flush();
  return out;
}

// The cleaned blocks for a paste: HTML when the clipboard has it, else plain text.
export function cleanPaste(doc, html, text) {
  if (html) {
    const parsed = new DOMParser().parseFromString(html, 'text/html');
    return blocks(doc, parsed.body);
  }
  return String(text || '').split(/\r?\n/).filter((line) => line.trim()).map((line) => block(doc, 'p', [doc.createTextNode(line.replace(/\s+/g, ' '))]));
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
  } else if (insideParagraph(range, root) && nodes.every((n) => n.matches('p, h1, h2, h3, h4, ul, ol'))) {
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
