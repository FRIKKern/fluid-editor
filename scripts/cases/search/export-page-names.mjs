// scripts/cases/search/export-page-names.mjs: Export Site's page file names (pageNames in export-site.js; ours, not read).
// Page Not Found keeps 404.html even when a page titled 404 comes before it; that page takes 404-2.html.
import { pageNames } from '../../../app/src/export-site.js';

export default ({ query }) => {
  const names = (models) => JSON.stringify(pageNames(models));
  const clash = names([{ title: 'Home' }, { title: '404' }, { title: 'Page Not Found', file: '404.html' }]);
  query(clash === '["home.html","404-2.html","404.html"]', `pageNames: Home, a page titled 404, Page Not Found (404.html), got ${clash}`);
  const plain = names([{ title: 'Home' }, { title: 'About' }, { title: 'About' }, { title: 'Page Not Found', file: '404.html' }]);
  query(plain === '["home.html","about.html","about-2.html","404.html"]', `pageNames: a set with no clash on 404.html keeps its names, got ${plain}`);
  const explicit = names([{ title: 'Home' }, { title: 'Authored 404', file: '404.HTML' }, { title: 'Page Not Found', file: '404.html' }]);
  query(explicit === '["home.html","404-2.html","404.html"]', 'pageNames: the appended Page Not Found keeps 404.html over an authored case variant');
};
