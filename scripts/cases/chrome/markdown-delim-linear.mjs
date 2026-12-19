// scripts/cases/chrome/markdown-delim-linear.mjs: Markdown (markdown.js) asks if the line under a line with a | is a
// table's delimiter row in one pass. Its DELIM pattern had ' *\|? *' at both ends, so with no | there two runs of spaces
// met, and a long run of spaces before a character a delimiter row can't hold was tried at every split: with the square
// (100,000 spaces under "a|b": about 4 s for the page). The rows it takes are the ones it took before.
import { isTable, markdownParts } from '../../../app/src/markdown.js';

const OLD = /^ *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/; // markdown.js's DELIM on main

export default ({ errors }) => {
  const fail = (m) => errors.push(`markdown delim linear: ${m}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) fail(`${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const timed = (what, run) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 900) fail(`${what} took ${Math.round(ms)} ms`);
    return got;
  };
  const sp = (n) => ' '.repeat(n);
  const N = 100000;

  same('100,000 spaces then x under a|b', timed('spaces then x', () => markdownParts(`a|b\n${sp(N)}x`)), ['<p>a|b\nx</p>\n']);
  same('-|- then 100,000 spaces and x', timed('-|- spaces x', () => markdownParts(`a|b\n-|-${sp(N)}x`)), [`<p>a|b\n-|-${sp(N)}x</p>\n`]);
  same('-|- then 100,000 spaces: a table', timed('-|- spaces', () => markdownParts(`a|b\n-|-${sp(N)}`)),
    ['<table>\n<thead>\n<tr>\n<th>a</th>\n<th>b</th>\n</tr>\n</thead>\n</table>\n']);
  same('isTable: - then 100,000 spaces and x', timed('isTable - spaces x', () => isTable(['a|b', `-${sp(N)}x`], 0)), false);
  same('isTable: 100,000 tabs read as spaces, then x', timed('isTable tabs', () => markdownParts(`a|b\n-|-${'\t'.repeat(N / 4)}x`)).length, 1);
  same('isTable: | then 100,000 spaces and |-|', timed('isTable spaces then |-|', () => isTable(['a|b', `|${sp(N)}-|-${sp(N)}|${sp(N)}`], 0)), true);
  same('isTable: 50,000 cells of :-: and x', timed('isTable cells x', () => isTable(['a|b', `${'| :-: '.repeat(50000)}x`], 0)), false);

  // Every line of up to 7 of ' ', '|', ':', '-', 'x' under headers of 1 to 9 cells: a table under one of them exactly
  // when the old pattern took the row and it holds a '-'.
  const headers = ['|a', ...Array.from({ length: 8 }, (_, k) => `a${'|a'.repeat(k + 1)}`)];
  const alphabet = [' ', '|', ':', '-', 'x'];
  let lines = 0, tables = 0;
  for (let len = 0; len <= 7; len++) {
    for (let x = 0; x < alphabet.length ** len; x++) {
      let s = '';
      for (let y = x, i = 0; i < len; i++, y = Math.floor(y / alphabet.length)) s += alphabet[y % alphabet.length];
      const want = OLD.test(s) && s.includes('-');
      const got = headers.some((h) => isTable([h, s], 0));
      if (got !== want) fail(`${JSON.stringify(s)} is ${got ? '' : 'not '}a delimiter row`);
      if (got) tables++;
      lines++;
    }
  }
  same('lines compared', lines, 97656);
  if (!tables) fail('no line was a delimiter row');

  same('aligned columns, spaces round the pipes', markdownParts('a | b\n     | :-: |     --- |     \nc|d'),
    ['<table>\n<thead>\n<tr>\n<th align="center">a</th>\n<th>b</th>\n</tr>\n</thead>\n<tbody><tr>\n<td align="center">c</td>\n<td>d</td>\n</tr>\n</tbody></table>\n']);
  same('- and a tab under a|b: a paragraph and a list', markdownParts('a|b\n-\tx'), ['<p>a|b</p>\n', '<ul>\n<li>x</li>\n</ul>\n']);

  // Anything not a string is read as the old pattern read it: its String once, its throw.
  let reads = 0;
  same('an object reads its toString once', [isTable(['a|b', { toString: () => (reads++, '-x') }], 0), reads], [false, 1]);
  same('a hole under a|b reads as "undefined"', isTable(['a|b', , 'c'], 0), false); // eslint-disable-line no-sparse-arrays
  for (const [what, value] of [['a Symbol', Symbol('x')], ['a throwing toString', { toString() { throw new RangeError('no'); } }]]) {
    let want, got;
    try { OLD.test(value); } catch (e) { want = `${e.constructor.name}: ${e.message}`; }
    try { isTable(['a|b', value], 0); } catch (e) { got = `${e.constructor.name}: ${e.message}`; }
    if (!want) fail(`${what}: the old pattern did not throw`);
    same(`${what} throws as before`, got, want);
  }
};
