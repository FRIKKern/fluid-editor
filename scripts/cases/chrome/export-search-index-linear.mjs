// scripts/cases/chrome/export-search-index-linear.mjs: Export Site's search index (export-search-index.js) reads a long
// page and a site of many pages in linear time. pageWords read each tag with
// /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y, which scanned to the end of the page from every '<a' with no
// '>' after it; asked stack.some(...) of every open tag before each text, and built a list of every open tag's name for
// each closer. withSearchIndex asked names.includes once or twice per file. 50,000 '<a' took about 5 s, 50,000 '<a "'
// about 10 s, 50,000 open <div> with a word each about 1.4 s, 25,000 open <div> and 25,000 </p> about 5.5 s, a site of
// 60,000 pages about 2 s. Every page reads as before: the same words, the same '<' kept, the same skipped parts.
import { pageWords, withSearchIndex } from '../../../app/src/export-search-index.js';
import { decodeExportText, exportAttributes, exportRawEnd } from '../../../app/src/export-folders.js';

// The reading this file replaced, as the oracle for small pages.
const SKIP_TAGS = new Set(['script', 'style', 'textarea', 'select', 'template', 'noscript']);
const RAW_TAGS = new Set(['script', 'style', 'textarea', 'noscript']);
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;
const classHasSearch = (attrs) => attrs.get('class')?.split(/[\t\n\f\r ]+/).includes('search-block');
function before(html) {
  const out = [], stack = [];
  let i = 0;
  const skipping = () => stack.some((t) => t.skip);
  while (i < html.length) {
    const lt = html.indexOf('<', i), text = html.slice(i, lt < 0 ? html.length : lt);
    if (text.trim() && !skipping()) out.push(decodeExportText(text));
    if (lt < 0) break;
    if (html.startsWith('<!--', lt)) { const end = html.indexOf('-->', lt + 4); i = end < 0 ? html.length : end + 3; continue; }
    TAG.lastIndex = lt;
    const m = TAG.exec(html);
    if (!m) { if (!skipping()) out.push('<'); i = lt + 1; continue; }
    i = TAG.lastIndex;
    const name = m[2].toLowerCase(), attrs = m[3];
    if (m[1]) { const at = stack.map((t) => t.name).lastIndexOf(name); if (at >= 0) stack.length = at; continue; }
    if (RAW_TAGS.has(name)) { i = exportRawEnd(html, name, i); continue; }
    const foreign = name === 'svg' || name === 'math' || stack.at(-1)?.foreign;
    if (VOID_TAGS.has(name) || (foreign && /\/\s*$/.test(attrs))) continue;
    const named = exportAttributes({ attrs });
    const skip = SKIP_TAGS.has(name) || named.has('hidden') || classHasSearch(named);
    stack.push({ name, skip, foreign });
  }
  return out;
}
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`export search index linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const run = (f) => { try { return j(f()); } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

  for (const [html, want] of [
    ['', []],
    ['plain words', ['plain words']],
    ['<p>a</p> <b>b</b>', ['a', 'b']],
    ['<a', ['<', 'a']],
    ['a <a b', ['a ', '<', 'a b']],
    ['<a title="x>y">t</a>', ['t']],
    ["<a title='x>y'>t</a>", ['t']],
    ['<a title="x>t', ['<', 'a title="x>t']],
    ['<A-b_1 x>t', ['t']],
    ['<1>t', ['<', '1>t']],
    ['</>t', ['<', '/>t']],
    ['</ p>t', ['<', '/ p>t']],
    ['<div hidden>x<p>y</p></div>z', ['z']],
    ['<div class="a search-block">x</div>z', ['z']],
    ['<div>a<p>b</div>c', ['a', 'b', 'c']],
    ['<p>a</div>b', ['a', 'b']],
    ['<template>a<p>b</p></template>c', ['c']],
    ['<template>a</p>b', []],
    ['<style>a<p>b</style>c', ['c']],
    ['<svg><path/>a</svg>b', ['a', 'b']],
    ['<svg><g/>a</g>b', ['a', 'b']],
    ['<!-- a -->b<!--c', ['b']],
    ['<br>a&amp;b<hr>', ['a&b']],
    ['<__proto__>a', ['<', '__proto__>a']],
    ['<constructor>a<toString>b</constructor>c', ['a', 'b', 'c']],
  ]) {
    const got = run(() => pageWords(html));
    if (got !== j(want)) say(`pageWords(${short(html)}) is ${got}, want ${j(want)}`);
  }

  // Not a string: as before, a String reads as its text, nothing with no length reads as no words, a list throws.
  for (const html of [null, undefined, 0, 7, Symbol('s'), {}, { toString: () => '<p>x</p>' }, new String('<p>a</p><a "> b'), new String(''), ['<p>'], []]) {
    const got = run(() => pageWords(html)), want = run(() => before(html));
    if (got !== want) say(`pageWords(${typeof html === 'symbol' ? 'Symbol()' : short(html)}) is ${got}, want ${want}`);
  }

  // Random pages of tags, quotes, closers, comments, skipped parts and entities read exactly as the regex read them.
  const rnd = mulberry32(85);
  const atoms = ['<', '>', '/', '</', '<a', '<A', '<div', '</div', '<p', '</p', '<b>', '</b>', '<svg', '</svg', '<math',
    '<path/', '<br', '<style>', '</style>', '<template>', '</template', '<select>', '<!--', '-->', '"', "'", '=', ' ',
    '\n', '\t', ' hidden', ' class="search-block"', "class='x search-block'", 'a', 'x', '1', '_', '-', '&amp;', '&#x41;',
    '<1', '<-', '<a-b_1', 'é', '😀', ' / ', '/>', '<__proto__>', '</__proto__>', '<constructor>', '</toString>'];
  let differ = 0;
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let n = Math.floor(rnd() * 40); n > 0; n--) s += atoms[Math.floor(rnd() * atoms.length)];
    const got = run(() => pageWords(s)), want = run(() => before(s));
    if (got !== want && differ++ < 5) say(`pageWords(${short(s)}) is ${got}, want ${want}`);
  }

  // withSearchIndex: names that are not a list, or hold NaN, holes or a name twice, read as before.
  const page = (search) => `<body>${search ? '<div class="search-block">s</div>' : ''}<p>w</p></body>`;
  const models = [{ title: 'Home', sections: [] }, { title: '', sections: [] }, null];
  const files = [{ name: 'index.html', text: page(true) }, { name: 'site.css', text: '' }, { name: 'about.html', text: page(false) },
    { name: NaN, text: page(true) }, { name: 'x.html', text: 5 }];
  // Each file as name:the pages its Search Field lists, +mark when it marks ?find= words (as origin/main gives them).
  const sum = (out) => out.map((f) => `${String(f.name)}${typeof f.text === 'string' ? `:${(f.text.match(/data-page="[^"]*"/g) || []).join(',')}${f.text.includes('__searchFind') ? '+mark' : ''}` : ''}`).join(' ');
  const plain = 'index.html:data-page="about.html"+mark site.css: search-index.js: about.html:+mark NaN: x.html';
  for (const [names, want] of [
    [['index.html', 'about.html'], plain],
    [['about.html', 'index.html', 'index.html'], plain],
    [[NaN, 'index.html'], 'index.html:+mark site.css: search-index.js: about.html: NaN:data-page="index.html"+mark x.html'],
    [(() => { const a = []; a[1] = 'index.html'; return a; })(), 'index.html:+mark site.css: search-index.js: about.html: NaN: x.html'],
    [[NaN], 'index.html: site.css: search-index.js: about.html: NaN:+mark x.html'],
    [[], 'index.html: site.css: about.html: NaN: x.html'],
    ['index.html about.html', 'index.html:+mark site.css: search-index.js: about.html:+mark NaN: x.html'],
    [null, "throws TypeError: Cannot read properties of null (reading 'includes')"],
    [undefined, "throws TypeError: Cannot read properties of undefined (reading 'includes')"],
    [new Set(['index.html']), 'throws TypeError: names.includes is not a function'],
  ]) {
    let got;
    try { got = sum(withSearchIndex(files, models, names)); } catch (e) { got = `throws ${e?.constructor?.name}: ${e?.message}`; }
    if (got !== want) say(`withSearchIndex with names ${short(names)} is ${got}, want ${want}`);
  }

  const N = 50000, M = N / 2;
  for (const [what, html, want] of [
    ['50,000 <a with no >', '<a'.repeat(N), N * 2],
    ['50,000 <a " with no >', '<a "'.repeat(N), N * 2],
    ["50,000 <a ' and one > (one tag)", `${"<a '".repeat(N)}>x`, 1],
    ['50,000 open <div> with a word each', '<div>x'.repeat(N), N],
    ['25,000 open <div> and 25,000 </p> with a word each', `${'<div>'.repeat(M)}${'</p>x'.repeat(M)}`, M],
    ['25,000 open <div> closed one by one', `${'<div>x'.repeat(M)}${'</div>y'.repeat(M)}`, N],
    ['25,000 hidden <p> with a word each', '<p hidden>x'.repeat(M), 0],
  ]) {
    const t = performance.now();
    const got = pageWords(html).length;
    const ms = performance.now() - t;
    if (got !== want) say(`pageWords of ${what} reads ${got} parts, want ${want}`);
    if (ms > 800) say(`pageWords of ${what} took ${Math.round(ms)} ms`);
  }

  const P = 60000;
  const many = Array.from({ length: P }, (_, i) => `p${i}.html`);
  const t = performance.now();
  const got = withSearchIndex(many.map((name) => ({ name, text: '<p>x</p>' })), [], many);
  const ms = performance.now() - t;
  if (got.length !== P) say(`withSearchIndex of 60,000 pages gives ${got.length} files`);
  if (ms > 1000) say(`withSearchIndex of 60,000 pages took ${Math.round(ms)} ms`);
};
