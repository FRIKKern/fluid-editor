// scripts/cases/chrome/export-srcset-linear.mjs: Export's phone copies (export-srcset.js withPhoneCopies) read a long
// page in linear time. The <img> tags were found with /<img\b[^>]*>/gi, which scanned to the end of the page from every
// <img with no > after it: 25,000 of them took about 3 s, 25,000 <IMG after a real tag about 5 s. Every page gets the
// same srcset as before: a tag runs from <img to the first > after it, an unclosed one stays as written, a tag with a
// srcset of its own or no phone copy stays, and $ in a copy's address is kept as typed.
import { withPhoneCopies, PHONE_WIDTH } from '../../../app/src/export-srcset.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`export srcset linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  const COPIES = { a: { src: 'B', width: 2400 }, 'a&b': { src: '$&"<', width: 3000 } };
  const SET = ` srcset="B ${PHONE_WIDTH}w, a 2400w" sizes="100vw"`;
  const SET2 = ` srcset="$&amp;&quot;&lt; ${PHONE_WIDTH}w, a&amp;b 3000w" sizes="100vw"`;
  for (const [html, want] of [
    ['', ''],
    ['<p>x</p>', '<p>x</p>'],
    ['<img src="a">', `<img src="a"${SET}>`],
    ['<IMG alt="" src="a" />', `<IMG alt="" src="a"${SET} />`],
    ['<img src="a&amp;b">', `<img src="a&amp;b"${SET2}>`],
    ['<img src="a" srcset="c 1x">', '<img src="a" srcset="c 1x">'],
    ['<img src="z">', '<img src="z">'],
    ['<imgx src="a">', '<imgx src="a">'],
    ['<img_ src="a">', '<img_ src="a">'],
    ['<img-a src="a">', `<img-a src="a"${SET}>`],
    ['<img src="a"', '<img src="a"'],
    ['<img <img src="a">', `<img <img src="a"${SET}>`],
    ['<img src="a">x<img src="a"', `<img src="a"${SET}>x<img src="a"`],
    ['<img\nsrc="a">\n<img src="a">', `<img\nsrc="a"${SET}>\n<img src="a"${SET}>`],
    ['<img alt=">" src="a">', '<img alt=">" src="a">'],
  ]) {
    const got = withPhoneCopies(html, COPIES);
    if (got !== want) say(`withPhoneCopies(${short(html)}) is ${short(got)}, want ${short(want)}`);
  }
  if (withPhoneCopies('<img src="a">', {}) !== '<img src="a">') say('no copies changed the page');
  if (withPhoneCopies(new String('<img src="a">'), COPIES) !== `<img src="a"${SET}>`) say('a String object page lost its srcset');
  for (const bad of [null, undefined, 5]) {
    let threw = false;
    try { withPhoneCopies(bad, COPIES); } catch (e) { threw = e instanceof TypeError; }
    if (!threw) say(`withPhoneCopies(${String(bad)}) did not throw a TypeError`);
  }

  const M = 25000;
  for (const [what, html, want] of [
    ['25,000 unclosed <img', `${'<img '.repeat(M)}x`, `${'<img '.repeat(M)}x`],
    ['a tag and 25,000 unclosed <IMG', `<img src="a">${'<IMG'.repeat(M)}`, `<img src="a"${SET}>${'<IMG'.repeat(M)}`],
    ['25,000 tags and an unclosed <img', `${'<img src="a">'.repeat(M)}<img src="a"`, `${`<img src="a"${SET}>`.repeat(M)}<img src="a"`],
  ]) {
    const t = performance.now();
    const got = withPhoneCopies(html, COPIES);
    const ms = performance.now() - t;
    if (got !== want) say(`withPhoneCopies of ${what} is ${short(got)}, want ${short(want)}`);
    if (ms > 250) say(`withPhoneCopies of ${what} took ${Math.round(ms)} ms`);
  }
};
