// scripts/cases/search/page-description-order.mjs: the automatic page description (render.js pageDescription) is the
// first paragraph the published page shows. A hidden section's words never reach it, nor llms.txt or the feed; blocks
// read desktop row then column, not stored order; the 160-letter cut never halves an emoji.
import { pageDescription } from '../../../app/src/render.js';
import { llmsTxt } from '../../../app/src/export-llms.js';
import { feedEntries } from '../../../app/src/site-feed.js';

const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const text = (id, words, row = 1) => ({ type: 'text', id, html: `<p>${words}</p>`, layout: { desktop: { area: [row, 1, row + 1, 13] }, mobile: { area: [row, 1, row + 1, 9] } } });

export default ({ query }) => {
  const page = { title: 'Home', sections: [{ id: 's0', hidden: true, blocks: [text('t0', 'Draft secret')] }, { id: 's1', blocks: [text('t1', 'Welcome')] }] };
  query(pageDescription(page) === 'Welcome', `a hidden section before a shown one gives the shown words (${pageDescription(page)})`);
  const llms = llmsTxt([page], ['index.html']);
  query(!llms.includes('Draft secret') && llms.includes('Welcome'), `llms.txt holds no hidden section's words (${JSON.stringify(llms)})`);
  const feed = feedEntries([{ name: 'index.html', text: '<html><head></head><body></body></html>' }], [page], 'https://example.com');
  query(feed.length === 1 && feed[0].summary === 'Welcome', `the feed entry's summary is the shown words (${JSON.stringify(feed[0]?.summary)})`);

  const rows = { title: 'Rows', sections: [{ id: 's1', blocks: [text('low', 'Lower down', 8), text('top', 'At the top', 1)] }] };
  query(pageDescription(rows) === 'At the top', `a block at row 1 stored after one at row 8 gives the row-1 words (${pageDescription(rows)})`);

  const emoji = pageDescription({ sections: [{ id: 's1', blocks: [text('e', '😀'.repeat(100))] }] });
  query(emoji === '😀'.repeat(100), `100 emoji are under 160 letters and stay whole (${[...emoji].length} letters)`);
  const many = pageDescription({ sections: [{ id: 's1', blocks: [text('e', 'a' + '😀'.repeat(200))] }] });
  query(!lone.test(many) && [...many].length === 159, `a 201-letter emoji description is cut on whole letters (${[...many].length} letters)`);
  const words = pageDescription({ sections: [{ id: 's1', blocks: [text('w', 'word '.repeat(60))] }] });
  query(words.length < 160 && words.endsWith('word'), `plain words are still cut at a word (${words.length})`);
};
