// scripts/cases/chrome/html-attributes-linear.mjs: html-attributes.js reads a long tag or fragment in one pass.
// htmlAttribute tried every space of a run that no name follows to the end of the run, and HTML_PARTS tried every '<!'
// with no '>' after it to the end of the text, so time grew with the square of the text: 80,000 spaces in one tag took
// about 11 s, 80,000 '<!' about 19 s, and the Markdown export and Check Page's links froze on them. Same answers as before.
import { HTML_PARTS, decodeHtmlText, htmlAttribute } from '../../../app/src/html-attributes.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`html attributes linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const parts = (s) => [...s.matchAll(HTML_PARTS)].map((m) => [m.index, m[1] ?? null, m[2] ?? null]);

  same('double, single and bare values', ['a', 'b', 'c', 'd'].map((n) => htmlAttribute(`<x a="1 2" B='3' c=4 d>`, n)), ['1 2', '3', '4', '']);
  same('the first of two', htmlAttribute('<a href="/one" href="/two">', 'href'), '/one');
  same('entities in a value', htmlAttribute('<a href="/a?b=1&amp;c=&#x32;&lt;">', 'href'), '/a?b=1&c=2<');
  same('spaces and tabs round =', htmlAttribute('<a  \t id \t=\t "x" >', 'id'), 'x');
  same('a name after a run of spaces', htmlAttribute(`<a${' '.repeat(50)}id=y>`, 'id'), 'y');
  same('no name after a run of spaces', htmlAttribute(`<a${' '.repeat(50)}"x">`, 'x'), null);
  same('a no-break space before the name', htmlAttribute('<a id=z>', 'id'), 'z');
  same('a name with no space before it', htmlAttribute('<a"id=z">', 'id'), null);
  same('missing', htmlAttribute('<a href=x>', 'id'), null);
  same('decode', decodeHtmlText('&AMP;&#0;&#x1F600;&nope;&#65'), '&�😀&nope;A');

  same('tags, text, a comment and <!x>', parts('a<b class="x>y">c</b><!-- n --><!x>'), [[0, null, 'a'], [1, '<b class="x>y">', null], [16, null, 'c'], [17, '</b>', null], [21, '<!-- n -->', null], [31, '<!x>', null]]);
  same('<! past the last >', parts('<p><!a<!--b'), [[0, '<p>', null], [3, null, '<'], [4, null, '!a'], [6, '<!--b', null]]);
  same('<! before a later >', parts('<!a<!b>c'), [[0, '<!a<!b>', null], [7, null, 'c']]);
  same('a lone <! and a lone <', parts('<!'), [[0, null, '<'], [1, null, '!']]);
  same('empty', parts(''), []);
  same('a regular expression still', [HTML_PARTS instanceof RegExp, HTML_PARTS.flags], [true, 'gi']);

  // Each took seconds on 80,000 characters; now each is one pass (a few ms here).
  const fast = (what, read, text, want) => {
    const t = performance.now(), got = read(text), ms = performance.now() - t;
    same(what, got, want);
    if (ms > 1500) errors.push(`html attributes linear: ${what} took ${ms.toFixed(0)} ms, over 1500 ms`);
  };
  const n = 80000, count = (s) => { let k = 0; for (const m of s.matchAll(HTML_PARTS)) k += m[0].length; return k; };
  fast('80,000 spaces then >', (s) => htmlAttribute(s, 'href'), `<a${' '.repeat(n)}>`, null);
  fast('80,000 tabs then "x"', (s) => htmlAttribute(s, 'href'), `<a${'\t'.repeat(n)}"x">`, null);
  fast('80,000 spaces then = and >', (s) => htmlAttribute(s, 'href'), `<a${' '.repeat(n)}=>`, null);
  fast('80,000 spaces then the name', (s) => htmlAttribute(s, 'href'), `<a${' '.repeat(n)}href="/x">`, '/x');
  fast('80,000 <!', (s) => [count(s), [...s.matchAll(HTML_PARTS)].length], '<!'.repeat(n), [2 * n, 2 * n]);
  fast('80,000 <!a after a tag', (s) => [count(s), [...s.matchAll(HTML_PARTS)].length], `<p>${'<!a'.repeat(n)}`, [3 + 3 * n, 1 + 2 * n]);
  fast('80,000 <!a before one >', (s) => parts(s), `${'<!a'.repeat(n)}>`, [[0, `${'<!a'.repeat(n)}>`, null]]);
};
