// A space typed right after '-' or '*' at the very start of a paragraph makes it a Bullet List item, after '1.' a
// Numbered List item, after '>' a Quote, as the text bar's buttons do; the typed marks go. Not in a heading, a pre,
// a list or a quote (ours: not read on the oracle).
const KINDS = { '-': 'bullet', '*': 'bullet', '1.': 'numbered', '>': 'quote' };

// The kind the paragraph at the caret turns into, its typed marks taken out and the caret left at its start; or null,
// and nothing changed.
export function autoList(doc, root, sel) {
  if (!sel.rangeCount || !sel.isCollapsed || !sel.focusNode) return null;
  const at = sel.focusNode.nodeType === 1 ? sel.focusNode : sel.focusNode.parentElement;
  const p = at?.closest('h1, h2, h3, h4, p, pre');
  if (!p || p.tagName !== 'P' || !root.contains(p) || p.closest('li, blockquote, pre')) return null;
  const r = doc.createRange();
  r.setStart(p, 0);
  r.setEnd(sel.focusNode, sel.focusOffset);
  const m = r.toString().match(/^(-|\*|1\.|>)[  ]$/);
  if (!m) return null;
  r.deleteContents();
  if (!p.textContent && !p.querySelector('br')) p.append(doc.createElement('br'));
  const c = doc.createRange();
  c.setStart(p, 0);
  c.collapse(true);
  sel.removeAllRanges();
  sel.addRange(c);
  return KINDS[m[1]];
}
