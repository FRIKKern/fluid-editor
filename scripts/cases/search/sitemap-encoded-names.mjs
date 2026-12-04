// scripts/cases/search/sitemap-encoded-names.mjs: Export Site's page addresses (pageAddress in export-sitemap.js; ours, not
// read). A page file named with accented or non-Latin letters gets a percent-encoded address in sitemap.xml, the canonical
// link and the feed, so they hold ASCII only; plain names are unchanged, and a picture beside such a page resolves under it.
import { pageAddress, sitemapXml } from '../../../app/src/export-sitemap.js';
import { pageImages } from '../../../app/src/sitemap-images.js';

export default ({ query }) => {
  const xml = sitemapXml('https://ex.com', [{ name: 'café.html', text: '<p>menu</p>' }]);
  query(xml.includes('<loc>https://ex.com/caf%C3%A9.html</loc>'), `sitemapXml: café.html is listed as caf%C3%A9.html, got ${xml}`);
  query(/^[\x00-\x7f]*$/.test(xml), `sitemapXml: a page named café.html leaves the sitemap ASCII, got ${xml}`);
  const folder = pageAddress('https://ex.com', 'über/index.html');
  query(folder === 'https://ex.com/%C3%BCber/', `pageAddress: über/index.html is https://ex.com/%C3%BCber/, got ${folder}`);
  const east = pageAddress('https://ex.com', '東京.html');
  query(east === 'https://ex.com/%E6%9D%B1%E4%BA%AC.html', `pageAddress: 東京.html is percent-encoded, got ${east}`);
  for (const [name, want] of [['index.html', 'https://ex.com/'], ['about.html', 'https://ex.com/about.html'], ['team/index.html', 'https://ex.com/team/'], ['404-2.html', 'https://ex.com/404-2.html']]) {
    query(pageAddress('https://ex.com', name) === want, `pageAddress: ASCII ${name} is unchanged as ${want}, got ${pageAddress('https://ex.com', name)}`);
  }
  const pics = pageImages('https://ex.com', 'über/index.html', '<img src="a.jpg" alt="A">');
  query(pics[0] === 'https://ex.com/%C3%BCber/a.jpg', `pageImages: a picture on über/index.html resolves under %C3%BCber/, got ${JSON.stringify(pics)}`);
};
