import { pageWords as indexedWords } from '../../../app/src/export-search-index.js';
import { SEARCH_FIND_SCRIPT } from '../../../app/src/search-find.js';
import { countOnPage } from '../../../app/src/search-pages.js';
import { formsMatch, hitsIn } from '../../../app/src/search-stem.js';
import { closestWord, editDistance, pageWords, suggestFor } from '../../../app/src/search-suggest.js';

const matches = (text, needle, lang = 'en') => hitsIn(text, needle, lang).map(({ at, length }) => text.slice(at, at + length));
const suggest = (typed, counts) => suggestFor(typed, counts, closestWord, editDistance);

export default ({ query }) => {
  query(matches('İ İ film', 'film').join() === 'film', 'Case folding keeps the original match offset after dotted capital I');
  query(matches('Cafe\u0301 and İ', 'CAFÉ').join() === 'Cafe\u0301', 'Canonical accents match and keep the complete original spelling');
  query(matches('Cafe\u0301 and İ film', 'film').join() === 'film', 'Equal-length folded text can still shift an original match');
  query(matches('İ film T\u0308', 'film').join() === 'film', 'Offset mapping survives lowercase expansion and recomposition that cancel out');
  query(matches('x \u0628\u0651\u0650 y \u0628\u0650\u0651', '\u0628\u0650', 'ar').join() === '\u0628\u0651\u0650,\u0628\u0650\u0651', 'A partial Arabic match highlights the complete grapheme in either mark order');
  query(matches('bo\u0338ked', 'bo\u0338kes').join() === 'bo\u0338ked', 'Stemming keeps a combining mark inside a word');
  query(matches('Booked yesterday', 'booking,').join() === 'Booked', 'A comma after a query word does not disable stemming');
  query(matches('Booked yesterday', '"booking",').length === 0, 'A quoted word stays literal beside punctuation');
  query(matches('C++\n  [draft]', 'C++ [draft]').join() === 'C++\n  [draft]', 'Phrase search handles whitespace and treats regex punctuation literally');
  query(matches('C draft', 'C++ [draft]').length === 0, 'Regex punctuation does not expand the match');
  query(indexedWords('<p>İ Cafe\u0301</p>').flatMap((t) => matches(t, 'café')).join() === 'Cafe\u0301', 'Text from the exported index uses the same canonical matching');
  query(hitsIn('null and undefined', null, 'en').length === 0 && hitsIn(null, 'null', 'en').length === 0, 'Missing text and queries have no matches');
  try {
    query(!formsMatch('book', 'bookings', 'constructor') && matches('bookings', 'book', 'constructor').join() === 'book', 'An unknown language uses literal matching even when it names an object property');
  } catch { query(false, 'An unknown language uses literal matching even when it names an object property'); }
  try {
    query(countOnPage(null, 'book') === 0, 'Counting an absent page gives zero');
  } catch { query(false, 'Counting an absent page gives zero'); }

  const doc = {
    defaultView: {},
    addEventListener() {},
  };
  new Function('document', SEARCH_FIND_SCRIPT)(doc);
  try {
    query(doc.defaultView.__searchFind.mark(null) === 0, 'The published script ignores an empty mark request');
  } catch { query(false, 'The published script ignores an empty mark request'); }

  query(editDistance('Cafe\u0301', 'Café') === 0 && editDistance('𐐀𐐁a', '𐐁𐐀a') === 1, 'Edit distance handles decomposed accents and transposed astral letters');
  query(suggest('café shose', { 'cafe\u0301': 1, shoes: 1 }) === 'café shoes', 'A canonically equivalent dictionary word stays in the suggested query');
  query(suggest('SKU-10 shose', { shoes: 1 }) === 'SKU-10 shoes', 'Suggestions leave other tokens as typed');
  query(suggest('constructor', { constructer: 1 }) === 'constructer', 'Inherited properties are not indexed words');
  query(closestWord('\u0301\u0300\u0302', { 'e\u0300\u0302': 1 }, editDistance) === null, 'Combining marks alone cannot produce a suggestion');
  query(closestWord('shose', { shoes: 0, shore: -1 }, editDistance) === null, 'Only words with positive counts are suggestion candidates');
  query(closestWord('café', { 'cafe\u0301': 3 }, editDistance) === null, 'A decomposed spelling of the typed word is not a suggestion');
  query(closestWord('cafés', { 'cafe\u0301': 3 }, editDistance) === 'café', 'A decomposed dictionary word yields a normalized suggestion');
  try {
    query(suggest('books', null) === null, 'An absent word index produces no suggestion');
  } catch { query(false, 'An absent word index produces no suggestion'); }

  const node = { nodeValue: 'Cafe\u0301 CAFE\u0301 Constructor X12', parentElement: { closest: () => null } };
  let next = node;
  const counts = pageWords({
    body: {},
    defaultView: { NodeFilter: { SHOW_TEXT: 4 } },
    getElementById: () => null,
    createTreeWalker: () => ({ nextNode: () => { const n = next; next = null; return n; } }),
  });
  query(counts.café === 2 && counts.constructor === 1 && !Object.hasOwn(counts, 'x'), 'The suggestion index counts canonical letter words, including constructor, and skips alphanumeric tokens');
};
