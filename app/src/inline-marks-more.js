// Two more inline marks while writing (ours, not read on the oracle; text-inlinemark.js runs them with the others, and the
// developer menu's Smart punctuation turns them off too). Closing ==words== wraps them in the Text Highlight the bar's
// Highlight button makes; closing `words` sets them as inline code in the Monospace font. The same rules as **words**: the
// opening marks follow a space, a line start or an opening bracket and the words neither start nor end with a space, so a == in
// a sum or a lone ` in a sentence stays as typed.
export const MORE_MARKS = {
  highlight: { mark: '==', re: /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/, test: (e) => e.tagName === 'SPAN' && e.classList.contains('sqsrte-text-highlight') },
  code: { mark: '`', re: /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/, test: (e) => e.tagName === 'CODE' },
};

// The more mark a closed run at the end of the text before the caret asks for: { kind, words }, or null.
export function moreMark(before) {
  for (const [kind, { re }] of Object.entries(MORE_MARKS)) {
    const m = before.match(re);
    if (m) return { kind, words: m[2] };
  }
  return null;
}

// The element the words go into: the bar's Text Highlight span with a new id, or <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || crypto).randomUUID());
  return el;
}

// Letters `from`..`from + length` of a text node into the kind's element. A highlight at a paragraph's end is followed by a
// <br>, as the bar's (text-format.js addHighlight). Returns the element.
export function wrapWords(doc, node, from, length, kind) {
  const r = doc.createRange();
  r.setStart(node, from);
  r.setEnd(node, from + length);
  const el = wrapFor(kind, doc);
  r.surroundContents(el);
  const next = el.nextSibling;
  if (kind === 'highlight' && (!next || (next.nodeType === 3 && !next.length && !next.nextSibling))) { next?.remove(); el.after(doc.createElement('br')); }
  return el;
}

// The letters typed right after the change go after the element, not in it.
export function typedOut(sel, count, kind) {
  const t = sel.anchorNode, off = sel.anchorOffset, el = t?.parentElement;
  if (t?.nodeType !== 3 || !el || !MORE_MARKS[kind]?.test(el) || off !== t.length || off <= count) return;
  const typed = t.splitText(off - count);
  if (el.nextSibling?.nodeType === 3) { el.nextSibling.insertData(0, typed.data); typed.remove(); sel.collapse(el.nextSibling, count); }
  else { el.after(typed); sel.collapse(typed, count); }
}
