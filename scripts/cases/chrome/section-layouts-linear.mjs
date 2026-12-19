// scripts/cases/chrome/section-layouts-linear.mjs: View Layouts (section-layouts.js) reads a Text's words and turns its
// code into a paragraph in one pass. It used to drop tags with /<[^>]+>/g, which read on to the end from every '<' with
// no '>' after it, and to turn <pre> into <p> with regexes that read on to the end from every '<pre' with no '>' or no
// '</pre>' after it, and from every space of a run with no line break, so time grew with the square of the run: 50,000
// '<a' after a heading took about 4 s to pick a layout and 28 s to draw the tiles, and 50,000 '<pre' about 23 s to pick
// one. Words, tiles and picked Texts read as before.
import { words, sectionMix, applyLayout, layoutsPanelHtml } from '../../../app/src/section-layouts.js';

const N = 50000, CAP = 1000;
const text = (html) => ({ id: 't1', type: 'text', html, layout: { desktop: { area: [1, 2, 3, 10] }, mobile: { area: [1, 2, 3, 10] } } });
const section = (html) => ({ id: 's1', rows: { desktop: 8, mobile: 8 }, blocks: [text(html)] });
// The Text's words after a pick of layout 0, as a paragraph alone takes it.
const picked = (html) => {
  const s = section(html), mix = sectionMix(s), b = s.blocks[0];
  applyLayout(s, mix, 0, {}, () => 1, null, () => 'x', () => null);
  return b.html;
};
// What the regexes gave, for short Texts.
const before = (html) => html.replace(/<pre[^>]*>(?:<code[^>]*>)?([\s\S]*?)(?:<\/code>)?<\/pre>/g, (_, t) => `<p>${t.replace(/\s*\n\s*/g, ' ').trim()}</p>`);
const look = () => ({ bg: '#fff', ink: '#000' });

export default ({ errors }) => {
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`section layouts linear: ${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const fast = (what, size, run) => {
    const t = performance.now(), got = run(), ms = performance.now() - t;
    if (ms > CAP) errors.push(`section layouts linear: ${what} (${size} characters) took ${Math.round(ms)} ms`);
    return got;
  };

  const lt = '<'.repeat(N), la = '<a'.repeat(N);
  same(`words: ${N} '<'`, fast(`words: ${N} '<'`, lt.length, () => words(text(lt))), lt);
  same(`words: ${N} '<a'`, fast(`words: ${N} '<a'`, la.length, () => words(text(la))), la);
  const heading = `<h2>${la}</h2>`;
  same(`words: a heading of ${N} '<a'`, fast(`words: a heading of ${N} '<a'`, heading.length, () => words(text(heading))), la);

  // A heading and then the run: the Scrolling turn's words and the tiles keep the run's '<' as words.
  const after = `<h2>x</h2>${la}`, hs = section(after), hmix = sectionMix(hs);
  const tiles = fast(`tiles: a heading then ${N} '<a'`, after.length, () => layoutsPanelHtml(hmix, null, look));
  same('tiles: the heading\'s words, escaped', tiles.includes(`>x ${'&lt;a'.repeat(N)}</span>`), true);
  same('tiles: the Scrolling tile\'s words, escaped', tiles.includes(`>${`x${'&lt;a'.repeat(N)} * `.repeat(3)}</span>`), true);
  fast(`pick: a heading then ${N} '<a'`, after.length, () => applyLayout(hs, hmix, 0, {}, () => 1, null, () => 'x', () => null));
  same('pick: the Scrolling turn\'s words', [hs.blocks[0].type, hs.blocks[0].text], ['scrolling', `x${la} *`]);

  const opens = `<p>x</p>${'<pre>'.repeat(N)}`, unclosed = `<p>x</p>${'<pre'.repeat(N)}`;
  same(`pick: ${N} <pre> with no </pre>`, fast(`pick: ${N} <pre> with no </pre>`, opens.length, () => picked(opens)), opens);
  same(`pick: ${N} '<pre' with no '>'`, fast(`pick: ${N} '<pre' with no '>'`, unclosed.length, () => picked(unclosed)), unclosed);
  const spaces = `<pre>a${' '.repeat(N)}b</pre>`;
  same(`pick: code with ${N} spaces`, fast(`pick: code with ${N} spaces`, spaces.length, () => picked(spaces)), `<p>a${' '.repeat(N)}b</p>`);
  const lines = `<pre><code>${'a \n '.repeat(N)}</code></pre>`;
  same(`pick: code of ${N} lines`, fast(`pick: code of ${N} lines`, lines.length, () => picked(lines)), `<p>${Array(N).fill('a').join(' ')}</p>`);

  same('words: tags, line ends and spaces', [words(text('<p>a</p><p>b<br>c</p>')), words(text('<ul><li>x</li><li>y</li></ul>')), words(text('a<>b')), words(text('<<b>x')), words(text('a > <i>b</i> <')), words(text('x<br  />y<br/ >z'))].join('|'), 'a b c|x y|a<>b|x|a > b <|x yz');
  for (const html of ['<pre>a\n  b</pre>', '<pre class="c"><code>a\n\tb \n</code></pre>', '<pre><code>a</code></pre>', '<pre><code</pre>x', '<pre><code</pre>x</pre>', '<pre>a</code></pre>', '<pre>x\n</code></pre>', '<pre><code>x</pre>', '<pre>a</pre><pre>b\nc</pre>', '<pre>a  b\u00a0\nc</pre><pre>', '<pre>$1 $& \r\n x</pre>', '<prefix>a\nb</pre>', '<p>x</p><pre>a</pre'])
    same(`pick: ${JSON.stringify(html)}`, picked(html), before(html));
};
