// scripts/cases/chrome/css-complete-linear.mjs: Custom CSS's completion list (css-complete.js) reads a long text in linear
// time. Comments were dropped with /\/\*[\s\S]*?\*\//g, which from every /* with no */ after it read to the end (a /* inside
// a string is not a comment to the reader, but the regex saw it), and the word at the caret was found with /[\w-]*$/,
// which from every letter of a word read to its end. 50,000 "/*" before a { took about 1.5 s, a word of 80,000 letters
// before a space about 2.5 s in cssContext and 5 s in completeAt. Every text reads as before: a comment as one space, the
// word at the caret ASCII letters, digits, _ and - only, and anything not a string thrown at as before.
import { cssContext, cssSuggest, completeAt } from '../../../app/src/css-complete.js';

// The reading this file replaced (css-complete.js's cssContext and completeAt before), as the oracle for small texts.
const GROUP = /^@(?:-[a-z]+-)?(?:media|supports|container|layer|document|scope|starting-style|keyframes)\b/i;
const beforeContext = (text = '', at = text.length) => {
  const stack = [];
  const holds = () => stack.at(-1) ?? false;
  let seg = 0;
  for (let i = 0; i < at; i++) {
    const c = text[i];
    if (c === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2);
      if (e < 0 || e + 2 > at) return null;
      i = e + 1;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < at && text[j] !== c && text[j] !== '\n') j += text[j] === '\\' ? 2 : 1;
      if (j >= at) return null;
      i = j;
    } else if (c === '{') { stack.push(GROUP.test(text.slice(seg, i).replace(/\/\*[\s\S]*?\*\//g, ' ').trim()) ? holds() : true); seg = i + 1; }
    else if (c === '}') { stack.pop(); seg = i + 1; }
    else if (c === ';') seg = i + 1;
  }
  if (!holds()) return null;
  const s = text.slice(seg, at).replace(/\/\*[\s\S]*?\*\//g, ' '), typed = /[\w-]*$/.exec(s)[0], head = s.slice(0, s.length - typed.length);
  if (!head.trim()) return { kind: 'property', typed };
  const m = /^\s*(-{0,2}[a-z][\w-]*)\s*:([^:]*)$/i.exec(head);
  if (m && /[:\s,(]$/.test(head)) return { kind: 'value', property: m[1].toLowerCase(), typed };
  return null;
};
const beforeComplete = (text, at, pick) => {
  const ctx = beforeContext(text, at), from = at - /[\w-]*$/.exec(text.slice(0, at))[0].length, to = at + /^[\w-]*/.exec(text.slice(at))[0].length;
  const insert = ctx?.kind === 'property' && !/^\s*:/.test(text.slice(to)) ? `${pick}: ` : pick;
  return { text: text.slice(0, from) + insert + text.slice(to), caret: from + insert.length, from, to, insert };
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`css complete linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);
  const threw = (f) => { try { f(); return null; } catch (e) { return `${e.constructor.name}: ${e.message}`; } };

  for (const [text, want] of [
    ['', null],
    ['a{', { kind: 'property', typed: '' }],
    ['a{col', { kind: 'property', typed: 'col' }],
    ['a{b:1;Back-_9', { kind: 'property', typed: 'Back-_9' }],
    ['a{colé', null],
    ['a{col😀', null],
    ['a{color: re', { kind: 'value', property: 'color', typed: 're' }],
    ['a{COLOR :', { kind: 'value', property: 'color', typed: '' }],
    ['a{/* x */col', { kind: 'property', typed: 'col' }],
    ['a{col/* x */', null],
    ['a{color/* x */: r', { kind: 'value', property: 'color', typed: 'r' }],
    ['a{color/*/: r', null],
    ['a{x/**/y', null],
    ['a{"/*" col', null],
    ['@media/* x */ print{a{col', { kind: 'property', typed: 'col' }],
    ['@media/**/print{col', null],
    ['@media print{col', null],
    ['[x="/*"]{col', { kind: 'property', typed: 'col' }],
    ['[x="/*"]{"*/"col', null],
    ['a{/* open', null],
    ['a{"open', null],
    ['a{b}c', null],
    ['@font-face{fo', { kind: 'property', typed: 'fo' }],
  ]) {
    const got = cssContext(text);
    if (j(got) !== j(want)) say(`cssContext(${short(text)}) is ${j(got)}, want ${j(want)}`);
  }
  for (const [text, at, want] of [
    ['a{col', 5, { text: 'a{color: ', caret: 9, from: 2, to: 5, insert: 'color: ' }],
    ['a{col:1', 4, { text: 'a{color:1', caret: 7, from: 2, to: 5, insert: 'color' }],
    ['a{co-l_9x}', 6, { text: 'a{color: }', caret: 9, from: 2, to: 9, insert: 'color: ' }],
    ['a{éco', 5, { text: 'a{écolor', caret: 8, from: 3, to: 5, insert: 'color' }],
    ['bb.cc', 2, { text: 'color.cc', caret: 5, from: 0, to: 2, insert: 'color' }],
  ]) {
    const got = completeAt(text, at, 'color');
    if (j(got) !== j(want)) say(`completeAt(${short(text)}, ${at}) is ${j(got)}, want ${j(want)}`);
  }
  for (const [args, want] of [
    [[{ kind: 'property', typed: 'colo' }], ['color', 'caret-color', 'border-color', 'accent-color', 'background-color']],
    [[{ kind: 'value', property: 'color', typed: 'R' }, 'R', ['Brand', 'RED', 'brand']], ['RED', 'red', 'revert', 'gray', 'Brand', 'brand', 'green', 'orange']],
    [[{ kind: 'value', property: 'display', typed: '' }], ['block', 'inline', 'inline-block', 'flex', 'inline-flex', 'grid', 'inline-grid', 'none']],
    [[null], []],
  ]) {
    const got = cssSuggest(...args);
    if (j(got) !== j(want)) say(`cssSuggest(${j(args)}) is ${j(got)}, want ${j(want)}`);
  }
  // Anything not a string throws, or reads, as before.
  for (const [what, f, want] of [
    ['cssContext of an array', () => cssContext(['a', '{', 'b']), 'TypeError: text.slice(...).replace is not a function'],
    ['completeAt of an array', () => completeAt(['a', '{', 'b'], 3, 'x'), 'TypeError: text.slice(...).replace is not a function'],
    ['cssContext of null', () => cssContext(null), "TypeError: Cannot read properties of null (reading 'length')"],
    ['cssSuggest with a number in the palette', () => cssSuggest({ kind: 'value', property: 'color' }, 'r', [1]), 'TypeError: w.toLowerCase is not a function'],
    ['cssSuggest with an odd lower case', () => cssSuggest({ kind: 'value', property: 'color' }, 'r', [{ toLowerCase: () => 5 }]), 'TypeError: w.toLowerCase(...).startsWith is not a function'],
  ]) {
    const got = threw(f);
    if (got !== want) say(`${what} throws ${j(got)}, want ${j(want)}`);
  }
  // A text that is not a string reads as before: each comment regex is a fresh one (lastIndex 0), the word at the caret is
  // read from what exec would make of it, and a head that is not a string is trimmed under the name it had.
  const lazy = () => ({ 0: '{', length: 1, slice: () => ({ replace: (r) => String(r.lastIndex++) }) });
  for (const [what, f, want] of [
    ['cssContext whose replace reads lastIndex', () => cssContext(lazy()), { kind: 'property', typed: '0' }],
    ['cssContext whose replace reads lastIndex, twice', () => [cssContext(lazy()), cssContext(lazy())], [{ kind: 'property', typed: '0' }, { kind: 'property', typed: '0' }]],
    ['completeAt of an array of one word', () => completeAt(['aa!'], 1, 'x'), { text: 'aa!x', caret: 2, from: 1, to: 1, insert: 'x' }],
    ['completeAt of an array of words', () => completeAt(['a', 'b-c'], 3, 'x'), { text: 'x', caret: 1, from: 0, to: 3, insert: 'x' }],
    ['completeAt of a String object', () => completeAt(new String('a{co-l x'), 6, 'color'), { text: 'a{color:  x', caret: 9, from: 2, to: 6, insert: 'color: ' }],
    ['completeAt whose slice has its own toString', () => completeAt({ length: 2, slice: () => ({ toString: () => 'ab-c', valueOf: () => 'zz' }), indexOf: () => -1 }, 1, 'x'), { text: 'zzxzz', caret: -2, from: -3, to: 5, insert: 'x' }],
    ['cssContext of a Symbol', () => cssContext(Symbol('t')), null],
  ]) {
    const got = f();
    if (j(got) !== j(want)) say(`${what} is ${j(got)}, want ${j(want)}`);
  }
  for (const [what, f, want] of [
    ['completeAt whose slice is a Symbol', () => completeAt({ length: 2, slice: () => Symbol('s'), indexOf: () => -1 }, 1, 'x'), 'TypeError: Cannot convert a Symbol value to a string'],
    ['completeAt whose slice has no prototype', () => completeAt({ length: 2, slice: () => Object.create(null), indexOf: () => -1 }, 1, 'x'), 'TypeError: Cannot convert object to primitive value'],
    ['completeAt whose slice throws in toString', () => completeAt({ length: 2, slice: () => ({ toString() { throw new RangeError('boom'); } }), indexOf: () => -1 }, 1, 'x'), 'RangeError: boom'],
    ['completeAt of a Symbol', () => completeAt(Symbol('t'), 0, 'x'), 'TypeError: text.slice is not a function'],
    ['cssContext whose replace gives a Symbol', () => cssContext({ 0: '{', length: 1, slice: () => ({ replace: () => Symbol('z') }) }), 'TypeError: text.slice(...).replace(...).trim is not a function'],
  ]) {
    const got = threw(f);
    if (got !== want) say(`${what} throws ${j(got)}, want ${j(want)}`);
  }
  const boxed = cssContext(new String('a{/* x */col'));
  if (j(boxed) !== j({ kind: 'property', typed: 'col' })) say(`cssContext of a String object is ${j(boxed)}`);

  // Random texts of comments, strings, braces and words read exactly as the regexes read them.
  const rnd = mulberry32(74);
  const atoms = ['/*', '*/', '/', '*', '/*/', '**/', '{', '}', ';', ':', '"', "'", '\\', '\n', ' ', '\t', 'a', 'Z', '9', '_', '-',
    'color', '@media', '@font-face', '(', ',', 'é', '😀', 'ſ', 'K', ' '];
  let differ = 0;
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let n = Math.floor(rnd() * 30); n > 0; n--) s += atoms[Math.floor(rnd() * atoms.length)];
    const at = Math.floor(rnd() * (s.length + 1));
    for (const [what, got, want] of [
      ['cssContext', cssContext(s), beforeContext(s)],
      [`cssContext at ${at}`, cssContext(s, at), beforeContext(s, at)],
      [`completeAt ${at}`, completeAt(s, at, 'x'), beforeComplete(s, at, 'x')],
    ]) if (j(got) !== j(want) && differ++ < 5) say(`${what} of ${short(s)} is ${j(got)}, want ${j(want)}`);
  }

  const N = 80000, M = 50000;
  for (const [what, f, want] of [
    ['a word of 80,000 letters before a space', () => cssContext(`a{${'b'.repeat(N)} `), null],
    ['a word of 80,000 letters, digits, _ and - before a !', () => cssContext(`a{${'b-_9Z'.repeat(N / 5)}!`), null],
    ['50,000 "/*" in a rule', () => cssContext(`a{${'"/*"'.repeat(M)}`), null],
    ['50,000 \'/*\' before a {', () => cssContext(`${"'/*'".repeat(M)}{b`), { kind: 'property', typed: 'b' }],
    ['50,000 [x="/*"] before a {', () => cssContext(`${'[x="/*"]'.repeat(M)}{b`), { kind: 'property', typed: 'b' }],
    ['completeAt after a word of 80,000 letters', () => completeAt(`a{${'b'.repeat(N)} `, N + 3, 'color').from, N + 3],
    ['completeAt of an array of a word of 80,000 letters and a !', () => completeAt(['a'.repeat(N) + '!'], 1, 'x').from, 1],
    ['completeAt after a word of 80,000 letters and a . outside a rule', () => completeAt(`${'b'.repeat(N)}.`, N + 1, 'color').from, N + 1],
  ]) {
    const t = performance.now();
    const got = f();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} reads ${j(got)}, want ${j(want)}`);
    if (ms > 600) say(`${what} took ${Math.round(ms)} ms`);
  }
};
