// scripts/cases/chrome/markdown-edit-linear.mjs: a spreadsheet paste into a Markdown block (markdown-edit.js
// mdPasteTable) reads a long run of blank lines in linear time. The line ends at the end of the paste were cut with
// /\n+$/, which V8 retried from every line end in a run that text follows: 40,000 blank lines inside a paste took about
// 1 s, 80,000 about 4 s. Every paste reads as before: the same table, the same null, the same throw.
import { mdPasteTable } from '../../../app/src/markdown-edit.js';

// mdPasteTable as it was, with the regex this file replaced, as the oracle for small pastes.
const before = (v, s, e, plain) => {
  const lines = (plain || '').replace(/\r\n?/g, '\n').replace(/\n+$/, '').split('\n');
  if (lines.length < 2 || !lines.every((l) => l.includes('\t'))) return null;
  const rows = lines.map((l) => l.split('\t').map((c) => c.trim().replace(/\|/g, '\\|'))), width = Math.max(...rows.map((r) => r.length));
  const line = (r) => `| ${[...r, ...Array(width - r.length).fill('')].join(' | ')} |`;
  const table = [line(rows[0]), line(Array(width).fill('---')), ...rows.slice(1).map(line)].join('\n') + '\n';
  const b = v.slice(0, s), after = v.slice(e);
  const lead = !b.trim() || b.endsWith('\n\n') ? '' : b.endsWith('\n') ? '\n' : '\n\n';
  const tail = after && !after.startsWith('\n') ? '\n' : '';
  const at = b.length + lead.length + table.length;
  return { value: b + lead + table + tail + after, start: at, end: at };
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`markdown-edit linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  for (const [v, s, e, plain, want] of [
    ['', 0, 0, 'a\tb\nc\td', '| a | b |\n| --- | --- |\n| c | d |\n'],
    ['', 0, 0, 'a\tb\nc\td\n\n\n', '| a | b |\n| --- | --- |\n| c | d |\n'],
    ['', 0, 0, 'a\tb\r\nc\td\r\n\r\n', '| a | b |\n| --- | --- |\n| c | d |\n'],
    ['', 0, 0, 'a\tb\rc\td\r\r', '| a | b |\n| --- | --- |\n| c | d |\n'],
    ['', 0, 0, 'a\tb\n\nc\td', null],
    ['', 0, 0, 'a\tb\n', null],
    ['', 0, 0, '\n\n\n', null],
    ['', 0, 0, '', null],
    ['', 0, 0, null, null],
    ['x', 1, 1, 'a\tb\nc\td\n', 'x\n\n| a | b |\n| --- | --- |\n| c | d |\n'],
  ]) {
    const got = mdPasteTable(v, s, e, plain);
    if ((got?.value ?? null) !== want || j(got) !== j(before(v, s, e, plain))) say(`mdPasteTable(${j(v)}, ${s}, ${e}, ${short(plain)}) is ${j(got)}, want ${j(want)}`);
  }

  // Short random pastes of cells, tabs and line ends read as the regex read them.
  const PIECES = ['a', 'b', '|', ' ', '\t', '\t', '\n', '\n', '\n', '\r', '\r\n'];
  const rnd = mulberry32(0x7ab1e);
  for (let k = 0; k < 20000; k++) {
    let p = '';
    for (let n = Math.floor(rnd() * 16); n > 0; n--) p += PIECES[Math.floor(rnd() * PIECES.length)];
    const v = rnd() < 0.5 ? '' : 'x\n', got = mdPasteTable(v, v.length, v.length, p), want = before(v, v.length, v.length, p);
    if (j(got) !== j(want)) { say(`mdPasteTable(${short(p)}) is ${j(got)}, the regex read ${j(want)}`); break; }
  }

  // A paste that is not a string throws as before.
  for (const p of [7, { a: 1 }, Symbol('x')]) {
    let a, b;
    try { mdPasteTable('', 0, 0, p); } catch (x) { a = x; }
    try { before('', 0, 0, p); } catch (x) { b = x; }
    if (a?.constructor !== b?.constructor || a?.message !== b?.message) say(`mdPasteTable(${typeof p}) threw ${a}, before ${b}`);
  }

  const N = 80000;
  for (const [what, plain, want] of [
    ['80,000 blank lines inside a table', `a\tb\n${'\n'.repeat(N)}c\td`, null],
    ['80,000 blank lines then a letter', `a\tb\n${'\n'.repeat(N)}x`, null],
    ['80,000 blank lines at the end', `a\tb\nc\td${'\n'.repeat(N)}`, '| a | b |\n| --- | --- |\n| c | d |\n'],
    ['80,000 CRLF blank lines inside a table', `a\tb\r\n${'\r\n'.repeat(N)}c\td`, null],
  ]) {
    const t = performance.now();
    const got = mdPasteTable('', 0, 0, plain);
    const ms = performance.now() - t;
    if ((got?.value ?? null) !== want) say(`mdPasteTable of ${what} is ${short(got?.value ?? null)}, want ${short(want)}`);
    if (ms > 800) say(`mdPasteTable of ${what} took ${Math.round(ms)} ms`);
  }
};
