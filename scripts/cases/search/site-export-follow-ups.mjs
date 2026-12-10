import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { exportAttributes, exportTags } from '../../../app/src/export-folders.js';
import { withMarkdownCopies } from '../../../app/src/export-llms.js';
import { isExportPath } from '../../../app/src/export-paths.js';
import { withSitemap } from '../../../app/src/export-sitemap.js';
import { siteBundle, zipFiles } from '../../../app/src/export-site.js';
import { missingModel } from '../../../app/src/page-missing.js';
import { parseUrlMappings } from '../../../app/src/url-mappings.js';

// Extract the ZIP's stored local entries with plain Node, as used by the rest of check-search.
function unzip(zip, directory) {
  const bytes = Buffer.from(zip), names = [];
  for (let at = 0; bytes.readUInt32LE(at) === 0x04034b50;) {
    const size = bytes.readUInt32LE(at + 18), nameLength = bytes.readUInt16LE(at + 26);
    const name = bytes.toString('utf8', at + 30, at + 30 + nameLength);
    if (bytes.readUInt16LE(at + 8) !== 0 || !isExportPath(name)) throw new Error(`Unexpected ZIP entry ${name}`);
    const file = join(directory, name);
    mkdirSync(dirname(file), { recursive: true });
    const start = at + 30 + nameLength + bytes.readUInt16LE(at + 28);
    writeFileSync(file, bytes.subarray(start, start + size));
    names.push(name);
    at = start + size;
  }
  return names;
}

function localLinks(html) {
  return [...exportTags(html)].flatMap((tag) => {
    if (tag.close) return [];
    const attrs = exportAttributes(tag);
    const href = attrs.get('href') ?? attrs.get('src');
    return href && !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(href) ? [href] : [];
  });
}

function readFrom(root, url) {
  if (url.protocol !== 'file:' || !url.pathname.startsWith(root.pathname) || !statSync(url, { throwIfNoEntry: false })?.isFile()) return null;
  return readFileSync(url, 'utf8');
}

export default ({ query }) => {
  const header = { title: 'Garden', nav: [
    { label: 'Root', href: '/' },
    { label: 'Explicit home file', href: 'index.html' },
    { label: 'Bare index route', href: 'index' },
    { label: 'Dot index route', href: './index?from=nav#section' },
    { label: 'Absolute index route', href: '/index' },
    { label: 'About', href: '/about' },
  ] };
  const models = [
    { title: 'Welcome', header },
    { title: 'About', header },
    { title: 'Catalogue', header, file: 'index.html' },
    { title: 'Contact', header },
    { title: 'Services', header, file: 'hours/café & tea.html' },
    missingModel('', { files: ({ name }) => name === 'home' ? '/' : `/${name ?? 'demo'}` }),
  ].map((model) => ({ sections: [], ...model }));
  const slugs = ['demo', 'about', 'index', 'contact', 'services'];
  const typed = '/old-about -> /about?x=1&y=2#hours 302\n/old/path/ -> /old-about\n/old-index -> /index\n/old-home -> /\n/old-services -> /services\n/old-away -> https://example.org/away';
  const expectedRules = typed.split('\n').map((line) => line.replace(' -> ', ' ') + (line.endsWith('302') ? '' : ' 301')).join('\n') + '\n';
  const { mappings, errors } = parseUrlMappings(typed);
  query(errors.length === 0 && mappings.length === 6, 'ZIP fixture accepts its URL Mappings');
  const css = 'body{color:#222}';
  const base = 'https://fluid.example/garden';
  const rootDir = mkdtempSync(join(tmpdir(), 'fluid-export-2047-'));
  try {
    for (const folders of [false, true]) {
      const layout = folders ? 'folders' : 'flat';
      const file = (page) => folders ? `${page}/index.html` : `${page}.html`;
      const hostedFile = (page) => folders ? `${page}/` : `${page}.html`;
      const directory = join(rootDir, layout);
      const root = pathToFileURL(directory + '/');
      const build = (address = '') => {
        const { files } = siteBundle(models, css, slugs, { folders, address, mappings });
        const withCopies = withMarkdownCopies(files, models, address);
        return zipFiles(address ? withSitemap(withCopies, address) : withCopies);
      };

      const names = unzip(build(), directory);
      const disk = (name) => readFrom(root, new URL(name, root)) || '';
      query(disk('index.html').includes('<title>Welcome — Garden</title>') && !names.includes(file('welcome')),
        `${layout} ZIP puts the first page at index.html when there is no Home`);
      query(disk(file('catalogue')).includes('<title>Catalogue — Garden</title>'),
        `${layout} ZIP keeps the page whose slug is index in its own file`);
      for (const name of ['index.html', file('about'), file('catalogue'), file('contact'), file('hours/café & tea'), '404.html']) {
        const from = pathToFileURL(join(directory, name));
        const links = localLinks(readFrom(root, from) || '');
        query(links.length > 0 && links.every((href) => !href.startsWith('/') && readFrom(root, new URL(href, from)) !== null),
          `${layout} disk links in ${name} all open files inside the extracted archive`);
      }
      const home = disk('index.html');
      const decodeHref = (href) => href?.replaceAll('&amp;', '&') ?? '';
      const navHref = (label) => decodeHref(home.match(new RegExp(`href="([^"]+)"[^>]*>${label}</a>`))?.[1]);
      query(navHref('Root') === 'index.html' && navHref('Explicit home file') === 'index.html'
        && navHref('Bare index route') === file('catalogue') && navHref('Absolute index route') === file('catalogue')
        && navHref('Dot index route') === file('catalogue') + '?from=nav#section',
      `${layout} ZIP distinguishes bare index routes from the explicit Home file`);
      query(disk('_redirects') === expectedRules, `${layout} ZIP preserves the typed host redirect rules`);
      const redirectTargets = [
        ['old-about.html', file('about'), '?x=1&y=2#hours'],
        ['old/path/index.html', 'old-about.html', ''],
        ['old-index.html', file('catalogue'), ''],
        ['old-home.html', 'index.html', ''],
        ['old-services.html', file('hours/café & tea'), ''],
      ];
      for (const [name, target, suffix] of redirectTargets) {
        const from = new URL(name, root), html = disk(name);
        const hrefs = [...localLinks(html), decodeHref(html.match(/http-equiv="refresh" content="0; url=([^"]+)"/)?.[1])];
        const destinations = hrefs.filter(Boolean).map((href) => new URL(href, from));
        query(destinations.length === 3 && destinations.every((url) => readFrom(root, url) !== null
          && fileURLToPath(url) === join(directory, target) && url.search + url.hash === suffix),
          `${layout} disk redirect ${name} refreshes and links to ${target}`);
      }
      query(disk('old-about.html').includes('?x=1&amp;y=2#hours') && disk('old-away.html').includes('url=https://example.org/away'),
        `${layout} ZIP escapes redirect attributes and preserves external destinations`);

      const hostedDirectory = join(rootDir, `${layout}-hosted`);
      unzip(build(base), hostedDirectory);
      const siteRoot = new URL(base + '/'), hostRoot = pathToFileURL(hostedDirectory + '/');
      // A static host reads exact files and directory indexes, and serves 404.html at the original request URL.
      const serve = (url) => {
        if (url.origin !== siteRoot.origin || !url.pathname.startsWith(siteRoot.pathname)) return {};
        const path = url.pathname.slice(siteRoot.pathname.length);
        const body = readFrom(hostRoot, new URL('./' + path + (url.pathname.endsWith('/') ? 'index.html' : ''), hostRoot));
        return body === null ? { status: 404, body: readFrom(hostRoot, new URL('404.html', hostRoot)) } : { status: 200, body };
      };
      const missingUrl = new URL('a/b', siteRoot), missing = serve(missingUrl);
      const links = localLinks(missing.body || '');
      query(missing.status === 404 && missing.body?.includes('Page Not Found') && links.length > 0
        && links.every((href) => href.startsWith(siteRoot.pathname) && serve(new URL(href, missingUrl)).status === 200),
      `${layout} hosted 404 links resolve from the nested missing URL, under the configured site path`);
      query(links.includes(`${siteRoot.pathname}${hostedFile('about')}`) && links.includes(`${siteRoot.pathname}404.md`)
        && serve(new URL(`${siteRoot.pathname}site.css`, missingUrl)).body === css && links.includes(`${siteRoot.pathname}site.js`),
      `${layout} hosted 404 reaches About, the Markdown copy, CSS and scripts`);
      const oldUrl = new URL('old-about.html', siteRoot), old = serve(oldUrl);
      const refresh = decodeHref(old.body?.match(/http-equiv="refresh" content="0; url=([^"]+)"/)?.[1]);
      query(old.status === 200 && refresh && serve(new URL(refresh, oldUrl)).body?.includes('<title>About — Garden</title>'),
        `${layout} plain static host follows the HTML fallback to About`);
    }
  } finally {
    rmSync(rootDir, { recursive: true, force: true });
  }
};
