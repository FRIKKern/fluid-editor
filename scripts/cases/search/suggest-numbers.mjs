// scripts/cases/search/suggest-numbers.mjs: search's Did you mean keeps a number or other word that is not letters only
// as typed and puts the letter words right (search-suggest.js; ours).
import { suggestFor, SEARCH_SUGGEST_SCRIPT } from '../../../app/src/search-suggest.js';

export default ({ query }) => {
  for (const [typed, counts, want] of [['size 10 shoos', { size: 2, shoes: 3 }, 'size 10 shoes'], ['10 shoes', { shoes: 1 }, null],
    ['zzzz', { shoes: 1 }, null], ['shoos 2x4', { shoes: 1 }, 'shoes 2x4'], ['size 10 zzzz', { size: 2, shoes: 3 }, null]]) {
    const got = suggestFor(typed, counts);
    query(got === want, `suggestFor(${JSON.stringify(typed)}, ${JSON.stringify(counts)}) is ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  let parses = false;
  try { new Function(SEARCH_SUGGEST_SCRIPT); parses = true; } catch {}
  query(parses && SEARCH_SUGGEST_SCRIPT.includes('function suggestFor('), 'SEARCH_SUGGEST_SCRIPT holds suggestFor and parses');
};
