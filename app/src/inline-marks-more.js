// Two more inline marks while writing (ours, not read on the oracle), beside text-inlinemark.js's Bold, Italic and Strike:
// closing ==words== wraps them in the Text Highlight the bar's Highlight button makes, closing `words` sets them as inline
// code in the paragraph's Monospace font. The same rules: the opening marks follow a space, a line start or an opening
// bracket, and the words neither start nor end with a space, so 'a == b ==' and a lone ` stay as typed.

export const MORE_MARKS = {
  highlight: { mark: '==', re: /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/, test: (e) => e.classList?.contains('sqsrte-text-highlight') },
  code: { mark: '`', re: /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/, test: (e) => e.tagName === 'CODE' },
};

// The mark a closed run at the end of the text before the caret asks for: { kind, mark, words }, or null.
export function moreMark(before) {
  for (const [kind, { mark, re }] of Object.entries(MORE_MARKS)) {
    const m = before.match(re);
    if (m) return { kind, mark, words: m[2] };
  }
  return null;
}

// The element the words go in: the Highlight button's span (a new id each time), or an inline <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || crypto).randomUUID());
  return el;
}

// The letters typed right after, when they landed at the end of the new mark, go after it, plain.
export function leaveMark(sel, count, kind) {
  const t = sel.anchorNode, el = t?.parentElement;
  if (t?.nodeType !== 3 || sel.anchorOffset !== t.length || t.length < count || !el || !MORE_MARKS[kind].test(el) || el.lastChild !== t) return;
  const typed = t.length === count ? t : t.splitText(t.length - count);
  const next = el.nextSibling;
  if (next?.nodeType === 3) { next.insertData(0, typed.data); typed.remove(); sel.collapse(next, count); return; }
  el.after(typed);
  sel.collapse(typed, count);
}
