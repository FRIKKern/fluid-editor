import { tocLevels, tocTree } from '../../../app/src/md-contents.js';
import { markdownHtml } from '../../../app/src/markdown.js';
import { MD_TABLE_SORT_SCRIPT } from '../../../app/src/md-table-sort.js';

// [[contents]] in a Markdown block (md-contents.js): its levels, its nesting, the nav only on a line of its own, and the
// page script that draws it.
export default ({ errors }) => {
  if (JSON.stringify(tocLevels('2-3')) !== '[2,3]' || JSON.stringify(tocLevels('')) !== '[2,3,4]') errors.push(`tocLevels: want [2,3] and [2,3,4], got ${JSON.stringify([tocLevels('2-3'), tocLevels('')])}`);
  const t = tocTree([{ level: 2, text: 'A' }, { level: 3, text: 'B' }, { level: 2, text: 'C' }]);
  if (t.length !== 2 || t[0].text !== 'A' || t[0].kids.length !== 1 || t[0].kids[0].text !== 'B' || t[1].text !== 'C' || t[1].kids.length) errors.push(`tocTree: want A (with B) and C, got ${JSON.stringify(t)}`);
  if (!markdownHtml('[[contents]]').includes('<nav class="fe-toc"')) errors.push(`markdownHtml('[[contents]]'): want a fe-toc nav, got ${markdownHtml('[[contents]]')}`);
  if (!markdownHtml('[[contents 2-3]]').includes('data-levels="2-3"')) errors.push(`markdownHtml('[[contents 2-3]]'): want data-levels="2-3", got ${markdownHtml('[[contents 2-3]]')}`);
  if (markdownHtml('see [[contents]] here').includes('fe-toc')) errors.push('markdownHtml: [[contents]] inside a line must stay text');
  try { new Function(MD_TABLE_SORT_SCRIPT); } catch (e) { errors.push(`MD_TABLE_SORT_SCRIPT does not parse: ${e.message}`); }
  if (!MD_TABLE_SORT_SCRIPT.includes('bindToc')) errors.push('MD_TABLE_SORT_SCRIPT: want bindToc in its text');
};
