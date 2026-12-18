// scripts/cases/chrome/export-markdown-linear.mjs: Export Markdown (export-markdown.js) writes a Text's HTML in one pass.
// Its tables were found by /(<table\b[\s\S]*?<\/table>)/i, which read to the end of the text from every <table with no
// </table> after it; a mark closed late was put into the whole line, a closed link sliced the whole line, and each run of
// words asked the line built by += for its last letter, which copies it whole. So a long run of any of them took the
// square of its length: 40,000 <table took about 2.7 s, 80,000 bold words ending in a space 3.7 s, 160,000 <br> 4.4 s.
// Every page writes as before.
import { htmlMarkdown, pageMarkdown } from '../../../app/src/export-markdown.js';

export default ({ errors }) => {
  const same = (what, got, want) => {
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g !== w) errors.push(`export markdown linear: ${what}: got ${g.slice(0, 200)}, want ${w.slice(0, 200)}`);
  };
  const fast = (what, run, want) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`export markdown linear: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };

  fast('40,000 <table with no </table>', () => htmlMarkdown('<table '.repeat(40000)), '\\<table '.repeat(40000).trimEnd());
  fast('60,000 links on one line', () => htmlMarkdown('<a href="/x">a</a> '.repeat(60000)), '[a](/x) '.repeat(60000).trimEnd());
  fast('80,000 bold words ending in a space', () => htmlMarkdown('<b>a </b>'.repeat(80000)), '**a** '.repeat(80000).trimEnd());
  fast('60,000 words each closing a bold mark', () => htmlMarkdown('a<b>b</b>'.repeat(60000)), 'a**b**'.repeat(60000));
  fast('160,000 words split by spans', () => htmlMarkdown('ab<span>'.repeat(160000)), 'ab'.repeat(160000));
  fast('160,000 line breaks', () => htmlMarkdown('ab<br>'.repeat(160000)), `${'ab\\\n'.repeat(160000)}`.slice(0, -1));
  fast('20,000 nested links', () => htmlMarkdown(`${'<a href="/x">'.repeat(20000)}w${'</a>'.repeat(20000)}`), `${'['.repeat(20000)}w${'](/x)'.repeat(20000)}`);
  fast('a page of 20,000 tables and links', () => pageMarkdown({ title: 'T', sections: [{ id: 's', blocks: [{ id: 't', type: 'text',
    html: '<table><tr><th>h</th></tr><tr><td>c</td></tr></table><p><a href="/x">a</a></p>'.repeat(20000) }] }] }),
    `---\ntitle: T\ndescription: a\nlang: en\n---\n\n${Array(20000).fill('| h |\n| --- |\n| c |\n\n[a](/x)').join('\n\n')}\n`);

  same('a table splits from the words around it', htmlMarkdown('<p>a</p><TABLE x><tr><th>h</th></tr><tr><td>c</td></tr></Table><p>b</p>'),
    'a\n\n| h |\n| --- |\n| c |\n\nb');
  same('a <table with no </table> is words', htmlMarkdown('<table <table'), '\\<table \\<table');
  same('<tablex> is no table', htmlMarkdown('<tablex>a</table>'), 'a');
  same('a table runs to the first </table>', htmlMarkdown('<table><tr><td>a</td></tr></table></table>'), '| a |\n| --- |');
  same('a mark closed late goes before the spaces', htmlMarkdown('a<b>b </b>c'), 'a**b** c');
  same('a link\'s words start where it opened', htmlMarkdown('x <a href="/y">go </a>z'), 'x [go ](/y)z');
  same('an unsafe link keeps its words', htmlMarkdown('a <b>b <a href="javascript:x">c </a></b>d'), 'a **b c** d');
  same('a mark closed with none open goes before the spaces', htmlMarkdown('<b>a</b> <a href="javascript:x">b </a></b>c'), '**a** b** c');
  same('a closed copy link is its words and its text', htmlMarkdown('<a href="copy:hi">Code:</a>'), 'Code: `hi`');
  same('words at a line\'s start stay words', htmlMarkdown('<p>1. a</p><p>  # b</p><h2>x</h2>'), '1\\. a\n\n\\# b\n\n## x');
  same('empty and missing html', [htmlMarkdown(''), htmlMarkdown(null), htmlMarkdown(undefined), htmlMarkdown(new String('<i>a</i>'))], ['', '', '', '*a*']);
};
