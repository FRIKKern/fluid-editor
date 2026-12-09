import { quotesFor, QUOTE_SETS } from '../../../app/src/smart-quotes.js';
import { smartEdit, smartType, smartUndo } from '../../../app/src/text-smartpunct.js';

export default ({ query }) => {
  query(quotesFor('constructor') === QUOTE_SETS.en, 'Unknown language constructor falls back to English');
  query(quotesFor('de-Latn-CH-u-co-phonebk') === QUOTE_SETS['de-ch'], 'Swiss German keeps its quotes with a script and a locale extension');
  query(smartEdit('Cafe\u0301', "'", 'de')?.text === '’', 'A combining accent at the end of a word still takes an apostrophe');
  query(smartEdit('【', '"', 'ja')?.text === '「', 'A Japanese opening bracket takes an opening quote');

  const type = (data, typed, inlineCode) => {
    const node = {
      data, nodeType: 3, isConnected: true,
      parentElement: { closest: (selector) => inlineCode && selector.split(/,\s*/).includes('code') ? {} : null },
      replaceData(at, count, text) { this.data = this.data.slice(0, at) + text + this.data.slice(at + count); },
    };
    const sel = {
      rangeCount: 1, isCollapsed: true, focusNode: node, focusOffset: data.length,
      collapse(_node, at) { this.focusOffset = at; },
    };
    const doc = { createRange: () => ({ setStart() {}, setEnd() {}, toString: () => data.slice(0, -typed.length) }) };
    const edit = smartType(doc, { contains: () => true }, sel, typed);
    return { node, sel, edit };
  };
  for (const [data, typed] of [['--', '-'], ['"', '"'], ['...', '.']]) {
    const { node, edit } = type(data, typed, true);
    query(!edit && node.data === data, `Inline code keeps ${JSON.stringify(data)} as typed`);
  }
  const { node, sel, edit } = type('‘𝟡', '𝟡', false);
  query(node.data === '’𝟡' && sel.focusOffset === 3, 'A non-BMP digit changes the opening quote to an apostrophe without splitting the digit');
  query(smartUndo(sel, edit) && node.data === '‘𝟡' && sel.focusOffset === 3, 'Undo restores the typed digit and original quote');
};
