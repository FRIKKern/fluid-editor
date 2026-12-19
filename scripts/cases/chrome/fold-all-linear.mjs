// scripts/cases/chrome/fold-all-linear.mjs: a Code block's Fold all (Cmd+Alt+Shift+[ and Cmd+Alt+Shift+0 to 9, code-fold.js
// foldAll) picks its folds in O(n log n). Each fold's depth was found by reading every other fold, and the folds kept and
// added were matched by reading every shut one, so time grew with the square of the folds: 20,000 CSS rules took about
// 8 s, the editor frozen. foldAllPick gives the same folds in the same order: the shut ones not opened, then the new ones.
import { readFileSync } from 'node:fs';
import * as fold from '../../../app/src/code-fold.js';

// What foldAll did before, as the oracle.
const before = (ranges, was, depth) => {
  const deep = (r) => ranges.filter((o) => o !== r && o[0] <= r[0] && r[1] <= o[1]).length;
  const want = ranges.filter((r) => deep(r) >= depth), skip = ranges.filter((r) => deep(r) < depth);
  const kept = was.filter((q) => !skip.some((r) => r[0] === q.from && r[1] === q.to));
  return [...kept, ...want.filter((r) => !kept.some((q) => q.from === r[0] && q.to === r[1])).map(([from, to]) => ({ from, to }))];
};
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`fold all linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const { foldAllPick, foldRanges } = fold;
  if (typeof foldAllPick !== 'function') say('code-fold.js exports no foldAllPick; foldAll still reads every fold for each fold');
  const pick = typeof foldAllPick === 'function' ? foldAllPick : before;
  // The same folds, in the same order, and a shut fold kept is the same object (foldAll compares them by identity).
  const same = (what, ranges, was, depth) => {
    const got = pick(ranges, was, depth), want = before(ranges, was, depth);
    // Object.is, so a NaN or -0 end counts (JSON writes NaN as null and -0 as 0).
    const differ = got.length !== want.length || want.some((q, i) => !Object.is(got[i]?.from, q.from) || !Object.is(got[i]?.to, q.to) || (was.includes(q) && got[i] !== q));
    if (differ) { say(`${what}: got ${j(got)}, want ${j(want)}`); return false; }
    return true;
  };

  const src = readFileSync(new URL('../../../app/src/code-fold.js', import.meta.url), 'utf8');
  if (!src.includes('st.folds = foldAllPick(ranges, was, depth);')) say('foldAll does not pick its folds with foldAllPick');

  const A = [[2, 30], [8, 20], [12, 18], [33, 40]], R = [3, 7];
  for (const [what, ranges, was, depth] of [
    ['nothing', [], [], 0],
    ['shut all of four', A, [], 0],
    ['depth 1', A, [], 1],
    ['depth 2', A, [], 2],
    ['depth 9', A, [], 9],
    ['depth 1 opens a top fold and keeps an inner one', A, [{ from: 2, to: 30 }, { from: 12, to: 18 }], 1],
    ['a shut fold that is no range stays', A, [{ from: 5, to: 6 }], 0],
    ['twins hold each other', [[1, 9], [1, 9], [3, 4]], [], 1],
    ['same start, the longer holds', [[0, 10], [0, 5], [0, 10]], [], 2],
    ['same end', [[0, 10], [4, 10], [6, 10]], [], 1],
    ['touching ends do not hold', [[0, 5], [5, 9]], [], 1],
    ['all shut already', A, A.map(([from, to]) => ({ from, to })), 0],
    ['a NaN start holds nothing, depth 0', [[0, 10], [NaN, 5]], [], 0],
    ['a NaN start holds nothing, depth 1', [[0, 10], [NaN, 5]], [], 1],
    ['a NaN end is held by nothing', [[0, 10], [2, NaN], [NaN, NaN]], [{ from: 2, to: NaN }], 1],
    ['the same array twice does not hold itself, depth 1', [R, R], [], 1],
    ['the same array twice, depth 0', [R, R], [], 0],
    ['the same array twice and a twin', [R, R, [3, 7]], [], 1],
    ['the same array twice and a twin, depth 2', [R, [3, 7], R, [0, 9]], [], 2],
    ['infinite ends', [[-Infinity, Infinity], [0, Infinity], [-0, 5]], [], 1],
    ['ends near the largest safe integer', [[0, 9007199254740991], [9007199254740990, 9007199254740991], [9007199254740990, 9007199254740990]], [], 1],
  ]) same(what, ranges, was, depth);

  // Random ranges with many twins, shared starts and ends, and shut folds some of which are ranges.
  const rnd = mulberry32(0xf01da11);
  for (let k = 0; k < 20000; k++) {
    const span = 1 + Math.floor(rnd() * 30), ranges = [];
    for (let n = Math.floor(rnd() * 14); n > 0; n--) {
      const a = Math.floor(rnd() * span), b = a + Math.floor(rnd() * span), x = rnd();
      // Now and then the same array again, or a NaN end.
      ranges.push(ranges.length && x < 0.15 ? ranges[Math.floor(rnd() * ranges.length)] : x < 0.2 ? [NaN, b] : x < 0.25 ? [a, NaN] : [a, b]);
    }
    const was = [];
    for (let n = Math.floor(rnd() * 6); n > 0; n--) {
      const r = ranges.length && rnd() < 0.7 ? ranges[Math.floor(rnd() * ranges.length)] : [Math.floor(rnd() * span), Math.floor(rnd() * span * 2)];
      was.push({ from: r[0], to: r[1] });
    }
    if (!same(`random case ${k} ${j({ ranges, was })}`, ranges, was, Math.floor(rnd() * 5))) break;
  }

  // The folds a real Code block reads, in CSS, JavaScript and HTML.
  const PIECES = { css: ['a {\n', '}\n', ' b: 1;\n', '@media x {\n', '/* c\n', '*/\n'], javascript: ['f() {\n', '}\n', '[\n', ']\n', 'x;\n', '(\n', ')\n'], html: ['<div>\n', '</div>\n', '<p>\n', '</p>\n', 'x\n', '<!--\n', '-->\n'] };
  for (const [lang, pieces] of Object.entries(PIECES)) {
    for (let k = 0; k < 600; k++) {
      let text = '';
      for (let n = Math.floor(rnd() * 40); n > 0; n--) text += pieces[Math.floor(rnd() * pieces.length)];
      const ranges = [...foldRanges(text, lang).values()], was = ranges.filter(() => rnd() < 0.3).map(([from, to]) => ({ from, to }));
      if (!same(`${lang} ${j(text)}`, ranges, was, Math.floor(rnd() * 4))) break;
    }
  }

  // Many folds, timed.
  for (const [what, text, lang, depth, want] of [
    ['20,000 CSS rules', 'a {\n b: 1;\n}\n'.repeat(20000), 'css', 0, 20000],
    ['20,000 JavaScript blocks nested in one', `f() {\n${'g() {\n}\n'.repeat(20000)}}\n`, 'javascript', 1, 20000],
    ['10,000 nested <div>', `${'<div>\n'.repeat(10000)}${'</div>\n'.repeat(10000)}`, 'html', 0, 10000],
  ]) {
    const ranges = [...foldRanges(text, lang).values()], was = ranges.filter((_, i) => i % 2).map(([from, to]) => ({ from, to }));
    const t = performance.now();
    const got = pick(ranges, was, depth);
    const ms = performance.now() - t;
    if (got.length !== want) say(`${what}: ${got.length} folds, want ${want}`);
    if (ms > 300) say(`${what} took ${Math.round(ms)} ms`);
  }
};
