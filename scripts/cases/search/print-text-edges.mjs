import { printHrefs } from '../../../app/src/print-clean.js';
import { contentsEntries, contentsHtml } from '../../../app/src/print-contents.js';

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
};
