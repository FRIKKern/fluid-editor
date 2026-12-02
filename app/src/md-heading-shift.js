import { markdownLineKinds } from './markdown.js';

// Cmd+Alt+= raises and Cmd+Alt+- lowers every heading on the selected lines (or the caret's) by one level, so a pasted
// section fits under the page's headings in one step (ours). by is -1 (### to ##) or 1 (## to ###). A # can't go higher
// and ###### can't go lower, those lines stay; paragraph lines stay; a Setext heading (=== or --- under its text) turns
// into # form first; lines in a code fence are never touched. Returns { value, start, end } with the selection on the
// same lines; the value is v itself when nothing changes.
const ATX = /^( {0,3})(#{1,6})(?=[ \t]|$)/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const NOT_TEXT = /^\s*$|^ {0,3}(?:#{1,6}(?:[ \t]|$)|[*+-][ \t]|\d+[.)][ \t]|>|```|~~~|(?:[-*_][ \t]*){3,}$)|^ {4}/;

export function mdShiftHeadings(v, s, e, by) {
  e = Math.min(e, v.length);
  s = Math.min(s, e);
  const lines = v.split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const lineOf = (at) => v.slice(0, at).split('\n').length - 1;
  const first = lineOf(s), last = e > s && v[e - 1] === '\n' ? lineOf(e - 1) : lineOf(e);
  const level = (n) => Math.min(6, Math.max(1, n + by));
  const out = [], maps = []; // maps[i]: [new line index, column of old line i -> column in the new line]
  let changed = false;
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], keep = () => { maps.push([out.length, (c) => c]); out.push(l); };
    if (i < first - 1 || i > last || kinds[i] === 'code') { keep(); continue; }
    const under = i + 1 < lines.length && kinds[i + 1] !== 'code' && SETEXT.exec(lines[i + 1]);
    // A heading of one text line only: under a paragraph of several, the change would split it.
    const lone = !i || NOT_TEXT.test(lines[i - 1]) || kinds[i - 1] === 'code';
    if (under && lone && !NOT_TEXT.test(l) && (i >= first || i + 1 === first)) {
      const mark = '#'.repeat(level(under[1][0] === '=' ? 1 : 2)) + ' ', lead = l.length - l.trimStart().length, text = l.trim();
      const at = out.length, len = mark.length + text.length;
      maps.push([at, (c) => Math.min(len, Math.max(mark.length, c - lead + mark.length))], [at, () => len]);
      out.push(mark + text);
      changed = true;
      i++;
      continue;
    }
    const m = i >= first && ATX.exec(l);
    if (!m) { keep(); continue; }
    const from = m[1].length, n = level(m[2].length), shift = n - m[2].length;
    if (!shift) { keep(); continue; }
    maps.push([out.length, (c) => (c <= from ? c : Math.max(from, c + shift))]);
    out.push(m[1] + '#'.repeat(n) + l.slice(from + m[2].length));
    changed = true;
  }
  if (!changed) return { value: v, start: s, end: e };
  const starts = [];
  out.reduce((at, l) => (starts.push(at), at + l.length + 1), 0);
  const map = (at) => {
    const i = lineOf(at), [j, col] = maps[i];
    return starts[j] + Math.min(out[j].length, col(at - (at ? v.lastIndexOf('\n', at - 1) + 1 : 0)));
  };
  const start = map(s), end = map(e);
  return { value: out.join('\n'), start, end: Math.max(start, end) };
}

// Cmd+Alt+= and Cmd+Alt+- (Ctrl off a Mac): -1 to raise the headings, 1 to lower them, else null. e.code, as - and =
// move with the layout; the keypad's keys count too.
const SHIFT_KEYS = { Equal: -1, NumpadAdd: -1, Minus: 1, NumpadSubtract: 1 };
export const mdHeadingShiftKey = (e) => (e.metaKey !== e.ctrlKey && e.altKey && !e.shiftKey && SHIFT_KEYS[e.code]) || null;
