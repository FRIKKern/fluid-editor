// Two more inline marks while writing in a Text (ours, not read on the oracle; text-inlinemark.js runs them with Bold and
// Italic, under the same rules): closing ==words== wraps them in the Text Highlight the bar's Highlight button makes, and
// closing `words` sets them as inline code, in the Monospace font (site.css). Imports nothing, so no module loop can form.

export const MORE_MARKS = {
  highlight: { mark: '==', re: /(^|[\s([{“‘])==([^\s=](?:[^=]*[^\s=])?)==$/, test: (e) => !!e.classList?.contains('sqsrte-text-highlight') },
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

// The element the words go in: the bar's highlight span with a new id, or <code>.
export function wrapFor(kind, doc) {
  if (kind === 'code') return doc.createElement('code');
  const el = doc.createElement('span');
  el.className = 'sqsrte-text-highlight';
  el.setAttribute('data-text-attribute-id', (doc.defaultView?.crypto || crypto).randomUUID());
  return el;
}

// The words at [from, from + length) of text node `node` go into wrapFor(kind); the caret after it, outside. A highlight at
// the paragraph's end is followed by a <br>, as the bar's (text-format.js addHighlight).
export function wrapWords(doc, sel, node, from, length, kind) {
  const words = node.splitText(from), rest = words.splitText(length), el = wrapFor(kind, doc);
  words.before(el);
  el.append(words);
  if (kind === 'highlight' && !rest.length && !rest.nextSibling) rest.after(doc.createElement('br'));
  sel.collapse(rest, 0);
}

// The letters typed right after, if the browser put them inside the new mark, move out after it.
export function moreTypedOut(sel, kind, count) {
  const t = sel.anchorNode, at = sel.anchorOffset, test = MORE_MARKS[kind]?.test;
  const el = test && t?.nodeType === 3 && t.parentElement;
  if (!el || !test(el) || el.lastChild !== t || at !== t.length || at < count) return;
  const typed = t.splitText(at - count), next = el.nextSibling;
  if (next?.nodeType === 3) { next.insertData(0, typed.data); typed.remove(); sel.collapse(next, count); return; }
  el.after(typed);
  sel.collapse(typed, count);
}
