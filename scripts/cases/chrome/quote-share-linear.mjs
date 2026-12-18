// scripts/cases/chrome/quote-share-linear.mjs: Share Quote's Share on X (quote-share.js) counts a long quote in linear
// time. A word that looks like a domain counts as a link unless an @ follows it, and the domain gave back one letter or
// one 'aa.' at a time to look for that @ again from each shorter end, so a quote of 'aa.' 50,000 times before an @ took
// about 2 s and 'x.' before 120,000 letters and an @ about 4 s, each time the post was made (on the canvas, and in the
// page as published). The domain is now taken whole; every quote reads as before. A link's core, its trailing
// punctuation left off, was cut with a regex anchored at the end that tried every start of a punctuation run, so
// 'http://' and 100,000 dots before a letter took about 5 s; it is now read back from the end, and counts as before.
import { xIntent } from '../../../app/src/quote-share.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`quote share linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => (s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const textOf = (href) => decodeURIComponent(/[?&]text=([^&]*)/.exec(href)[1]);
  // The post's text: the whole quote, or its first k characters and an ellipsis.
  const want = (q, k, s = '') => (k === null ? `“${q}”${s ? ` — ${s}` : ''}` : `${`“${Array.from(q).slice(0, k).join('')}`.trimEnd()}…`);

  // Each word stands where the quote is 10 under 280 as plain letters, so a link (23 however short) cuts it and a word
  // that is no link keeps it whole.
  for (const [word, k] of [
    ['aa.bb', 259], ['AA.Bb', 259], ['a-1.cd', 260], ['node.js', 261], ['aa.bb.1', 259], ['aa.bb_', 259],
    ['see a.bc.de', 261], ['http://a.b@c', 266],
    ['aa.bb@c', null], ['ab.cd-ef.gh_ij@', null], ['x.y', null], ['_aa.bb', null], ['aa.bb.@', null], ['.aa.bb', null],
    ['a.ſſ', null], ['go.no@ x', null], ['e@aa.bb', null], ['aa.b-c.dd-@', null],
    // The core ends at the last ASCII letter, digit or /: punctuation, ſ and the Kelvin sign after it are left off.
    ['http://a.b/', 265], ['http://a.b.,!', 264], ['HTTP://AB.CD?!', 266], ['http://ab.cdſ', 266], ['http://ab.cd\u212A', 265],
    ['http://...', 261], ['http://-._~', 261], ['http://x.co/))', 266], ['http://a.b%', 264], ['x.co/a.b,,', 262],
    ['https://a.b/c.;', null],
  ]) {
    const q = `${word} ${'x'.repeat(267 - Array.from(word).length)}`, got = textOf(xIntent(q, '', ''));
    if (got !== want(q, k)) say(`${j(word)} reads ${j(short(got))}, want ${j(short(want(q, k)))}`);
  }

  // Anything else reads as text, as before: a Symbol its name, a toString that throws its own error.
  if (textOf(xIntent(Symbol('s'), '', '')) !== '“Symbol(s)”') say(`a Symbol reads ${j(textOf(xIntent(Symbol('s'), '', '')))}`);
  const boom = new RangeError('boom');
  try { xIntent({ toString() { throw boom; } }, '', ''); say('a throwing toString did not throw'); } catch (e) { if (e !== boom) say(`a throwing toString threw ${e}`); }

  const page = 'https://example.com/p';
  for (const [what, q, s, k] of [
    ["'aa.' 50,000 times before an @", `${'aa.'.repeat(50000)}aa@b.co`, 'Ada', 253],
    ["'x.' and 120,000 letters before an @", `x.${'a'.repeat(120000)}@`, '', 253],
    ['40 runs of 3,200 domain letters, each before an @', `${'a1-b.cd.'.repeat(400)}ef@ `.repeat(40), 'S', 253],
    ["'http://' and 100,000 dots before a letter", `http://${'.'.repeat(100000)}a`, '', 237],
    ["'http://' and 100,000 dots before a letter, with a source", `http://${'.'.repeat(100000)}a`, 'Ada', 237],
    ["a link of 'a', 50,000 ',;' and 'b'", `see https://a${',;'.repeat(50000)}b x`, 'S', 239],
  ]) {
    const t = performance.now();
    const href = xIntent(q, s, page);
    const ms = performance.now() - t;
    if (textOf(href) !== want(q, k)) say(`${what} reads ${j(short(textOf(href)))}, want ${j(short(want(q, k)))}`);
    if (!href.endsWith(`&url=${encodeURIComponent(page)}`)) say(`${what} lost the page link`);
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
  }
};
