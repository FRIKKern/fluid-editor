// scripts/cases/chrome/find-case-linear.mjs: the canvas Find bar's Whole Word (find-case.js) finds its places in linear
// time. Each place Whole Word turned down started a new search one place on, which read the needle again, so 200,000
// 'a' searched for half their length took about 2.4 s, and time grew with the square of the length. One walk over the
// text now yields every place the needle starts; the places found are the same.
import { matchAt, spansAt } from '../../../app/src/find-case.js';

// matchAt's search as it was before the walk, for the parity rows.
const WORD = /[\p{L}\p{N}]/u;
const oldMatchAt = (text, needle, { caseOn = false, wordOn = false } = {}) => {
  const t = String(text ?? ''), q = String(needle ?? ''), out = [];
  if (!q) return out;
  const fold = !caseOn && t.toLowerCase().length === t.length, hay = fold ? t.toLowerCase() : t, n = fold ? q.toLowerCase() : q;
  for (let i = hay.indexOf(n); i >= 0;) {
    const ok = !wordOn || (!WORD.test(t[i - 1] ?? '') && !WORD.test(t[i + n.length] ?? ''));
    if (ok) out.push(i);
    i = hay.indexOf(n, i + (ok ? n.length : 1));
  }
  return out;
};
// spansAt as it was, reading text again for every match.
const oldSpansAt = (text, needle, how = {}) => {
  const len = String(needle ?? '').length;
  return oldMatchAt(text, needle, how).map((at) => ({ at, len, groups: [], text: String(text ?? '').slice(at, at + len) }));
};

// Seeded, so a failing row names the same text on every run.
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// The result, or the error's kind and words, as one string to compare.
const outcome = (f) => { try { return JSON.stringify(f()); } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`find case linear: ${what}`);
  const fast = (what, run, want) => {
    const t = performance.now();
    const got = JSON.stringify(run());
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (got !== want) say(`${what}: got ${got.slice(0, 200)}, want ${want.slice(0, 200)}`);
  };
  const a = 'a'.repeat(200000);

  // A needle that stands inside one long word everywhere: each place is turned down, one walk.
  fast('200,000 a, half of them, Whole Word', () => matchAt(a, a.slice(100000), { wordOn: true }), '[]');
  fast('200,000 A, half of them in lower case, Whole Word', () => matchAt(a.toUpperCase(), a.slice(100000), { wordOn: true }), '[]');
  fast('200,000 a, half of them, Whole Word and Match Case', () => matchAt(a, a.slice(100000), { wordOn: true, caseOn: true }), '[]');
  const ab = `${'ab'.repeat(100000)} ${'ab'.repeat(50000)}`;
  fast('100,000 ab then a word of 50,000, Whole Word', () => matchAt(ab, 'ab'.repeat(50000), { wordOn: true }), '[200001]');
  fast('the same as spans', () => spansAt(ab, 'AB'.repeat(50000), { wordOn: true }).map((s) => [s.at, s.len, s.text.length]), '[[200001,100000,100000]]');
  // An array of words read as one text once, not again for every match.
  const many = Array(20000).fill('a');
  fast('20,000 a in an array, spans of a', () => spansAt(many, 'a', { wordOn: true }).length, '20000');
  fast('20,000 a in an array, spans of A', () => spansAt(many, 'A').length, '20000');
  fast('200,000 a, half of them, no switches', () => matchAt(a, a.slice(100000)), '[0,100000]');
  fast('200,000 a, a single a, Whole Word', () => matchAt(a, 'a', { wordOn: true }), '[]');

  // Short texts as the old search found them: case, lengths lower case changes, words, marks and long letters.
  for (const [text, needle, how, want] of [
    ['Tea tea TEA', 'tea', {}, '[0,4,8]'],
    ['Tea tea TEA', 'tea', { caseOn: true }, '[4]'],
    ['tea teapot', 'tea', { wordOn: true }, '[0]'],
    ['aaaa', 'aa', {}, '[0,2]'],
    ['aa aa', 'aa', { wordOn: true }, '[0,3]'],
    ['İi', 'i', {}, '[1]'],
    ['x_tea-tea1', 'tea', { wordOn: true }, '[2]'],
    ['😀 😀', '😀', { wordOn: true }, '[0,3]'],
    ['😀a😀', '😀', { wordOn: true }, '[]'],
    ['é', 'é', {}, '[0]'],
    ['', 'a', {}, '[]'],
    ['abc', '', {}, '[]'],
    ['ab', 'abc', { wordOn: true }, '[]'],
  ]) {
    const got = JSON.stringify(matchAt(text, needle, how));
    if (got !== want) say(`${JSON.stringify([text, needle, how])}: got ${got}, want ${want}`);
    if (got !== JSON.stringify(oldMatchAt(text, needle, how))) say(`${JSON.stringify([text, needle, how])} differs from the old search`);
  }

  // Things that are not words read as String() reads them, and fail where it fails.
  const odd = [null, undefined, 0, 12, true, new String('aa a'), { toString: () => 'a a' }, ['a', 'a'], Symbol('a'),
    { toString: () => { throw new RangeError('no words'); } }, Object.create(null)];
  for (const [ti, text] of [...odd, 'a a aa'].entries()) {
    for (const [ni, needle] of [...odd, 'a', 'A'].entries()) {
      for (const how of [{}, { wordOn: true }, { caseOn: true, wordOn: true }]) {
        const got = outcome(() => matchAt(text, needle, how)), want = outcome(() => oldMatchAt(text, needle, how));
        if (got !== want) say(`odd text ${ti}, needle ${ni}, ${JSON.stringify(how)}: got ${got}, want ${want}`);
      }
    }
  }
  // spansAt the same, its spans and its errors: no match, a throwing toString, Symbol(), an array of words.
  for (const [ti, text] of [...odd, 'a a aa', Array(5).fill('a')].entries()) {
    for (const [ni, needle] of [...odd, 'a', 'A', 'b'].entries()) {
      for (const how of [{}, { wordOn: true }, { caseOn: true }]) {
        const got = outcome(() => spansAt(text, needle, how)), want = outcome(() => oldSpansAt(text, needle, how));
        if (got !== want) say(`spans of odd text ${ti}, needle ${ni}, ${JSON.stringify(how)}: got ${got}, want ${want}`);
      }
    }
  }
  for (const how of [null, 0]) {
    const got = outcome(() => matchAt('a', 'a', how)), want = outcome(() => oldMatchAt('a', 'a', how));
    if (got !== want) say(`how ${how}: got ${got}, want ${want}`);
  }

  // Seeded texts from a small alphabet, so needles stand often, overlap, and touch letters, digits and case changes.
  const rand = mulberry32(0x5eed77);
  const letters = ['a', 'a', 'A', 'b', ' ', '-', '1', 'İ', 'é', '\u0301', '😀', 'ß'];
  const pick = (n) => Array.from({ length: n }, () => letters[Math.floor(rand() * letters.length)]).join('');
  let diffs = 0;
  for (let row = 0; row < 6000; row++) {
    const text = pick(Math.floor(rand() * 40)), needle = rand() < 0.5 ? pick(1 + Math.floor(rand() * 4)) : text.slice(Math.floor(rand() * 8), Math.floor(rand() * 12));
    const how = { caseOn: rand() < 0.4, wordOn: rand() < 0.6 };
    const got = JSON.stringify(matchAt(text, needle, how)), want = JSON.stringify(oldMatchAt(text, needle, how));
    if (got !== want && diffs++ < 5) say(`${JSON.stringify([text, needle, how])}: got ${got}, want ${want}`);
  }
  if (diffs) say(`${diffs} of 6,000 seeded rows differ from the old search`);
};
