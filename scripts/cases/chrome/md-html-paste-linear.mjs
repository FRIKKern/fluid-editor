// scripts/cases/chrome/md-html-paste-linear.mjs: rich text pasted into a Markdown field (md-html-paste.js) is read by
// a small tag reader in Node, and written as Markdown. As one pattern the reader read to the end of the text from
// every <! and every <tag with no > after it: 100,000 <! took 14 s and 25,000 "<a " 8 s. A quoted value holding a
// space is also a bare value up to that space, so each such attribute of a tag with no > doubled the time: 25 of them
// took 3 s. It lowercased the whole text at each <script> (30,000 of them: 3 s), read the whole open stack at each
// end tag nothing opened (300,000 under 1,500 open tags: 3.7 s), and asked each wrapper whether it holds a paragraph
// by reading all it holds, again at every wrapper inside it (2.3 s). The Markdown is the Markdown it wrote before.
import { htmlToMarkdown, mdPasteRich } from '../../../app/src/md-html-paste.js';

const NBSP = String.fromCharCode(0xa0), DOTTED_I = String.fromCharCode(0x130);

export default ({ errors }) => {
  const say = (what) => errors.push(`md html paste linear: ${what}`);
  const is = (what, got, want) => { if (got !== want) say(`${what}: ${JSON.stringify(got).slice(0, 200)}, not ${JSON.stringify(want).slice(0, 200)}`); };
  const timed = (html) => { const t = performance.now(); const md = htmlToMarkdown(html); return [md, performance.now() - t]; };
  const fast = (what, html, want) => {
    const [md, ms] = timed(html);
    if (ms > 1500) say(`${what} took ${Math.round(ms)} ms`);
    is(what, md, want);
  };
  fast('100,000 <! with no >', '<!'.repeat(100000), '\\<!'.repeat(100000));
  fast('25,000 "<a " with no >', '<a '.repeat(25000), '\\<a '.repeat(25000).trim());
  fast('a tag with 25 quoted values holding a space and no >', `<b ${'x="a b" '.repeat(25)}`, `\\<b ${'x="a b" '.repeat(25)}`.trim());
  fast('30,000 script parts', '<script></script>x'.repeat(30000), 'x'.repeat(30000));
  fast('300,000 end tags under 1,500 open ones', `${'<b>'.repeat(1500)}${'</i>'.repeat(300000)}x`, `${'*'.repeat(3000)}x${'*'.repeat(3000)}`);
  {
    const chain = ('<span>' + '<i></i>'.repeat(100)).repeat(1500);
    const [md, ms] = timed(`${chain}<p>x</p>`), [plain, base] = timed(`${chain}x`);
    if (ms > 1500 || ms > 6 * base + 50) say(`1,500 wrappers around a paragraph took ${Math.round(ms)} ms, ${Math.round(base)} ms without the paragraph`);
    is('1,500 wrappers around a paragraph', md, 'x');
    is('1,500 wrappers around words', plain, 'x');
  }

  // Each as it was written before: where a tag ends, quoted values, case, dropped parts, and $ in the words.
  for (const [html, want] of [
    ['', ''], ['<', '\\<'], ['<<', '\\<\\<'], ['<a', '\\<a'], ['<a x="', '\\<a x="'], ['<a x="a b" y', '\\<a x="a b" y'],
    ['<a x="a b"c>q', 'q'], ['<a href=x/>w', 'w'], ['<!', '\\<!'], ['<!>w', 'w'], ['<!-- x', ''], ['</a', '\\</a'],
    ['</A\n>w', 'w'], ['<script>x', ''], ['<SCRIPT>x</ScRiPt>y', 'y'], [`${DOTTED_I}<script>xx</script>yz`, `${DOTTED_I}/script>yz`],
    ['<b>$&</b>', '**$&**'], ['<b>$`</b>', '**$\\`**'], ["<i>$'</i>", "_$'_"], ['<b>$</b> $$ $1', '**$** $$ $1'],
    ['<a href="https://e.x/$&$`">$\'</a>', "[$'](https://e.x/$&#38;$`)"], ['<A HREF="https://e.x/a b">Go</A>', '[Go](<https://e.x/a b>)'],
    ['<b>x</b></b></i>y', '**x**y'], ['<ul><li>a<li>b</ul>', '- a\n- b'],
    ['<p x="a b" x="a b" x="a b"', '\\<p x="a b" x="a b" x="a b"'], ['<b x="a b" x="a b">q</b>', '**q**'], ["<b x='a b'c>q", '**q**'],
    [`<em${NBSP}style=x>q</em>`, '_q_'], ['<span style="font-weight:bold">w</span>', '**w**'], ['<B>w<SPAN>x</B>y', '**wx**y'],
  ]) is(JSON.stringify(html), htmlToMarkdown(html), want);
  is('a paste with $&', JSON.stringify(mdPasteRich('ab', 1, 1, '<b>$&</b>')), '{"value":"a**$&**b","start":7,"end":7}');
  is('no html, empty html and html with nothing to keep', [mdPasteRich('a', 0, 0, ''), mdPasteRich('a', 0, 0, null), mdPasteRich('a', 0, 0, '<!<a ')].join(), ',,');

  // A seeded mix of the reader's pieces, as the reader before wrote each, by one digest of all of it.
  let seed = 49;
  const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const parts = ['<', '>', '/', '/>', '=', '"', "'", ' ', '\t', '\n', NBSP, 'a', 'B', '1', '-', '!', '<!', '<!--', '-->', '</', '<a', '<A', '<b', '<p',
    '<li', '<ul', '<ol', '<i', '<STRONG', '<span', '<code', '<pre', '<br', '<img', '<table', '<tr', '<td', '<blockquote', '<h2', '<div',
    '<script', '</SCRIPT', '<style', '</style>', '</a>', '</b>', '</li>', '</p>', ' href=', ' HREF="', ' src=', ' alt=', ' style=',
    'font-weight:bold', ' x="a b"', " y='c d'", ' z=e/', 'https://e.x/a', '#top', 'javascript:x', '&amp;', '&#60;', '&nbsp;',
    '$', '$`', '$&', "$'", '$$', '\\', '`', '*', '_', '[', ']', '|', '~', DOTTED_I, '\r\n', '#', '- ', '1. '];
  let hash = 0x811c9dc5;
  for (let k = 0; k < 4000; k++) {
    let html = '';
    for (let n = Math.floor(rand() * 40); n > 0; n--) html += parts[Math.floor(rand() * parts.length)];
    const out = `${htmlToMarkdown(html)}\u0000${JSON.stringify(mdPasteRich('ab\ncd', 1, 3, html))}\n`;
    for (let i = 0; i < out.length; i++) hash = Math.imul(hash ^ out.charCodeAt(i), 0x01000193);
  }
  is('4,000 seeded pastes', (hash >>> 0).toString(16), '8e99c6a2');
};
