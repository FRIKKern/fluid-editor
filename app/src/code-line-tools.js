import { foldsOf, fullOf, realOf, showRange } from './code-fold.js';

// Line tools in a Code or Markdown block's editor or an Embed block's Embed data, in the panel and in the Code Editor view
// (ours, not read on the oracle). F9 sorts the lines A to Z, Shift+F9 Z to A, numbers by value and accents and case as a
// reader reads them; Cmd+Alt+U (Ctrl+Alt+U off a Mac) drops repeated lines, keeping the first of each; Cmd+Alt+R reverses
// them; Cmd+J joins them into one line with single spaces, the first line's indent kept. The lines are those a selection
// touches (one ending at a line's very start leaves that line out); with no selection, the whole text, and for a join the
// caret's line and the next. The selection then covers the changed lines. Each returns null when nothing would change.
const READER = new Intl.Collator(undefined, { numeric: true });

// The lines [from, to) the selection touches, or the whole text for a caret; the text's ending newline stays out.
function linesOf(v, s, e, whole) {
  s = Math.min(s, v.length); e = Math.min(e, v.length);
  if (whole && s === e) { s = 0; e = v.length; }
  const last = e > s && v[e - 1] === '\n' ? e - 1 : e;
  const from = s ? v.lastIndexOf('\n', s - 1) + 1 : 0;
  let to = v.indexOf('\n', last);
  if (to < 0) to = v.length;
  return [from, to];
}

function edit(v, from, to, lines) {
  const block = lines.join('\n');
  if (block === v.slice(from, to)) return null;
  return { value: v.slice(0, from) + block + v.slice(to), start: from, end: from + block.length, from, to };
}

export function sortLines(v, s, e, desc) {
  const [from, to] = linesOf(v, s, e, true);
  const lines = v.slice(from, to).split('\n').sort((a, b) => (desc ? -1 : 1) * READER.compare(a, b));
  return edit(v, from, to, lines);
}

export function uniqueLines(v, s, e) {
  const [from, to] = linesOf(v, s, e, true);
  return edit(v, from, to, [...new Set(v.slice(from, to).split('\n'))]);
}

export function reverseLines(v, s, e) {
  const [from, to] = linesOf(v, s, e, true);
  return edit(v, from, to, v.slice(from, to).split('\n').reverse());
}

// A caret, or a selection inside one line, joins that line and the next; the last line alone has nothing to join.
export function joinLines(v, s, e) {
  let [from, to] = linesOf(v, s, e, false);
  if (!v.slice(from, to).includes('\n')) {
    if (to === v.length) return null;
    const next = v.indexOf('\n', to + 1);
    to = next < 0 ? v.length : next;
  }
  const lines = v.slice(from, to).split('\n'), ind = /^[ \t]*/.exec(lines[0])[0];
  return edit(v, from, to, [ind + lines.map((l) => l.trim()).filter(Boolean).join(' ')]);
}

// From code-keys.js's keydown, with its write (one edit, so one undo step): true when the key was ours.
export function lineToolKey(e, f, write) {
  if (e.isComposing) return false;
  const mod = e.metaKey || e.ctrlKey;
  const tool = e.key === 'F9' && !mod && !e.altKey ? (v, s, end) => sortLines(v, s, end, e.shiftKey)
    : mod && e.altKey && !e.shiftKey && e.code === 'KeyU' ? uniqueLines
    : mod && e.altKey && !e.shiftKey && e.code === 'KeyR' ? reverseLines
    : mod && !e.altKey && !e.shiftKey && e.code === 'KeyJ' ? joinLines
    : null;
  if (!tool) return false;
  e.preventDefault(); e.stopPropagation();
  const v = fullOf(f), r = tool(v, realOf(f, f.selectionStart), realOf(f, f.selectionEnd));
  if (!r) return true;
  if (foldsOf(f)) showRange(f, r.from, r.to); // the folds over the lines open first
  write(f, r);
  return true;
}
