// scripts/cases/chrome/ss-search-values-linear.mjs: Search styles by value (ss-search-values.js) reads a drawn view in
// linear time. The view's <button …> and <input …> tags were found with /<(button|input)\b[^>]*>/g, which for a <button
// with no > after it read to the end of the view and then tried again from the next <: 40,000 unclosed <button took about
// 6 s. Every value reads as before.
import { rowValue, valueHits, valueHitHtml } from '../../../app/src/ss-search-values.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`ss-search-values linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => (s.length > 40 ? `${s.slice(0, 12)}... (${s.length})` : s);
  const read = (html, key = 'k', font = false) => rowValue({ view: 'V', key, font }, {}, () => html);

  // A slider's text box, a list's pick, a font row's pick and a group's chosen button, as drawn.
  for (const [html, key, font, want] of [
    ['<input data-ss-set="k" type="text" value="16px">', 'k', false, '16px'],
    ['<button data-ss-select="k"><span>Lato &amp; Co</span>', 'k', false, 'Lato & Co'],
    ['<button data-ss-select="k">  <span>Lato</span>', 'k', false, ''],
    ['<button data-ss-select="k"><span>Lato', 'k', false, ''],
    ['<button data-ss-fontrow="h"><span>Poppins</span>', 'h', true, 'Poppins'],
    ['<button data-ss-select="h"><span>Poppins</span>', 'h', true, ''],
    ['<button data-ss-set="k" aria-label="Off"><button data-ss-set="k" aria-pressed="true" aria-label="On">', 'k', false, 'On'],
    ['<button data-ss-set="k" class="a is-on" data-v="3">', 'k', false, '3'],
    ['<button\ndata-ss-set="k"\nchecked\n>', 'k', false, ''],
    ['<button data-ss-set="k" checked aria-label="$&amp;$`$\'">', 'k', false, "$&$`$'"],
    ['<BUTTON data-ss-set="k" checked aria-label="x">', 'k', false, ''],
    ['<buttons data-ss-set="k" checked aria-label="x">', 'k', false, ''],
    ['<input<button data-ss-set="k" checked aria-label="x">', 'k', false, 'x'],
    ['<button data-ss-set="k" checked aria-label="x"', 'k', false, ''],
    ['<input data-ss-set="a.b" type="text" value="#abc">', 'a.b', false, '#AABBCC'],
    ['<input data-ss-set="k" type="text" value="hsl(0, 100%, 50%)">', 'k', false, '#FF0000'],
    ['', 'k', false, ''],
  ]) {
    const got = read(html, key, font);
    if (got !== want) say(`${j(html)} reads ${j(got)}, want ${j(want)}`);
  }
  const hits = valueHits([{ label: 'Body Size', value: () => '1rem' }, { label: 'Odd', value: () => "$'$&" }], {}, '1 REM');
  if (j(hits.map(valueHitHtml)) !== j(['<span class="ss-find-l">Body Size · <span class="ss-find-v"><mark>1rem</mark></span></span>'])) {
    say(`'1 REM' finds ${j(hits.map(valueHitHtml))}`);
  }

  const N = 40000;
  const draw = (html) => () => html;
  for (const [what, run, want] of [
    ['40,000 unclosed <button', () => read('<button'.repeat(N)), ''],
    ['40,000 unclosed <input after a button that is off', () => read(`<button data-ss-set="k">${'<input '.repeat(N)}`), ''],
    ['10,000 unclosed <button with the key', () => read('<button data-ss-set="k" checked '.repeat(N / 4)), ''],
    ['a search over a view of 40,000 unclosed <button', () => {
      const rows = [{ view: 'V', key: 'k', label: 'A' }, { label: 'B', value: () => '12px' }];
      return j(valueHits(rows, {}, '12', draw('<button'.repeat(N))).map((h) => h.value));
    }, j(['12px'])],
  ]) {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${j(short(String(got)))}, want ${j(short(String(want)))}`);
    if (ms > 250) say(`${what} took ${Math.round(ms)} ms`);
  }
};
