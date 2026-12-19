// scripts/cases/chrome/md-export-code-span.mjs: Export Markdown writes a Text block's inline code as written
// (export-markdown.js, md-export-text.js). A backslash in a code span is shown, not read, so my_var stays my_var, not
// my\_var, and its spaces stay; a backtick inside takes a longer fence, as a rich paste into a Markdown field writes it
// (md-html-paste.js). In a table cell only | is escaped. Words outside code keep their escapes.
import { htmlMarkdown } from '../../../app/src/export-markdown.js';
import { tableMarkdown } from '../../../app/src/md-export-text.js';
import { htmlToMarkdown } from '../../../app/src/md-html-paste.js';
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`md export code span: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  same('underscore, star and < in code', htmlMarkdown('<p>Set <code>my_var</code> to <code>a*b</code> in <code>&lt;div&gt;</code></p>'), 'Set `my_var` to `a*b` in `<div>`');
  same('brackets in code', htmlMarkdown('<p><code>[x]</code> and [y]</p>'), '`[x]` and \\[y\\]');
  same('a backtick in code', htmlMarkdown('<p>Use <code>a`b</code> here</p>'), 'Use ``a`b`` here');
  same('a code span opening with a backtick', htmlMarkdown('<p><code>`x</code></p>'), '`` `x ``');
  same('bold around code', htmlMarkdown('<p><strong><code>x_1</code></strong> and <em>a_b</em></p>'), '**`x_1`** and *a\\_b*');
  same('code in a list item', htmlMarkdown('<ul><li>Run <code>npm_run</code></li></ul>'), '- Run `npm_run`');
  same('code inside a link', htmlMarkdown('<p><a href="https://a.b/"><code>a_b</code></a></p>'), '[`a_b`](https://a.b/)');
  same('as a rich paste writes it', htmlMarkdown('<p>use <code>x*y</code></p>'), htmlToMarkdown('<p>use <code>x*y</code></p>'));
  same('reads back as the same code', markdownHtml(htmlMarkdown('<p><code>my_var*2</code></p>')), '<p><code>my_var*2</code></p>');
  // Spaces in code are kept, and a reader's padding rule leaves them as written (markdown.js takes one space off each side
  // of a span that starts and ends with one around other characters, and reads a span of spaces alone as written).
  same('repeated spaces', htmlMarkdown('<p><code>a  b</code></p>'), '`a  b`');
  same('a space at each end', htmlMarkdown('<p>x <code> a </code> y</p>'), 'x `  a  ` y');
  same('spaces alone', htmlMarkdown('<p>x <code>   </code> y</p>'), 'x `   ` y');
  same('a space at one end', htmlMarkdown('<p><code> a</code></p>'), '` a`');
  same('a line end in code', htmlMarkdown('<p><code>a\nb</code></p>'), '`a b`');
  for (const code of ['a  b', ' a ', '   ', ' a', '`x ', 'a_b | c']) {
    same(`reads back ${JSON.stringify(code)}`, markdownHtml(htmlMarkdown(`<p><code>${code}</code></p>`)), `<p><code>${code}</code></p>`);
  }
  same('a table cell with a space at each end', tableMarkdown('<table><tr><th>A</th></tr><tr><td><code> a </code></td></tr></table>'), '| A |\n| --- |\n| `  a  ` |');
  same('a table cell', tableMarkdown('<table><tr><th>Name</th></tr><tr><td><code>a_b|c</code> d_e</td></tr></table>'), '| Name |\n| --- |\n| `a_b\\|c` d\\_e |');
};
