import { htmlMarkdown, pageMarkdown } from '../../../app/src/export-markdown.js';
import { linkMarkdown } from '../../../app/src/md-export-links.js';
import { tableMarkdown } from '../../../app/src/md-export-text.js';

export default ({ query }) => {
  const href = `https://example.com/(a)"'\\<b>?q=x y&n=%28#part|one`;
  const target = 'https://example.com/%28a%29%22%27%5C%3Cb%3E?q=x%20y&n=%28#part%7Cone';
  const table = (a) => `<table><tr><th>Link</th></tr><tr><td>${a}</td></tr></table>`;
  const link = `<a title="see > this href='/wrong'" href='${href.replaceAll("'", '&#39;').replaceAll('&n=', '&amp;n=')}'>Guide</a>`;
  const page = (blocks) => pageMarkdown({ title: 'Page', sections: [{ blocks }] });
  const text = (html) => ({ type: 'text', html });
  const button = (href) => ({ type: 'button', label: 'Guide', href });
  const image = (href) => ({ type: 'image', alt: 'Guide', src: '/map.png', href });
  const is = (name, got, want) => query(got === want, `${name}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);

  is('Markdown Button destination', linkMarkdown('Guide', href), `[Guide](${target})`);
  is('Markdown Text link with a quoted tag', htmlMarkdown(link), `[Guide](${target})`);
  is('Markdown table link with a quoted tag', tableMarkdown(table(link)), `| Link |\n| --- |\n| [Guide](${target}) |`);
  is('Markdown fragment with control characters', linkMarkdown('Guide', '#A\tB\r\nC\x7f'), '[Guide](#A%09B%0D%0AC%7F)');
  is('Markdown fragment with literal entity text', htmlMarkdown('<a href="#A&amp;copy;">Guide</a>'), '[Guide](#A&amp;copy;)');
  let outOfRange;
  try { outOfRange = htmlMarkdown('<a href="#a&#9999999;">Guide</a>'); } catch (e) { outOfRange = String(e); }
  is('Markdown Text link with an out-of-range character reference', outOfRange, '[Guide](#a�)');

  const old = 'java\tscript:example';
  is('Markdown Button drops a refused address', linkMarkdown('Guide', old), 'Guide');
  is('Markdown Text link keeps its words when the address is refused', htmlMarkdown('<a href="javascript&colon;example"><strong>Guide</strong></a>'), '**Guide**');
  is('Markdown table drops a refused address', tableMarkdown(table('<a href="data:text/plain,no">Guide</a>')), '| Link |\n| --- |\n| Guide |');
  is('Markdown table kept as HTML drops a refused address', htmlMarkdown('<table><tr><td colspan="2"><a href="javascript:example">Guide</a></td></tr></table>'), '<table><tr><td colspan="2">Guide</td></tr></table>');
  is('Markdown page keeps the image and words when their links are refused', page([button(old), image(old), text('<p><a href="javascript&#58example">Guide</a></p>')]).split('---\n').at(-1), '\nGuide\n\n![Guide](/map.png)\n\nGuide\n');
};
