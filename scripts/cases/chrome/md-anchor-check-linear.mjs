// scripts/cases/chrome/md-anchor-check-linear.mjs: the Markdown Preview's broken-link count (md-anchor-check.js) reads a
// line with a long run of backticks in linear time. Each line's code spans were blanked with /(`+)[\s\S]*?\1/g, which
// tried every length of the run from the longest down and scanned on to the line's end at each, so 5,000 backticks
// before 400,000 letters took over 3 s each time the Preview was drawn. The heading reads (/<h([1-6])>([\s\S]*?)<\/h\1>/g
// and /<[^>]*>/g) scanned on to the end from each <hN> or < with no close after it; the Markdown reader never draws one,
// so they are checked here through the links they make known. Every text reads as before.
import { mdBrokenAnchors } from '../../../app/src/md-anchor-check.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`md anchor check linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const read = (text, ids) => mdBrokenAnchors(text, ids).map((b) => `${b.line}:${b.words}:${b.target}`).join('|');
  const short = (s) => (s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  for (const [text, want] of [
    // A run of k backticks closes on the first k after it, in the rest of its own run or a later one; the last ` stays.
    ['``a`[x](#gone)', '1:x:gone'], ['`[x](#a)` [y](#b)', '1:y:b'], ['``[x](#a)` [y](#b)``', ''], ['```[x](#a)`` [y](#b)', '1:y:b'],
    ['[x](#a) `', '1:x:a'], ['` [x](#a)', '1:x:a'], ['`` ` [x](#a)', '1:x:a'], ['', ''], ['`', ''], ['[x](#)', ''],
    // $ patterns are words, never replacement patterns.
    ['$` [a](#$`) `$&` [b](#$&) [c](#$\')', "1:b:$&|1:c:$'"], ['# $&\n\n[x](#$&) [y](#$\')', "3:x:$&|3:y:$'"],
    // A heading's words lose their tags; a < the reader escaped stays a word.
    ['# Intro <b>bold</b>\n\n[a](#intro-bold) [b](#intro)', '3:b:intro'], ['<h1>a</h1>\n\n[a](#a)', '3:a:a'],
    ['# A\n# A\n[x](#a-2) [y](#a-3)', '3:y:a-3'], ['# Mixed Case\n[a](#Mixed-Case) [b](#mixed-case)', ''],
    ['# a <b\n[x](#a-b) [y](#a-lt-b)', '2:y:a-lt-b'], ['## `[x](#in-code)` heading\n[z](#x-heading)', '2:z:x-heading'],
  ]) {
    const got = read(text);
    if (got !== want) say(`${j(short(text))} reads ${j(got)}, want ${j(want)}`);
  }

  const N = 400000, run = '`'.repeat(5000), many = `x ${'`'.repeat(1000)} ${'a'.repeat(20000)} [x](#gone)\n`.repeat(100);
  for (const [what, text, want] of [
    ['a line of 5,000 backticks before 400,000 letters', `x ${run} ${'a'.repeat(N)} [x](#gone)`, '1:x:gone'],
    ['a line of 5,000 backticks, a link, 5,000 more and 400,000 letters', `x ${run}[x](#a) ${run} [y](#b) ${'a'.repeat(N)}`, '1:y:b'],
    ['a line of 5,000 backticks, then 2,500, then 400,000 letters', `x ${run} [x](#a) ${'`'.repeat(2500)} [y](#b) ${'a'.repeat(N)}`, '1:x:a|1:y:b'],
    ['100 lines of 1,000 backticks before 20,000 letters', many, Array.from({ length: 100 }, (_, i) => `${i + 1}:x:gone`).join('|')],
  ]) {
    const t = performance.now();
    const got = read(text);
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${j(short(got))}, want ${j(short(want))}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
