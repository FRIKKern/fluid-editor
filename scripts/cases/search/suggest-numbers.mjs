// scripts/cases/search/suggest-numbers.mjs: Did you mean (search-suggest.js; ours, not read on the oracle) keeps a word that
// is not letters only, such as a number, as typed and puts right the letter words around it.
import { suggestFor, closestWord, editDistance, SEARCH_SUGGEST_SCRIPT } from '../../../app/src/search-suggest.js';

export default ({ query }) => {
  for (const [typed, counts, want] of [['size 10 shoos', { size: 2, shoes: 3 }, 'size 10 shoes'], ['10 shoes', { shoes: 1 }, null], ['zzzz', { shoes: 1 }, null],
    ['shoos 4.5', { shoes: 1 }, 'shoes 4.5'], ['10 zzzz', { shoes: 1 }, null]]) {
    const got = suggestFor(typed, counts, closestWord, editDistance);
    query(got === want, `suggestFor(${JSON.stringify(typed)}, ${JSON.stringify(counts)}) is ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  let parses = false;
  try { new Function(SEARCH_SUGGEST_SCRIPT); parses = true; } catch { /* told below */ }
  query(parses && SEARCH_SUGGEST_SCRIPT.includes('function suggestFor('), 'SEARCH_SUGGEST_SCRIPT parses and holds suggestFor');
};
