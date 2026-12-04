// scripts/cases/search/cut-whole-letters.mjs: the Undo step names (step-words.js cut) and the search preview's title
// line (page-seo-title.js searchTitleLine) cut on whole characters, so a Text made of emoji never shows half of one.
import { cut } from '../../../app/src/step-words.js';
import { searchTitleLine } from '../../../app/src/page-seo-title.js';

const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

export default ({ query }) => {
  const e = '😀';
  const undo = cut('a' + e.repeat(20));
  query(!lone.test(undo), `cut('a' + 20 emoji) holds no broken character (${JSON.stringify(undo)})`);
  query(undo.endsWith('…'), `cut('a' + 20 emoji) ends with … (${JSON.stringify(undo)})`);
  for (const lead of ['x', 'xx']) {
    const line = searchTitleLine(lead + e.repeat(40));
    query(!lone.test(line) && line.endsWith('…'), `searchTitleLine('${lead}' + 40 emoji) holds no broken character and ends with … (${JSON.stringify(line)})`);
  }
  query(cut('Welcome to Fluid Engine, the editor') === 'Welcome to Fluid…', `cut of plain words is unchanged (${cut('Welcome to Fluid Engine, the editor')})`);
  query(cut('Short') === 'Short', 'a short text is not cut');
  const long = 'A'.repeat(70);
  query(searchTitleLine(long) === `${'A'.repeat(59)}…`, 'a plain 70-letter title is cut to 59 letters and …');
  query(searchTitleLine('About — Bakery') === 'About — Bakery', 'a short title is not cut');
};
