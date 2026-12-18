// scripts/cases/chrome/html-drop-linear.mjs: a dropped .html file (html-drop.js) reads a long run of tags with no '>' in
// linear time. A tag's unquoted value may hold a '<', so '<a x=<a x=<a x=…' with no '>' is one tag read to the end, and
// the reader started again from every '<a' inside it: 6,000 of them (30 KB) took about 7 s, and time grew with the
// square of the length. A tag that fails marks the places it read, as raw-text end tags already did, so the next tag
// stops where it meets one; the dropped file reads as before.
import { htmlFileBody } from '../../../app/src/html-drop.js';

const fnv = (s, h = 0x811c9dc5) => { for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x1000193) >>> 0; return h; };
const mulberry32 = (s) => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export default ({ errors }) => {
  const say = (what) => errors.push(`html drop linear: ${what}`);
  const N = 6000;

  // Long runs that read to the end from every tag: one walk each. Length and digest are main's output before the change.
  for (const [what, text, length, digest] of [
    ["6,000 '<a x=' with no '>'", '<a x='.repeat(N), 30000, '23b406c5'],
    ["6,000 '</a x=' with no '>'", '</a x='.repeat(N), 36000, 'c55bdea5'],
    ["a <main> holding 6,000 '<p x=<p y='", `<main>${'<p x=<p y='.repeat(N)}`, 60000, '2a2db5c5'],
  ]) {
    const t = performance.now();
    const got = htmlFileBody(null, text);
    const ms = performance.now() - t;
    if (ms > 900) say(`${what} took ${Math.round(ms)} ms`);
    if (got.length !== length || fnv(got).toString(16) !== digest) say(`${what}: got ${got.length} characters (${fnv(got).toString(16)}), want ${length} (${digest})`);
  }

  // Short files read as before: values holding '<', inline events, raw-text end tags, CDATA in svg, regions.
  for (const [text, want] of [
    ['<a x=<a x=>hi', '<a x=<a x=>hi'],
    ['<a x=<a', '<a x=<a'],
    ['<main><p onclick=<p x=y>a</p></main>', '<p x=y>a</p>'],
    ['</script x=<a>t', 't'],
    ['<a x="<b" y=<b>q</b>', '<a x="<b" y=<b>q</b>'],
    ['<svg><![CDATA[<a x=]]><a x=<a>z</svg>w', 'w'],
    ['<body><b x=<b>bold</b></body>', '<b x=<b>bold</b>'],
  ]) {
    const got = htmlFileBody(null, text);
    if (got !== want) say(`${JSON.stringify(text)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
  }

  // 5,000 seeded files of tag pieces: the digest of every output is main's before the change.
  const PIECES = ['<a', '<b', '</a', '<script', '</script', '<style', '<main', '</main', '<article', '</article', '<body', '</body', '<svg', '</svg', '<math', '<![CDATA[', ']]>', '<!--', '-->', ' ', '\t', '=', '"', "'", '>', '/', '/>', 'x', 'onclick', 'on', '<', '\n', '<title', '</title', '<head', '</head', '<p', '</p>', '<form', '</form', '<input', '<html', 'y', '&amp;', '<textarea', '</textarea'];
  const r = mulberry32(84);
  let h = 0x811c9dc5;
  for (let i = 0; i < 5000; i++) {
    const len = 1 + Math.floor(r() * 40);
    let s = '';
    for (let j = 0; j < len; j++) s += PIECES[Math.floor(r() * PIECES.length)];
    h = fnv(`${htmlFileBody(null, s)}\u0000`, h);
  }
  if (h.toString(16) !== '230e9c8d') say(`5,000 seeded files: digest ${h.toString(16)}, want 230e9c8d`);
};
