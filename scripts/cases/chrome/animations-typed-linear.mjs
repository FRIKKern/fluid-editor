// scripts/cases/chrome/animations-typed-linear.mjs: a number typed into an Animations field (animations.js typed) reads in
// linear time. The number was read with /^(-?\d*\.?\d+)\s*(%|px|°|s)?$/, where \d* and \d+ could split a run of
// digits at every place, so digits before a letter, a point with no digit after it or spaces and a stray letter were
// tried at every split: 30,000 digits and an x took about 1.7 s. The number is now digits, or digits, a point and
// digits: one split. Every text reads as before: the same number, the same unit, the same null, the same TypeError.
import { typed } from '../../../app/src/animations.js';

// The function this file replaced, as the oracle.
const before = (raw, cur) => {
  const m = String(raw).replace(/,/g, '').trim().replace(/^(-?[\d.]*)(?:%|px|°|s)(?=[\d.])/, '$1').match(/^(-?\d*\.?\d+)\s*(%|px|°|s)?$/);
  if (!m) return null;
  const unit = String(cur).replace(/,/g, '').replace(/^-?[\d.]+/, '');
  const u = m[2] && (m[2] === unit || (m[2] === '%' && unit === 'px') || (m[2] === 'px' && unit === '%')) ? m[2] : unit;
  return `${Number(m[1])}${u}`;
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const outcome = (f, raw, cur) => { try { return { v: f(raw, cur) }; } catch (e) { return { e: e?.constructor?.name, m: e?.message }; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`animations typed linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 60 ? `${s.slice(0, 24)}… (${s.length})` : s);

  for (const [raw, cur, want] of [
    ['5', '0°', '5°'],
    ['0°5', '0°', '5°'],
    ['-1.5', '0px', '-1.5px'],
    ['.5s', '0.3s', '0.5s'],
    ['1.', '0px', null],
    ['.', '0px', null],
    ['-', '0px', null],
    ['', '0px', null],
    ['1.2.3', '0px', null],
    ['1,000px', '0px', '1000px'],
    ['  12 %  ', '0px', '12%'],
    ['12%', '0px', '12%'],
    ['12px', '0%', '12px'],
    ['12s', '0px', '12px'],
    ['12°', '1s', '12s'],
    ['12\t\npx', '0px', '12px'],
    ['12px\n', '0px', '12px'],
    ['12 x', '0px', null],
    ['007', '0', '7'],
    ['1e3', '0px', null],
    ['+1', '0px', null],
    ['--1', '0px', null],
    ['1 %', '0px', '1%'],
    [12, '0°', '12°'],
    [null, '0px', null],
    [undefined, '0px', null],
    [{ toString: () => '7' }, '0s', '7s'],
    [`${'0'.repeat(30)}.5`, '0px', '0.5px'],
  ]) {
    const got = outcome(typed, raw, cur), was = outcome(before, raw, cur);
    if (j(got) !== j(was)) say(`typed(${short(raw)}, ${j(cur)}) is ${j(got)}, before it was ${j(was)}`);
    if (got.v !== want) say(`typed(${short(raw)}, ${j(cur)}) is ${j(got)}, want ${j(want)}`);
  }
  // String() reads a Symbol (Symbol(x)), so it gives null, as before.
  const sym = outcome(typed, Symbol('x'), '0px'), symWas = outcome(before, Symbol('x'), '0px');
  if (j(sym) !== j(symWas) || sym.v !== null) say(`typed(Symbol) is ${j(sym)}, before it was ${j(symWas)}`);
  // A raw whose toString throws throws the same error, once, as before.
  let calls = 0;
  const boom = { toString() { calls++; throw new RangeError('boom'); } };
  const thrown = outcome(typed, boom, '0px');
  if (thrown.e !== 'RangeError' || thrown.m !== 'boom' || calls !== 1) say(`a throwing toString gives ${j(thrown)} after ${calls} calls`);

  // Random texts of digits, points, signs, spaces and units read exactly as the regex read them.
  const rnd = mulberry32(102);
  const atoms = ['0', '1', '9', '00', '.', '-', ',', ' ', '\t', '\n', ' ', ' ', '%', 'px', 'p', '°', 's', 'x', 'e', '+', '١'];
  const curs = ['0px', '0%', '0°', '0.3s', '1,000px', '-2s', '', 'px', '10'];
  let differ = 0, nonNull = 0;
  for (let i = 0; i < 30000; i++) {
    let s = '';
    for (let n = Math.floor(rnd() * 14); n > 0; n--) s += atoms[Math.floor(rnd() * atoms.length)];
    const cur = curs[Math.floor(rnd() * curs.length)];
    const got = typed(s, cur), want = before(s, cur);
    if (got !== null) nonNull++;
    if (got !== want && differ++ < 5) say(`typed(${short(s)}, ${j(cur)}) is ${j(got)}, before it was ${j(want)}`);
  }
  if (nonNull < 1000) say(`only ${nonNull} random texts read as a number`);

  const N = 30000, digits = '7'.repeat(N);
  for (const [what, raw, want] of [
    ['30,000 digits and an x', `${digits}x`, null],
    ['30,000 digits and a point', `${digits}.`, null],
    ['30,000 digits, a point, 30,000 digits and an x', `${digits}.${digits}x`, null],
    ['a minus, 30,000 digits, 30,000 spaces and an x', `-${digits}${' '.repeat(N)}x`, null],
    ['30,000 digits, s and an x', `${digits}s x`, null],
    ['30,000 digits and px', `${digits}px`, `${Number(digits)}°`],
    ['30,000 digits, a point and a digit', `${digits}.5`, `${Number(`${digits}.5`)}°`],
  ]) {
    const t = performance.now();
    const got = typed(raw, '0°');
    const ms = performance.now() - t;
    if (got !== want) say(`typed of ${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 800) say(`typed of ${what} took ${Math.round(ms)} ms`);
  }
};
