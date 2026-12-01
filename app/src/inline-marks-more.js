// Two more inline marks while writing (ours, not read on the oracle; text-inlinemark.js applies them): closing ==words==
// wraps them in the Text Highlight the bar's Highlight button makes, and closing `words` sets them as inline code in the
// Monospace font. The same rules as **words**: the opening marks follow a space, a line start or an opening bracket and the
// words neither start nor end with a space, so a == in a sum or a lone ` stays as typed.

// [kind, mark, the closed run at the end, what an element of the kind matches]
export const MORE_MARKS = [
  ['highlight', '==', /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/, '.sqsrte-text-highlight'],
  ['code', '`', /(^|[\s([{“‘])`([^\s`](?:[^`]*[^\s`])?)`$/, 'code'],
];

// The mark a closed run at the end of the text before the caret asks for: { kind, mark, words }, or null.
export function moreMark(before) {
  for (const [kind, mark, re] of MORE_MARKS) {
    const m = before.match(re);
    if (m) return { kind, mark, words: m[2] };
  }
  return null;
}

// The element that wraps the words: the bar's highlight span with a new id, or an inline <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || crypto).randomUUID());
  return el;
}

// The selector an element of the kind matches, or null for a kind not here.
export const moreSelector = (kind) => MORE_MARKS.find((r) => r[0] === kind)?.[3] ?? null;
