// scripts/cases/chrome/md-nested-links.mjs: the Markdown reader (markdown.js) reads a link's text one nested call deeper,
// so 3,000 [ nested in one another overflowed the stack (RangeError) and each level read its whole text again. Past
// 100 levels, deeper links and emphasis stay plain text; up to 100 they read as before.
import { markdownHtml } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`md nested links: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const nest = (d, open = '[', close = '](#b)') => open.repeat(d) + 'x' + close.repeat(d);
  const read = (what, source) => {
    const t = performance.now();
    let html = '';
    try { html = markdownHtml(source); } catch (e) { errors.push(`md nested links: ${what} (${source.length} characters) threw ${e.name}: ${e.message}`); }
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`md nested links: ${what} (${source.length} characters) took ${Math.round(ms)} ms`);
    return html;
  };
  const anchors = (html) => (html.match(/<a /g) || []).length;

  for (const d of [3000, 20000]) {
    same(`${d} nested links read 100 deep`, anchors(read(`${d} nested links`, nest(d))), 100);
    read(`${d} nested links and emphasis`, nest(d, '[*', '*](#b)'));
    read(`${d} nested emphasis and links`, nest(d, '*[', '](#b)*'));
    read(`${d} nested links around emoji`, nest(d, '[😀', '](#b)'));
  }
  // Up to the limit nothing changes; one level past it the innermost link is plain text.
  same('two nested links', markdownHtml('[[x](#a)](#b)').trim(), '<p><a href="#b"><a href="#a">x</a></a></p>');
  same('link with emphasis inside', markdownHtml('**[a *b* c](#c)**').trim(), '<p><strong><a href="#c">a <em>b</em> c</a></strong></p>');
  same('100 nested links', markdownHtml(nest(100)).trim(), `<p>${'<a href="#b">'.repeat(100)}x${'</a>'.repeat(100)}</p>`);
  same('101 nested links', markdownHtml(nest(101)).trim(), `<p>${'<a href="#b">'.repeat(100)}[x](#b)${'</a>'.repeat(100)}</p>`);
  same('emphasis past the limit', markdownHtml(nest(100).replace('x', '*x*')).trim(), `<p>${'<a href="#b">'.repeat(100)}*x*${'</a>'.repeat(100)}</p>`);
  // A run of separate links is not nesting: every one still reads.
  same('20000 links side by side', anchors(read('20000 links side by side', '[x](#b) '.repeat(20000))), 20000);
};
