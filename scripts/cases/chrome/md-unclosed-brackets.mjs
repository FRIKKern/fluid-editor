// scripts/cases/chrome/md-unclosed-brackets.mjs: the Markdown reader (markdown.js) matches each [ to its ] once for the
// whole text. It used to scan on to the end from every [ that never closes, so time grew with the square of the text:
// 64,000 characters of ![ took seconds and froze the Markdown block. Links and images still read as before, after any
// number of unclosed [ and around escaped ones.
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`md unclosed brackets: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, source) => {
    const t = performance.now();
    markdownHtml(source);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`md unclosed brackets: ${what} (${source.length} characters) took ${Math.round(ms)} ms`);
  };
  fast('![ repeated', '!['.repeat(64000));
  fast('[ repeated', '['.repeat(128000));
  fast('![a repeated', '![a'.repeat(40000));
  fast('[ and a word repeated, a link at the end', `${'[x '.repeat(40000)}[a](https://a.b)`);

  same('a link after unclosed [', markdownHtml('[[[ [a](https://a.b)'), '<p>[[[ <a href="https://a.b">a</a></p>');
  same('an image after unclosed ![', markdownHtml('![ ![ ![x](https://a.b/p.png)'), '<p>![ ![ <img src="https://a.b/p.png" alt="x"></p>');
  same('nested label', markdownHtml('[a [b] c](https://a.b)'), '<p><a href="https://a.b">a [b] c</a></p>');
  same('an escaped [ does not open', markdownHtml('\\[a](/u)'), '<p>[a](/u)</p>');
  same('an escaped ] does not close', markdownHtml('[a\\](/u)'), '<p>[a](/u)</p>');
  same('an escaped backslash before [', markdownHtml('\\\\[a](https://a.b)'), '<p>\\<a href="https://a.b">a</a></p>');
  same('a wide character in the label', markdownHtml('[😀 é](https://a.b)'), '<p><a href="https://a.b">😀 é</a></p>');
  same('only brackets', markdownHtml('[[]]'), '<p>[[]]</p>');
  same('a reference after unclosed [', markdownHtml('[[ [a]\n\n[a]: https://a.b'), '<p>[[ <a href="https://a.b">a</a></p>');
};
