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
  query(pageImages(base, 'index.html', `<img src=O'Brien.jpg><img src=double"quote.jpg>`).join() ===
    `${base}/O'Brien.jpg,${base}/double%22quote.jpg`, 'Quotes inside unquoted src values survive URL resolution');
  query(visibleImages(`<img data-note"=yes src=\f"visible.png">`), 'A quote inside an attribute name leaves the next attribute readable');
  query(pageImages(base, 'index.html', '<style\u00a0x><img src=x>').join() === `${base}/x`, 'NBSP is part of the tag name');
  query(pageImages(base, 'index.html', '<img src\u00a0=hidden.png><img\u00a0src=hidden.png><img src=photo.png\u00a0>').join() ===
    `${base}/photo.png%C2%A0`, 'NBSP stays in attribute names and unquoted values');
  query(pageImages(base, 'index.html', '<script><!--<script></script><img src=x></script>').length === 0, 'An inner script end tag leaves double-escaped script content hidden');
  for (const [prefix, what] of [
    ['<script><!--><script></script>', 'An abrupt script comment ends the escape'],
    ['<script><!--<script>--><script></script>', 'A comment closer returns double-escaped script to script data'],
    ['<script><!--<script\u00a0></script>', 'NBSP after a script name leaves the script escaped'],
    ['<script><!--<ScRiPt/></sCrIpT\u00a0><img src=hidden.png></sCrIpT ><img src=also-hidden.png></SCRIPT data-note=">">', 'Script escapes use case-insensitive names and ASCII delimiters'],
    ['<?note <img src=hidden.png>', 'A processing instruction starts a bogus comment'],
    ['</é <img src=hidden.png>', 'A non-ASCII initial letter in an end tag starts a bogus comment'],
    ['<?note ">', 'A bogus comment ends at its first greater-than sign, including inside a quote'],
  ]) query(visibleImages(`${prefix}<img src=visible.png>`), what);
  query(visibleImages('<svg><style/></svg><img src=visible.png>'), 'A self-closing SVG style leaves the following image visible');
  for (const open of ['<svg data-path=one/>', '<svg / >']) {
    query(visibleImages(`${open}<style><img src=visible.png></style></svg>`), `${open} leaves SVG open`);
  }
  query(visibleImages('<svg data-path=one/ /><style><img src=hidden.png></style><img src=visible.png>'), 'A slash after an unquoted value and a space closes SVG');
  query(visibleImages('<svg><![CDATA[</svg>]]><style/></svg><img src=visible.png>'), 'An SVG end tag inside CDATA leaves the SVG scope open');
  query(visibleImages('<math><![CDATA[</math><img src=cdata.png>]]><style/></math><img src=visible.png>'), 'MathML CDATA hides image markup and keeps the MathML scope open');
  query(visibleImages('<svg><style><![CDATA[</style></svg>]]></style><style/></svg><img src=visible.png>'), 'CDATA inside an SVG style hides its apparent end tag');
  query(visibleImages('<img src=visible.png><svg><![CDATA[</svg><img src=cdata.png>'), 'Unterminated SVG CDATA extends to the end of the page');
  query(visibleImages('<svg/><math><style/><script/></math><script/>"<img src=script.png>"</script><img src=visible.png>'), 'A trailing slash closes MathML styles and scripts and leaves an HTML script open');
  query(visibleImages('<svg><foreignObject><style/>x{content:"<img src=css.png>"}</style></foreignObject></svg><img src=visible.png>'), 'A style inside SVG foreignObject follows HTML rules');
  query(visibleImages('<math><annotation-xml encoding="text/html"><style/>"<img src=css.png>"</style></annotation-xml></math><img src=visible.png>'), 'A style inside an HTML MathML annotation follows HTML rules');
  query(pageImages(base, 'index.html', '<svg><foreignObject><span></foreignObject><style/></svg><img src=x>').length === 0,
    'A generic HTML end tag cannot close an SVG foreignObject');
  for (const [prefix, what] of [
    ['<svg><title></title>', 'A current SVG title closes through the foreign-content rules'],
    ['<svg><foreignObject></foreignObject>', 'A current SVG foreignObject closes with a case-insensitive match'],
    ['<svg><foreignObject><div><p></div></foreignObject>', 'An HTML div end tag can close an open paragraph inside foreignObject'],
  ]) query(visibleImages(`${prefix}<style/></svg><img src=visible.png>`), what);
  for (const [html, what] of [
    ['<svg><title><span></title><style><img src=x></style>', 'A generic HTML end tag cannot close an SVG title'],
    ['<svg><desc><span></desc><style><img src=x></style>', 'A generic HTML end tag cannot close an SVG desc'],
    ['<math><mtext><span></mtext><style><img src=x></style>', 'A generic HTML end tag cannot close a MathML text integration point'],
    ['<svg><title><div><span></title><style/></svg><img src=x>', 'An HTML div blocks a generic end tag for SVG title'],
    ['<svg><desc><search><span></desc><style/></svg><img src=x>', 'An HTML search element blocks a generic end tag for SVG desc'],
    ['<math><mtext><section><span></mtext><style/></math><img src=x>', 'An HTML section blocks a generic end tag for MathML mtext'],
  ]) query(pageImages(base, 'index.html', html).length === 0, what);
  query(pageImages(base, 'index.html', '<svg><title><div><template></div></template></title><style><img src=x></style>').length === 0,
    'An HTML div end tag inside a template leaves the outer div open');
  query(visibleImages('<section hidden><svg></section><img src=visible.png>'), 'An unmatched foreign end tag reprocesses an in-scope HTML section end tag');
  for (const [html, what] of [
    ['<section hidden><svg><title></section><img src=x>', 'An SVG integration point keeps the hidden section out of scope'],
    ['<section hidden><math><annotation-xml></section><img src=x>', 'A MathML annotation keeps the hidden section out of scope without an HTML encoding'],
  ]) query(pageImages(base, 'index.html', html).length === 0, what);
  for (const [html, what] of [
    ['<div><section hidden><img src=x></div><img src=visible.png>', 'Popping an ancestor restores visibility after a hidden section'],
    ['<section hidden><svg><section></section><img src=x></section><img src=visible.png>', 'Closing a foreign section leaves the enclosing HTML section hidden'],
    ['<section hidden><svg><title></section><img src=x></title></section><img src=visible.png>', 'A section closes after its SVG scope boundary closes'],
    ['<section hidden><object></section><img src=x></object></section><img src=visible.png>', 'An HTML object keeps the enclosing section out of scope'],
    ['<section hidden><template><span></section></template><img src=x></section><img src=visible.png>', 'An end tag inside a template leaves the enclosing section hidden'],
    ['<section hidden><section><img src=x></section><img src=y></section><img src=visible.png>', 'Popping a nested section retains its ancestor’s visibility'],
    ['<p><section hidden></p><img src=x></section><img src=visible.png>', 'A section start tag implicitly closes the preceding paragraph'],
    ['<form><section hidden></form><img src=x></section><img src=visible.png>', 'A form end tag outside a template leaves its child section open'],
    ['<template><template><img src=x></template><img src=y></template><img src=visible.png>', 'A nested template stays inert until the outer template closes'],
    ['<template/><img src=x></template><img src=visible.png>', 'An HTML template with a trailing slash still makes its contents inert'],
    ['<template><svg></template><img src=visible.png>', 'An HTML template can close after a foreign end-tag fallback'],
    ['<template><svg><template></template><img src=x></template><img src=visible.png>', 'Closing a foreign template leaves the enclosing HTML template inert'],
    ['<svg><template><img src=visible.png></template></svg>', 'A foreign template does not make a breakout image inert'],
  ]) query(visibleImages(html), what);
  for (const tag of ['td', 'th', 'tr', 'caption', 'colgroup', 'col', 'thead', 'tbody', 'tfoot']) {
    query(visibleImages(`<section hidden><${tag}></section><img src=visible.png>`),
      `A stray HTML ${tag} leaves the enclosing section in scope`);
    query(visibleImages(`<svg><foreignObject><${tag}></foreignObject><style><img src=visible.png></style></svg>`),
      `A stray HTML ${tag} at an SVG integration point leaves the foreignObject end tag effective`);
  }
  for (const tag of ['td', 'th', 'caption']) {
    query(visibleImages(`<section hidden><table><${tag}></section><img src=x></${tag}></table></section><img src=visible.png>`),
      `A ${tag} inside a table keeps the enclosing section out of scope`);
  }
  for (const [html, what] of [
    ['<section hidden><select></section><img src=x></select></section><img src=visible.png>', 'An open HTML select keeps the enclosing section out of scope'],
    ['<section hidden><select><optgroup><option><select></section><img src=visible.png>', 'A nested select start tag closes an in-scope select without opening another'],
    ['<section hidden><select><input></section><img src=visible.png>', 'An input start tag closes an in-scope select before insertion'],
    ['<select><section hidden></select><img src=visible.png>', 'An in-scope select end tag closes its open children'],
    ['<section hidden><select><template><select></select></template></section><img src=x></select></section><img src=visible.png>', 'A template keeps a select start tag from closing the outer select'],
    ['<section hidden><select><object><select></select></object></section><img src=x></select></section><img src=visible.png>', 'An object puts the outer select out of scope for a nested select start tag'],
    ['<section hidden><svg><select></section><img src=visible.png>', 'A foreign select leaves the HTML section in scope'],
    ['<form><li></form><section hidden></li><img src=x></section><img src=visible.png>', 'A form end tag closes an implied list item before removing the form'],
    ['<form><template><form></form></template><li></form><section hidden></li><img src=x></section><img src=visible.png>', 'A form end tag in a template preserves the outer form pointer'],
    ['<form><select></form></select><svg><foreignObject><form></foreignObject><style><img src=x></style></form></foreignObject></svg><img src=visible.png>', 'An out-of-scope form end tag clears the form pointer for the next form'],
  ]) query(visibleImages(html), what);
  query(pageImages(base, 'index.html', '<template><img src=x></template>').length === 0, 'Images in an HTML template do not enter the sitemap');
  query(pageImages(base, 'index.html', '<template><img src=x>').length === 0, 'An unclosed HTML template stays inert through EOF');
  const linkThenStyle = '<a></a><style><img src=x></style>';
  for (const point of ['foreignObject', 'title', 'desc']) {
    query(pageImages(base, 'index.html', `<svg><a><${point}>${linkThenStyle}</${point}></a></svg>`).length === 0, `An HTML link end tag in SVG ${point} leaves its enclosing SVG link open`);
    const unmatchedLink = `<svg><a><${point}><span></a><style><img src=x></style></span></${point}><style><img src=visible.png></style></a></svg>`;
    query(visibleImages(unmatchedLink), `An unmatched HTML link end tag leaves SVG ${point} open until its own end tag`);
  }
  query(pageImages(base, 'index.html', `<math><a><annotation-xml encoding="text/html">${linkThenStyle}</annotation-xml></a></math>`).length === 0, 'An HTML link end tag in an HTML MathML annotation leaves its enclosing MathML link open');
  for (const point of ['mi', 'mo', 'mn', 'ms', 'mtext']) {
    for (const tag of ['mglyph', 'malignmark']) {
      const html = `<math><${point}><${tag}><style><img src=x></style></${tag}></${point}></math>`;
      query(pageImages(base, 'index.html', html).join() === `${base}/x`, `A direct ${tag} child of MathML ${point} keeps its style in MathML`);
    }
  }
  query(visibleImages('<math><mtext><span><mglyph><style><img src=x></style></mglyph></span><br><malignmark><style><img src=visible.png></style></malignmark></mtext></math>'), 'MathML exceptions apply to direct children and an HTML void tag leaves the integration point current');
  const annotationSvg = '<svg><title><style><img src=x></style></title></svg>';
  query(pageImages(base, 'index.html', `<math><annotation-xml>${annotationSvg}</annotation-xml></math>`).length === 0, 'An SVG child of a MathML annotation uses HTML raw text inside its title');
  query(visibleImages(`<math><annotation-xml><mrow></mrow>${annotationSvg}<style><img src=visible.png></style></annotation-xml></math>`), 'Closing a MathML wrapper lets the next SVG switch namespaces, and closing that SVG restores MathML');
  query(visibleImages('<math><annotation-xml><mrow><svg><title><style><img src=visible.png></style></title></svg></mrow></annotation-xml></math>'), 'An SVG tag inside a MathML wrapper retains the MathML namespace');
  query(visibleImages('<math><annotation-xml encoding="text/html"><svg><g><div><style><img src=x></style><img src=visible.png></div></annotation-xml><![CDATA[<img src=x><img src=y>]]></math>'), 'An SVG breakout stops at the HTML annotation and leaves its enclosing MathML open');
  for (const [open, close, context] of [
    ['', '', 'HTML'],
    ['<svg><style>', '</style></svg>', 'SVG style'],
    ['<math><style>', '</style></math>', 'MathML style'],
  ]) {
    for (const comment of ['<!-->', '<!--->', '<!--<img src=hidden.png>-->', '<!--x<img src=hidden.png>--!>']) {
      query(visibleImages(`${open}${comment}${close}<img src=visible.png>`), `${context} keeps the image after ${comment}`);
    }
  }
  for (const root of ['svg', 'math']) {
    for (const kind of ['style', 'script', 'title', 'textarea', 'iframe', 'xmp', 'noembed', 'noframes', 'noscript', 'plaintext']) {
      query(visibleImages(`<${root}><${kind}><img src=visible.png></${kind}></${root}>`), `An image in ${root} ${kind} is parsed as a tag`);
    }
  }
  for (const kind of ['noembed', 'noframes', 'noscript']) {
    query(visibleImages(`<${kind}/><img src=x></${kind}x><img src=y></${kind}><img src=visible.png>`), `HTML ${kind} is raw text up to its matching end tag`);
    query(visibleImages(`<svg><title><${kind}><img src=x></${kind}><img src=visible.png></title></svg>`), `HTML ${kind} inside an SVG integration point is raw text`);
    query(visibleImages(`<img src=visible.png><${kind}><img src=x>`), `Unclosed HTML ${kind} is raw text through EOF`);
  }
  query(visibleImages('<img src=visible.png><plaintext/><img src=x></plaintext><img src=y>'), 'HTML plaintext consumes the rest of the page even after an apparent end tag');
  for (const breakout of ['<img src=visible.png>', '<div>', '</br>', '<font color=red>']) {
    const image = breakout.startsWith('<img') ? '' : '<img src=visible.png>';
    query(visibleImages(`<svg><style>${breakout}<style><img src=hidden.png></style>${image}</style></svg>`), `${breakout} leaves the following style in HTML`);
  }
  query(visibleImages('<svg><style><font faceplate=red><![CDATA[<img src=hidden.png><img src=also-hidden.png>]]></font></style></svg><img src=visible.png>'), 'A foreign font without color, face, or size keeps CDATA in SVG');
  query(visibleImages('<svg><style><section hidden><img src=visible.png></section></style></svg>'), 'An image breaks out of a foreign section into HTML');
  query(visibleImages('<svg><title><style><img src=hidden.png></style><img src=visible.png></title><style><![CDATA[<img src=hidden.png><img src=also-hidden.png>]]></style></svg>'), 'SVG title parses HTML children and leaves the enclosing SVG open');
  query(visibleImages('<svg><foreignObject><svg><style><img src=visible.png></style></svg></foreignObject><style><![CDATA[<img src=hidden.png><img src=also-hidden.png>]]></style></svg>'), 'An image breaks out to foreignObject and leaves the enclosing SVG open');
  for (const [prefix, what] of [
    ['<svg><style><!--<![CDATA[--></style></svg>', 'An SVG style comment hides a CDATA opener'],
    ['<svg><style><!--</style>--></style></svg>', 'A comment can contain an SVG style end tag'],
    ['<svg><style><!--</style><img src=hidden.png>--></style></svg>', 'An apparent end tag inside a style comment leaves the image inside the comment'],
    ['<svg><style><![CDATA[<!--]]></style></svg>', 'SVG style CDATA hides a comment opener'],
    ['<svg><style><!--<![CDATA[-->]]>tail</style></svg>', 'An SVG style comment ends before the apparent CDATA closer'],
    ['<svg><foreignObject><![CDATA[><img src=hidden.png>]]></foreignObject></svg>', 'CDATA directly inside foreignObject consumes past the first greater-than sign'],
    ['<svg><desc><![CDATA[><img src=hidden.png>]]></desc></svg>', 'CDATA directly inside SVG desc consumes past the first greater-than sign'],
    ['<math><mtext><![CDATA[><img src=hidden.png>]]></mtext></math>', 'CDATA directly inside MathML mtext consumes past the first greater-than sign'],
    ['<math><annotation-xml encoding="text/html"><![CDATA[><img src=hidden.png>]]></annotation-xml></math>', 'CDATA inside MathML annotation-xml with HTML encoding consumes past the first greater-than sign'],
    ['<![CDATA[<img src=hidden.png>]]>', 'Top-level HTML CDATA hides the image as a bogus comment'],
    ['<!unknown <img src=hidden.png>', 'An unrecognized declaration hides the image as a bogus comment'],
    ['<!doctype html><!-- > <img src=hidden.png> -->', 'A DOCTYPE and a comment containing greater-than signs leave the next image visible'],
  ]) query(visibleImages(`${prefix}<img src=visible.png>`), what);
  query(visibleImages('<svg><foreignObject><div><![CDATA[><img src=visible.png>]]></div></foreignObject></svg>'),
    'A bogus comment inside an HTML child of foreignObject ends at the first greater-than sign');
  query(visibleImages('<img src=visible.png><svg><style><!--</style><img src=hidden.png>'), 'An unclosed SVG style comment extends to the end of the page');
  query(visibleImages('<img src=visible.png><svg><style><![CDATA[</style><img src=hidden.png>'), 'Unclosed SVG style CDATA extends to the end of the page');
  query(visibleImages('<svg><style><!--<img src=hidden.png>--><![CDATA[<img src=hidden.png>]]></style></svg><img src=visible.png>'), 'SVG style comments and CDATA hide embedded image markup');

  const scanTime = (html, runs = 24) => Math.min(...Array.from({ length: 3 }, () => {
    // Measure scanner work even when other processes are competing for the test runner's CPU.
    const start = process.cpuUsage();
    for (let i = 0; i < runs; i++) pageImages(base, 'index.html', html);
    const { user, system } = process.cpuUsage(start);
    return (user + system) / 1000;
  }));
  for (const [root, endTag, context] of [['svg', 'math', 'MathML end tags in SVG'], ['math', 'svg', 'SVG end tags in MathML']]) {
    const unmatched = (n) => `<${root}><style>${`<${root}>`.repeat(n)}${`</${endTag}>`.repeat(n)}<img src=visible.png>`;
    const small = unmatched(1_041), large = unmatched(16 * 1_041);
    const correct = visibleImages(small) && visibleImages(large);
    const smallTime = scanTime(small, 8), largeTime = scanTime(large, 8);
    const ratio = largeTime / smallTime;
    query(correct && ratio < 25, `Unmatched ${context} scale linearly (${smallTime.toFixed(3)} ms to ${largeTime.toFixed(3)} ms, ${ratio.toFixed(2)}x for 16x the repeated tags)`);
  }
  const unmatchedHtml = (n) => `<svg><title><div>${'<span>'.repeat(n)}${'</missing></title>'.repeat(n)}<style/></svg><img src=x>`;
  const smallHtml = unmatchedHtml(1_041), largeHtml = unmatchedHtml(16 * 1_041);
  const htmlRatio = scanTime(largeHtml, 8) / scanTime(smallHtml, 8);
  query(pageImages(base, 'index.html', smallHtml).length === 0 && pageImages(base, 'index.html', largeHtml).length === 0 && htmlRatio < 64,
    `Unmatched HTML end tags scale linearly (${htmlRatio.toFixed(2)}x for 16x the repeated tags)`);
  const outOfScope = (n) => `<section hidden><template>${'<span>'.repeat(n)}${'</section>'.repeat(n)}</template><img src=x></section><img src=visible.png>`;
  const smallScope = outOfScope(1_041), largeScope = outOfScope(16 * 1_041);
  const scopeRatio = scanTime(largeScope, 8) / scanTime(smallScope, 8);
  query(visibleImages(smallScope) && visibleImages(largeScope) && scopeRatio < 64,
    `Out-of-scope section end tags scale linearly (${scopeRatio.toFixed(2)}x for 16x the repeated tags)`);
  const doubleEscaped = (n) => `<script><!--${'<script></script><img src=hidden.png>'.repeat(n)}</script><img src=visible.png>`;
  const smallScript = doubleEscaped(512), largeScript = doubleEscaped(16 * 512);
  const scriptRatio = scanTime(largeScript) / scanTime(smallScript);
  query(visibleImages(smallScript) && visibleImages(largeScript) && scriptRatio < 64,
    `Repeated double-escaped script transitions scale linearly (${scriptRatio.toFixed(1)}x for 16x the input)`);
  for (const [open, context] of [['', 'HTML'], ['<svg><style>', 'SVG style'], ['<svg><foreignObject>', 'SVG foreignObject']]) {
    for (const [token, label, before, after] of [
      ['<!--', 'Unclosed comments', '<img src=visible.png>', '<img src=hidden.png>'],
      ['<!-->', 'Abruptly closed comments', '', '<img src=visible.png>'],
      ['<![CDATA[', 'Unclosed CDATA', '<img src=visible.png>', '<img src=hidden.png>'],
    ]) {
      const input = (size) => `${before}${open}${token.repeat(Math.floor(size / token.length))}${after}`;
      const small = input(12_500), large = input(200_000);
      const correct = visibleImages(small) && visibleImages(large);
      const ratio = scanTime(large) / scanTime(small);
      // Allow timing noise above the 16x input growth while catching quadratic rescans (256x).
      query(correct && ratio < 64, `${label} in ${context} scale linearly (${ratio.toFixed(1)}x for 16x the input)`);
    }
  }

  const styles = `<svg><style data-note="a > b" /></svg><img src="first.png">
    <style data-note="/>">x { content: '<img src="css.png">'; }</style>
    <style data-path=/theme/>x { content: '<img src="more-css.png">'; }</style><img src="last.png">`;
  query(pageImages(base, 'index.html', styles).join() === `${base}/first.png,${base}/last.png`, 'A self-closing SVG style leaves later HTML style contents skipped');
  query(pageImages(base, name, '<img src="a&amp;#38;b.png">')[0] === `${base}/caf%C3%A9/a&#38;b.png`, 'An escaped entity is decoded once');
  for (const [ref, resolved] of [
    ['&Amp;', '&Amp;'], ['&amp;', '&'], ['&AMP;', '&'], ['&QUOT;', '%22'],
    ['&Aacute;', '%C3%81'], ['&aacute;', '%C3%A1'], ['&frac12;', '%C2%BD'], ['&NotEqualTilde;', '%E2%89%82%CC%B8'],
    ['&amp', '&'], ['&COPY', '%C2%A9'], ['&Amp', '&Amp'], ['&apos', '&apos'],
    ['&amp2', '&amp2'], ['&amp=', '&amp='], ['&notit;', '&notit;'], ['&notin;', '%E2%88%89'],
  ]) query(pageImages(base, 'index.html', `<img src="${ref}.png">`).join() === `${base}/${resolved}.png`,
    `Named reference ${ref} resolves to ${resolved} in an image URL`);
  query(pageImages(base, 'index.html', '<img src=&copy.png>').join() === `${base}/%C2%A9.png`,
    'A legacy named reference also decodes in an unquoted attribute');
  for (const [ref, encoded] of [
    ['&#128;', '%E2%82%AC'], ['&#x80;', '%E2%82%AC'], ['&#153;', '%E2%84%A2'],
    ['&#129;', '%C2%81'], ['&#0;', '%EF%BF%BD'], ['&#xD800;', '%EF%BF%BD'],
    ['&#128', '%E2%82%AC'], ['&#X00080', '%E2%82%AC'], ['&#x99', '%E2%84%A2'],
    ['&#129', '%C2%81'], ['&#0', '%EF%BF%BD'], ['&#xd800', '%EF%BF%BD'], ['&#x110000', '%EF%BF%BD'],
  ]) query(pageImages(base, 'index.html', `<img src="${ref}.png">`)[0] === `${base}/${encoded}.png`, `Numeric reference ${ref} resolves to ${encoded} in an image URL`);
  query(pageImages(base, 'index.html', '<img src="/&#128.jpg"><img src=/&#X00080.jpg>').join() === 'https://example.com/%E2%82%AC.jpg',
    'Semicolonless decimal and hexadecimal references resolve and deduplicate at the site origin');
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
