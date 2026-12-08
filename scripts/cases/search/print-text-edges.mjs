import { printHrefs } from '../../../app/src/print-clean.js';
import { contentsEntries, contentsHtml } from '../../../app/src/print-contents.js';
import { printSiteHtml } from '../../../app/src/print-site.js';

export default ({ query }) => {
  const print = (tag) => printHrefs(`${tag}Link</a>`);
  query(print('<a title="Compare > sizes" href="https://example.test/menu?x=1&amp;y=2">')
    .includes('data-print-href="example.test/menu?x=1&amp;y=2"'), 'Print links: a greater-than sign in a quoted title leaves the href readable');
  query(!print('<a title="See href=\'https://example.test\'" href="/about">').includes('data-print-href'),
    'Print links: an href written inside a title is ignored');
  query(!print('<a class="not-sqs-block-button-element" href="https://example.test">').includes('data-print-href'),
    'Print links: only the exact Button class qualifies');
  query(print('<a href="https://example.test" title="See data-print-href=note">').includes('data-print-href="example.test"'),
    'Print links: a title cannot stand in for the print attribute');
  const comment = '<!-- <a href="https://example.test">Old link</a> -->';
  query(printHrefs(comment) === comment, 'Print links: commented-out links stay untouched');
  const link = '<a href="https://example.test/one&#10;two">Example</a>';
  const earlyCommentEnds = ['<!-->', '<!--->', '<!--x--!>'];
  for (const raw of earlyCommentEnds) {
    query(printHrefs(raw + link) === raw + printHrefs(link), `Print links: ${raw} leaves the following link readable`);
  }
  const inert = `<script>const markup = '${link}';</script><style>.example { content: '${link}' }</style>`
    + `<textarea>${link}</textarea><template><template></template>${link}</template>`;
  query(printHrefs(inert + link) === inert + printHrefs(link) && printHrefs(link) !== link,
    'Print links: scripts, styles, textareas and nested templates are untouched, and the next link is rewritten');
  const htmlRaw = `<style/>${link}</style><script/>${link}</script>`;
  query(printHrefs(htmlRaw + link) === htmlRaw + printHrefs(link),
    'Print links: slash syntax leaves HTML style and script bodies open until their closing tags');
  const foreign = `<svg><![CDATA[</svg>${link}]]><script><![CDATA[</script></svg>${link}]]></script><script/></svg>`
    + '<math><mrow><style type=text/css/ /><script/></mrow></math>';
  query(printHrefs(foreign + link) === foreign + printHrefs(link),
    'Print links: SVG CDATA stays inert and self-closing SVG and MathML tags leave the next link readable');
  const embeddedHtml = `<svg><foreignObject><style/>${link}</style></foreignObject></svg>`;
  query(printHrefs(embeddedHtml + link) === embeddedHtml + printHrefs(link),
    'Print links: an HTML style inside foreignObject still needs its closing tag');

  const models = [
    { title: 'Home <&>', sections: [
      { hidden: true, blocks: [{ type: 'text', html: '<h1>Hidden</h1>' }] },
      { blocks: [{ type: 'markdown', text: '````lang\n```\n# Inside a fence\n````\n# [A &amp; B](/path) and `x_y`#' },
        { type: 'stack', children: [{ type: 'text', html: '<h2 title="2 > 1">Order<br>now &#x2605;</h2>' }] },
        { type: 'text', html: '<p title="Example: <h3>Title</h3>">Text</p><!-- <h3>Comment</h3> --><h3>Caf&#233; &lt;3</h3><h4>Fourth</h4>' }] },
    ] },
    { title: 'Café', sections: [] },
    { title: 'Café', sections: [] },
  ];
  const entries = contentsEntries(models, 'https://example.test/site/', true);
  query(JSON.stringify(entries[0].heads) === JSON.stringify(['A & B and x_y#', 'Order now ★', 'Café <3']),
    'Print contents: headings match the rendered words, skip fenced code and comments, and include Stack children');
  query(entries.map((e) => e.address).join(' ') === 'https://example.test/site/ https://example.test/site/caf%C3%A9/ https://example.test/site/caf%C3%A9-2/',
    'Print contents: folder links follow the normalized site address and export names in page order');
  const sheet = contentsHtml(entries);
  query(sheet.includes('Home &lt;&amp;&gt;') && sheet.includes('Café &lt;3') && sheet.includes('href="#print-3"'),
    'Print contents: titles and headings are escaped and entries link to their numbered pages');

  const section = (anchor) => ({ id: anchor, anchor, rows: { desktop: 1, mobile: 1 }, blocks: [] });
  const site = printSiteHtml([
    { title: 'Home', sections: [section('print-2')], footer: [section('print-2-2')] },
    { title: 'About', sections: [] },
  ], '');
  const about = /class="fe-print-contents-item"><a href="#([^"]+)">About<\/a>/.exec(site)?.[1];
  query(about && about !== 'print-2' && about !== 'print-2-2'
    && site.includes(`class="fe-print-page" id="${about}">\n<h1 class="fe-print-title">About</h1>`)
    && (site.match(/ id="print-2"/g) || []).length === 1 && (site.match(/ id="print-2-2"/g) || []).length === 1,
    'Print contents: an entry points to its page even when the original ID belongs to an authored section');

  const svg = '<svg><style/></svg>', external = 'https://example.test/after-svg';
  const code = { id: 'inline-svg', type: 'code', codeMode: 'html', html: `${svg}<a href="${external}">More</a>`,
    layout: { desktop: { area: [1, 1, 2, 5] }, mobile: { area: [1, 1, 2, 5] } } };
  const withSvg = printSiteHtml([
    { title: 'Home', sections: [{ ...section('intro'), blocks: [code] }, section('print-2')] },
    { title: 'About', sections: [] },
  ], '');
  query(withSvg.includes(svg) && (withSvg.match(/ id="print-2"/g) || []).length === 1
    && withSvg.includes('href="#print-2-2">About</a>')
    && withSvg.includes('class="fe-print-page" id="print-2-2">'),
    'Print contents: a self-closing SVG style in an HTML Code block leaves the next section ID reserved');
  query(withSvg.includes(`href="${external}" data-print-href="example.test/after-svg"`),
    'Print links: an external link after a self-closing SVG style in an HTML Code block is annotated');

  for (const raw of ['<!-- </style><template> -->', '<!--<![CDATA[-->', '<![CDATA[<!--]]>', ...earlyCommentEnds]) {
    const style = `<svg><style>${raw}</style></svg>`;
    const withStyle = printSiteHtml([
      { title: 'Home', sections: [{ ...section('intro'), blocks: [
        { ...code, html: `${style}<a id="print-2" href="https://example.test/after">More</a>` },
      ] }] },
      { title: 'About', sections: [] },
    ], '');
    query(withStyle.includes(style) && (withStyle.match(/ id="print-2"/g) || []).length === 1
      && withStyle.includes('href="#print-2-2">About</a>') && withStyle.includes('class="fe-print-page" id="print-2-2">')
      && withStyle.includes('<a id="print-2" href="https://example.test/after" data-print-href="example.test/after">More</a>'),
      `Print Site: ${raw} in an SVG style leaves the authored ID reserved and the following link annotated`);
  }
};
