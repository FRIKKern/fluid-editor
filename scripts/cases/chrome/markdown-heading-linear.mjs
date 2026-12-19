// scripts/cases/chrome/markdown-heading-linear.mjs: Markdown (markdown.js) reads an ATX heading line in one pass. Its
// HEADING pattern tried every end of the lazy heading text against the rest of the line, so a long run of spaces in a
// heading took time with its square (40,000 spaces: about 1.3 s), and before a \r or U+2028, which its . can't cross,
// it also tried every split of the spaces after the #s: with the cube (3,000 spaces: many seconds). Strings read as
// the old pattern read them (marks, text and the text's place); anything else still runs the old pattern.
import { markdownLineKinds, markdownParts, startsBlock } from '../../../app/src/markdown.js';

const OLD = /^ {0,3}(#{1,6})(?:[ ]+(.*?))??(?:[ ]+#+)?[ ]*$/d; // markdown.js's HEADING on main

export default ({ errors }) => {
  const fail = (m) => errors.push(`markdown heading linear: ${m}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const timed = (what, run) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 900) fail(`${what} took ${Math.round(ms)} ms`);
    return got;
  };
  const sp = (n) => ' '.repeat(n);
  const parts = (source) => markdownParts(source);

  same('40,000 spaces inside a heading', timed('40,000 spaces inside a heading', () => parts(`# a${sp(40000)}b`)), [`<h1>a${sp(40000)}b</h1>\n`]);
  same('40,000 spaces before closing #s', timed('40,000 spaces before closing #s', () => parts(`## a${sp(40000)}##${sp(3)}`)), ['<h2>a</h2>\n']);
  same('3,000 spaces then U+2028: a paragraph', timed('3,000 spaces then U+2028', () => parts(`# ${sp(3000)} `)), ['<p>#</p>\n']);
  same('3,000 spaces, text, spaces, U+2029', timed('3,000 spaces, text, U+2029', () => parts(`# ${sp(3000)}x${sp(3000)} y`)).length, 1);
  // A definition can follow a heading but not a paragraph line, so the line above is asked if it is a heading.
  same('3,000 spaces and \\r above a definition: no heading, no definition', timed('spaces and \\r above a definition', () => markdownLineKinds([`# ${sp(3000)}\r`, '[x]: /u'])), [null, null]);
  same('40,000 spaces in a heading above a definition', timed('40,000 spaces above a definition', () => markdownLineKinds([`# a${sp(40000)}b`, '[x]: /u'])), [null, { label: 'x', href: '/u', title: null }]);
  same('startsBlock on 3,000 spaces then \\r', timed('startsBlock on 3,000 spaces then \\r', () => startsBlock(`# ${sp(3000)}\r`)), false);
  same('startsBlock on 40,000 spaces inside a heading', timed('startsBlock on 40,000 spaces', () => startsBlock(`# a${sp(40000)}b`)), true);

  // Every line of up to 7 of ' ', '#', 'a', '\r', U+2028: heading or not, and the text's place, as the old pattern.
  const alphabet = [' ', '#', 'a', '\r', ' '];
  let lines = 0;
  for (let len = 0; len <= 7; len++) {
    for (let x = 0; x < alphabet.length ** len; x++) {
      let s = '';
      for (let y = x, i = 0; i < len; i++, y = Math.floor(y / alphabet.length)) s += alphabet[y % alphabet.length];
      const old = OLD.exec(s);
      if (startsBlock(s) !== !!old) fail(`startsBlock(${JSON.stringify(s)}) is ${!old}`);
      if (!s.includes('\r') && old) {
        const seen = [];
        const html = markdownParts(s, { scanInline: (at, ls, from, to) => seen.push([at, from, to]) });
        if (!html[0]?.startsWith(`<h${old[1].length}>`)) fail(`${JSON.stringify(s)} drew ${JSON.stringify(html)}`);
        same(`text place of ${JSON.stringify(s)}`, seen.slice(0, 1), old.indices[2] ? [[0, ...old.indices[2]]] : seen.slice(0, 0));
      }
      lines++;
    }
  }
  same('lines compared', lines, 97656);

  same('levels, closing #s and trailing spaces', parts('# One\n## Two ##\n### Three #  \n#### Four\n##### Five#\n###### Six'),
    ['<h1>One</h1>\n', '<h2>Two</h2>\n', '<h3>Three</h3>\n', '<h4>Four</h4>\n', '<h5>Five#</h5>\n', '<h6>Six</h6>\n']);
  same('seven #s, no space after the #s', parts('####### Seven\n\n#Tight'), ['<p>####### Seven</p>\n', '<p>#Tight</p>\n']);
  same('empty headings and a heading of only #s', parts('#\n\n##   \n\n# ##\n\n# #a'), ['<h1></h1>\n', '<h2></h2>\n', '<h1></h1>\n', '<h1>#a</h1>\n']);
  same('a heading ends a paragraph', parts('x\n# y'), ['<p>x</p>\n', '<h1>y</h1>\n']);

  // Anything not a string runs the old pattern: its String, its throw.
  let reads = 0;
  same('an object reads its toString once', [startsBlock({ toString: () => (reads++, '## x') }), reads], [true, 1]);
  for (const value of [undefined, 7]) { // no heading, so on to the HTML test, which reads .match off it, as on main
    let got = 'no throw';
    try { startsBlock(value); } catch (e) { got = e.constructor.name; }
    same(`startsBlock(${value})`, got, 'TypeError');
  }
  for (const [what, value] of [['a Symbol', Symbol('x')], ['a throwing toString', { toString() { throw new RangeError('no'); } }]]) {
    let want, got;
    try { OLD.test(value); } catch (e) { want = `${e.constructor.name}: ${e.message}`; }
    try { startsBlock(value); } catch (e) { got = `${e.constructor.name}: ${e.message}`; }
    if (!want) fail(`${what}: the old pattern did not throw`);
    same(`${what} throws as before`, got, want);
  }
};
