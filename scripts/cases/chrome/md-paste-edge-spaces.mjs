// scripts/cases/chrome/md-paste-edge-spaces.mjs: rich text pasted into a Markdown field stays fast when a bold, an italic,
// a link or a paragraph holds a long run of &nbsp;, ideographic spaces or <br> between its words. Each found its edge
// spaces with /^(\s*)([\s\S]*?)(\s*)$/ (paragraphs their edge breaks with /(?:\\\n)+$/), which tried the end again from
// every space inside: 40,000 &nbsp; in a bold took 0.8 s and 160,000 about 13 s, the editor frozen meanwhile. Marks still
// hug their words, and edge spaces and breaks still go outside or away.
import { htmlToMarkdown } from '../../../app/src/md-html-paste.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`md paste edge spaces: ${what}`);
  const same = (html, want) => { const got = htmlToMarkdown(html); if (got !== want) say(`${JSON.stringify(html)} gave ${JSON.stringify(got)}, not ${JSON.stringify(want)}`); };

  same('<p>x<b> bold </b>y</p>', 'x **bold** y');
  same('<p><i>\u00a0lean\u00a0</i></p>', '_lean_');
  same('<p>go<a href="https://a.test/"> here </a>now</p>', 'go [here](https://a.test/) now');
  same('<p><b> </b>x</p>', 'x');
  same('<p><b>\u3000</b></p>', '');
  same('<p><s>\u3000gone\u3000</s></p>', '~~gone~~');
  same('<p><b>😀 é</b></p>', '**😀 é**');
  same('<p><br><br>a<br>b<br><br></p>', 'a\\\nb');
  same('<p><br><br></p>', '');
  same('<p>a\\<br></p>', 'a\\\\');
  same('<p><a href="https://a.test/">  </a></p>', '');
  same('', '');

  // 100,000 of each inside one mark or paragraph: one pass from each end.
  const n = 100000;
  for (const [name, html, check] of [
    ['bold', `<b>a${'&nbsp;'.repeat(n)}b</b>`, (md) => md.startsWith('**a') && md.endsWith('b**')],
    ['italic', `<em>a${'\u3000'.repeat(n)}b</em>`, (md) => md.startsWith('_a') && md.endsWith('b_')],
    ['link', `<a href="https://a.test/">a${'&nbsp;'.repeat(n)}b</a>`, (md) => md.startsWith('[a') && md.endsWith('b](https://a.test/)')],
    ['paragraph', `<p>a${'<br>'.repeat(n)}b</p>`, (md) => md.startsWith('a\\\n') && md.endsWith('\\\nb')],
    ['edge breaks', `<p>${'<br>'.repeat(n)}a${'<br>'.repeat(n)}</p>`, (md) => md === 'a'],
  ]) {
    const t = performance.now(), md = htmlToMarkdown(html), ms = performance.now() - t;
    if (!check(md)) say(`the long ${name} came out wrong: ${JSON.stringify(md.slice(0, 20))}…${JSON.stringify(md.slice(-20))}`);
    if (ms > 1000) say(`the ${name} with ${n} spaces or breaks took ${Math.round(ms)} ms`);
  }
};
