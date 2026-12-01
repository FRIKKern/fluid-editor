// Two more inline marks while writing (ours, not read on the oracle; text-inlinemark.js runs them with **words**). Closing
// ==words== wraps them in the Text Highlight the bar's Highlight button makes (text-format.js addHighlight), and `words`
// sets them as inline code in the Monospace style's font (site.css). The same rules as Bold: the opening marks follow a
// space, a line start or an opening bracket and the words neither start nor end with a space, so a == b == stays.
export const MORE_MARKS = [
  ['highlight', '==', /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/],
  ['code', '`', /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/],
];

// The run closed at the end of the text before the caret: { kind, mark, words }, or null.
export function moreMark(before) {
  for (const [kind, mark, re] of MORE_MARKS) {
    const m = before.match(re);
    if (m) return { kind, mark, words: m[2] };
  }
  return null;
}

// The element the words go in, and how to tell one already there.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || globalThis.crypto).randomUUID());
  return el;
}
export const isMore = (kind, e) => (kind === 'code' ? e.tagName === 'CODE' : e.classList.contains('sqsrte-text-highlight'));
