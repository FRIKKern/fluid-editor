// scripts/cases/search/suggest-numbers.mjs: search's Did you mean (search-suggest.js suggestFor) keeps a number or other
// non-letter word as typed and corrects only the letter words, so 'size 10 shoos' offers 'size 10 shoes'.
import { suggestFor, SEARCH_SUGGEST_SCRIPT } from '../../../app/src/search-suggest.js';

export default ({ query }) => {
  const one = (q, counts, want) => {
    const got = suggestFor(q, counts);
    query(got === want, `suggestFor(${JSON.stringify(q)}, ${JSON.stringify(counts)}) is ${JSON.stringify(want)} (got ${JSON.stringify(got)})`);
  };
  one('size 10 shoos', { size: 2, shoes: 3 }, 'size 10 shoes');
  one('10 shoes', { shoes: 1 }, null);
  one('zzzz', { shoes: 1 }, null);
  one('shoos 4.5', { shoes: 1 }, 'shoes 4.5');
  one('Shoos', { shoes: 1 }, 'shoes');
  one('size 10 zzzz', { size: 2, shoes: 3 }, null);
  query(SEARCH_SUGGEST_SCRIPT.includes(`${suggestFor}`), 'SEARCH_SUGGEST_SCRIPT holds the suggestFor helper');
};
