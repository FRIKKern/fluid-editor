// scripts/cases/search/page-description-order.mjs: the automatic page description (render.js pageDescription) skips
// hidden sections and reads blocks as the page shows them, desktop row then column, so llms.txt, feed.xml and Page
// Links never carry a hidden draft's words. Its 160-letter cut is on whole characters, never half an emoji.
import { pageDescription } from '../../../app/src/render.js';
import { llmsTxt } from '../../../app/src/export-llms.js';
import { feedEntries } from '../../../app/src/site-feed.js';

const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const text = (words, row = 1, col = 1) => ({ type: 'text', html: `<p>${words}</p>`, layout: { desktop: { area: [row, col, 4, 8] } } });

export default ({ query }) => {
  const draft = { title: 'Home', sections: [{ hidden: true, blocks: [text('Draft secret')] }, { blocks: [text('Welcome')] }] };
  query(pageDescription(draft) === 'Welcome', `a hidden 'Draft secret' section before 'Welcome' gives 'Welcome' (${pageDescription(draft)})`);
  const rows = { title: 'Home', sections: [{ blocks: [text('Lower down', 8), text('At the top', 1)] }] };
  query(pageDescription(rows) === 'At the top', `a block at row 8 stored before one at row 1 gives the row-1 words (${pageDescription(rows)})`);
  const cols = { title: 'Home', sections: [{ blocks: [text('Right', 1, 13), text('Left', 1, 1)] }] };
  query(pageDescription(cols) === 'Left', `on one row the left block comes first (${pageDescription(cols)})`);
  const llms = llmsTxt([draft], ['index.html']);
  query(!llms.includes('Draft secret') && llms.includes('Welcome'), 'llmsTxt holds no hidden section words');
  const feed = feedEntries([{ name: 'index.html', text: '<head></head>' }], [draft], 'https://a.test');
  query(feed.length === 1 && feed[0].summary === 'Welcome', `feedEntries holds no hidden section words (${JSON.stringify(feed.map((e) => e.summary))})`);
  const emoji = pageDescription({ description: '😀'.repeat(100) });
  query(!lone.test(emoji) && Array.from(emoji).length <= 160, `a 100-emoji description has no lone surrogate (${emoji.length} code units)`);
  const long = pageDescription({ description: 'a' + '😀'.repeat(200) });
  query(!lone.test(long) && Array.from(long).length === 159, `a 201-letter emoji description is cut to 159 whole letters (${Array.from(long).length})`);
  const words = pageDescription({ description: 'word '.repeat(50) });
  query(words.length < 160 && words.endsWith('word'), `a plain long description is still cut at a word (${words.length})`);
};
