// scripts/cases/chrome/search-stem-linear.mjs: a Search Field's hits (search-stem.js hitsIn) read a long text and a long
// typed word in linear time. Each word that was another form of a typed word read every exact hit before it to see
// whether it lay inside one: 60,000 'shoes' searched for 'shoe' took about 2 s, and time grew with the square of the
// words. A typed word's closing marks were cut with /[.,!?…]+$/, which V8 retries at every mark of a run that does not
// end the word: a word of 60,000 dots then x took about 2 s. One pointer now walks the exact hits in order, and the marks
// go by a walk from each end; the hits read as before.
import { hitsIn } from '../../../app/src/search-stem.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`search stem linear: ${what}`);
  const fast = (what, args, want) => {
    const t = performance.now();
    const got = JSON.stringify(hitsIn(...args));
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
