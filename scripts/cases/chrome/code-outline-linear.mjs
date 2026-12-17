// scripts/cases/chrome/code-outline-linear.mjs: the Code Editor view's Outline (code-outline.js) reads a long Code block
// in one pass. It used to count lines from the top for every item, copy the rest of the text for every heading, look
// through every open block for a @keyframes at every {, and try every unclosed < and <!-- to the end, so time grew with
// the square of the text: 40,000 CSS rules or <h2> headings took about 15 s and froze the Outline. Headings of one
// level that share a close no longer each read all the text up to it. Items, names, lines and depths read as before.
import { cssOutline, htmlOutline } from '../../../app/src/code-outline.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`code outline linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const fast = (what, read, source, items) => {
    const t = performance.now();
    const got = read(source);
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`code outline linear: ${what} (${source.length} characters) took ${Math.round(ms)} ms`);
    if (got.length !== items) errors.push(`code outline linear: ${what}: ${got.length} items, want ${items}`);
  };
  fast('40,000 CSS rules', cssOutline, '.a { color: red; }\n'.repeat(40000), 40000);
  fast('40,000 nested {', cssOutline, 'a{'.repeat(40000), 40000);
  fast('40,000 <h2> headings', htmlOutline, '<h2>Part</h2>\n<p>x</p>\n'.repeat(40000), 40000);
  fast('40,000 unclosed <h2>', htmlOutline, '<h2>x\n'.repeat(40000), 0);
  fast('40,000 unclosed <a', htmlOutline, '<a '.repeat(40000), 0);
  fast('40,000 unclosed <!--', htmlOutline, '<!--'.repeat(40000), 0);
  fast('a heading of 40,000 unclosed <', htmlOutline, `<h2>${'<'.repeat(40000)}</h2>`, 1);
  fast('40,000 <h2> sharing one </h2>', htmlOutline, `${'<h2>'.repeat(40000)}x</h2>`, 40000);
  fast('40,000 <h2><b></b> sharing one </h2>', htmlOutline, `${'<h2><b></b>'.repeat(40000)}x</h2>`, 40000);
  const shared = htmlOutline(`${'<h2>'.repeat(40000)}x</h2>`);
  same('40,000 <h2> sharing one </h2> each read x on line 1', shared.every((o) => o.name === 'x' && o.line === 1 && o.depth === 0), true);

  same('a @keyframes block lists, its steps do not, inside @media too',
    cssOutline('@media x {\n  @keyframes spin {\n    from { a: 1 }\n    to { a: 2 }\n  }\n  .b { c: 1 }\n}\n.d {}'),
    [{ name: '@media x', line: 1, depth: 0 }, { name: '@keyframes spin', line: 2, depth: 1 }, { name: '.b', line: 6, depth: 1 }, { name: '.d', line: 8, depth: 0 }]);
  same('a rule after a prefixed @keyframes lists', cssOutline('@-webkit-keyframes k { 0% {} }\n.after {}'),
    [{ name: '@-webkit-keyframes k', line: 1, depth: 0 }, { name: '.after', line: 2, depth: 0 }]);
  same('headings and ids on their lines', htmlOutline('<h2>One</h2>\n<h2>Two <b>bold</b></h2>\n<p id="menu">\n<h3>Three</h3>'),
    [{ name: 'One', line: 1, depth: 0 }, { name: 'Two bold', line: 2, depth: 0 }, { name: '#menu', line: 3, depth: 0 }, { name: 'Three', line: 4, depth: 0 }]);
  same('a closed comment hides its heading, an unclosed one does not', htmlOutline('<!-- <h2>Hidden</h2> -->\n<h2>Shown</h2>\n<!-- open <h2>Kept</h2>'),
    [{ name: 'Shown', line: 2, depth: 0 }, { name: 'Kept', line: 3, depth: 0 }]);
  same('emoji, accents and a lone < in a heading', htmlOutline('<h1>😀 é</h1>\n\n<h1>a < b</h1>'),
    [{ name: '😀 é', line: 1, depth: 0 }, { name: 'a < b', line: 3, depth: 0 }]);
  same('an empty heading by its id, an unclosed one left out', htmlOutline('<h2 id="top"></h2><h2>No close'), [{ name: '#top', line: 1, depth: 0 }]);
  same('headings sharing a close read on to it, an open < drops the rest of its own text',
    htmlOutline('<h2>One <h2>two &amp; < three<h2 id="z">\n<b>four</b></h2>'),
    [{ name: 'One two & four', line: 1, depth: 0 }, { name: 'two & four', line: 1, depth: 0 }, { name: 'four', line: 1, depth: 0 }]);
  same('an empty heading sharing a close by its id, one without an id left out', htmlOutline('<h2 id="a"><h2>\n</h2>'), [{ name: '#a', line: 1, depth: 0 }]);
  same('empty text', [cssOutline(''), htmlOutline('')], [[], []]);
};
