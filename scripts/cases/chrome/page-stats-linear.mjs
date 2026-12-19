// scripts/cases/chrome/page-stats-linear.mjs: Page Settings' stats line and the published page's 'n min read' count a
// Text's words and links (page-stats.js readingStats) in one pass. The words dropped <script>/<style> parts with
// /<(script|style)\b[\s\S]*?<\/\1>/gi and tags with /<[^>]*>/g, and the links matched /<a\b[^>]*\bhref.../gi; each read
// to the end of the text from every unclosed <script, every < with no > after it and every <a with no > after it, so a
// long run of them took the square of its length: 100,000 < took about 13 s. Every count reads as before.
import { readingStats } from '../../../app/src/page-stats.js';

const layout = { desktop: { x: 1, y: 1, w: 4, h: 2 } };
const page = (...blocks) => ({ sections: [{ id: 's1', blocks: blocks.map((b, i) => ({ id: `b${i}`, layout, ...b })) }] });
const text = (html) => page({ type: 'text', html });
const stats = (words, links) => JSON.stringify({ words, minutes: Math.max(1, Math.ceil(words / 230)), pictures: 0, links });

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`page stats linear: ${what}: got ${got}, want ${want}`); };
  const fast = (what, model, want) => {
    const t = performance.now();
    const got = JSON.stringify(readingStats(model));
    const ms = performance.now() - t;
    if (ms > 1500) errors.push(`page stats linear: ${what} took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  fast('100,000 < with no >', text('<'.repeat(100000)), stats(0, 0));
  fast('20,000 unclosed <script', text('<script'.repeat(20000)), stats(20000, 0));
  fast('50,000 unclosed <style> then a word', text('<style>a'.repeat(50000)), stats(50000, 0));
  fast('20,000 unclosed <script in a Code block', page({ type: 'code', html: '<script'.repeat(20000) }), stats(20000, 0));
  fast('40,000 <a with no >', text('<a '.repeat(40000)), stats(40000, 0));
  fast('20,000 <a href with no address and no >', text('<a href '.repeat(20000)), stats(40000, 0));
  fast('20,000 <a href=x with no > is one link', text('<a href=x '.repeat(20000)), stats(60000, 1));
  fast('20,000 links', text('<a href="/x">go</a> '.repeat(20000)), stats(20000, 20000));

  same('script and style parts are not words', JSON.stringify(readingStats(text('<p>one</p><script>two three</script><STYLE>four</style><p>five</p>'))), stats(2, 0));
  same('a script part runs to its own close', JSON.stringify(readingStats(text('<script>a</style>b</SCRIPT>c'))), stats(1, 0));
  same('an unclosed script stays and the style after it goes', JSON.stringify(readingStats(text('<script>one <style>two</style> three'))), stats(2, 0));
  same('<scripts> is a tag, not a script part', JSON.stringify(readingStats(text('<scripts>one</scripts>'))), stats(1, 0));
  same('a tag runs to the first > after it', JSON.stringify(readingStats(text('one <b<i> two'))), stats(2, 0));
  same('links in a text', JSON.stringify(readingStats(text('<a href="/a">a</a> <A HREF = \'b\'>b</A> <a href="">c</a> <a name=x>d</a>'))), stats(4, 2));
  same('one <a tag holding two hrefs is one link', JSON.stringify(readingStats(text('<a href=x <a href=y>go</a>'))), stats(1, 1));
  same('an href after the tag\'s > is not its link', JSON.stringify(readingStats(text('<a title=t>x</a> href=y'))), stats(3, 0));
  same('an href address that is itself href', JSON.stringify(readingStats(text('<a href=href=x>go</a>'))), stats(1, 1));
  same('empty and missing html', [readingStats(text('')), readingStats(text(null)), readingStats(text(undefined))].map((s) => JSON.stringify(s)).join('|'), [stats(0, 0), stats(0, 0), stats(0, 0)].join('|'));
};
