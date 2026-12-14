// Add Block has one live region before typing. Only a search without tiles (even near ones)
// puts the visible No Results paragraph in it, so there is just one copy to read.
import { addBlockMenuHtml } from '../../../app/src/menus.js';

export default ({ query }) => {
  const types = [['Text'], ['Image']];
  for (const [term, empty] of [['', false], ['zzzzzz', true], ['image', false], ['imgae', false], ['   ', false]]) {
    const html = addBlockMenuHtml(types, term);
    const label = `Add Block search ${JSON.stringify(term)}`;
    const status = html.match(/<div ([^>]*role="status"[^>]*)>(.*?)<\/div>/);
    query((html.match(/role="status"/g) || []).length === 1 && status?.[1].includes('aria-live="polite"')
      && status[1].includes('aria-atomic="true"'), `${label}: one polite, atomic status`);
    query(status?.[2] === (empty ? '<p class="am-none">No Results</p>' : '')
      && (html.match(/No Results/g) || []).length === Number(empty), `${label}: only the empty result is announced, once`);
    query(html.includes('data-add="Image"') === !empty && html.includes('am-near') === (term === 'imgae'),
      `${label}: Image tile and typo fallback`);
  }
};
