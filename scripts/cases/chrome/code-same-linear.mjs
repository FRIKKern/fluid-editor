// scripts/cases/chrome/code-same-linear.mjs: a Code field's same-word marks (code-same.js sameWordSpans) find a long
// word's other uses in linear time. The uses were stepped with text.indexOf(word, i + 1), which compared the whole word
// again at every place it starts, overlaps and all, so a word of 40,000 letters beside a run of 200,000 of them took
// about 2 s on each caret rest. Every use reads as before: each start of the word, overlaps kept, the one at from left
// out, only where no letter, digit or underscore (one UTF-16 unit each side) touches it; a text or word that is not a
// string goes the old way, so its result or error is the old one.
import { sameWordSpans } from '../../../app/src/code-same.js';

// The loop this file replaced, as the oracle.
const WORD = /[\p{L}\p{N}_]/u;
const isWord = (ch) => !!ch && WORD.test(ch);
const before = (text, word, from) => {
  const out = [];
  if (!word || [...word].length < 2 || ![...word].every(isWord)) return out;
  for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1)) {
    if (i !== from && !isWord(text[i - 1]) && !isWord(text[i + word.length])) out.push({ at: i, len: word.length });
  }
  return out;
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const run = (f, ...a) => { try { return { ok: JSON.stringify(f(...a)) }; } catch (e) { return { err: `${e?.constructor?.name}: ${e?.message}` }; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`code same linear: ${what}`);
  const j = (v) => { try { return JSON.stringify(v) ?? String(v); } catch { return typeof v; } };
  const short = (s) => (typeof s === 'string' && s.length > 60 ? j(`${s.slice(0, 24)}… (${s.length})`) : typeof s === 'symbol' ? 'Symbol()' : j(s));
  const at = (...xs) => xs.map((i) => ({ at: i, len: 2 }));

  // Known answers, then the same answer as the old loop (results and errors alike).
  const cases = [
    ['let total = total + 1', 'total', 4, [{ at: 12, len: 5 }]],
    ['ab ab ab', 'ab', 3, at(0, 6)],
    ['ab ab ab', 'ab', -1, at(0, 3, 6)],
    ['ab abc cab ab_ ab1 1ab (ab)', 'ab', 0, at(24)],
    ['aaaa', 'aa', 0, []],
    ['aa aaa aa', 'aa', 0, at(7)],
    ['', 'ab', 0, []],
    ['ab ab', 'a', 0, []],
    ['ab ab', '', 0, []],
    ['a-b a-b', 'a-b', 0, []],
    ['ab ab', 'é', 0, []],
    ['éé éé', 'éé', 0, at(3)],
    ['𝐀𝐀𝐀', '𝐀𝐀', -1, [{ at: 0, len: 4 }, { at: 2, len: 4 }]],
    ['x𝐀𝐀 𝐀𝐀', '𝐀𝐀', -1, [{ at: 6, len: 4 }]],
    ['ab‍ab ab', 'ab', 0, at(3, 6)],
    ['abab abab', 'abab', 5, [{ at: 0, len: 4 }]],
    ['ab ab', 'ab', '0', at(0, 3)],
    ['ab ab', 'ab', undefined, at(0, 3)],
    [['ab', 'ab'], 'ab', 0, []],
    [['-', 'ab', '-'], 'ab', 0, at(1)],
    [new String('ab ab'), 'ab', 0, at(3)],
    ['ab ab', new String('ab'), 0, at(3)],
    ['ab ab', ['ab'], 0, []],
  ];
  for (const [text, word, from, want] of cases) {
    const got = run(sameWordSpans, text, word, from), old = run(before, text, word, from);
    if (got.ok !== j(want)) say(`sameWordSpans(${short(text)}, ${short(word)}, ${j(from)}) is ${got.ok ?? got.err}, want ${j(want)}`);
    if (got.ok !== old.ok || got.err !== old.err) say(`sameWordSpans(${short(text)}, ${short(word)}) differs from the old loop`);
  }
  for (const [text, word] of [[null, 'ab'], [undefined, 'ab'], [12, 'ab'], [{}, 'ab'], ['ab', Symbol('ab')], ['ab', 12], [Symbol('x'), 'ab']]) {
    const got = run(sameWordSpans, text, word, 0), old = run(before, text, word, 0);
    if (got.ok !== old.ok || got.err !== old.err) say(`sameWordSpans(${short(text)}, ${short(word)}) is ${got.ok ?? got.err}, want ${old.ok ?? old.err}`);
  }
  const thrown = run(sameWordSpans, null, 'ab', 0).err;
  if (!/^TypeError/.test(thrown || '')) say(`sameWordSpans(null, 'ab') gives ${thrown}, want a TypeError`);

  // Random texts and words from a few letters, overlaps and astral halves included, read exactly as the old loop read them.
  const rnd = mulberry32(111);
  const atoms = ['a', 'a', 'b', 'ab', ' ', '_', '1', 'é', '𝐀', '\ud835', '-', '\n', 'A'];
  const pick = (n) => { let s = ''; for (let k = n; k > 0; k--) s += atoms[Math.floor(rnd() * atoms.length)]; return s; };
  let differ = 0;
  for (let i = 0; i < 20000; i++) {
    const text = pick(Math.floor(rnd() * 30)), word = rnd() < 0.5 && text ? text.slice(Math.floor(rnd() * text.length)).slice(0, 1 + Math.floor(rnd() * 5)) : pick(1 + Math.floor(rnd() * 3));
    const from = rnd() < 0.5 ? text.indexOf(word) : Math.floor(rnd() * 8) - 1;
    const got = run(sameWordSpans, text, word, from).ok, want = run(before, text, word, from).ok;
    if (got !== want && differ++ < 5) say(`sameWordSpans(${short(text)}, ${short(word)}, ${from}) is ${got}, want ${want}`);
  }

  // Long words beside longer runs of their letters.
  const M = 40000, a = 'a'.repeat(M), ab = 'ab'.repeat(M / 2), astral = '𝐀'.repeat(M / 2);
  for (const [what, text, word, from, want] of [
    ['a word of 40,000 a beside 200,000 a', `${a} ${a.repeat(5)} ${a}`, a, 0, [{ at: 6 * M + 2, len: M }]],
    ['a word of 20,000 ab beside 160,000 ab', `${ab} ${ab.repeat(8)}`, ab, 0, []],
    ['a word of 20,000 𝐀 beside 160,000 𝐀', `${astral} ${astral.repeat(8)}`, astral, 0, null],
    ['20,000 uses of a short word', 'ab '.repeat(M / 2), 'ab', 0, null],
  ]) {
    const t = performance.now();
    const got = sameWordSpans(text, word, from);
    const ms = performance.now() - t;
    if (want && j(got) !== j(want)) say(`sameWordSpans of ${what} is ${short(j(got))}, want ${j(want)}`);
    if (!want && what.startsWith('20,000 uses') && got.length !== M / 2 - 1) say(`sameWordSpans of ${what} found ${got.length}, want ${M / 2 - 1}`);
    if (!want && what.includes('𝐀') && got.length !== 3.5 * M + 1) say(`sameWordSpans of ${what} found ${got.length}, want ${3.5 * M + 1}`);
    if (ms > 1000) say(`sameWordSpans of ${what} took ${Math.round(ms)} ms`);
  }
};
