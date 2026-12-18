// scripts/cases/chrome/render-description-linear.mjs: a page's description for search and link previews (render.js
// pageDescription) finds a text block's first paragraph in one pass. /<p\b[^>]*>([\s\S]*?)<\/p>/i read on to the text's
// end from every '<p' with no '>' or no '</p>' after it, so time grew with the square of the run: 40,000 '<p ' took about
// 3.9 s on every publish, export, llms.txt and page schema. The paragraph it finds, and the text it gives, read as before.
import { pageDescription } from '../../../app/src/render.js';

export default ({ errors }) => {
  const page = (...htmls) => ({ sections: [{ blocks: htmls.map((html, i) => ({ id: `b${i}`, type: 'text', html })) }] });
  const same = (what, got, want) => { if (got !== want) errors.push(`render description linear: ${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const timed = (what, model, want) => {
    const t = performance.now(), got = pageDescription(model), ms = performance.now() - t;
    if (ms > 1500) errors.push(`render description linear: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  timed('40,000 unclosed <p tags', page('<p '.repeat(40000)), '');
  timed('80,000 <p> with no </p>', page('<p>'.repeat(80000)), '');
  timed('40,000 unclosed <P tags, then a paragraph in the next block', page('<P '.repeat(40000), '<p>Hello there.</p>'), 'Hello there.');
  timed('80,000 <p> closed once at the end', page(`${'<p>'.repeat(80000)}Last words</p>`), 'Last words');

  // Normal text reads as before.
  for (const [what, htmls, want] of [
    ['one paragraph', ['<p>Hello world</p>'], 'Hello world'],
    ['the first of two paragraphs', ['<p>One.</p><p>Two.</p>'], 'One.'],
    ['attributes, upper case, a line break', ['<P class="x">First<br>second</P>'], 'First; second'],
    ['a heading before it', ['<h2>Title</h2><p>Body text.</p>'], 'Body text.'],
    ['<pre> is not a paragraph', ['<pre>code</pre><p>After.</p>'], 'After.'],
    ['an unclosed paragraph is skipped for the next block', ['<p>open', '<p>Next.</p>'], 'Next.'],
    ['a tag with no > is skipped', ['<p class="x"', '<p>Next.</p>'], 'Next.'],
    ['entities and inline tags', ['<p>A &amp; <strong>B</strong></p>'], 'A & B'],
    ['no paragraph', ['plain text'], ''],
  ]) same(what, pageDescription(page(...htmls)), want);
};
