// scripts/cases/search/suggest-numbers.mjs: Did you mean keeps a number as typed and corrects the letter words (search-suggest.js; ours).
import { suggestFor, SEARCH_SUGGEST_SCRIPT } from '../../../app/src/search-suggest.js';

export default ({ query }) => {
  for (const [q, counts, want] of [
    ['size 10 shoos', { size: 2, shoes: 3 }, 'size 10 shoes'],
    ['10 shoes', { shoes: 1 }, null],
    ['zzzz', { shoes: 1 }, null],
    ['shoos 10', { shoes: 1 }, 'shoes 10'],
  ]) {
    const got = suggestFor(q, counts);
    query(got === want, `suggestFor(${JSON.stringify(q)}) is ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  query(SEARCH_SUGGEST_SCRIPT.includes('function suggestFor('), 'SEARCH_SUGGEST_SCRIPT holds suggestFor');
  let parses = false;
  try { new Function(SEARCH_SUGGEST_SCRIPT); parses = true; } catch {}
  query(parses, 'SEARCH_SUGGEST_SCRIPT parses');
};
