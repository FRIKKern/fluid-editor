// scripts/cases/chrome/noscript-controls-linear.mjs: the export's scripts-off video controls (noscript.js's nativeControls)
// read a long page in linear time. /<video ([^>]*)><\/video><button …/g read from every "<video " on to the next > (or the
// end), so 40,000 "<video " with no > took about 4 s. A <video with an earlier <video before it and no > between them now
// is skipped: both read on to the same >, so the earlier one decides it. Every page reads exactly as before.
import { nativeControls } from '../../../app/src/noscript.js';

// The reading this file replaced, as the oracle.
const before = (html) => html.replace(/<video ([^>]*)><\/video><button type="button" class="vp-play"/g, '<video controls data-noscript-controls $1></video><button type="button" class="vp-play"');
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`noscript controls linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 80 ? `${s.slice(0, 40)}… (${s.length})` : s);
  const tail = '></video><button type="button" class="vp-play"';
  const player = (attrs) => `<video ${attrs}${tail}>`;

  for (const [html, want] of [
    ['', ''],
    [player('src="a.mp4"'), `<video controls data-noscript-controls src="a.mp4"${tail}>`],
    [player(''), `<video controls data-noscript-controls ${tail}>`],
    [`<video <video src="a.mp4"${tail}>`, `<video controls data-noscript-controls <video src="a.mp4"${tail}>`],
    [`<video x>${player('src="b"')}`, `<video x><video controls data-noscript-controls src="b"${tail}>`],
    [`<video src="a"></video><button type="button" class="vp-other">`, `<video src="a"></video><button type="button" class="vp-other">`],
    [`${player('a')}${player('b')}`, `<video controls data-noscript-controls a${tail}><video controls data-noscript-controls b${tail}>`],
    ['<VIDEO a' + tail, '<VIDEO a' + tail],
  ]) {
    const got = nativeControls(html);
    if (got !== want) say(`${short(html)} reads ${short(got)}, want ${short(want)}`);
    if (before(html) !== want) say(`the oracle reads ${short(html)} as ${short(before(html))}`);
  }

  // Random pages of <video, >, players and their parts read exactly as the regex read them.
  const rnd = mulberry32(183);
  const atoms = ['<video ', '<video', '<video  ', '<video>', '>', '<', ' ', 'a', 'video ', '</video>', tail, '<button type="button" class="vp-play"',
    '></video>', '<button', ' class="vp-play"', 'src="x.mp4"', '"', '\n', 'é', '😀', '<VIDEO '];
  let differ = 0, matched = 0;
  for (let i = 0; i < 30000; i++) {
    let s = '';
    for (let n = Math.floor(rnd() * 24); n > 0; n--) s += atoms[Math.floor(rnd() * atoms.length)];
    const got = nativeControls(s), want = before(s);
    if (got !== want && differ++ < 5) say(`${short(s)} reads ${short(got)}, want ${short(want)}`);
    if (want !== s) matched++;
  }
  if (matched < 1000) say(`only ${matched} random pages had a player to change, want at least 1000`);

  // Long pages: each reads as the oracle reads it (the oracle is timed apart, on pages it reads fast) and in linear time.
  const N = 40000;
  for (const [what, html, want] of [
    ['40,000 "<video " with no >', '<video '.repeat(N), '<video '.repeat(N)],
    ['40,000 "<video a" with no >', '<video a'.repeat(N), '<video a'.repeat(N)],
    ['30,000 "<video xxxxx" then a >', `${'<video xxxxx'.repeat(30000)}>`, `${'<video xxxxx'.repeat(30000)}>`],
    ['40,000 "<video " then a player', `${'<video '.repeat(N)}src="a"${tail}>`, `<video controls data-noscript-controls ${'<video '.repeat(N - 1)}src="a"${tail}>`],
    ['300,000 letters then a <video', `${'a'.repeat(300000)}<video `, `${'a'.repeat(300000)}<video `],
    ['40,000 runs of 10 letters and a <video', `${'>aaaaaaaaaa<video '.repeat(N)}`, `${'>aaaaaaaaaa<video '.repeat(N)}`],
    ['20,000 players', player('src="a"').repeat(20000), `<video controls data-noscript-controls src="a"${tail}>`.repeat(20000)],
  ]) {
    const t = performance.now();
    const got = nativeControls(html);
    const ms = performance.now() - t;
    if (got !== want) say(`${what} reads ${short(got)}, want ${short(want)}`);
    if (ms > 600) say(`${what} took ${Math.round(ms)} ms`);
  }
};
