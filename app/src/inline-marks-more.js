// Two more inline marks while writing (ours, not read on the oracle; text-inlinemark.js runs them with the others): closing
// ==words== wraps them in the Text Highlight the bar's Highlight button makes (text-format.js addHighlight, drawn in the
// theme's Text Highlight colour by text-highlight.js), closing `words` sets them as inline <code>, the Monospace font for a
// run. The opening marks follow a space, a line start or an opening bracket and the words neither start nor end with a
// space, so a == b == c and a lone ` stay as typed.

// kind: the typed marks, the element a run of that kind sits in.
export const MORE_MARKS = {
  highlight: { mark: '==', test: (e) => e.tagName === 'SPAN' && e.classList.contains('sqsrte-text-highlight') },
  code: { mark: '`', test: (e) => e.tagName === 'CODE' },
};

const RULES = [
  ['highlight', /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/],
  ['code', /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/],
];

// The kind a closed run at the end of the text before the caret asks for: { kind, words }, or null.
export function moreMark(before) {
  for (const [kind, re] of RULES) {
    const m = before.match(re);
    if (m) return { kind, words: m[2] };
  }
  return null;
}

// The element the words go in, as the bar would make it: a highlight with a new id each time, or a <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || crypto).randomUUID());
  return el;
}

// The letters typed right after the change landed at the end of the new element: they move out after it, plain.
export function plainAfter(sel, kind, count) {
  const t = sel.anchorNode, at = sel.anchorOffset, el = t?.parentElement;
  if (t?.nodeType !== 3 || !el || !MORE_MARKS[kind].test(el) || at !== t.length || t.nextSibling || at < count) return;
  const tail = at === count ? t : t.splitText(at - count);
  el.after(tail);
  sel.collapse(tail, tail.length);
}
