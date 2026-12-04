// scripts/cases/search/page-description-order.mjs: the automatic page description (render.js pageDescription) reads
// only what the page shows: a hidden section's words never reach it, nor llms.txt or the feed; blocks are read desktop
// row first, then column; and its 160-letter cut never halves an emoji.
import { pageDescription } from '../../../app/src/render.js';
import { llmsTxt } from '../../../app/src/export-llms.js';
import { feedEntries } from '../../../app/src/site-feed.js';

const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const text = (id, words, row = 1, col = 1) => ({ id, type: 'text', html: `<p>${words}</p>`, layout: { desktop: { area: [row, col, row + 1, col + 4] }, mobile: { area: [row, 1, row + 1, 9] } } });

export default ({ query }) => {
  const draft = { title: 'Home', sections: [
    { id: 's1', hidden: true, blocks: [text('b1', 'Draft secret')] },
    { id: 's2', blocks: [text('b2', 'Welcome')] },
  ] };
  query(pageDescription(draft) === 'Welcome', `a hidden first section is skipped (${JSON.stringify(pageDescription(draft))})`);

  const rows = { title: 'About', sections: [{ id: 's1', blocks: [text('b1', 'Lower down', 8), text('b2', 'At the top', 1)] }] };
  query(pageDescription(rows) === 'At the top', `the block at row 1 comes before one stored first at row 8 (${JSON.stringify(pageDescription(rows))})`);
  const cols = { title: 'About', sections: [{ id: 's1', blocks: [text('b1', 'Right', 2, 7), text('b2', 'Left', 2, 1)] }] };
  query(pageDescription(cols) === 'Left', `on one row the left column comes first (${JSON.stringify(pageDescription(cols))})`);

  const txt = llmsTxt([draft, { ...draft, title: 'Two' }], ['index.html', 'two.html']);
  query(!txt.includes('Draft secret') && txt.includes('Welcome'), `llms.txt holds no hidden section's words (${JSON.stringify(txt)})`);
  const files = [{ name: 'index.html', text: '<head></head>' }];
  const feed = feedEntries(files, [draft], 'https://a.test');
  query(feed.length === 1 && feed[0].summary === 'Welcome', `the feed's summary holds no hidden section's words (${JSON.stringify(feed)})`);

  const e = '😀';
  for (const lead of ['', 'x']) {
    const d = pageDescription({ title: 'E', sections: [{ id: 's1', blocks: [text('b1', lead + e.repeat(100))] }] });
    query(!lone.test(d) && Array.from(d).length <= 160, `a ${lead ? 'lead letter and ' : ''}100-emoji description holds no broken character (${JSON.stringify(d)})`);
  }
  const words = Array(40).fill('bread').join(' ');
  const plain = pageDescription({ title: 'P', sections: [{ id: 's1', blocks: [text('b1', words)] }] });
  query(plain.length < 160 && plain.endsWith('bread') && words.startsWith(plain), `plain words are still cut at a word under 160 letters (${plain.length})`);
};
