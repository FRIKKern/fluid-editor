// scripts/cases/chrome/chart-fill-linear.mjs: Chart's Cmd+D / Cmd+R fill (chart-fill.js) reads a long cell in linear
// time. A number was matched with \d+\.?\d*, whose digits split between \d+ and \d* every way when the text is no
// number: a cell of 40,000 digits and an x took about 1.7 s, 100,000 about 10 s. Every text reads as before.
import { continueSeries, fillDown, fillRight } from '../../../app/src/chart-fill.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`chart fill linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (v) => (typeof v === 'string' && v.length > 40 ? `${v.slice(0, 12)}… (${v.length})` : v);

  // Numbers, and texts that are no number, go on as they did.
  for (const [cells, n, want] of [
    [['10', '20'], 3, ['30', '40', '50']], [['1.5', '2'], 2, ['2.5', '3.0']], [['5.', '6.'], 2, ['7', '8']],
    [['.5', '1'], 2, ['1.5', '2.0']], [['1e3', '2e3'], 1, ['3000']], [['-2', '+3.0e-1'], 1, ['2.6']],
    [['1E2'], 2, ['1E2', '1E2']], [['7'], 2, ['7', '7']], [['1', '2', '4'], 2, ['4', '4']],
    [['1.2.3'], 1, ['1.2.4']], [['.'], 1, ['.']], [['1e'], 1, ['1e']], [['e5'], 1, ['e6']], [['1..2'], 1, ['1..3']],
    [['-.5', '.5'], 1, ['1.5']], [['+'], 1, ['+']], [['1.e2'], 1, ['1.e2']], [['٣'], 1, ['٣']],
    [['Q1', 'Q2'], 2, ['Q3', 'Q4']], [['Week 9'], 1, ['Week 10']], [['Nov', 'Dec'], 2, ['Jan', 'Feb']],
    [[`${'1'.repeat(1000)}x`], 1, [`${'1'.repeat(1000)}x`]], [[`x${'1'.repeat(30)}`], 1, ['x0000000001.111111111111111e+29']],
    [[`1.${'1'.repeat(1000)}x`], 1, [`1.${'1'.repeat(1000)}x`]], [[7, null, ' 8 '], 1, ['9']], [[Symbol('s')], 1, ['Symbol(s)']], [[{ toString: () => '4' }, 5n], 1, ['6']], [[], 2, []], [['1'], 0, []],
  ]) {
    const got = continueSeries(cells, n);
    if (j(got) !== j(want)) say(`continueSeries(${j(cells.map(short))}, ${n}) is ${j(got.map(short))}, want ${j(want.map(short))}`);
  }
  const N = 100000, digitsX = `${'1'.repeat(N)}x`;
  for (const [what, read, want] of [
    ['continueSeries of 100,000 digits and an x', () => continueSeries([digitsX], 2), [digitsX, digitsX]],
    ['continueSeries of 1. and 100,000 digits and an x', () => continueSeries([`1.${'1'.repeat(N)}x`], 1)[0].length, N + 3],
    ['continueSeries of -, 100,000 digits and an x', () => continueSeries([`-${digitsX}`], 1)[0].length, N + 2],
    ['fillDown under a cell of 100,000 digits and an x', () => fillDown([['', 'A'], ['a', digitsX], ['b', '']], 1, 1)[2][1] === digitsX, true],
    ['fillRight after a cell of 100,000 digits and an x', () => fillRight([['', 'A', 'B'], ['a', digitsX, '']], 1, 1)[1][2] === digitsX, true],
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(short(got))}, want ${j(short(want))}`);
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
  }
};
