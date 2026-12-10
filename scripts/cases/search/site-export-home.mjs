import { fileOf, linkFiles } from '../../../app/src/export-preview.js';
import { siteBundle } from '../../../app/src/export-site.js';
import { withMarkdownCopies } from '../../../app/src/export-llms.js';
import { withSitemap } from '../../../app/src/export-sitemap.js';
import { missingModel } from '../../../app/src/page-missing.js';

export default ({ query }) => {
  const header = { title: 'Garden & Gate', nav: [
    { label: 'Home', href: '/' },
    { label: 'Hours', href: '/about?x=1&y=2#hours' },
  ] };
  const models = [
    { title: 'Demo', description: 'Sample page description' },
    { title: 'About', file: 'hours/café & tea.html', header },
    { title: 'Renamed Home', description: 'Home page description', header },
    { title: 'Index', file: 'index.html', header },
    missingModel('', { files: ({ name }) => `/${name ?? 'demo'}` }),
  ].map((model) => ({ sections: [], ...model }));
  const slugs = ['demo', 'about', 'home', 'index'];
  const base = 'https://example.com/garden';
  for (const folders of [false, true]) {
    const { files } = siteBundle(models, 'body{}', slugs, { folders });
    const layout = folders ? 'Folders' : 'Flat';
    const about = folders ? 'hours/café & tea/index.html' : 'hours/café & tea.html';
    const aboutHref = folders ? 'hours/caf%C3%A9%20%26%20tea/index.html' : 'hours/caf%C3%A9%20%26%20tea.html';
    const lookup = (name) => files.find((f) => f.name === name)?.text || '';
    const home = lookup('index.html');
    const homeHref = folders ? '../../index.html' : '../index.html';
    query(home.includes('<title>Renamed Home — Garden &amp; Gate</title>'), `${layout} puts the page with the home route in index.html`);
    query(lookup(folders ? 'index-2/index.html' : 'index-2.html').includes('<title>Index —'), `${layout} reserves the home entry without losing a page named Index`);
    query(home.includes(`href="${aboutHref}?x=1&amp;y=2#hours"`), `${layout} resolves renamed routes and escapes the linked filename and query`);
    query(lookup(about).includes(`href="${homeHref}"`) && lookup(about).includes(`href="${folders ? '../../' : '../'}site.css"`),
      `${layout} links back to the home page and shared CSS from a nested page`);
    const missing = lookup('404.html');
    query(missing.includes(`href="${aboutHref}">About</a>`) && missing.includes('href="index.html">Home</a>'),
      `${layout} 404 suggestions and its page list open the exported route even after a filename changes`);
    const site = withSitemap(withMarkdownCopies(files, models, base), base);
    const llms = site.find(({ name }) => name === 'llms.txt')?.text;
    query(llms?.startsWith('# Garden \\& Gate\n\n> Home page description\n') && llms.includes('[Renamed Home](https://example.com/garden/index.md)'),
      `${layout} llms.txt uses the homepage description and links to the homepage sidecar`);
    const sitemap = site.find(({ name }) => name === 'sitemap.xml')?.text;
    query(sitemap?.includes(`<loc>${base}/</loc>`) && sitemap.includes(`<loc>${base}/${aboutHref.replace(/\/index\.html$/, '/')}</loc>`) && !sitemap.includes('/home.html</loc>'),
      `${layout} sitemap lists the home at the site root and keeps the configured site origin and path`);
  }
  const { files } = siteBundle(models, 'body{}', slugs);
  const aboutFile = 'hours/café & tea.html';
  const names = files.map(({ name }) => name);
  query(fileOf('hours/caf%C3%A9%20%26%20tea.html#hours', names, 'index.html')?.name === aboutFile
    && fileOf('../index.html', names, aboutFile)?.name === 'index.html', 'Preview Export follows flat links to and from nested files');
  const preview = linkFiles(files, (name) => name === 'site.css' ? 'data:text/css,body{}' : null);
  query(preview.find(({ name }) => name === aboutFile)?.text.includes('href="data:text/css,body{}"'), 'Preview Export embeds shared CSS for a nested flat file');
};
