import { oneFileHtml } from '../../../app/src/export-onefile.js';
import { demoModel } from '../../../app/src/demo.js';

export default ({ query }) => {
  const filename = 'café & "tea" %.html';
  const route = '#/caf%C3%A9%20%26%20%22tea%22%20%25';
  const header = { title: 'Bakery', nav: [{ label: 'Tea', href: '/caf%C3%A9%20%26%20%22tea%22%20%25.html' }], actions: [] };
  const payload = '" &amp; </script> <!--<script> </head>';
  const headScript = '<script>const markup = `<!--<script></script><style>p {color:red}</style><a href="/home">Home</a>--></head>`;</script>';
  const footScript = '<script>const footerMarkup = `\n</main>\n`;</script>';
  const canonical = 'https://example.com/tea?size=big&amp;name=&quot;mint&quot;';
  const models = [
    { title: 'Home', header, sections: [], codeInjection: { siteHeader: headScript, siteFooter: footScript } },
    { title: 'Tea', file: filename, seoTitle: payload, header, sections: [], codeInjection: {
      pageHeader: `<LINK href='${canonical}' rel='canonical'><STYLE media='print' title='tea > cake'>p {color:blue}</STYLE>`,
    } },
    { title: 'Missing', file: '404.html', header, sections: [] },
  ];
  const html = oneFileHtml(models, 'p::after {content: "</StYlE>"}');
  query(html.includes(headScript) && html.includes(footScript), 'One file leaves HTML-looking strings inside scripts intact');
  query(html.includes('<style>p::after {content: "<\\/StYlE>"}</style>'), 'One file keeps a closing-style string inside the shared stylesheet');
  query(html.includes(`href="${route}"`) && html.includes('data-page="café &amp; &quot;tea&quot; %"'), 'One file encodes route links and escapes route attributes');
  query(html.includes(`data-canonical="${canonical}"`), 'One file carries a page canonical with its HTML entities escaped once');
  query(/<style\b[^>]*data-page-media="print"[^>]*media="not all"/i.test(html), 'One file preserves the authored media condition for page styles');
  query(html.includes('data-title="&quot; &amp;amp; &lt;/script&gt; &lt;!--&lt;script&gt; &lt;/head&gt;"'), 'One file escapes literal entities and raw-text delimiters in title attributes');
  const schema = /<script type="application\/ld\+json">([^<]+)<\/script>/.exec(oneFileHtml([{ ...models[0], title: payload }], ''))?.[1];
  query(!!schema && JSON.parse(schema)['@graph'].some((row) => row.name === payload), 'One file keeps the first page JSON-LD intact');

  const first = demoModel(), section = first.sections[0];
  const sample = '<template><template><textarea></template></textarea></main></template></main></template><p>Still on the first route</p>';
  first.sections = [{ ...section, blocks: [{ id: 'route-template', type: 'code', html: sample, layout: section.blocks[0].layout }] }];
  const routed = oneFileHtml([first, models[1]], '');
  query(routed.includes(sample) && routed.indexOf(sample) < routed.indexOf('<main data-page="café'),
    'One file keeps nested templates and following content inside the first route');
  const svg = `<template><svg><g><![CDATA[</template></main><a href="/${route.slice(2)}.html">Example</a>]]></g></svg></template><p>Still on the first route</p>`;
  first.sections[0].blocks[0].html = svg;
  const withSvg = oneFileHtml([first, models[1]], '');
  query(withSvg.includes(svg) && withSvg.indexOf(svg) < withSvg.indexOf('<main data-page="café'),
    'One file keeps SVG CDATA and later content on the first route, with CDATA links untouched');

  const script = /<script>(\(\(\) => \{ const fadeWanted = [\s\S]*?)<\/script>/.exec(html)?.[1];
  const mains = ['', 'café & "tea" %', '404'].map((page) => ({ dataset: { page, title: page }, removeAttribute() {} }));
  mains[2].dataset.missing = '';
  const style = { dataset: { pageStyle: mains[1].dataset.page, pageMedia: 'print' } };
  const doc = { querySelectorAll: (q) => q.startsWith('main') ? mains : q.startsWith('style') ? [style] : [], dispatchEvent() {}, addEventListener() {} };
  const handlers = {};
  const win = { location: { hash: '#/%zz' }, CustomEvent: class {}, scrollTo() {}, addEventListener: (type, fn) => { handlers[type] = fn; } };
  let ran = false;
  try { new Function('document', 'window', script ?? '')(doc, win); ran = true; } catch {}
  query(ran && mains[2].hidden === false, 'One file opens Page Not Found for a malformed percent escape');
  if (handlers.hashchange) { win.location.hash = route; handlers.hashchange(); }
  query(mains[1].hidden === false && style.media === 'print', 'One file can navigate after a malformed hash and restore the page style media');
};
