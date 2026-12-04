// Two more inline marks while writing (ours, not read on the oracle; text-inlinemark.js calls them, and the developer menu's
// Smart punctuation turns them off with the others). Closing ==words== wraps them in the Text Highlight the bar's Highlight
// button makes; closing `words` sets them as inline code, in the Monospace font. Same rules as **words**: the opening marks
// follow a space, a line start or an opening bracket, and the words neither start nor end with a space, so a == in a sum
// or a lone ` in a sentence stays as typed.

export const MORE_MARKS = {
  highlight: { mark: '==', re: /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/, test: (e) => e.classList.contains('sqsrte-text-highlight') },
  code: { mark: '`', re: /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/, test: (e) => e.tagName === 'CODE' },
};

// The mark a closed run at the end of the text before the caret asks for: { kind, words }, or null.
export function moreMark(before) {
  for (const [kind, { re }] of Object.entries(MORE_MARKS)) {
    const m = before.match(re);
    if (m) return { kind, words: m[2] };
  }
  return null;
}

// The element the words go in: the bar's Highlight, a new id each time (text-format.js addHighlight), or <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView.crypto || crypto).randomUUID());
  return el;
}

// The `count` letters of text node `node` from `from` go in a new `kind` element; returns it. A highlight at a paragraph's
// end is followed by a <br>, as the bar's (CAP-E4FRESH3.json).
export function wrapLetters(doc, node, from, count, kind) {
  const words = node.splitText(from);
  const rest = words.splitText(count);
  const el = wrapFor(kind, doc);
  words.replaceWith(el);
  el.append(words);
  if (!rest.length) {
    const end = !rest.nextSibling;
    rest.remove();
    if (end && kind === 'highlight') el.after(doc.createElement('br'));
  }
  return el;
}

// The letters typed right after the change landed at the end of the new element: they go after it, plain.
export function typedOut(root, sel, count, kind) {
  const t = sel.anchorNode, at = sel.anchorOffset;
  if (!sel.isCollapsed || t?.nodeType !== 3 || at !== t.length || at < count) return;
  let el = t.parentElement;
  while (el && el !== root && !MORE_MARKS[kind].test(el)) el = el.parentElement;
  if (!el || el === root) return;
  const r = t.ownerDocument.createRange();
  r.selectNodeContents(el);
  r.setStart(t, at);
  if (r.toString()) return;
  const out = t.splitText(at - count);
  if (!t.length) t.remove();
  const next = el.nextSibling;
  if (next?.nodeType === 3) { next.insertData(0, out.data); out.remove(); sel.collapse(next, count); return; }
  el.after(out);
  sel.collapse(out, count);
}
