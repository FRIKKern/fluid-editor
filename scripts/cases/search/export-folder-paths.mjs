import { folderFiles, folderNames } from '../../../app/src/export-folders.js';
import { siteFiles, zipFiles } from '../../../app/src/export-site.js';
import { withMarkdownCopies } from '../../../app/src/export-llms.js';
import { withSitemap } from '../../../app/src/export-sitemap.js';
import { withFeed } from '../../../app/src/site-feed.js';

export default ({ query }) => {
  const name = 'café & "tea" #1%.html';
  const path = 'caf%C3%A9%20%26%20%22tea%22%20%231%25';
  const script = '<script>const markup = `<a href="/about">About</a>`;</script>';
  const comment = '<!-- <a href="/about">About</a> -->';
  const text = `${script}${comment}<a title='a href="/about"' href='/${path}.html?x=1&amp;y=2#menu'>Tea</a><a href=/about>About</a>`;
  const files = folderFiles([{ name: 'site.css' }, { name: 'home.html', text }, { name, text: '<a href="/">Home</a><link href="site.css">' }, { name: 'about.html' }]);
  const home = files[1].text, tea = files[2].text;
  query(home.includes(script) && home.includes(comment) && home.includes('title=\'a href="/about"\''), 'Folder export leaves scripts, comments and unrelated attributes intact');
  query(files[2].name === name.replace('.html', '/index.html') && home.includes(`href="${path}/index.html?x=1&amp;y=2#menu"`), 'Folder export resolves and encodes a special filename while keeping query and fragment');
  query(home.includes('href="about/index.html"') && tea.includes('href="../index.html"') && tea.includes('href="../site.css"'), 'Folder export handles unquoted links and finds home with an asset first');
  query(folderNames([]).length === 0 && folderNames(['404.html'])[0] === '404.html', 'Folder export accepts an empty list and keeps a lone 404 at the root');
  for (const input of [[null], [''], ['/about.html'], ['../about.html'], ['x/../about.html'], ['x\\about.html'], ['.html', '...html'],
    ['home.html', 'about.html', 'about.html'], ['home.html', 'about.html', 'about']]) {
    let rejected = false;
    try { folderNames(input); } catch { rejected = true; }
    query(rejected, `Folder export rejects invalid or conflicting names ${JSON.stringify(input)}`);
  }

  const unsafe = ['../tea.html', '%2e%2E/tea.html', 'x/.%252e/tea.html', '%2froot.html',
    'x%255Cy.html', 'x%25%32%66y.html', 'x/%2e%20/tea.html'];
  const assets = ['llms.txt', 'SITEMAP.XML', 'robots.txt', 'SEARCH-INDEX.JS', 'site.css', 'site.js', 'feed.xml', '_redirects',
    'llms.txt.html', 'site.css/tea.html', 'tea-room.md', 'Tea-Room/index.md'];
  const models = [
    { title: 'Home' }, { title: 'Tea Room' }, { title: 'Tea', file: 'Tea-Room.HTML' },
    ...unsafe.map((file, i) => ({ title: `Safe page ${i}`, file })),
    ...assets.map((file, i) => ({ title: `Asset page ${i}`, file })),
    { title: 'Safe slug', file: 'x/%2e.html' },
    { title: 'Literal percent', file: '100%-tea%20room.html' },
  ].map((model) => ({ ...model, sections: [] }));
  const flat = siteFiles(models, '');
  for (const folders of [false, true]) {
    const mode = folders ? 'Folders' : 'Flat';
    const page = (stem) => folders ? `${stem}/index.html` : `${stem}.html`;
    const names = [];
    try {
      const entries = folders ? folderFiles(flat) : flat;
      const base = 'https://example.com';
      const sidecars = withMarkdownCopies(entries, models, base);
      const archive = zipFiles(withFeed(withSitemap(sidecars, base), models, base, 'Tea'));
      const headers = new DataView(archive.buffer);
      const end = archive.length - 22, count = headers.getUint16(end + 10, true);
      let offset = headers.getUint32(end + 16, true);
      const decoder = new TextDecoder();
      for (let i = 0; i < count; i++) {
        const length = headers.getUint16(offset + 28, true);
        const start = offset + 46;
        names.push(decoder.decode(archive.subarray(start, start + length)));
        offset = start + length;
      }
    } catch {}
    query(unsafe.every((_, i) => names.includes(page(`safe-page-${i}`))) && names.includes(page('safe-slug')) && names.includes(page('100%-tea%20room')),
      `${mode} ZIP uses titles for encoded traversal and keeps safe percent signs`);
    query(names.includes(page('tea-room-2')) && names.includes(page('Tea-Room')) && new Set(names.map((name) => name.toLowerCase())).size === names.length,
      `${mode} ZIP numbers case-insensitive page collisions before writing links and files`);
    query(assets.every((_, i) => names.includes(page(`asset-page-${i}`))) && ['llms.txt', 'sitemap.xml', 'robots.txt', 'site.css', 'site.js', 'feed.xml'].every((name) => names.includes(name)),
      `${mode} ZIP reserves system filenames and keeps every affected page`);
  }
  for (const name of [...unsafe, 'tea/../index.html', '/tea.html', 'tea\\index.html', 'C:tea.html', 'tea/.. /index.html', 'tea\u0000.html']) {
    let rejected = false;
    try { zipFiles([{ name, text: '' }]); } catch (error) { rejected = error instanceof TypeError; }
    query(rejected, `ZIP rejects an invalid final entry name ${JSON.stringify(name)}`);
  }
  for (const names of [['llms.txt', 'llms.txt'], ['Tea.html', 'tea.html'], ['Tea', 'tea/index.html']]) {
    let rejected = false;
    try { zipFiles(names.map((name) => ({ name, text: '' }))); } catch { rejected = true; }
    query(rejected, `ZIP rejects conflicting final entry names ${names.join(', ')}`);
  }
};
