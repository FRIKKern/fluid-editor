// scripts/cases/search/suggest-numbers.mjs: search's 'Did you mean' (search-suggest.js suggestFor) keeps a number or other
// word that is not letters only as typed and puts right only the letter words, so 'size 10 shoos' offers 'size 10 shoes'.
import { suggestFor, SEARCH_SUGGEST_SCRIPT } from '../../../app/src/search-suggest.js';

export default ({ query }) => {
  const a = suggestFor('size 10 shoos', { size: 2, shoes: 3 });
  query(a === 'size 10 shoes', `suggestFor('size 10 shoos') is 'size 10 shoes' (${JSON.stringify(a)})`);
  const b = suggestFor('10 shoes', { shoes: 1 });
  query(b === null, `suggestFor('10 shoes') with nothing to put right is null (${JSON.stringify(b)})`);
  const c = suggestFor('zzzz', { shoes: 1 });
  query(c === null, `suggestFor('zzzz') with no word that close is null (${JSON.stringify(c)})`);
  query(SEARCH_SUGGEST_SCRIPT.includes('function suggestFor'), 'the published search script holds suggestFor');
  let parses = true;
  try { new Function(SEARCH_SUGGEST_SCRIPT); } catch { parses = false; }
  query(parses, 'the published search suggest script parses');
};
