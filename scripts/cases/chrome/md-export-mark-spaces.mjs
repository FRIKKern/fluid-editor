// scripts/cases/chrome/md-export-mark-spaces.mjs: Export Markdown keeps a Text block's bold, italic and strike when a
// space sits at the mark's edge (export-markdown.js, md-export-text.js). A reader takes '**word **' as two stars, not
// bold, so the spaces go outside the mark and a mark around nothing is dropped, as a rich paste into a Markdown field
// writes it (md-html-paste.js). The same in a table cell.
import { htmlMarkdown } from '../../../app/src/export-markdown.js';
import { tableMarkdown } from '../../../app/src/md-export-text.js';
import { htmlToMarkdown } from '../../../app/src/md-html-paste.js';
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`md export mark spaces: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  same('a space before the bold ends', htmlMarkdown('<p><strong>word </strong>next</p>'), '**word** next');
  same('a space after the bold starts', htmlMarkdown('<p>a<b> b</b></p>'), 'a **b**');
  same('italic with a space at each end', htmlMarkdown('<p>x<em> y </em>z</p>'), 'x *y* z');
  same('strike', htmlMarkdown('<p><s>old </s>new</p>'), '~~old~~ new');
  same('nested marks', htmlMarkdown('<p>a<strong><em> b </em></strong>c</p>'), 'a ***b*** c');
  same('a mark around a space alone', htmlMarkdown('<p>a<b> </b>c</p>'), 'a c');
  same('an empty mark', htmlMarkdown('<p>a<b></b>c</p>'), 'ac');
  same('at the start of a line', htmlMarkdown('<p><b> 1. x</b></p>'), '**1. x**');
  same('bold around code keeps its space', htmlMarkdown('<p><strong><code>x</code> </strong>y</p>'), '**`x`** y');
  same('a link in bold', htmlMarkdown('<p><b><a href="https://a.b/">go</a> </b>on</p>'), '**[go](https://a.b/)** on');
  same('in a list item', htmlMarkdown('<ul><li><b>Note: </b>read</li></ul>'), '- **Note:** read');
  same('marks without edge spaces stay as they were', htmlMarkdown('<p>a<strong>b</strong>c <em>d</em></p>'), 'a**b**c *d*');
  same('as a rich paste writes it', htmlMarkdown('<p><strong>word </strong>next</p>'), htmlToMarkdown('<p><strong>word </strong>next</p>'));
  same('reads back as bold', markdownHtml(htmlMarkdown('<p><strong>word </strong>next</p>')), '<p><strong>word</strong> next</p>');
  same('reads back as italic', markdownHtml(htmlMarkdown('<p>a<i> b </i>c</p>')), '<p>a <em>b</em> c</p>');
  same('a table cell', tableMarkdown('<table><tr><th>A</th></tr><tr><td><b>Tip: </b>go<em> now</em></td></tr></table>'), '| A |\n| --- |\n| **Tip:** go *now* |');
  same('an empty mark in a cell', tableMarkdown('<table><tr><th>A</th></tr><tr><td>a<b> </b>b</td></tr></table>'), '| A |\n| --- |\n| a b |');
  // Breaks and spaces at a cell's ends go in one pass: a run of them with empty marks between ends fast and whole.
  const cell = (inner) => tableMarkdown(`<table><tr><th>A</th></tr><tr><td>${inner}</td></tr></table>`).split('\n')[2];
  for (const [what, inner] of [['empty marks', '<br><b> </b>'], ['spaces', '<br> ']]) {
    const t1 = Date.now(), got = cell(inner.repeat(26) + 'x');
    same(`breaks and ${what} before a word`, got, '| x |');
    if (Date.now() - t1 > 500) errors.push(`md export mark spaces: 26 breaks and ${what} took ${Date.now() - t1} ms`);
    const t2 = Date.now(), tail = cell('x' + inner.repeat(26));
    same(`a word before breaks and ${what}`, tail, '| x |');
    if (Date.now() - t2 > 500) errors.push(`md export mark spaces: x and 26 breaks and ${what} took ${Date.now() - t2} ms`);
  }
  same('breaks inside a cell stay', cell('<br>a<br><b> </b><br>b<br>'), '| a<br> <br>b |');
  same('typed <br> at a cell\'s end stays words', cell('a &lt;br&gt;'), '| a \\<br> |');
  same('a backslash before a break', cell('a\\<br>'), '| a\\\\ |');
  same('a cell of breaks alone', cell('<br> <br><b> </b>'), '|  |');
  // A long run stays linear: many marks with edge spaces.
  const many = '<p>' + '<b>w </b>'.repeat(5000) + '</p>';
  const t0 = Date.now(), md = htmlMarkdown(many);
  if (md !== Array(5000).fill('**w**').join(' ')) errors.push(`md export mark spaces: 5000 marks: got ${JSON.stringify(md.slice(0, 40))}…`);
  if (Date.now() - t0 > 2000) errors.push(`md export mark spaces: 5000 marks took ${Date.now() - t0} ms`);
};
