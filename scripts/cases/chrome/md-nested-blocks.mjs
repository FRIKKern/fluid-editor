// scripts/cases/chrome/md-nested-blocks.mjs: the Markdown reader (markdown.js) reads a quote's or list item's body one
// nested blocks call deeper, so 3,000 > or list items nested in one another overflowed the stack (RangeError), and deep
// indented lists read every line below them again at each level. Past 100 levels a deeper quote or list stays plain,
// escaped text as written; up to 100 they read as before.
import { markdownHtml, mapMarkdownDestinations } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`md nested blocks: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const read = (what, source, read = markdownHtml) => {
    const t = performance.now();
    let html = '';
    try { html = read(source); } catch (e) { errors.push(`md nested blocks: ${what} (${source.length} characters) threw ${e.name}: ${e.message}`); }
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`md nested blocks: ${what} (${source.length} characters) took ${Math.round(ms)} ms`);
    return html;
  };
  const count = (html, tag) => html.split(`<${tag}>`).length - 1;
  const lines = (n, line) => Array.from({ length: n }, (_, k) => line(k)).join('\n');

  for (const d of [3000, 20000]) {
    same(`${d} nested quotes read 100 deep`, count(read(`${d} nested quotes`, '> '.repeat(d) + 'x'), 'blockquote'), 100);
    same(`${d} nested lists read 100 deep`, count(read(`${d} nested lists`, '- '.repeat(d) + 'x'), 'ul'), 100);
    read(`${d} nested numbered lists`, '1. '.repeat(d) + 'x');
    read(`${d} quotes and lists`, '> - '.repeat(d) + 'x');
    read(`${d} nested quotes, link destinations`, '> '.repeat(d) + '[a](u)', (s) => mapMarkdownDestinations(s, (u) => u));
  }
  same('1500 indented lists read 100 deep', count(read('1500 indented lists', lines(1500, (k) => '  '.repeat(k) + '- x')), 'ul'), 100);
  same('1500 quote lines read 100 deep', count(read('1500 quote lines', lines(1500, (k) => '>'.repeat(k + 1) + ' x')), 'blockquote'), 100);

  // Up to the limit nothing changes; one level past it the rest is plain text, as written.
  const quotes = (d, inner) => `${'<blockquote>'.repeat(d)}${inner}${'</blockquote>'.repeat(d)}`;
  same('100 nested quotes', markdownHtml('> '.repeat(100) + 'x').replace(/\n/g, ''), quotes(100, '<p>x</p>'));
  same('101 nested quotes', markdownHtml('> '.repeat(101) + 'x').replace(/\n/g, ''), quotes(100, '<p>&gt; x</p>'));
  const items = (d, inner) => `${'<ul><li>'.repeat(d)}${inner}${'</li></ul>'.repeat(d)}`;
  same('100 nested lists', markdownHtml('- '.repeat(100) + 'x').replace(/\n/g, ''), items(100, 'x'));
  same('101 nested lists', markdownHtml('- '.repeat(101) + 'x').replace(/\n/g, ''), items(100, '- x'));
  // Past the limit nothing reads as HTML or a link.
  same('HTML past the limit', markdownHtml('> '.repeat(101) + '<img src=x onerror=alert(1)> [a](javascript:alert(1)) &amp;').replace(/\n/g, ''),
    quotes(100, '<p>&gt; &lt;img src=x onerror=alert(1)&gt; [a](javascript:alert(1)) &amp;amp;</p>'));
  same('HTML in a list past the limit', markdownHtml('- '.repeat(101) + '<script>x</script>').replace(/\n/g, ''), items(100, '- &lt;script&gt;x&lt;/script&gt;'));
  // Quotes and lists side by side are not nesting: every one still reads.
  same('2000 quotes side by side', count(read('2000 quotes side by side', '> '.repeat(60) + ('x\n\n' + '> '.repeat(60)).repeat(2000) + 'x'), 'blockquote'), 2001 * 60);
  same('2000 lists side by side', count(read('2000 lists side by side', ('- '.repeat(60) + 'x\n\n***\n\n').repeat(2000)), 'ul'), 2000 * 60);
  same('a quote, then a list', markdownHtml('> a\n\n- b').replace(/\n/g, ''), '<blockquote><p>a</p></blockquote><ul><li>b</li></ul>');
};
