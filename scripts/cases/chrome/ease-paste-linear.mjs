// scripts/cases/chrome/ease-paste-linear.mjs: the Custom ease box (ease-paste.js readEase) reads a long paste in linear
// time. The curve was found with /cubic-bezier\s*\(([^)]*)\)/, which scanned to the end of the text from every
// cubic-bezier( with no ) after it, and each number was read with /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/, whose two runs
// of digits split a long run every way before a stray letter failed it. 40,000 cubic-bezier( took about 7 s, a number
// of 40,000 digits and an x about 1.5 s. Every paste reads as before: the first curve a ) closes, its words or the whole
// text split at commas, the same numbers, held and null.
import { readEase } from '../../../app/src/ease-paste.js';

// The regexes this file replaced, as the oracle for small texts.
const NAMES = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1], 'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1] };
const before = (text) => {
  const t = String(text ?? '').trim().toLowerCase(), name = /^(?:[a-z-]*timing-function\s*:\s*)?([a-z-]+)\s*;?$/.exec(t)?.[1];
  if (name && Object.hasOwn(NAMES, name)) return { c: [...NAMES[name]] };
  const parts = (/cubic-bezier\s*\(([^)]*)\)/.exec(t)?.[1] ?? t).split(',').map((p) => p.trim());
  if (parts.length !== 4 || parts.some((p) => !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/.test(p))) return null;
  const raw = parts.map(Number), c = raw.map((v, i) => Math.min(i % 2 ? 2 : 1, Math.max(i % 2 ? -1 : 0, v)));
  return c.some((v, i) => v !== raw[i]) ? { c, held: true } : { c };
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// Same result, -0 and key order included (JSON.stringify would read -0 as 0).
const same = (x, y) => (x === null || y === null ? x === y
  : Object.keys(x).join() === Object.keys(y).join() && x.held === y.held && x.c.length === y.c.length && x.c.every((v, i) => Object.is(v, y.c[i])));

export default ({ errors }) => {
  const say = (what) => errors.push(`ease paste linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  for (const [text, want] of [
    ['cubic-bezier(.42,0,.58,1)', { c: [0.42, 0, 0.58, 1] }],
    ['CUBIC-BEZIER (0, 0, 1, 1)', { c: [0, 0, 1, 1] }],
    ['cubic-bezier\t\n(0,0,1,1)', { c: [0, 0, 1, 1] }],
    ['cubic-bezier (0,0,1,1)', { c: [0, 0, 1, 1] }],
    ['cubic-bezierx(1,2,3,4) cubic-bezier(0,0,1,1)', { c: [0, 0, 1, 1] }],
    ['cubic-bezier(0,0,1,1) cubic-bezier(1,1,0,0)', { c: [0, 0, 1, 1] }],
    ['cubic-bezier(0,0,1 cubic-bezier(1)', null],
    ['cubic-bezier(cubic-bezier(0,0,1,1)', null],
    ['cubic-bezier(0,0,1,1', null],
    ['cubic-bezier(', null],
    ['cubic-bezier()', null],
    ['cubic-bezier 0,0,1,1', null],
    ['0, 0, 1, 1)', null],
    ['animation-timing-function: cubic-bezier(1.5, 0, 0.5, 3);', { c: [1, 0, 0.5, 2], held: true }],
    ['1., 2.5, .5, 1e1', { c: [1, 2, 0.5, 2], held: true }],
    ['-0, +0, 1E2, 1', { c: [0, 0, 1, 1], held: true }],
    ['1.2.3, 0, 1, 1', null],
    ['., 0, 1, 1', null],
    ['1e, 0, 1, 1', null],
    ['ease-in-out', { c: [0.42, 0, 0.58, 1] }],
    ['transition-timing-function: linear;', { c: [0, 0, 1, 1] }],
    ['', null],
    [null, null],
    [undefined, null],
    [0, null],
  ]) {
    const got = readEase(text);
    if (!same(got, want) || !same(got, before(text))) say(`readEase(${short(text)}) is ${j(got)}, want ${j(want)}`);
  }

  // Short random pastes of curve pieces read as the regexes read them.
  const PIECES = ['cubic-bezier', 'CUBIC-BEZIER', 'cubic-bezie', '(', ')', ' ', '\t', '\n', ' ', ',', ',', '0', '1', '9', '.', 'e', '-', '+', 'ease', 'linear', 'timing-function', ':', ';', 'x'];
  const rnd = mulberry32(0xea5e);
  for (let k = 0; k < 20000; k++) {
    let s = '';
    for (let n = 1 + Math.floor(rnd() * 14); n > 0; n--) s += PIECES[Math.floor(rnd() * PIECES.length)];
    const got = readEase(s), want = before(s);
    if (!same(got, want)) { say(`readEase(${short(s)}) is ${j(got)}, the regexes read ${j(want)}`); break; }
  }

  // A text that is not a string is read as before, and a Symbol still throws as before.
  for (const v of [Object.create(null), Symbol('x')]) {
    let a, b;
    try { readEase(v); } catch (e) { a = e; }
    try { before(v); } catch (e) { b = e; }
    if (a?.constructor !== b?.constructor || a?.message !== b?.message) say(`readEase(${String(typeof v)}) threw ${a}, before ${b}`);
  }

  const N = 40000;
  for (const [what, text, want] of [
    ['40,000 cubic-bezier( and no )', 'cubic-bezier('.repeat(N), null],
    ['40,000 cubic-bezier( then a closed curve', `${'cubic-bezier('.repeat(N)}0,0,1,1)`, null],
    ['40,000 cubic-bezier with spaces and no (', `${'cubic-bezier   '.repeat(N)}0,0,1,1`, null],
    ['a number of 60,000 digits and an x', `0,0,1,${'1'.repeat(60000)}x`, null],
    ['a curve with a number of 60,000 digits', `cubic-bezier(0,0,1,${'1'.repeat(60000)})`, { c: [0, 0, 1, 2], held: true }],
  ]) {
    const t = performance.now();
    const got = readEase(text);
    const ms = performance.now() - t;
    if (!same(got, want)) say(`readEase of ${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 800) say(`readEase of ${what} took ${Math.round(ms)} ms`);
  }
};
