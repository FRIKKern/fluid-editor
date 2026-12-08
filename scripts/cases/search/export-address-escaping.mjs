import { llmsTxt, withMarkdownCopies } from '../../../app/src/export-llms.js';
import { pageAddress, savedTime, sitemapXml, withCanonical } from '../../../app/src/export-sitemap.js';

export default ({ query }) => {
  const base = 'https://example.com/tea&cake';
  const name = 'R&B (café) #1?%.html';
  const slug = 'R%26B%20%28caf%C3%A9%29%20%231%3F%25';
  const fakeHead = '<script>const example = `</head><link rel="canonical" href="/example">`;</script>';
  const html = `<html><head>${fakeHead}</head><body></body></html>`;
  const canonical = withCanonical(html, `${base}/${slug}.html`);
  query(canonical.includes(`${fakeHead}<link rel="canonical" href="https://example.com/tea&amp;cake/${slug}.html">`), 'Sitemap inserts an escaped canonical in the real head, ignoring a script example');
  const custom = '<head><LINK href="/original" REL=canonical></head>';
  query(withCanonical(custom, base) === custom, 'Sitemap keeps the authored canonical regardless of attribute order and quoting');
  const template = '<head><template><link rel="canonical" href="/example"></template></head>';
  query(withCanonical(template, base).includes('</template><link rel="canonical" href="https://example.com/tea&amp;cake">'),
    'A canonical inside an inert template does not count as the page canonical');
  const dollar = 'https://example.com/tea$&cake';
  query(withCanonical('<head></head>', dollar).includes('href="https://example.com/tea$&amp;cake"'), 'Sitemap inserts a literal dollar and ampersand in a canonical URL');
  query(pageAddress(base, `folder/${name}`) === `${base}/folder/${slug}.html`, 'Canonical URLs encode filename characters within each path segment');
  let xml = '';
  try {
    xml = sitemapXml(base, [
      { name, text: '<head><script>const x = `<meta name="robots" content="noindex">`;</script></head>', time: 1e20 },
      { name: 'hidden.html', text: '<head><META CONTENT="nofollow, NOINDEX" NAME=robots></head>' },
      { name: 'other.html', text: '<head><meta name="robots" content="index, noindex"></head>' },
      { name: 'visible.html', text: '<head><meta name="robots" content="noindexing"></head>' },
      { name: 'implicit.html', text: '<meta name="robots" content="noindex"><p>Private</p>' },
      { name: '../outside.html' },
    ]);
  } catch {}
  query(xml.includes(`<loc>https://example.com/tea&amp;cake/${slug}.html</loc>`) && !xml.includes('<lastmod>'), 'Sitemap escapes XML and omits an out-of-range save time');
  query(xml.includes('/visible.html</loc>') && !xml.includes('hidden.html') && !xml.includes('other.html'), 'Sitemap reads noindex as a robots directive from the actual head');
  query(!!xml && !xml.includes('implicit.html'), 'Sitemap recognizes robots metadata in an implied head');
  query(!!xml && !xml.includes('outside.html') && savedTime(null, { getItem: () => '[{"at":1e20}]' }) === undefined,
    'Sitemap excludes paths outside the export and rejects an out-of-range stored save time');
  const clip = { title: 'Tea', sections: [{ blocks: [{ type: 'video', video: { src: '../clips/tea.mp4', thumb: true, thumbSrc: 'tea.jpg' } }] }] };
  const folder = sitemapXml('https://example.com/site', [{ name: 'café/index.html' }], [clip]);
  query(folder.includes('<video:content_loc>https://example.com/site/clips/tea.mp4</video:content_loc>')
    && folder.includes('<video:thumbnail_loc>https://example.com/site/caf%C3%A9/tea.jpg</video:thumbnail_loc>'), 'Sitemap resolves video files and thumbnails relative to a foldered page');
  const controls = sitemapXml(base, [{ name: 'index.html' }], [{ ...clip, title: 'A\u0001 & B\udfff' }]);
  query(controls.includes('<video:title>A� &amp; B�</video:title>'), 'Sitemap replaces characters that cannot appear in XML');

  const model = { title: 'R&B [*tea*]', sections: [] };
  const files = withMarkdownCopies([{ name, text: html }], [model], base);
  const txt = llmsTxt([model], [name], base);
  query(txt.includes(`- [R\\&B \\[\\*tea\\*\\]](${base}/${slug}.md)`), 'llms.txt escapes Markdown link labels and encodes the copy filename');
  query(files[0].text.includes(`${fakeHead}<link rel="alternate" type="text/markdown" href="${slug}.md">`)
    && files[1].name === name.replace('.html', '.md'), 'The Markdown alternate points to the exact sidecar name from the real head');
};
