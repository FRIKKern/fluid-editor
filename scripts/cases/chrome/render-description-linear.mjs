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

  // Inside the paragraph: its line breaks, its tags and the joined lines read in one pass too. /<br\b[^>]*>/i and
  // /<[^>]+>/g read to the paragraph's end from every '<br' or '<' with no '>' after it (40,000 '<br' took about 4.3 s),
  // and each line was joined after testing the whole text so far with /[.!?:;,]$/ (160,000 short lines, about 5 s).
  timed('40,000 <br with no >', page(`<p>${'<br'.repeat(40000)}</p>`), '<br'.repeat(53));
  timed('100,000 < with no >', page(`<p>${'<'.repeat(100000)}</p>`), '<'.repeat(159));
  timed('60,000 unclosed <a tags', page(`<p>${'<a '.repeat(60000)}</p>`), '<a '.repeat(53).trimEnd());
  timed('160,000 short lines', page(`<p>${'a<br>'.repeat(160000)}</p>`), `${'a; '.repeat(52)}a`);
  timed('a line, then 60,000 unclosed <a tags', page(`<p>Hi<br>${'<a '.repeat(60000)}</p>`), `Hi; ${'<a '.repeat(51)}<a`);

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
    ['breaks of every kind', ['<p>x<br class="y">y.<BR/>z<br>w,<br >v</p>'], 'x; y. z; w, v'],
    ['a <br with no > stays as text', ['<p>a<br>b<br c</p>'], 'a; b<br c'],
    ['<> is no tag, <<i> is one', ['<p>a <> b <<i>c</i>></p>'], 'a <> b c>'],
    ['a tag reads from its first < to the next >', ['<p>1 < 2 <b>and</b> 3</p>'], '1 and 3'],
    ['a < with no > after it stays', ['<p>1 <b>a</b> < 2</p>'], '1 a < 2'],
    ['empty lines drop out', ['<p><br><b> </b><br>one<br><br>two!<br></p>'], 'one; two!'],
  ]) same(what, pageDescription(page(...htmls)), want);
};
