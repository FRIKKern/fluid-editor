// scripts/cases/chrome/markdown-comment-linear.mjs: a Markdown line with a long run of unclosed <!-- reads in linear
// time (markdown.js inline). Each <!-- that was not a tag was tried with /^<!--[\s\S]*?-->/, which read on to the line's
// end looking for -->, so a run with no --> took time in the square of its length: 80,000 '<!--' after a word took about
// 6 s, 80,000 '<!---' about 10 s. The first --> after a <!-- is now looked up once and kept for every later <!-- before it.
// A comment still runs to the first --> from four places past its <, and a <!-- with no --> after it is still text.
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`markdown comment linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => (s.length > 80 ? `${s.slice(0, 40)}… (${s.length})` : s);

  // Each want is what main's regex gave.
  for (const [text, want] of [
    ['a <!-- b --> c', '<p>a  c</p>'], ['a <!--> b', '<p>a &lt;!--&gt; b</p>'], ['a <!---> b', '<p>a &lt;!---&gt; b</p>'],
    ['a <!----> b', '<p>a  b</p>'], ['a <!-- b', '<p>a &lt;!-- b</p>'], ['a <!-- b -- > c --> d', '<p>a  d</p>'],
    ['a <!--<!-- b --> c', '<p>a  c</p>'], ['a <!-- b --> c <!-- d --> e', '<p>a  c  e</p>'], ['a <!-- b\nc --> d', '<p>a  d</p>'],
    ['a <!-- x --> <!-- y', '<p>a  &lt;!-- y</p>'], ['a <!--x-->-->', '<p>a --&gt;</p>'], ['a <!-- *b* --> *c*', '<p>a  <em>c</em></p>'],
    ['a `<!--` b --> c', '<p>a <code>&lt;!--</code> b --&gt; c</p>'], ['a <!--b--><!--c-->d', '<p>a d</p>'],
  ]) {
    const got = markdownHtml(text);
    if (got !== want) say(`${j(text)} reads ${j(got)}, want ${j(want)}`);
  }

  const N = 80000;
  for (const [what, text, want] of [
    ['80,000 unclosed <!--', `a ${'<!--'.repeat(N)}`, `<p>a ${'&lt;!--'.repeat(N)}</p>`],
    ['80,000 unclosed <!--x', `a ${'<!--x'.repeat(N)}`, `<p>a ${'&lt;!--x'.repeat(N)}</p>`],
    ['80,000 unclosed <!---', `a ${'<!---'.repeat(N)}`, `<p>a ${'&lt;!---'.repeat(N)}</p>`],
    ['80,000 <!-- then one -->', `a ${'<!--'.repeat(N)} -->b`, '<p>a b</p>'],
    ['80,000 closed comments', `a ${'<!--x-->'.repeat(N)}`, '<p>a </p>'],
    ['80,000 closed comments then one unclosed', `a ${'<!--x-->y'.repeat(N)}<!--z`, `<p>a ${'y'.repeat(N)}&lt;!--z</p>`],
  ]) {
    const t = performance.now();
    const got = markdownHtml(text);
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${j(short(got))}, want ${j(short(want))}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
