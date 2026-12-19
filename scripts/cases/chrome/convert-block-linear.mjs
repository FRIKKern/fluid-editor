// scripts/cases/chrome/convert-block-linear.mjs: Convert to (convert-block.js) reads a Text's lines and first link in one
// pass. The lines matched /<(p|h[1-6]|li|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi and dropped tags with /<[^>]+>/g, and the link
// was /<a\b[^>]*\bhref="([^"]*)"[^>]*>/i; each read to the end of the text from every <p with no > or no </p> after it,
// every < with no > after it and every <a with no > after it, and the link went back again through each href=" in it,
// so a long run of them took the square of its length or more: 100,000 < took about 5 s, 1,500 '<a href="' about 10 s.
// Every line and link reads as before.
import { textLines, convert } from '../../../app/src/convert-block.js';

const text = (html) => ({ id: 't', type: 'text', html, layout: { desktop: { area: [1, 1, 5, 3], z: 1 } } });
const line = (t, head = false) => ({ text: t, head });

export default ({ errors }) => {
  const same = (what, got, want) => {
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g !== w) errors.push(`convert block linear: ${what}: got ${g.slice(0, 200)}, want ${w.slice(0, 200)}`);
  };
  const fast = (what, run, want) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`convert block linear: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const button = (html) => { const b = convert(text(html), 'Button', 'b'); return { label: b.label, href: b.href, newTab: b.newTab }; };

  fast('100,000 < with no >', () => textLines('<'.repeat(100000)), [line('<'.repeat(100000))]);
  fast('50,000 <p with no >', () => textLines('<p'.repeat(50000)), [line('<p'.repeat(50000))]);
  fast('50,000 <li><pre> with no close', () => textLines('<li><pre>'.repeat(50000)), []);
  fast('50,000 <h2 x with no close, then a paragraph', () => textLines(`${'<h2 x'.repeat(50000)}<p>a</p>`), [line('a')]);
  fast('20,000 paragraphs', () => textLines('<p>a</p><h2>b</h2>'.repeat(20000)).length, 40000);
  fast('40,000 <a with no > as a Button', () => button('<a '.repeat(40000)), { label: '<a '.repeat(40000).trim() });
  fast('1,500 <a href=" with no > as a Button', () => button('<a href="'.repeat(1500)), { label: '<a href="'.repeat(1500) });
  fast('1,200 <a href="x" with no > as a Button', () => button('<a href="x" '.repeat(1200)), { label: '<a href="x" '.repeat(1200).trim() });
  fast('one <a holding 3,000 href="x" and an open href=" last', () => button(`<a ${'href="x" '.repeat(3000)}href="y>`), { label: 'Learn more', href: 'x' });
  fast('20,000 links as an Accordion', () => convert(text('<p><a href="/x">go</a></p>'.repeat(20000)), 'Accordion', 'b').items[0].description.length, 'go\n'.repeat(19999).length - 1);

  same('each part is a line, headings marked', textLines('<p>one</p><H2 class=x>Two</h2><li>three<br>four</LI><pre>five</pre>'),
    [line('one'), line('Two', true), line('three'), line('four'), line('five')]);
  same('a part runs to the first close of its own name', textLines('<pre>x</p>y</pre><p>one<p>two</p>'), [line('xy'), line('onetwo')]);
  same('<px>, <h7> and <h12> are not parts', textLines('<px>a</px><h7>b</h7><h12>c</h12>'), [line('abc')]);
  same('a part with no close is passed over', textLines('<p>a<h1>b</h1>'), [line('b', true)]);
  same('a tag runs to the first > after it; <> and a lone < stay', textLines('a <b<i> c <> d < e'), [line('a  c <> d < e')]);
  same('words and entities', textLines('<p>&lt;a&gt; &amp;&nbsp;b</p>'), [line('<a> & b')]);
  same('empty and missing html', [textLines(''), textLines(null), textLines(undefined)], [[], [], []]);

  same('the first link and its new tab', button('<p><a title=t>x</a> <a href="/a" target="_blank">Go</a></p>'), { label: 'x Go', href: '/a', newTab: true });
  same('a tag\'s last href=" with a closed address wins', button('<a href="a" href="b">t</a>'), { label: 't', href: 'b' });
  same('an open last href=" gives way to the one before', button('<a href="x" href="y>'), { label: 'Learn more', href: 'x' });
  same('an address may hold >', button('<a href="x>y" t>Go</a>'), { label: 'y" t>Go', href: 'x>y' });
  same('href= with no quote is no link', button('<a href=x>Go</a>'), { label: 'Go' });
};
