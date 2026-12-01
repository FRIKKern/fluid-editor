// Inline marks while writing (ours, not read on the oracle; the developer menu's Smart punctuation turns it off with the
// other typing helpers). Closing a run of **words** makes them Bold, *words* or _words_ Italic and ~~words~~ Struck, as the
// bar's buttons would, and the typed marks go. The opening marks follow a space, a line start or an opening bracket and
// the words neither start nor end with a space, so 2*3*4 and snake_case_names stay as typed. Not in a Monospace block or
// inside a link; only typed letters, never pasted text. ==words== and `words` take a Highlight and inline code
// (inline-marks-more.js) by the same rules.
import { MARKS, toggleMark, caretPlace, putCaret, markTyped } from './text-format.js';
import { MORE_MARKS, moreMark, wrapFor, plainAfter } from './inline-marks-more.js';

const RULES = [
  ['bold', '**', /(^|[\s([{“‘])\*\*([^\s*](?:[^*]*[^\s*])?)\*\*$/],
  ['strike', '~~', /(^|[\s([{“‘])~~([^\s~](?:[^~]*[^\s~])?)~~$/],
  ['italic', '*', /(^|[\s([{“‘])\*([^\s*](?:[^*]*[^\s*])?)\*$/],
  ['italic', '_', /(^|[\s([{“‘])_([^\s_](?:[^_]*[^\s_])?)_$/],
];

// The mark a closed run at the end of the text before the caret asks for: { name, mark, words }, or null.
export function inlineMark(before) {
  for (const [name, mark, re] of RULES) {
    const m = before.match(re);
    if (m) return { name, mark, words: m[2] };
  }
  return null;
}

// After an insertText of '*', '_', '~', '=' or '`' at a collapsed caret: the run's words take the mark, its typed marks go, the caret
// stays after the words. Returns what Backspace puts back and what the next letters drop ({ name, html, now, place, after }),
// or null and nothing changed. `allowed` names the marks the box keeps.
export function typeMark(doc, root, sel, typed, allowed = ['bold', 'italic', 'strike', 'highlight', 'code']) {
  if (!typed || typed.length !== 1 || !'*_~=`'.includes(typed) || !sel.rangeCount || !sel.isCollapsed) return null;
  const node = sel.focusNode, end = sel.focusOffset;
  if (node?.nodeType !== 3 || node.data[end - 1] !== typed || !root.contains(node) || node.parentElement.closest('pre, a')) return null;
  const block = node.parentElement.closest('p, h1, h2, h3, h4, li, blockquote') ?? root;
  const r = doc.createRange();
  r.setStart(block, 0);
  r.setEnd(node, end);
  const before = r.toString(), more = moreMark(before);
  const hit = inlineMark(before) ?? (more && { name: more.kind, mark: MORE_MARKS[more.kind].mark, words: more.words });
  // The whole run sits in this text node, and the words do not have the mark already; or it is left alone.
  const run = hit ? hit.mark.length * 2 + hit.words.length : 0;
  if (!hit || !allowed.includes(hit.name) || end < run) return null;
  const m = MORE_MARKS[hit.name] ?? MARKS[hit.name];
  for (let e = node.parentElement; e && e !== root; e = e.parentElement) if (m.test(e)) return null;
  const place = caretPlace(root, sel);
  if (!place) return null;
  const html = root.innerHTML, from = end - run;
  node.deleteData(end - hit.mark.length, hit.mark.length);
  node.deleteData(from, hit.mark.length);
  if (MORE_MARKS[hit.name]) {
    // The words in their element, the caret right after it; a highlight ending its paragraph is followed by a <br>, as the bar's.
    const w = doc.createRange(), el = wrapFor(hit.name, doc);
    w.setStart(node, from);
    w.setEnd(node, from + hit.words.length);
    w.surroundContents(el);
    const next = el.nextSibling;
    if (next?.nodeType === 3 && !next.length && !next.nextSibling) next.remove();
    if (hit.name === 'highlight' && !el.nextSibling) el.after(doc.createElement('br'));
    const at = [...el.parentNode.childNodes].indexOf(el) + 1;
    sel.setBaseAndExtent(el.parentNode, at, el.parentNode, at);
  } else {
    sel.setBaseAndExtent(node, from, node, from + hit.words.length);
    toggleMark(root, sel, hit.name);
    sel.collapseToEnd();
  }
  return { name: hit.name, html, now: root.innerHTML, place, after: caretPlace(root, sel) };
}

// Backspace right after the change: the typed marks back as they were, the caret after them. True when it did.
export function markUndo(root, sel, last) {
  if (!last || !sel.rangeCount || !sel.isCollapsed || root.innerHTML !== last.now || String(caretPlace(root, sel)) !== String(last.after)) return false;
  root.innerHTML = last.html;
  putCaret(root, sel, last.place);
  return true;
}

// The letters typed right after the change are plain, not in the new mark.
export function typePlain(root, sel, last, typed) {
  if (!last || !typed || String(caretPlace(root, sel)) !== String([last.after[0], last.after[1] + typed.length])) return;
  if (MORE_MARKS[last.name]) plainAfter(sel, last.name, typed.length);
  else markTyped(root, sel, typed.length, last.name, false);
}
