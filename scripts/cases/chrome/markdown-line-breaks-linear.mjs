// scripts/cases/chrome/markdown-line-breaks-linear.mjs: a Markdown paragraph of many lines reads in linear time
// (markdown.js inline). At every line break the reader cut the spaces before it with / {2,}$/ on all the paragraph's
// HTML so far, which V8 read whole each time, so time grew with the square of the paragraph's lines: 40,000 lines of
// three words took about 3.5 s, 80,000 about 14 s. Only the line being read is now cut; the lines before it are kept
// apart. Two or more spaces still make a <br>, one is still dropped, and a line that ends in <br> still takes no \n.
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`markdown line breaks linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => (s.length > 80 ? `${s.slice(0, 40)}… (${s.length})` : s);

  for (const [text, want] of [
    ['a  \nb', '<p>a<br>b</p>'], ['a \nb', '<p>a\nb</p>'], ['a\nb', '<p>a\nb</p>'], ['a   \n  b', '<p>a<br>b</p>'],
    ['a\\\nb', '<p>a<br>b</p>'], ['a\t \nb', '<p>a<br>b</p>'], ['a  \nb  ', '<p>a<br>b</p>'],
    ['a<br>\nb', '<p>a<br data-preserve-html-node="true">\nb</p>'],
    ['a *b*  \nc', '<p>a <em>b</em><br>c</p>'], ['**a**  \n**b**', '<p><strong>a</strong><br><strong>b</strong></p>'],
    ['[l](http://x.y)  \nz', '<p><a href="http://x.y">l</a><br>z</p>'], ['a  \n *<script>x</script>*\nb', '<p>a<br><em></em>\nb</p>'],
    ['x \n \ny', '<p>x</p><p>y</p>'], ['a  \n<script>x</script>\nb', '<p>a</p><p>b</p>'],
  ]) {
    const got = markdownHtml(text);
    if (got !== want) say(`${j(text)} reads ${j(got)}, want ${j(want)}`);
  }

  const N = 80000;
  for (const [what, line, want] of [
    ['80,000 lines of three words', 'word word word\n', `<p>${'word word word\n'.repeat(N - 1)}word word word</p>`],
    ['80,000 lines of one letter', 'a\n', `<p>${'a\n'.repeat(N - 1)}a</p>`],
    ['80,000 lines of a lone <', '<\n', `<p>${'&lt;\n'.repeat(N - 1)}&lt;</p>`],
    ['80,000 lines that end in two spaces', 'x  \n', `<p>${'x<br>'.repeat(N - 1)}x</p>`],
    ['80,000 lines that end in one space', 'x \n', `<p>${'x\n'.repeat(N - 1)}x</p>`],
  ]) {
    const t = performance.now();
    const got = markdownHtml(line.repeat(N));
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${j(short(got))}, want ${j(short(want))}`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
