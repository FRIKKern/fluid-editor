import { llmsTxt, withMarkdownCopies } from '../../../app/src/export-llms.js';
import { pageAddress, savedTime, sitemapXml, withCanonical } from '../../../app/src/export-sitemap.js';
import { markdownHtml } from '../../../app/src/markdown.js';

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
  const numeric = sitemapXml(base, [
    { name: 'decimal.html', text: '<meta name=robots content=no&#105ndex>' },
    { name: 'hex.html', text: '<head><meta name="rob&#x6fts" content="nofollow, no&#x69ndex"></head>' },
    { name: 'numeric-visible.html', text: '<head><meta name=robots content=no&#105ndexing></head>' },
  ]);
  query(numeric.includes('/numeric-visible.html</loc>') && !numeric.includes('/decimal.html</loc>') && !numeric.includes('/hex.html</loc>'),
    'Sitemap recognizes decimal and hexadecimal robots references without semicolons');
  const withCdata = sitemapXml(base, [{ name: 'private.html', text: '<head><template><math><mtext><![CDATA[</template></head>]]></mtext></math></template><meta name=robots content=no&#105ndex></head>' }]);
  query(!withCdata.includes('/private.html'), 'Foreign CDATA cannot hide a real semicolon-less robots directive');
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

  const injected = llmsTxt([
    { title: 'Home', header: { title: '<b>Bakery</b> [offer](/offer)' }, description: '<i>Home</i> [offer](/offer)' },
    { title: 'Tea', description: '<u>Tea</u> [offer](/offer)' },
  ], ['index.html', 'tea.html']);
  query(injected.startsWith('# \\<b\\>Bakery\\</b\\> \\[offer\\](/offer)\n'), 'llms.txt treats the authored site title as literal text');
  query(injected.includes('\n> \\<i\\>Home\\</i\\> \\[offer\\](/offer)\n')
    && injected.includes('- [Tea](tea.md): \\<u\\>Tea\\</u\\> \\[offer\\](/offer)'), 'llms.txt treats both descriptions as literal text');

  const authored = markdownHtml(llmsTxt([
    { title: 'Home', header: { title: 'Bakery https://www.example.net' }, description: 'See [offer](https://example.net/offer)' },
    { title: 'Tea www.example.net', description: 'See <HTTP://example.net/tea> or www.example.net/menu, or email tea@example.net' },
  ], ['index.html', 'tea.html'], base));
  const links = [...authored.matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
  query(links.join() === `${base.replace('&', '&amp;')}/index.md,${base.replace('&', '&amp;')}/tea.md`, 'llms.txt renders only generated page links as clickable');
  query(authored.includes('Bakery https://www.example.net') && authored.includes('[offer](https://example.net/offer)')
    && authored.includes('Tea www.example.net') && authored.includes('&lt;HTTP://example.net/tea&gt; or www.example.net/menu, or email tea@example.net'),
    'llms.txt preserves the visible text of authored URLs');
};
