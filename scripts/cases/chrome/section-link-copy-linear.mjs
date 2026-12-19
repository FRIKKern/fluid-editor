// scripts/cases/chrome/section-link-copy-linear.mjs: Copy Link to Section names a section with no Anchor Link from its
// first heading (section-link-copy.js headingOf) and puts the site's address before it (sectionLinkOf). The heading was
// found with /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i, its tags dropped with /<[^>]*>/g and the address's end slashes with
// /\/+$/; each read to the end of the text again from every <h1 with no >, every <h1> with no </h1>, every < with no >
// in the heading and every / in a run that is not the address's end, so a long run took the square of its length:
// 60,000 <h1 took over 10 s. Every heading and link reads as before.
import { headingOf, sectionLinkOf } from '../../../app/src/section-link-copy.js';

const blocks = (...htmls) => ({ blocks: htmls.map((html) => ({ html })) });

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`section link copy linear: ${what}: got ${JSON.stringify(got).slice(0, 200)}, want ${JSON.stringify(want).slice(0, 200)}`); };
  const fast = (what, run, want) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`section link copy linear: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  fast('60,000 <h1 with no >, then a heading', () => headingOf(blocks('<h1'.repeat(60000), '<h2>Meet the team</h2>')), 'Meet the team');
  fast('60,000 <h1> with no </h1>, then a heading', () => headingOf(blocks('<H1>'.repeat(60000), '<h3 id="t">Our <em>menu</em></h3>')), 'Our menu');
  fast('100,000 < with no > in a heading', () => headingOf(blocks(`<h1>${'<'.repeat(100000)}</h1>`)), '<'.repeat(100000));
  fast('50,000 a< in a heading', () => headingOf(blocks(`<h2>${'a<'.repeat(50000)}</h2>`)), 'a<'.repeat(50000));
  fast('50,000 tags in a heading', () => headingOf(blocks(`<h1>${'<b>x</b>'.repeat(50000)}</h1>`)), Array(50000).fill('x').join(' '));
  fast('100,000 / inside the address', () => sectionLinkOf({ address: `https://e.com${'/'.repeat(100000)}x`, page: 'about', heading: 'Team' }).url, `https://e.com${'/'.repeat(100000)}x/about#team`);
  fast('100,000 / at the address\'s end', () => sectionLinkOf({ address: `https://e.com${'/'.repeat(100000)}`, heading: 'Team' }).url, 'https://e.com/#team');

  same('the first heading of the first block that has one', headingOf(blocks('<p>x</p>', '<h2>Meet <em>the</em> team</h2>', '<h1>Later</h1>')), 'Meet the team');
  same('a heading runs to the first closing tag of any level', headingOf(blocks('<h1>one</h3>two</h1>')), 'one');
  same('the opening tag runs to its first >', headingOf(blocks('<h1 title="a>b">x</h1>')), 'b">x');
  same('an <h start with no > after it ends the search', headingOf(blocks('<h1 x <h2>y</h2>')), 'y');
  same('no heading when none closes', headingOf(blocks('<h1>open', '<h2>Two</h2>')), 'Two');
  same('<h7 and <hx are not headings', headingOf(blocks('<h7>a</h7><hx>b</hx>')), '');
  same('a < runs to the next >, one with no > after it stays', headingOf(blocks('<h1>a < b <i>c</i> d<</h1>')), 'a c d<');
  same('&nbsp; and runs of space are one space', headingOf(blocks('<h1>\n a&nbsp;&nbsp;b\t </h1>')), 'a b');
  same('an empty heading reads the next block', headingOf(blocks('<h1> <br> </h1>', '<h4>$& $` $\' $1</h4>')), '$& $` $\' $1');
  same('empty, missing and blockless sections', [headingOf(undefined), headingOf({}), headingOf(blocks('')), headingOf({ blocks: [{}] })].join('|'), '|||');
  same('a heading of $ signs makes a slug from its letters', sectionLinkOf({ heading: '$& Team $`', place: 2 }).anchor, 'team');
  same('end slashes go, inner ones stay', sectionLinkOf({ address: 'https://e.com//a//', page: 'p', anchor: 'x' }).url, 'https://e.com//a/p#x');
  same('an address of slashes only', sectionLinkOf({ address: '///', anchor: 'x' }).url, '/#x');
  const thrown = (run) => { try { return JSON.stringify(run()); } catch (e) { return e.constructor.name; } };
  same('an address that is not a string throws as before', [[], 1, {}].map((address) => thrown(() => sectionLinkOf({ address, anchor: 'x' }))).join('|'), 'TypeError|TypeError|TypeError');
  same('an address with its own replace is asked as before', thrown(() => sectionLinkOf({ address: { replace: (re, to) => `r:${re.source}:${to}` }, anchor: 'x' }).url), JSON.stringify('r:\\/+$:/#x'));
  same('an address with $ keeps it as written', sectionLinkOf({ address: "https://e.com/$&/$'/", page: 'p', anchor: 'x' }).url, "https://e.com/$&/$'/p#x");
};
