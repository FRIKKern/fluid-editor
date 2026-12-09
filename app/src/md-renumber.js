import { markdownLineKinds } from './markdown.js';

// A numbered list counts again from its first number after an edit (ours): the lists around the lines s..e touch, each
// item its first number plus its place. A nested list counts on its own, a line of text after a blank one ends the list,
// a fence's lines are left alone, and a ) list is another list than a . one. The selection stays on its own words.
const ITEM = /^( *)(?:(\d{1,9})([.)])|[*+-])(?: +|$)/;
const BLOCK_START = /^ *(?:#{1,6}(?: |$)|>|```|~~~)/;
export function mdRenumber(v, s, e) {
  const lines = v.split('\n'), flat = lines.map((l) => l.replace(/\t/g, '    '));
  const literalItems = new Set(), kinds = markdownLineKinds(flat, literalItems);
  const lists = [], open = [], around = new Set();
  const lineOf = (at) => v.slice(0, at).split('\n').length - 1, first = lineOf(s), last = lineOf(Math.max(s, e));
  let blankAbove = false;
  flat.forEach((l, i) => {
    const ind = /^ */.exec(l)[0].length, m = (kinds[i] !== 'code' || literalItems.has(i)) && ITEM.exec(l);
    if (!l.trim()) blankAbove = true;
    else if (m) {
      while (open.length && ind < open.at(-1).indent) open.pop();
      const top = open.at(-1), delim = m[3] || '*';
      if (top && ind < top.content && top.delim !== delim) open.pop();
      if (!top || ind >= top.content || top.delim !== delim) open.push(lists[lists.push({ indent: ind, delim, items: [] }) - 1]);
      const list = open.at(-1);
      list.content = ind + m[0].length + (m[0].trimEnd().length === m[0].length ? 1 : 0);
      list.items.push(i);
      blankAbove = false;
    } else {
      // A fence's inner lines go with its first; text right under an item's text is that text's (a lazy line).
      const lazy = (kinds[i] === 'code' && kinds[i - 1] === 'code') || (!blankAbove && kinds[i] !== 'code' && !BLOCK_START.test(l));
      if (!lazy) while (open.length && ind < open.at(-1).content) open.pop();
      blankAbove = false;
    }
    if (i >= first && i <= last) for (const list of open) around.add(list);
  });
  const edits = [];
  for (const list of around) {
    if (list.delim === '*') continue;
    const n0 = Number(ITEM.exec(flat[list.items[0]])[2]);
    list.items.forEach((i, k) => {
      const m = /^([ \t]*)(\d+)/.exec(lines[i]), want = String(n0 + k);
      if (m[2] !== want) edits.push({ i, at: m[1].length, from: m[2], to: want });
    });
  }
  if (!edits.length) return { value: v, start: s, end: e };
  const starts = [];
  for (let i = 0, at = 0; i < lines.length; at += lines[i].length + 1, i++) starts.push(at);
  const moved = edits.map((d) => ({ at: starts[d.i] + d.at, len: d.from.length, by: d.to.length - d.from.length }));
  const map = (p) => moved.reduce((q, d) => (p >= d.at + d.len ? q + d.by : p > d.at ? q + Math.min(0, d.by) : q), p);
  for (const d of edits) lines[d.i] = lines[d.i].slice(0, d.at) + d.to + lines[d.i].slice(d.at + d.from.length);
  return { value: lines.join('\n'), start: map(s), end: map(e) };
}
