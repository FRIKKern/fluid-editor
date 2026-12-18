// scripts/cases/chrome/md-emoji-linear.mjs: emoji by name in a Markdown field (md-emoji.js) reads the caret's line in one
// pass. Its link-address test /\]\([^)]*$/ was tried from every ]( on the line and read on to the line's end each time when
// a ) came after it, so time grew with the square of the line: a line of 40,000 '](' then ') :sm' took about 4 s, on every
// key press in the field. It is now one lastIndexOf for the last ) and one indexOf for a ]( past it; what it offers is as
// before.
import { emojiAt, emojiMatches } from '../../../app/src/md-emoji.js';
import { markdownLineKinds } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`md emoji linear: ${what}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const fast = (what, text, want, budget = 1000) => {
    const t = performance.now();
    const got = emojiAt(text, text.length);
    const ms = performance.now() - t;
    if (ms > budget) say(`${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const n = 50000;
  fast('50,000 ]( then a ) before the colon', `${']('.repeat(n)}) :sm`, { start: 2 * n + 2, query: 'sm' });
  fast('50,000 ]( with no ) after them', `${']('.repeat(n)} :sm`, null);
  fast('50,000 ]() before the colon', `${'](x)'.repeat(n)} :sm`, { start: 4 * n + 1, query: 'sm' });
  fast('50,000 [a](b) links on one line', `${'[a](b) '.repeat(n)}:sm`, { start: 7 * n, query: 'sm' });
  fast('the line of ]( under 20,000 lines', `${'text\n'.repeat(20000)}${'](('.repeat(n)}) :hea`, { start: 5 * 20000 + 3 * n + 2, query: 'hea' });

  // The old test, kept as the reference: emojiAt as it read before, the regex on short lines only.
  const before = (text, caret) => {
    const v = String(text), b = v.slice(0, caret), m = /(^|\s):([a-z0-9_+-]+)$/i.exec(b);
    if (!m) return null;
    const start = caret - m[2].length - 1, lineStart = b.lastIndexOf('\n') + 1, line = b.slice(lineStart, start);
    if ((line.match(/`/g) || []).length % 2 || /\]\([^)]*$/.test(line)) return null;
    const lines = v.slice(0, start).split('\n'), whole = v.split('\n').slice(0, lines.length);
    if (markdownLineKinds(whole)[lines.length - 1] === 'code') return null;
    return { start, query: m[2] };
  };
  const run = (f, ...a) => { try { return ['ok', f(...a)]; } catch (e) { return ['throw', e.constructor.name]; } };
  // Seeded (mulberry32) short texts of brackets, colons, names, fences and code spans, at the end and at other carets.
  let seed = 89;
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const parts = [']', '(', ')', '](', ' ', ':', 'sm', 'ile', '\n', '`', '```', '~~~', '[a]', '    ', 'x', ':smile:', '\t', '- ', '> ', 'é'];
  let diffs = 0, inLink = 0, offered = 0;
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let k = Math.floor(rand() * 25); k > 0; k--) s += parts[Math.floor(rand() * parts.length)];
    if (rand() < 0.5) s += ' :sm';
    const caret = rand() < 0.7 ? s.length : Math.floor(rand() * (s.length + 3)) - 1;
    const got = JSON.stringify(run(emojiAt, s, caret)), want = JSON.stringify(run(before, s, caret));
    if (got !== want && ++diffs <= 3) say(`seeded text ${JSON.stringify(s)} at ${caret}: got ${got}, want ${want}`);
    if (want.includes('"start"')) offered++;
    else if (/\]\([^)]*$/.test(s.slice(0, caret).split('\n').at(-1))) inLink++;
  }
  if (diffs) say(`${diffs} of 20,000 seeded texts read otherwise`);
  // No skip-pass: the seeded texts reach both sides of the link test.
  if (offered < 500 || inLink < 500) say(`seeded texts reach too few cases: ${offered} offered, ${inLink} in a link address`);

  same('a link address is no place, a closed one is', [
    emojiAt('see [a](http://x :sm', 20), emojiAt('see [a](b) :sm', 14), emojiAt('see [a](b) [c](d :sm', 21), emojiAt('a](b)](c :sm', 12),
  ], [null, { start: 11, query: 'sm' }, null, null]);
  same('code spans and fences stay', [emojiAt('`x :sm', 6), emojiAt('``x :sm', 7), emojiAt('```\n:sm', 7)], [null, { start: 4, query: 'sm' }, null]);
  same('matches as before', [emojiMatches('sm').length, emojiMatches('x'), emojiMatches(null)], [7, [], []]);

  // The text is read as String() read it, the caret as slice() read it: a Symbol caret throws a TypeError as before.
  for (const [what, text, caret] of [
    ['null', null, 4], ['undefined', undefined, 9], ['a String object', new String('a](b :sm'), 8],
    ['an object with toString', { toString: () => 'a](b) :sm' }, 9], ['a Symbol text', Symbol('x'), 3], ['a Symbol caret', ' :sm', Symbol('c')],
  ]) same(what, run(emojiAt, text, caret), run(before, text, caret));
};
