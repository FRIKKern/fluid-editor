import { markdownLineKinds } from './markdown.js';

// A numbered list numbers itself again after an edit (ours): every list the selection's lines sit in counts on from its
// first number, 1. 2. 3. or 5. 6. 7. Lists are grouped as the page reader (markdown.js list()) groups them: a nested list
// counts on its own, a blank line between items keeps one list, a paragraph after a blank line, a heading, a rule, a fence
// or another delimiter ends it; a fence's lines are left alone. Returns { value, start, end } with the selection on its own
// words; the value is v itself when nothing changes.
const ITEM = /^([ \t]*)(?:([-+*])|(\d{1,9})([.)]))(?= |\t|$)/;
const HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const width = (lead) => lead.replace(/\t/g, '    ').length;

export function mdRenumber(v, s, e) {
  const lines = v.split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const lineOf = (at) => v.slice(0, at).split('\n').length - 1;
  const first = lineOf(s), last = e > s && v[e - 1] === '\n' ? lineOf(e - 1) : lineOf(e);
  const edits = new Map(), touched = new Set(); // edits: line -> [frame, column, old digits, new digits]
  let stack = [], blank = false, para = false; // para: the line above is a paragraph's, outside any list
  const popTo = (w) => { let sib = null; while (stack.length && w < stack.at(-1).content) sib = stack.pop(); return sib; };
  lines.forEach((line, i) => {
    const m = kinds[i] === 'code' ? null : ITEM.exec(line), w = width(/^[ \t]*/.exec(line)[0]);
    if (kinds[i] === 'code') popTo(w);
    else if (!line.trim()) { blank = true; para = false; return; }
    else if (HR.test(line)) stack = [];
    else if (m && !(para && !stack.length && m[3] && m[3] !== '1')) { // a number other than 1 can't start a list under a paragraph
      const sib = popTo(w), delim = m[4] || m[2];
      const frame = sib && !!m[3] === sib.ordered && delim === sib.delim ? sib : { ordered: !!m[3], delim, next: Number(m[3]), content: w + m[0].length - m[1].length + 1 };
      if (m[3]) {
        const want = frame === sib ? String(frame.next) : m[3];
        if (want !== m[3]) edits.set(i, [frame, m[1].length, m[3], want]);
        frame.next = Number(want) + 1;
      }
      stack.push(frame);
    } else if (blank || /^ {0,3}(?:#{1,6}(?:[ \t]|$)|```|~~~)/.test(line)) popTo(w);
    para = !stack.length && kinds[i] !== 'code' && !HR.test(line);
    blank = false;
    if (i >= first && i <= last) for (const f of stack) touched.add(f);
  });
  const shifts = []; // [where the old digits end, change in length]
  let at = 0;
  lines.forEach((line, i) => {
    const d = edits.get(i);
    if (d && touched.has(d[0])) {
      lines[i] = line.slice(0, d[1]) + d[3] + line.slice(d[1] + d[2].length);
      shifts.push([at + d[1] + d[2].length, d[3].length - d[2].length]);
    }
    at += line.length + 1;
  });
  if (!shifts.length) return { value: v, start: s, end: e };
  const move = (p) => p + shifts.reduce((n, [end, by]) => n + (p >= end ? by : 0), 0);
  return { value: lines.join('\n'), start: move(s), end: move(e) };
}
