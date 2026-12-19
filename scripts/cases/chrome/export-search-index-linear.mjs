// scripts/cases/chrome/export-search-index-linear.mjs: Export Site's search index (export-search-index.js) reads a long
// page and a site of many pages in linear time. pageWords read each tag with
// /<(\/?)([a-zA-Z][\w-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y, which scanned to the end of the page from every '<a' with no
// '>' after it; asked stack.some(...) of every open tag before each text, and built a list of every open tag's name for
// each closer. withSearchIndex asked names.includes once or twice per file. 50,000 '<a' took about 5 s, 50,000 '<a "'
// about 10 s, 50,000 open <div> with a word each about 1.4 s, 25,000 open <div> and 25,000 </p> about 5.5 s, a site of
// 60,000 pages about 2 s. Every page reads as before: the same words, the same '<' kept, the same skipped parts.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pageWords, withSearchIndex, siteSearchIndex, INDEX_FILE, INDEX_SEARCH_SCRIPT, FIND_MARK_SCRIPT } from '../../../app/src/export-search-index.js';
import { decodeExportText, encodeFilePath, exportAttributes, exportRawEnd, exportTags } from '../../../app/src/export-folders.js';
import { escapeHtml } from '../../../app/src/render.js';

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
// withSearchIndex as origin/main wrote it, asking names.includes per file, as the oracle for whole outputs.
function hasSearchField(html) {
  if (typeof html !== 'string') return false;
  for (const tag of exportTags(html)) if (!tag.close && classHasSearch(exportAttributes(tag))) return true;
  return false;
}
function beforeIndex(files, models, names) {
  const searchPages = new Set(files.filter((f) => names.includes(f.name) && hasSearchField(f.text)));
  if (!searchPages.size) return files;
  const index = siteSearchIndex(models, names), listedNames = Object.keys(index.pages);
  const before = (text, add) => { const at = text.lastIndexOf('</body>'); return at < 0 ? text + add : text.slice(0, at) + add + text.slice(at); };
  const out = files.map((f) => {
    if (!names.includes(f.name) || typeof f.text !== 'string') return f;
    let add = `<script>${FIND_MARK_SCRIPT}</script>\n`;
    if (searchPages.has(f)) {
      const links = listedNames.filter((n) => n !== f.name).map((n) => `<a href="${escapeHtml(encodeFilePath(n))}" data-page="${escapeHtml(n)}">${escapeHtml(index.pages[n].label)}</a>`).join('');
      add = `<template class="search-index-pages">${links}</template>\n<script src="${INDEX_FILE}"></script>\n${add}`;
    }
    return { ...f, text: before(f.text, add) };
  });
  const at = out.findIndex((f) => f.name === 'site.css');
  const file = { name: INDEX_FILE, text: `window.__searchIndex = ${JSON.stringify(index)};\n${INDEX_SEARCH_SCRIPT}\n` };
  if (at < 0) out.push(file); else out.splice(at + 1, 0, file);
  return out;
}
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const j = (v) => JSON.stringify(v);
const page = (search) => `<body>${search ? '<div class="search-block">s</div>' : ''}<p>w</p></body>`;
// Whole outputs, NaN and undefined names kept apart, and whether the files came back as the same list.
const whole = (files, f) => {
  try {
    const out = f();
    return `${out === files ? 'same list ' : ''}${JSON.stringify(out, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? `#${v}` : v === undefined ? '#undefined' : v))}`;
  } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; }
};
const fresh = (make) => {
  const one = (index) => { const { site, models: ms, names } = make(); return `${whole(site, () => index(site, ms, names))} names ${j(names)}`; };
  return [one(withSearchIndex), one(beforeIndex)];
};

// An own constructor on an array or changing Array[Symbol.species] disables V8's fast Array.map for the rest of
// the process, even after restoration. Isolate both cases so later deep Markdown pastes retain their stack.
const self = fileURLToPath(import.meta.url);
if (process.argv[1] === self) {
  const errors = [];
  {
    // filter and map read files.constructor (ArraySpeciesCreate) after the names are read.
    const [got, want] = fresh(() => {
      const names = ['a.html'];
      const site = [{ name: 'a.html', text: page(true) }, { name: 'late.html', text: page(true) }];
      Object.defineProperty(site, 'constructor', { get() { names.push('late.html'); return Array; } });
      return { names, models: [{ title: 'A', sections: [] }], site };
    });
    if (got !== want) errors.push(`withSearchIndex with a constructor getter on files that adds a name gives ${got.slice(0, 200)}, want ${want.slice(0, 200)}`);
  }
  // Array[Symbol.species] changed for the run (and put back): a getter there runs inside filter and map.
  {
    const was = Object.getOwnPropertyDescriptor(Array, Symbol.species);
    let names;
    const make = () => {
      names = ['a.html'];
      return { names, models: [{ title: 'A', sections: [] }], site: [{ name: 'a.html', text: page(true) }, { name: 'late.html', text: page(true) }] };
    };
    const one = (index) => {
      const { site, models: ms } = make();
      Object.defineProperty(Array, Symbol.species, { get() { names.push('late.html'); return this; }, configurable: true });
      try { return `${whole(site, () => index(site, ms, names))} names ${j(names)}`; } finally { Object.defineProperty(Array, Symbol.species, was); }
    };
    const got = one(withSearchIndex), want = one(beforeIndex);
    if (got !== want) errors.push(`withSearchIndex with a changed Array[Symbol.species] gives ${got.slice(0, 200)}, want ${want.slice(0, 200)}`);
  }
  console.log(JSON.stringify(errors));
}

export default ({ errors }) => {
  const say = (what) => errors.push(`export search index linear: ${what}`);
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
    const all = whole(files, () => withSearchIndex(files, models, names)), was = whole(files, () => beforeIndex(files, models, names));
    if (all !== was) say(`withSearchIndex with names ${short(names)} gives ${all.slice(0, 120)}, origin/main gave ${was.slice(0, 120)}`);
  }

  // Random sites, names as a list or as one string (includes then finds any part of it), whole outputs as origin/main's.
  const bits = ['a', 'b', 'ab', '.html', ' ', 'é', '😀', 'index.html', 'x'];
  const word = (n) => { let w = ''; for (let m = Math.floor(rnd() * n); m > 0; m--) w += bits[Math.floor(rnd() * bits.length)]; return w; };
  const odd = [1, null, undefined, NaN, { toString: () => 'ab' }];
  let sites = 0;
  for (let i = 0; i < 4000; i++) {
    const list = Array.from({ length: Math.floor(rnd() * 5) }, () => word(3));
    const names = rnd() < 0.5 ? list : word(12);
    const site = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => ({ name: rnd() < 0.1 ? odd[Math.floor(rnd() * odd.length)] : word(4), text: page(rnd() < 0.5) }));
    const sitesModels = list.map((_, k) => ({ title: `T${k}`, sections: [] }));
    const got = whole(site, () => withSearchIndex(site, sitesModels, names)), want = whole(site, () => beforeIndex(site, sitesModels, names));
    if (got !== want && sites++ < 5) say(`withSearchIndex of a random site with names ${short(names)} gives ${got.slice(0, 120)}, origin/main gave ${want.slice(0, 120)}`);
  }

  // A String whose toString throws at its k-th call throws where origin/main threw: it reads tags through the regex, which
  // converts the String at every tag, as before.
  for (let k = 1; k <= 60; k++) {
    const log = (read) => {
      let calls = 0;
      const html = new String('<p>a</p><b x="1">b</b><a');
      html.toString = () => { if (++calls === k) throw new RangeError(`call ${k}`); return String.prototype.toString.call(html); };
      return `${run(() => read(html))} after ${calls} calls`;
    };
    const got = log(pageWords), want = log(before);
    if (got !== want) say(`pageWords of a String throwing at call ${k} is ${got}, want ${want}`);
  }

  // A names list with a getter after the first match: includes stopped at the match, so it must never be read.
  {
    const names = ['index.html'];
    Object.defineProperty(names, 1, { get() { throw new RangeError('read past the match'); }, enumerable: true });
    const site = [{ name: 'index.html', text: page(true) }];
    const got = whole(site, () => withSearchIndex(site, [{ title: 'Home', sections: [] }], names));
    const want = whole(site, () => beforeIndex(site, [{ title: 'Home', sections: [] }], names));
    if (got !== want || got.startsWith('throws')) say(`withSearchIndex with a getter after the match gives ${got.slice(0, 120)}, want ${want.slice(0, 120)}`);
  }

  // A file whose name getter changes names: every file after it asks names itself, as before.
  {
    const names = ['a.html'];
    const site = [{ name: 'a.html', text: page(true) }, { get name() { names.push('b.html'); return 'x.html'; }, text: page(false) }, { name: 'b.html', text: page(false) }];
    const twin = () => [{ ...site[0] }, Object.defineProperties({}, Object.getOwnPropertyDescriptors(site[1])), { ...site[2] }];
    const got = whole(site, () => withSearchIndex(site, [{ title: 'A', sections: [] }], names));
    names.length = 1;
    const again = twin();
    const want = whole(again, () => beforeIndex(again, [{ title: 'A', sections: [] }], names));
    if (got !== want) say(`withSearchIndex with a name getter that changes names gives ${got.slice(0, 160)}, want ${want.slice(0, 160)}`);
  }

  // Code that changes names partway through a pass, where the file check cannot see it: each run gets a fresh site and
  // names, and the whole output (and the names it ends with) matches origin/main's.
  for (const [what, make] of [
    // A model's title that is not a string stays the label; escapeHtml converts it in pass two, and its toString runs.
    ['a title whose toString adds a name', () => {
      const names = ['a.html', 'b.html'];
      const title = { toString() { names.push('late.html'); return 'B'; } };
      return { names, models: [{ title: 'A', sections: [] }, { title, sections: [] }],
        site: [{ name: 'a.html', text: page(true) }, { name: 'late.html', text: page(false) }, { name: 'b.html', text: page(false) }] };
    }],
    // A getter on a place in the files list, which filter and map read.
    ['a getter on files[1] that adds a name', () => {
      const names = ['a.html'];
      const site = [{ name: 'a.html', text: page(true) }, null, { name: 'late.html', text: page(true) }];
      Object.defineProperty(site, 1, { get() { names.push('late.html'); return { name: 'x.html', text: page(false) }; }, enumerable: true });
      return { names, models: [{ title: 'A', sections: [] }], site };
    }],
    // { ...f } in pass two reads symbol keys too.
    ['a symbol getter on a file that adds a name', () => {
      const names = ['a.html', 'b.html'];
      const site = [{ name: 'a.html', text: page(true), get [Symbol('s')]() { names.push('late.html'); return 1; } }, { name: 'late.html', text: page(false) }, { name: 'b.html', text: page(false) }];
      return { names, models: [{ title: 'A', sections: [] }, { title: 'B', sections: [] }], site };
    }],
    ['a files list with a hole', () => {
      const site = [{ name: 'a.html', text: page(true) }];
      site[2] = { name: 'b.html', text: page(false) };
      return { names: ['a.html', 'b.html'], models: [{ title: 'A', sections: [] }, { title: 'B', sections: [] }], site };
    }],
    // names as a string: a Symbol or a RegExp name throws in includes, a number or null converts, as before.
    ['a Symbol name with names as a string', () => ({ names: 'a.html b.html', models: [], site: [{ name: 'a.html', text: page(true) }, { name: Symbol('s'), text: page(false) }] })],
    ['a RegExp name with names as a string', () => ({ names: 'a.html b.html', models: [], site: [{ name: 'a.html', text: page(true) }, { name: /a/, text: page(false) }] })],
    ['a number and null name with names as a string', () => ({ names: 'a.html 1 null', models: [], site: [{ name: 'a.html', text: page(true) }, { name: 1, text: page(false) }, { name: null, text: page(false) }] })],
  ]) {
    const [got, want] = fresh(make);
    if (got !== want) say(`withSearchIndex with ${what} gives ${got.slice(0, 200)}, want ${want.slice(0, 200)}`);
  }

  const out = execFileSync(process.execPath, [self], { encoding: 'utf8', timeout: 30000 });
  for (const error of JSON.parse(out)) say(error);

  const N = 50000, M = N / 2;
  const times = (n, ...parts) => Array.from({ length: n }, () => parts).flat();
  for (const [what, html, want] of [
    ['50,000 <a with no >', '<a'.repeat(N), times(N, '<', 'a')],
    ['50,000 <a " with no >', '<a "'.repeat(N), times(N, '<', 'a "')],
    ["50,000 <a ' and one > (one tag)", `${"<a '".repeat(N)}>x`, ['x']],
    ['50,000 open <div> with a word each', '<div>x'.repeat(N), times(N, 'x')],
    ['25,000 open <div> and 25,000 </p> with a word each', `${'<div>'.repeat(M)}${'</p>x'.repeat(M)}`, times(M, 'x')],
    ['25,000 open <div> closed one by one', `${'<div>x'.repeat(M)}${'</div>y'.repeat(M)}`, [...times(M, 'x'), ...times(M, 'y')]],
    ['25,000 hidden <p> with a word each', '<p hidden>x'.repeat(M), []],
  ]) {
    const t = performance.now();
    const got = pageWords(html);
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`pageWords of ${what} reads ${got.length} parts, not the ${want.length} expected`);
    if (ms > 800) say(`pageWords of ${what} took ${Math.round(ms)} ms`);
  }

  const P = 60000;
  const many = Array.from({ length: P }, (_, i) => `p${i}.html`);
  for (const [what, site, names] of [
    ['60,000 pages', many.map((name) => ({ name, text: '<p>x</p>' })), many],
    // includes on a string finds any part of it; 200,000 'a' and names of up to 49 'a' and a 'b' each took about 4.6 s.
    ['20,000 pages and names as one string of 200,000 a', Array.from({ length: 20000 }, (_, i) => ({ name: `${'a'.repeat(i % 50)}b`, text: '<p>x</p>' })), 'a'.repeat(200000)],
  ]) {
    const t = performance.now();
    const got = withSearchIndex(site, [], names);
    const ms = performance.now() - t;
    if (got !== site) say(`withSearchIndex of ${what} did not give the files back as they were`);
    if (ms > 1000) say(`withSearchIndex of ${what} took ${Math.round(ms)} ms`);
  }
};
