import { markdownLineKinds } from './markdown.js';

// A numbered list numbers itself again while it is edited (ours): after Enter, Backspace, Delete Line, Alt+Up/Down or
// Numbered List, the lists around the selection count on from their first number (5 stays 5). Lists are grouped as the
// page reader (markdown.js list()) groups them: a blank line between items keeps one list, a paragraph after a blank line
// ends it, a nested list counts on its own, and a fence's lines are never items. Returns { value, start, end }.
const ITEM = /^( *)(\d{1,9})([.)])( +|$)/;
const BULLET = /^( *)([-+*])( +|$)/;
const HR = /^ {0,3}(?:(?:\* *){3,}|(?:- *){3,}|(?:_ *){3,})$/;
const BLOCK = /^ {0,3}(?:#{1,6}(?: |$)|>|```|~~~)/;
const indentOf = (l) => /^ */.exec(l)[0].length;

// Every list in the text: its kind and the lines of its items.
function listsOf(lines) {
  const kinds = markdownLineKinds(lines), lists = [], stack = [];
  let blank = false, text = false;
  const pop = (w) => { while (stack.length && w < stack.at(-1).content) stack.pop(); };
  lines.forEach((raw, i) => {
    const line = raw.replace(/\t/g, '    ');
    if (!line.trim()) { blank = true; return; }
    const w = indentOf(line), num = kinds[i] !== 'code' && !HR.test(line) && ITEM.exec(line), dot = !num && kinds[i] !== 'code' && !HR.test(line) && BULLET.exec(line);
    const m = num || dot;
    // Not an item: indented as an item's body it stays in the list, and so does a lazy line right under its text.
    if (!m || (!stack.length && (w > 3 || (num && text && num[2] !== '1')))) {
      const ends = kinds[i] === 'code' || BLOCK.test(line) || HR.test(line);
      if (ends || blank) pop(w);
      blank = false; text = !stack.length && !ends;
      return;
    }
    while (stack.length && w < stack.at(-1).mark) stack.pop();
    const kind = num ? num[3] : dot[2], pad = m.at(-1).length > 4 || !m.at(-1).length ? 1 : m.at(-1).length;
    const content = w + (num ? num[2].length + 1 : 1) + pad;
    const top = stack.at(-1);
    if (top && w < top.content) {
      if (top.kind === kind && !!top.ordered === !!num) { top.items.push(i); top.content = content; blank = false; text = false; return; }
      stack.pop();
    }
    const list = { kind, ordered: !!num, mark: w, content, items: [i] };
    lists.push(list); stack.push(list);
    blank = false; text = false;
  });
  return lists;
}

export function mdRenumber(v, s, e) {
  const lines = v.split('\n'), at = [];
  for (let i = 0, p = 0; i < lines.length; p += lines[i].length + 1, i++) at.push(p);
  const lineOf = (p) => v.slice(0, p).split('\n').length - 1;
  const first = lineOf(s) - 1, last = lineOf(e > s && v[e - 1] === '\n' ? e - 1 : e) + 1;
  const edits = [];
  for (const l of listsOf(lines)) {
    if (!l.ordered || l.items[0] > last || l.items.at(-1) < first) continue;
    const n0 = Number(ITEM.exec(lines[l.items[0]])[2]);
    l.items.forEach((i, k) => {
      const m = ITEM.exec(lines[i]), want = String(n0 + k);
      if (m[2] !== want) edits.push({ from: at[i] + m[1].length, to: at[i] + m[1].length + m[2].length, put: want });
    });
  }
  if (!edits.length) return { value: v, start: s, end: e };
  edits.sort((a, b) => a.from - b.from);
  const move = (p) => edits.reduce((q, d) => (p >= d.to ? q + d.put.length - (d.to - d.from) : p > d.from ? q + Math.min(p - d.from, d.put.length) - (p - d.from) : q), p);
  let value = '', from = 0;
  for (const d of edits) { value += v.slice(from, d.from) + d.put; from = d.to; }
  return { value: value + v.slice(from), start: move(s), end: move(e) };
}
