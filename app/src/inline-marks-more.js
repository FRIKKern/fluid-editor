// Two more inline marks while writing (ours, not read on the oracle; text-inlinemark.js uses them with Bold and Italic).
// Closing ==words== wraps them in the Text Highlight the bar's Highlight button makes, closing `words` sets them as inline
// code in the Monospace font. The same rules as **words**: the opening marks follow a space, a line start or an opening
// bracket and the words neither start nor end with a space, so 'a == b ==' or a lone ` stays as typed.

// [kind, mark, rule, does an element already carry it]
export const MORE_MARKS = [
  ['highlight', '==', /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/, (e) => e.classList.contains('sqsrte-text-highlight')],
  ['code', '`', /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/, (e) => e.tagName === 'CODE'],
];

// The mark a closed run at the end of the text before the caret asks for: { kind, words }, or null.
export function moreMark(before) {
  for (const [kind, , re] of MORE_MARKS) {
    const m = before.match(re);
    if (m) return { kind, words: m[2] };
  }
  return null;
}

// The element the words go in: the bar's Highlight span with a new id, or <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || crypto).randomUUID());
  return el;
}
