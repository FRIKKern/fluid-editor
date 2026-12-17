// scripts/cases/chrome/md-link-scan-linear.mjs: the Markdown block's Link button reads the link at the caret
// (markdown-edit.js mdLinkIn, run by mdState on each caret move) in one pass of each line. As one pattern, a line of
// 4,000 [ took 21 s, 2,000 "[a" 10 s, 200,000 characters of "[a]( (" 11 s and of "`[a" over two minutes; code spans
// with ticks of each length 1, 2, 3 ... took 1.6 s at 400,000 characters. 30,000 "[a]( (" sharing one ) with 30,000
// spaces after it took 13 s. The links it finds are the ones it found before.
import { mdLinkIn, mdState, mdRemoveLink } from '../../../app/src/markdown-edit.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`md link scan: ${what}`);
  const link = (v, at) => JSON.stringify(mdLinkIn(v, at, at));
  const is = (what, got, want) => { if (got !== want) say(`${what}: ${got}, not ${want}`); };
  const L = (start, end, text, label, href, title) => JSON.stringify({ start, end, text, label, href, title });

  is('inline link with a title', link('[a](x "t")', 1), L(0, 10, 'a', null, 'x', '"t"'));
  is('dest in <> with a space', link('[a](<b c> "t")', 1), L(0, 14, 'a', null, 'b c', '"t"'));
  is('<> left open is a bare [a]', link('[a](<b c "t")', 1), L(0, 3, 'a', 'a', null, null));
  is('a quoted dest with no title', link('[a](  "t")', 1), L(0, 10, 'a', null, '"t"', null));
  is("spaces round <x> and 't'", link("[a]( <x> 't' )", 1), L(0, 14, 'a', null, 'x', "'t'"));
  is('dest x(y) and title (t)', link('[a](x(y) (t))', 1), L(0, 13, 'a', null, 'x(y)', '(t)'));
  is('escaped ) and "', link('[a](\\) "t\\"")', 1), L(0, 13, 'a', null, ')', '"t\\""'));
  is('a title holding \\r', link('[a](x "t\r")', 1), L(0, 11, 'a', null, 'x', '"t\r"'));
  is('a \\ before \\r ends the title', link('[a](x "t\\\r")', 1), L(0, 3, 'a', 'a', null, null));
  is('a tab before (t)', link('[a](\t(t))', 1), L(0, 9, 'a', null, '(t)', null));
  is('reference with a definition', link('[a][b]\n\n[b]: /x', 1), L(0, 6, 'a', 'b', '/x', null));
  is('emoji text', link('[😀](/e)', 1), L(0, 8, '😀', null, '/e', null));
  is('[[a]] is a bare [a', link('[[a]](y)', 1), L(0, 4, '[a', '[a', null, null));
  is('the second link', link('[a](x) [b](y "q") [c][d]', 9), L(7, 17, 'b', null, 'y', '"q"'));
  is('the third link', link('[a](x) [b](y "q") [c][d]', 20), L(18, 24, 'c', 'd', null, null));
  is('code span', link('`[a](x)` [b](y)', 2), 'null');
  is('`` does not close on `', link('``[a](x)` [c](z)', 3), L(2, 8, 'a', null, 'x', null));
  is('after the code span', link('``[a](x)`` [c](z)', 12), L(11, 17, 'c', null, 'z', null));
  is('image', link('![i](x) [l](y)', 3), 'null');
  is('escaped [', link('\\[a](x) [b](y)', 2), 'null');
  is('blank [ ]', link('[ ] [a]', 1), 'null');
  is('empty text', link('', 0), 'null');
  is('a tail left open', link('[a]( x', 1), L(0, 3, 'a', 'a', null, null));
  is('remove a reference and its definition', JSON.stringify(mdRemoveLink('[a][b]\n\n[b]: /x', mdLinkIn('[a][b]\n\n[b]: /x', 1, 1))), JSON.stringify({ value: 'a', start: 1, end: 1 }));

  // Each of these took seconds or minutes as one pattern; now each is one pass (well under 100 ms here).
  const ticks = () => { let s = '', k = 1; while (s.length < 400000) s += '`'.repeat(k++) + 'a'; return s; };
  const shared = (end) => `${'[a]( ('.repeat(30000)})${' '.repeat(30000)}${end}`;
  for (const [what, v, want] of [
    ['4,000 [', '['.repeat(4000), 'null'],
    ['2,000 [a', '[a'.repeat(2000), 'null'],
    ['200,000 [ then ]', `${'['.repeat(200000)}]`, L(0, 200001, '['.repeat(199999), '['.repeat(199999), null, null)],
    ['200,000 of [a]( (', '[a]( ('.repeat(33334), 'null'],
    ['200,000 of [a]( ( and a )x', `${'[a]( ('.repeat(33334)})x`, 'null'],
    ['200,000 of [a]( "', '[a]( "'.repeat(33334), 'null'],
    ['200,000 of `[a', '`[a'.repeat(66667), 'null'],
    ['400,000 of ticks 1, 2, 3 ...', ticks(), 'null'],
    ['30,000 [a]( ( sharing one ), 30,000 spaces and x', shared('x'), 'null'],
    ['30,000 [a]( ( sharing one ), 30,000 tabs and x', shared('x').replace(/ +x$/, `${'\t'.repeat(30000)}x`), 'null'],
    ['30,000 [a]( ( sharing one ), 30,000 spaces and )', shared(')'), L(0, 210002, 'a', null, '', shared(')').slice(5, 180001))],
  ]) {
    const t = performance.now(), got = link(v, v.length), state = mdState(v, v.length, v.length).link, ms = performance.now() - t;
    is(what, got, want);
    is(`${what}: Link state`, state, want !== 'null');
    if (ms > 1000) say(`${what} took ${ms.toFixed(0)} ms, over 1000 ms`);
  }
};
