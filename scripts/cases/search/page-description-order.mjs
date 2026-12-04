// scripts/cases/search/page-description-order.mjs: the automatic page description (render.js pageDescription) is the
// first paragraph the page shows. Page Links, llms.txt, the feed and Markdown front matter call it on the raw model, so a
// hidden section's words, or a block stored first but placed lower, must not become it; its cut keeps whole characters.
import { pageDescription } from '../../../app/src/render.js';
import { llmsTxt } from '../../../app/src/export-llms.js';
import { feedEntries } from '../../../app/src/site-feed.js';

const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const text = (id, words, row = 1, col = 1) => ({ id, type: 'text', html: `<p>${words}</p>`, layout: { desktop: { area: [row, col, row + 1, col + 4] } } });
const page = (sections) => ({ title: 'Home', sections });

export default ({ query }) => {
  const hidden = page([
    { id: 's1', hidden: true, blocks: [text('b1', 'Draft secret')] },
    { id: 's2', blocks: [text('b2', 'Welcome')] },
  ]);
  query(pageDescription(hidden) === 'Welcome', `a hidden first section is skipped (${JSON.stringify(pageDescription(hidden))})`);

  const placed = page([{ id: 's1', blocks: [text('low', 'Lower words', 8), text('top', 'Top words', 1)] }]);
  query(pageDescription(placed) === 'Top words', `the block at row 1 is read before one at row 8 stored first (${JSON.stringify(pageDescription(placed))})`);
  const sideBySide = page([{ id: 's1', blocks: [text('right', 'Right words', 1, 7), text('left', 'Left words', 1, 1)] }]);
  query(pageDescription(sideBySide) === 'Left words', `on one row the left column comes first (${JSON.stringify(pageDescription(sideBySide))})`);

  const llms = llmsTxt([hidden], ['index.html']);
  query(!llms.includes('Draft secret') && llms.includes('Welcome'), `llms.txt holds no hidden section's words (${JSON.stringify(llms)})`);
  const feed = feedEntries([{ name: 'index.html', text: '<html><head></head></html>' }], [hidden], 'https://example.com');
  query(feed.length === 1 && feed[0].summary === 'Welcome', `the feed's summary holds no hidden section's words (${JSON.stringify(feed[0]?.summary)})`);

  const e = '😀';
  for (const words of [e.repeat(100), e.repeat(200), `Hi ${e.repeat(200)}`]) {
    const d = pageDescription(page([{ id: 's1', blocks: [text('b', words)] }]));
    query(!lone.test(d), `a description of emoji holds no broken character (${[...d].length} characters)`);
  }
  const hundred = pageDescription(page([{ id: 's1', blocks: [text('b', e.repeat(100))] }]));
  query(hundred === e.repeat(100), '100 emoji, under 160 characters, are not cut');
  const long = pageDescription(page([{ id: 's1', blocks: [text('b', 'word '.repeat(60))] }]));
  query([...long].length < 160 && long.endsWith('word'), `plain words are still cut at a word under 160 (${long.length})`);
  query(pageDescription({ description: ' Own  words ', sections: hidden.sections }) === 'Own words', "the page's own description still wins");
};
