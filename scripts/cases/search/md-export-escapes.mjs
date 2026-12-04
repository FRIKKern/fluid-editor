// scripts/cases/search/md-export-escapes.mjs: Export Markdown keeps words as words (export-markdown.js, md-export-text.js;
// ours). A paragraph that starts with '1984.', '# ', '- ' or '> ' stays a paragraph, typed < and ~ stay text, in a table
// cell too; a real heading, list and line break are written as before.
import { htmlMarkdown } from '../../../app/src/export-markdown.js';
import { tableMarkdown } from '../../../app/src/md-export-text.js';

export default ({ query }) => {
  for (const [html, want] of [
    ['<p>1984. A good year</p>', '1984\\. A good year'],
    ['<p># 1 seller</p>', '\\# 1 seller'],
    ['<p>- dash</p>', '\\- dash'],
    ['<p>&gt; x</p>', '\\> x'],
    ['<p>3.5 kg of tea</p>', '3.5 kg of tea'],
    ['<p>a<br>2. b</p>', 'a\\\n2\\. b'],
    ['<p>&lt;b&gt;bold&lt;/b&gt; and ~~x~~</p>', '\\<b>bold\\</b> and \\~\\~x\\~\\~'],
    ['<h2>Hi</h2><ul><li>a</li></ul>', '## Hi\n\n- a'],
    ['<ol><li>1984. x</li></ol>', '1. 1984\\. x'],
    ['<p>A <s>gone</s> word</p>', 'A ~~gone~~ word'],
  ]) {
    const got = htmlMarkdown(html);
    query(got === want, `htmlMarkdown(${JSON.stringify(html)}): want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
  }
  const table = tableMarkdown('<table><tr><th>A</th></tr><tr><td>&lt;i&gt; ~x~</td></tr></table>');
  query(table === '| A |\n| --- |\n| \\<i> \\~x\\~ |', `tableMarkdown keeps a cell's < and ~ as text: got ${JSON.stringify(table)}`);
};
