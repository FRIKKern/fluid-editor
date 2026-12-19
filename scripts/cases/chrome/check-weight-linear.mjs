// scripts/cases/chrome/check-weight-linear.mjs: Check Page's Long heading row (check-weight.js headingLength) reads a
// long text in linear time. Headings were found with /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi, which scanned to the end
// of the text from every <hN with no '>' after it and from every <hN> never closed by a </hN> of its level, and a
// heading's tags were dropped with /<[^>]*>/g, which scanned to its end from every '<' with no '>' after it. 25,000 <h1
// took about 1.5 s, 25,000 <h2> beside </h1> about 3 s, a heading of 50,000 < about 2 s. Every heading reads as before:
// its level's first closer, case-blind tags, a '<' with no '>' kept as a letter, an entity one letter, spaces one.
import { headingLength } from '../../../app/src/check-weight.js';

// The regex reading this file replaced, as the oracle for small texts.
const before = (h) => {
  let most = 0;
  for (const m of String(h || '').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)) {
    const text = m[2].replace(/<[^>]*>/g, '').replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, '_').replace(/\s+/g, ' ').trim();
    most = Math.max(most, [...text].length);
  }
  return most;
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`check weight linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  for (const [html, want] of [
    ['', 0],
    [null, 0],
    [undefined, 0],
    ['plain words', 0],
    ['<h1>Hello</h1>', 5],
    ['<H1 class="a>b">Hi</h1 >', 5],
    ['<h1>a</H1\n\t>', 1],
    ['<h2>a</h1>bc</h2>', 3],
    ['<h1>a</h2>', 0],
    ['<h1>a<h1>bc</h1>d</h1>', 3],
    ['<h1 <h1>abc</h1>', 3],
    ['<h1x>abc</h1>', 0],
    ['<h1->abc</h1>', 3],
    ['<h1_>abc</h1>', 0],
    ['<h7>abc</h7>', 0],
    ['<h1>abc</h1', 0],
    ['<h1>abc', 0],
    ['<h1', 0],
    ['<h1>a <b>bold</b>  c</h1>', 8],
    ['<h1>a < b <i>c</h1>', 3],
    ['<h1>a > b < c</h1>', 9],
    ['<h1>a > b</h1>', 5],
    ['<h1><<x</h1>', 3],
    ['<h1>&amp;&#38;&#x26;&zz;&zz</h1>', 7],
    ['<h1>$`$&$\'$$$1</h1>', 10],
    ['<h1>  a ﻿b \n</h1>', 3],
    ['<h1>😀é</h1>', 2],
    ['<h1>ab</h1><h2>abcd</h2><h3>abc</h3>', 4],
    [`<h1>${'x'.repeat(94)}</h1>`, 94],
  ]) {
    const got = headingLength(html);
    if (got !== want) say(`headingLength(${short(html)}) is ${got}, want ${want}`);
  }

  // Random texts of tags, closers, entities, spaces and $-patterns read exactly as the regex read them.
  const rnd = mulberry32(52);
  const atoms = ['<h1', '<H2', '<h3>', '</h1', '</H2', '</h3 >', '<h', '</', '<', '>', ' ', '\n', '\t', ' ', '&', '&#1',
    '&ab', ';', 'a', 'x', '1', '_', '-', '$', '$`', "$'", '$&', '😀', '<h1>', '</h1>', '<b>', '"'];
  let differ = 0;
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let n = Math.floor(rnd() * 40); n > 0; n--) s += atoms[Math.floor(rnd() * atoms.length)];
    const got = headingLength(s), want = before(s);
    if (got !== want && differ++ < 5) say(`headingLength(${short(s)}) is ${got}, want ${want}`);
  }

  const N = 50000, M = N / 2;
  for (const [what, html, want] of [
    ['25,000 <h1 with no >', '<h1'.repeat(M), 0],
    ['25,000 <H1 a and one >', `${'<H1 a'.repeat(M)}>`, 0],
    ['25,000 unclosed <h1> and a closed <h2>', `${'<h1>'.repeat(M)}<h2>abc</h2>`, 3],
    ['25,000 <h2> beside </h1>', '<h2></h1>'.repeat(M), 0],
    ['a heading of 50,000 <', `<h1>${'<'.repeat(N)}x</h1>`, N + 1],
    ['a heading of 25,000 <b and one >', `<h1>${'<b'.repeat(M)}>x</h1>`, 1],
    ['25,000 closed headings', '<h1>ab</h1>'.repeat(M), 2],
    ['an opener and 25,000 </h1 with no >', `<h1>${'</h1 \n'.repeat(M)}`, 0],
  ]) {
    const t = performance.now();
    const got = headingLength(html);
    const ms = performance.now() - t;
    if (got !== want) say(`headingLength of ${what} is ${got}, want ${want}`);
    if (ms > 250) say(`headingLength of ${what} took ${Math.round(ms)} ms`);
  }
};
