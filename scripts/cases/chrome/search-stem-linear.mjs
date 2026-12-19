// scripts/cases/chrome/search-stem-linear.mjs: a Search Field's hits (search-stem.js hitsIn) read a long text and a long
// typed word in linear time. Each word that was another form of a typed word read every exact hit before it to see
// whether it lay inside one: 60,000 'shoes' searched for 'shoe' took about 2 s, and time grew with the square of the
// words. A typed word's closing marks were cut with /[.,!?…]+$/, which V8 retries at every mark of a run that does not
// end the word: a word of 60,000 dots then x took about 2 s. One pointer now walks the exact hits in order, and the marks
// go by a walk from each end; the hits read as before. Typed words with spaces between were found by /a\s+b\s+c/u, which
// tried each start against every typed word: 1,000 typed words on 200,000 took about 2 s. And each word of the text
// split the whole language again: 'en' and 12,000 hyphens took about 2 s on 12,000 words. The runs between spaces are
// now matched in one pass (the expression is still built and run once, so a search too long for V8 throws as it did),
// and a language string is read once; a language given as an object is still read as often and as late as before.
import { hitsIn } from '../../../app/src/search-stem.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`search stem linear: ${what}`);
  const fast = (what, args, want) => {
    const t = performance.now();
    let got;
    try { got = JSON.stringify(hitsIn(...args)); } catch (e) { got = `${e.name}: ${e.message}`; }
    const ms = performance.now() - t;
    if (ms > 600) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== JSON.stringify(want)) say(`${what}: got ${got.slice(0, 200)}, want ${JSON.stringify(want).slice(0, 200)}`);
  };
  const every = (n, step, at, length, exact) => Array.from({ length: n }, (_, i) => ({ at: at + i * step, length, exact }));

  // Every word another form of the typed word, each inside an exact hit: only the exact hits.
  fast('60,000 shoes, searched for shoe', ['shoes '.repeat(60000), 'shoe', 'en'], every(60000, 6, 0, 4, true));
  // Exact hits and other forms in turn: every one of each.
  fast('30,000 xshoes shoe, searched for shoes', ['xshoes shoe '.repeat(30000), 'shoes', 'en'],
    [...every(30000, 12, 1, 5, true), ...every(30000, 12, 7, 4, false)]);
  // A typed word of a long run of marks that does not end it.
  const dots = '.'.repeat(60000);
  fast('a typed word of 60,000 dots then x', [`shoes${dots}x`, `shoes${dots}x`, 'en'], [{ at: 0, length: 60006, exact: true }]);
  fast('a typed word of 60,000 ellipses then x', ['Huset!', `¡¿huset${'…'.repeat(60000)}x`, 'nb'], []);

  // Typed words with spaces between, against a long text; a long language string.
  fast('1,000 typed words on 200,000', [`${'a '.repeat(200000)}b`, `${'a '.repeat(1000)}b`, 'fr'], [{ at: 398000, length: 2001, exact: true }]);
  fast('a language of 12,000 hyphens', ['dog '.repeat(12000), 'cat', `en${'-'.repeat(12000)}`], []);

  // A language given as an object is read as before: once for the search, then three times for each pair of a typed word
  // and a found word of three letters or more that differ, and never for a text without words.
  let reads = 0;
  fast('an object language', ['shoes boot x shoe', 'shoe', { toString() { reads++; return 'en'; } }], [{ at: 0, length: 4, exact: true }, { at: 13, length: 4, exact: true }]);
  if (reads !== 7) say(`an object language was read ${reads} times, want 7`);
  let once = 0;
  fast('an object language read once, on a text without words', ['!', 'shoe', { toString() { if (++once > 1) throw new Error('twice'); return 'en'; } }], []);
  // A search too long for V8 to build its expression still throws.
  const big = (() => { try { hitsIn('a a b', `${'a '.repeat(8000)}b`, 'fr'); return 'no error'; } catch (e) { return e.name; } })();
  if (big !== 'SyntaxError') say(`a search of 8,000 typed words gave ${big}, want SyntaxError`);

  // Typed words with spaces between: any white space, whole runs in the middle, no split surrogate pair, no overlap.
  for (const [text, query, want] of [
    ['a a a a', 'a a', [{ at: 0, length: 3, exact: true }, { at: 4, length: 3, exact: true }]],
    ['xa\tb a\u00a0b', 'a b', [{ at: 1, length: 3, exact: true }, { at: 5, length: 3, exact: true }]],
    ['a\u2028\u3000b', 'A B', [{ at: 0, length: 4, exact: true }]],
    ['\ud800\udc00 x \udc00 x', '\udc00 x', [{ at: 5, length: 3, exact: true }]],
    ['x \ud800\udc00 x \ud800', 'x \ud800', [{ at: 5, length: 3, exact: true }]],
    ['ab b ab b', 'b ab', [{ at: 3, length: 4, exact: true }]],
    ['a b c a b c', 'b c a', [{ at: 2, length: 5, exact: true }]],
    ['a b c', 'a  b\tc', [{ at: 0, length: 5, exact: true }]],
    ['café au lait', 'CAFÉ AU', [{ at: 0, length: 7, exact: true }]],
    ['a.b (c) $1', 'a.b (c) $1', [{ at: 0, length: 10, exact: true }]],
  ]) {
    const got = JSON.stringify(hitsIn(text, query, 'fr'));
    if (got !== JSON.stringify(want)) say(`${JSON.stringify(text)} searched for ${JSON.stringify(query)}: got ${got}, want ${JSON.stringify(want)}`);
  }

  // Short searches: the opening ¿¡ and the closing marks, and only those, leave a typed word.
  for (const [text, query, lang, want] of [
    ['the shoes', '"x" ¿shoe!?', 'en', [{ at: 4, length: 5, exact: false }]],
    ['Huset er stort', '¡husene…', 'nb', [{ at: 0, length: 5, exact: false }]],
    ['shoes', 'shoe.x', 'en', []],
    ['shoes', '?shoe', 'en', []],
    ['shoes', 'sh!', 'en', []],
    ['shoe shoes shoe', 'shoes', 'en', [{ at: 5, length: 5, exact: true }, { at: 0, length: 4, exact: false }, { at: 11, length: 4, exact: false }]],
    ['shoes', 'shoe', 'fr', [{ at: 0, length: 4, exact: true }]],
    ['booked a book', '"book" booking', 'en', [{ at: 0, length: 6, exact: false }, { at: 9, length: 4, exact: false }]],
    [null, 'shoe', 'en', []],
    ['shoe', undefined, 'en', []],
  ]) {
    const got = JSON.stringify(hitsIn(text, query, lang));
    if (got !== JSON.stringify(want)) say(`${JSON.stringify(text)} searched for ${JSON.stringify(query)}: got ${got}, want ${JSON.stringify(want)}`);
  }
};
