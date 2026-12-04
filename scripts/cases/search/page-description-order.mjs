// scripts/cases/search/page-description-order.mjs: the automatic page description (render.js pageDescription) reads
// only the sections the page shows, its blocks by desktop row then column, and cuts on whole code points. Page Links,
// llms.txt and feed.xml call it on the raw model, so a hidden draft's words never reach them.
import { pageDescription } from '../../../app/src/render.js';
import { llmsTxt } from '../../../app/src/export-llms.js';
import { feedEntries } from '../../../app/src/site-feed.js';

export default ({ query }) => {
  const header = { title: 'Bakery', nav: [], actions: [] };
  const at = (a) => ({ desktop: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const text = (id, html, area = [1, 2, 3, 10]) => ({ id, type: 'text', html, layout: at(area) });
  const section = (id, blocks, more = {}) => ({ id, theme: 'theme-light', rows: { desktop: 20, mobile: 20 }, blocks, ...more });

  const drafted = { version: 1, title: 'Home', header, sections: [section('s1', [text('d1', '<p>Draft secret</p>')], { hidden: true }), section('s2', [text('w1', '<p>Welcome</p>')])] };
  query(pageDescription(drafted) === 'Welcome', `a hidden section 'Draft secret' before a shown 'Welcome' gives 'Welcome' (got '${pageDescription(drafted)}')`);

  const placed = { version: 1, title: 'About', header, sections: [section('s3', [text('low', '<p>Lower words</p>', [8, 2, 10, 10]), text('top', '<p>Top words</p>', [1, 2, 3, 10])])] };
  query(pageDescription(placed) === 'Top words', `a block at row 8 stored before one at row 1 gives the row-1 words (got '${pageDescription(placed)}')`);

  const models = [drafted, placed], names = ['index.html', 'about.html'];
  const llms = llmsTxt(models, names);
  query(!llms.includes('Draft secret') && llms.includes('Welcome'), 'llms.txt holds no "Draft secret" and quotes "Welcome"');
  const entries = feedEntries(names.map((name) => ({ name, text: '<html><head></head><body></body></html>' })), models, 'https://example.com');
  query(entries.length === 2 && !JSON.stringify(entries).includes('Draft secret'), 'the feed entries hold no "Draft secret"');

  const emoji = { version: 1, title: 'Emoji', header, sections: [section('s4', [text('e1', `<p>${'😀'.repeat(100)} ${'🎉'.repeat(100)}</p>`)])] };
  const d = pageDescription(emoji);
  query(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(d) && d.length > 0, 'a long emoji description has no lone surrogate');
  const solid = { version: 1, title: 'Emoji', header, sections: [section('s5', [text('e2', `<p>${'😀'.repeat(200)}</p>`)])] };
  const ds = pageDescription(solid);
  query(Array.from(ds).length === 159 && !/[\uD800-\uDBFF]$/.test(ds), 'a 200-emoji word is cut at 159 whole emoji, no lone surrogate');
};
