// scripts/cases/chrome/page-link-time-linear.mjs: a Content Link card's reading line (page-link-time.js) counts a long
// Text or Accordion block in linear time. Its HTML lost <script> and <style> with /<(script|style)\b[\s\S]*?<\/\1>/gi,
// which scanned to the end from every <script (or <style) never closed, and its tags with /<[^>]*>/g, which scanned to
// the end from every < with no > after it. 50,000 < took about 2 s and 12,500 unclosed <script about 1 s. The words are
// counted as before: a closed script or style is left out, an unclosed one is not, and a < with no > after it stays.
import { pageWords, readingLine } from '../../../app/src/page-link-time.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`page link time linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const page = (...blocks) => ({ sections: [{ blocks }] });
  const text = (html) => ({ type: 'text', html });
  const accordion = (description) => ({ type: 'accordion', items: [{ title: 'Title', description }] });

  for (const [html, want] of [
    ['', 0],
    ['one <b>two</b> three', 3],
    ['a<script>x y z</script>b', 2],
    ['a<SCRIPT>x y</script>b', 2],
    ['a<script>x</style> y', 3],
    ['a<style>x</style><script>y</script>b', 2],
    ['a<script>x</script c> y', 3],
    ['a<script <script>x</script> y', 2],
    ['a<scriptx>b</scriptx> c', 3],
    ['a < b', 2],
    ['a <b c', 3],
    ['a <i>b</i> <c d', 4],
  ]) {
    const got = pageWords(page(text(html)));
    if (got !== want) say(`pageWords of the Text ${short(html)} is ${got}, want ${want}`);
  }

  const N = 100000, M = N / 4, words = ' word'.repeat(60);
  for (const [what, html, want] of [
    ['100,000 < then 60 words', `${'<'.repeat(N)}${words}`, 60],
    ['60 words then 100,000 <', `${words} ${'<'.repeat(N)}`, 60],
    ['100,000 < before a tag', `${'<'.repeat(N)}b>${words}`, 60],
    ['25,000 unclosed <script then 60 words', `${'<script'.repeat(M)}${words}`, 60 + M],
    ['25,000 unclosed <STYLE> then 60 words', `${'<STYLE>'.repeat(M)}${words}`, 60],
    ['25,000 unclosed <script> and a closed <style>', `${'<script>'.repeat(M)}<style>x y</style>${words}`, 60],
    ['25,000 closed <script>', `${'<script>x</script>'.repeat(M)}${words}`, 60],
    ['25,000 <a with no >', `${'<a '.repeat(M)}`, M],
  ]) {
    for (const [where, model] of [['Text', page(text(html))], ['Accordion', page(accordion(html))]]) {
      const t = performance.now();
      const got = pageWords(model);
      const ms = performance.now() - t;
      const w = want + (where === 'Accordion' ? 1 : 0);
      if (got !== w) say(`pageWords of one ${where} block of ${what} is ${got}, want ${w}`);
      if (ms > 250) say(`pageWords of one ${where} block of ${what} took ${Math.round(ms)} ms`);
    }
  }

  const t = performance.now();
  const line = readingLine(page(text(`${'<'.repeat(N)}${' word'.repeat(500)}`), text(`${'<script'.repeat(M)}`)), 'nb');
  const ms = performance.now() - t;
  if (line !== '111 min lesing') say(`readingLine of 100,000 <, 500 words and 25,000 <script is ${j(line)}, want "111 min lesing"`);
  if (ms > 250) say(`readingLine of 100,000 <, 500 words and 25,000 <script took ${Math.round(ms)} ms`);
};
