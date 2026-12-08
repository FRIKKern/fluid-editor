import { imageTags, pageImages } from '../../../app/src/sitemap-images.js';
import { pageVideos, videoTags } from '../../../app/src/sitemap-videos.js';
import { sitemapXml } from '../../../app/src/export-sitemap.js';

export default ({ query }) => {
  const base = 'https://example.com/site';
  const name = 'café/index.html';
  const html = `<img alt="A > B" src='poster.png?a=1&#38;b=&#x32;&amp;c=&quot;ok&quot;'>
    <img alt='a note with src="wrong.png"' src="../actual.png">
    <img src="//cdn.example/p.png"><img src="//cdn.example/p.png">`;
  const urls = [
    `${base}/caf%C3%A9/poster.png?a=1&b=2&c=%22ok%22`,
    `${base}/actual.png`,
    'https://cdn.example/p.png',
  ];
  const xml = sitemapXml(base, [{ name, text: html }]);
  query(JSON.stringify(pageImages(base, name, html)) === JSON.stringify(urls), 'Image URLs come from the real src, decoded once and resolved against the page');
  query(xml.includes('poster.png?a=1&amp;b=2&amp;c=%22ok%22'), 'Image sitemap escapes URL query separators once');
  query(pageImages(`${base}/`, name, '<img src="poster.png">')[0] === `${base}/caf%C3%A9/poster.png`, 'A trailing slash on the site address does not double the page path separator');
  const hidden = `<!-- <img src="comment.png"> --><script>const x = '<img src="script.png">';</script>
    <div title='<img src="title.png">'></div>
    <section data-note="A > B" class='section-hide--mobile section-hide--desktop'><section></section><img src="hidden.png"></section>
    <section class="x-section-hide--mobile section-hide--desktop"><img src="visible.png"></section>`;
  query(pageImages(base, 'index.html', hidden).join() === `${base}/visible.png`, 'Only real images in visible sections enter the sitemap');
  query(pageImages(base, 'index.html', '<svg><style/></svg><img src="/visible.jpg">').join() === 'https://example.com/visible.jpg', 'An image after a self-closing SVG style resolves from the site origin');
  const visibleImages = (html) => pageImages(base, 'index.html', html).join() === `${base}/visible.png`;
  query(visibleImages('<style/>x{content:"<img src=css.png>"}</style><img src=visible.png>'), 'An HTML style with a trailing slash still hides its contents');
  query(visibleImages('<style/>x</style/><img src=visible.png>'), 'A slash can follow the name of an HTML style end tag');
  query(visibleImages('<script/>x</script data-x=x><img src=visible.png>'), 'An HTML script end tag can carry attributes');
  query(visibleImages('<style>x</stylex><img src=css.png></style\u00a0><img src=space.png></STYLE\fdata-note="> <img src=attr.png>"><img src=visible.png>'), 'A raw-text end tag uses HTML whitespace and skips quoted attribute values');
  query(visibleImages('<svg><style/></svg><img src=visible.png>'), 'A self-closing SVG style leaves the following image visible');
  query(visibleImages('<svg><![CDATA[</svg>]]><style/></svg><img src=visible.png>'), 'An SVG end tag inside CDATA leaves the SVG scope open');
  query(visibleImages('<math><![CDATA[</math><img src=cdata.png>]]><style/></math><img src=visible.png>'), 'MathML CDATA hides image markup and keeps the MathML scope open');
  query(visibleImages('<svg><style><![CDATA[</style></svg>]]></style><style/></svg><img src=visible.png>'), 'CDATA inside an SVG style hides its apparent end tag');
  query(visibleImages('<img src=visible.png><svg><![CDATA[</svg><img src=cdata.png>'), 'Unterminated SVG CDATA extends to the end of the page');
  query(visibleImages('<svg/><math><style/><script/></math><script/>"<img src=script.png>"</script><img src=visible.png>'), 'A trailing slash closes MathML styles and scripts and leaves an HTML script open');
  query(visibleImages('<svg><foreignObject><style/>x{content:"<img src=css.png>"}</style></foreignObject></svg><img src=visible.png>'), 'A style inside SVG foreignObject follows HTML rules');
  query(visibleImages('<math><annotation-xml encoding="text/html"><style/>"<img src=css.png>"</style></annotation-xml></math><img src=visible.png>'), 'A style inside an HTML MathML annotation follows HTML rules');
  const styles = `<svg><style data-note="a > b" /></svg><img src="first.png">
    <style data-note="/>">x { content: '<img src="css.png">'; }</style>
    <style data-path=/theme/>x { content: '<img src="more-css.png">'; }</style><img src="last.png">`;
  query(pageImages(base, 'index.html', styles).join() === `${base}/first.png,${base}/last.png`, 'A self-closing SVG style leaves later HTML style contents skipped');
  query(pageImages(base, name, '<img src="a&amp;#38;b.png">')[0] === `${base}/caf%C3%A9/a&#38;b.png`, 'An escaped entity is decoded once');
  query(pageImages(base, name, '<img src="a&#x110000;b.png">')[0] === `${base}/caf%C3%A9/a%EF%BF%BDb.png`, 'An out-of-range numeric reference becomes a replacement character');
  query(imageTags(['a\u0001&b]]>\uD800']) === '<image:image><image:loc>a&amp;b]]&gt;</image:loc></image:image>', 'Image XML escapes markup and omits illegal XML characters');
  try {
    query(pageImages(base, null, '<img src="a.png">').length === 0 && imageTags(null) === '', 'Missing image input returns no images or XML');
  } catch { query(false, 'Missing image input returns no images or XML'); }

  const video = {
    type: 'video', title: 'A "quote" & ]]>\u0000😀\uFFFE', description: "It's\n<new>\u0001",
    video: { src: 'clips/summer tour.mp4?x=1&y=2', thumb: true, thumbSrc: '/photos/summer tour.jpg', length: '1:03' },
  };
  const videos = pageVideos(`${base}/`, { sections: [{ blocks: [video] }] });
  query(videos[0]?.content === `${base}/clips/summer%20tour.mp4?x=1&y=2` && videos[0]?.thumb === 'https://example.com/photos/summer%20tour.jpg', 'Video URLs resolve against a site subdirectory and the origin');
  const videoXml = videoTags(videos);
  query(videoXml.includes('<video:title>A &quot;quote&quot; &amp; ]]&gt;😀</video:title>') && videoXml.includes('<video:description>It&apos;s &lt;new&gt;</video:description>'), 'Video XML escapes punctuation and omits illegal characters');
  try {
    query(videoTags(null) === '' && videoTags([null, {}]) === '', 'Missing video entries produce no XML');
  } catch { query(false, 'Missing video entries produce no XML'); }
};
