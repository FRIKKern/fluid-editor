// scripts/cases/search/export-search-index.mjs: Export Site's search index (export-search-index.js; ours, not read). A Search
// Field in the downloaded site also lists the other pages holding the words, read from search-index.js.
import { siteSearchIndex, pageWords, INDEX_SEARCH_SCRIPT, FIND_MARK_SCRIPT, INDEX_FILE } from '../../../app/src/export-search-index.js';
import { siteFiles, pageNames } from '../../../app/src/export-site.js';
import { folderFiles } from '../../../app/src/export-folders.js';
import { hitsIn } from '../../../app/src/search-stem.js';
import { demoModel } from '../../../app/src/demo.js';

export default ({ query }) => {
  const header = demoModel().header;
  const at = (a) => ({ desktop: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' } });
  const page = (title, blocks, more = {}) => ({ version: 1, header, title, ...more, sections: [{ id: `s-${title}`, theme: 'theme-light', rows: { desktop: 20, mobile: 20 }, blocks }] });
  const text = (id, html) => ({ id, type: 'text', html, layout: at([1, 2, 12, 10]) });
  const home = page('Home', [{ id: 'sf1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Search Field', layout: at([1, 2, 9, 10]) }, text('h1', '<p>Welcome in.</p>')]);
  const about = page('About', [text('a1', '<p>Our opening hours are short.</p><p>See the opening hours below.</p>')]);
  const secret = page('Secret', [text('x1', '<p>Secret opening hours.</p>')], { hideFromSearch: true });
  const models = [home, about, secret], names = pageNames(models);

  const index = siteSearchIndex(models, names);
  const aboutWords = index.pages['about.html']?.words || [];
  const hits = aboutWords.reduce((n, t) => n + hitsIn(t, 'opening hours', 'en').length, 0);
  query(JSON.stringify(names) === '["home.html","about.html","secret.html"]', `export-search-index: pageNames of Home, About, Secret, got ${JSON.stringify(names)}`);
  query(index.pages['about.html']?.label === 'About' && hits === 2, `siteSearchIndex: about.html, labelled About, holds 'opening hours' twice, got ${JSON.stringify(index.pages['about.html'])} (${hits})`);
  query(!('secret.html' in index.pages) && 'home.html' in index.pages, `siteSearchIndex: a page hidden from search is left out, got ${JSON.stringify(Object.keys(index.pages))}`);
  query(!siteSearchIndex([{ ...about, file: '404.html' }], ['404.html']).pages['404.html'], 'siteSearchIndex: Page Not Found (404.html) is left out');

  const words = pageWords('<p>Tea &amp; cake</p><div hidden><p>gone</p></div><div class="search-block color-dark"><input><div class="search-status">x</div></div><script>if (a < b) {}</script><style>p{}</style><select><option>opt</option></select><p>after</p>');
  query(JSON.stringify(words) === '["Tea & cake","after"]', `pageWords: readable text only, entities decoded, got ${JSON.stringify(words)}`);

  const files = siteFiles(models, 'body{}'), file = (n) => files.find((f) => f.name === n)?.text || '';
  const loads = (n) => file(n).includes(`<script src="${INDEX_FILE}"></script>`);
  query(files.some((f) => f.name === INDEX_FILE) && /^window\.__searchIndex = \{"pages":/.test(file(INDEX_FILE)), `siteFiles: holds ${INDEX_FILE}, got ${JSON.stringify(files.map((f) => f.name))}`);
  query(loads('index.html') && !loads('about.html'), "siteFiles: Home's html (a Search Field) loads search-index.js, About's (none) does not");
  query(file('index.html').includes('<a href="about.html" data-page="about.html">About</a>') && !file('index.html').includes('data-page="secret.html"') && !file('index.html').includes('data-page="index.html"'),
    "siteFiles: Home's template links About, not itself or the hidden page");
  query(['index.html', 'about.html', 'secret.html'].every((n) => file(n).includes(FIND_MARK_SCRIPT)), 'siteFiles: every page marks ?find= words');
  query(!siteFiles([about, secret], 'body{}').some((f) => f.name === INDEX_FILE), 'siteFiles: a site with no Search Field writes no index');

  const folders = folderFiles(files), homeFolder = folders.find((f) => f.name === 'index.html')?.text || '';
  query(homeFolder.includes('<a href="about/index.html" data-page="about.html">') && homeFolder.includes(`src="${INDEX_FILE}"`), 'folderFiles: the index links go relative, as the page links do');

  let parsed = '';
  try { new Function(INDEX_SEARCH_SCRIPT); new Function(file(INDEX_FILE)); new Function(FIND_MARK_SCRIPT); parsed = 'ok'; } catch (e) { parsed = String(e); }
  query(parsed === 'ok', `INDEX_SEARCH_SCRIPT, search-index.js and FIND_MARK_SCRIPT parse, got ${parsed}`);
};
