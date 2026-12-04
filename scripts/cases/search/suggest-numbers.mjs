// scripts/cases/search/suggest-numbers.mjs: Did you mean keeps a number as typed and corrects the words around it (search-suggest.js; ours).
import { suggestFor, SEARCH_SUGGEST_SCRIPT } from '../../../app/src/search-suggest.js';

export default ({ query }) => {
  for (const [q, counts, want] of [
    ['size 10 shoos', { size: 2, shoes: 3 }, 'size 10 shoes'],
    ['Size 10 Shoos', { size: 2, shoes: 3 }, 'size 10 shoes'],
    ['10 shoes', { shoes: 1 }, null],
    ['zzzz', { shoes: 1 }, null],
    ['10 zzzz', { shoes: 1 }, null],
    ['shoos', { shoes: 1 }, 'shoes'],
  ]) {
    const got = suggestFor(q, counts);
    query(got === want, `suggestFor(${JSON.stringify(q)}, ${JSON.stringify(counts)}) is ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  query(SEARCH_SUGGEST_SCRIPT.includes('function suggestFor('), 'SEARCH_SUGGEST_SCRIPT holds suggestFor');
  let parses = false;
  try { new Function(SEARCH_SUGGEST_SCRIPT); parses = true; } catch {}
  query(parses, 'SEARCH_SUGGEST_SCRIPT parses');
};
