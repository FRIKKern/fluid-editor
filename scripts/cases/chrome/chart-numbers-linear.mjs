// scripts/cases/chrome/chart-numbers-linear.mjs: a Chart Data cell (chart-cell-numbers.js) and a dropped .csv's value
// cell (csv-drop.js) read a long text in linear time. A plain number was matched with \d*\.?\d+ (\d*,?\d+ in a comma
// series), whose digits split between \d* and \d+ every way when the text is no number, and a cell's unit took its
// brackets off with /^\(\s*|\s*\)$/g, which retried \s*\)$ at every space of a run. 100,000 digits and an x took about
// 9 s, a cell of 100,000 spaces between two letters about 6 s. Every text reads as before.
import { cleanCell, cleanData, decimalCommaOf, readNumber, unitOf } from '../../../app/src/chart-cell-numbers.js';
import { numberOf } from '../../../app/src/csv-drop.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`chart numbers linear: ${what}`);
  const j = (v) => JSON.stringify(v);

  for (const [text, comma, want] of [
    ['12', false, 12], ['1.5', false, 1.5], ['.5', false, 0.5], ['5.', false, null], ['1.2.3', false, null], ['007', false, 7],
    ['1,5', false, 1.5], ['1,5', true, 1.5], [',5', true, 0.5], ['5,', true, null], ['1,2,3', true, null], ['1.5', true, 1.5],
    ['1,200', false, 1200], ['1 200', false, 1200], ['1.200,50', true, 1200.5], ['1,200.5', true, 1200.5],
    ['(30)', false, -30], ['-12', false, -12], ['$-12', false, -12], ['-(3)', false, null], ['$1,200', false, 1200],
    ['12 €', false, 12], ['45%', false, 45], ['1.5k', false, 1500], ['2M', false, 2000000], ['3 K', false, 3000],
    ['', false, null], ['.', false, null], [',', true, null], ['x', false, null], ['1'.repeat(400), false, null],
    [`${'1'.repeat(1000)}x`, false, null], [`${'1'.repeat(1000)},x`, true, null], [`1.${'1'.repeat(1000)}x`, false, null],
  ]) {
    const got = readNumber(text, comma);
    if (!Object.is(got, want)) say(`readNumber(${j(text.length > 40 ? `${text.slice(0, 12)}… (${text.length})` : text)}${comma ? ', true' : ''}) is ${j(got)}, want ${j(want)}`);
  }

  for (const [text, want] of [
    ['($12)', { prefix: '$' }], ['( -€5 )', { prefix: '€' }], ['(  $3  )', { prefix: '$' }], ['$3 )', { prefix: '$' }],
    ['(12 %)', { suffix: '%' }], ['12 €', { suffix: '€' }], ['((£4))', null], ['12', null], ['(', null], ['()', null],
    [') $3', null], ['( 　¥7 )', { prefix: '¥' }], [`a${' '.repeat(1000)}b`, null], [`(${' '.repeat(1000)}$1`, { prefix: '$' }],
  ]) {
    const got = unitOf(text);
    if (j(got) !== j(want)) say(`unitOf(${j(text.length > 40 ? `${text.slice(0, 12)}… (${text.length})` : text)}) is ${j(got)}, want ${j(want)}`);
  }

  for (const [cell, comma, want] of [['  ', false, ''], ['1,200', false, '1200'], ['$1,200', false, '1200'], ['3,25', true, '3.25'],
    ['x', false, null], [`${'1'.repeat(1000)}x`, false, null]]) {
    const got = numberOf(cell, comma);
    if (got !== want) say(`numberOf(${j(cell.length > 40 ? `${cell.slice(0, 12)}… (${cell.length})` : cell)}) is ${j(got)}, want ${j(want)}`);
  }

  // A comma series ('3,25' in column B) reads '1.200,5' as 1200.5; a dot series (column A) reads '$1,200' as 1200.
  const long = `${'1'.repeat(1000)}x`, table = [['', 'A', 'B'], ['a', '$1,200', '3,25'], ['b', '12 €', '1.200,5'], ['c', long, '7']];
  const cleaned = cleanData(table);
  if (j(cleaned) !== j([['', 'A', 'B'], ['a', '1200', '3.25'], ['b', '12', '1200.5'], ['c', long, '7']])) say(`cleanData is ${j(cleaned).slice(0, 120)}`);
  for (const [r, k, want] of [[1, 1, '1200'], [2, 2, '1200.5'], [3, 1, long], [0, 1, 'A'], [1, 0, 'a']]) {
    if (cleanCell(table, r, k) !== want) say(`cleanCell(${r}, ${k}) is ${j(cleanCell(table, r, k)).slice(0, 40)}, want ${j(want).slice(0, 40)}`);
  }
  if (j([decimalCommaOf(['1.200,5']), decimalCommaOf(['3,25']), decimalCommaOf(['1,200']), decimalCommaOf([long])]) !== j([true, true, false, false])) say('decimalCommaOf changed');

  const N = 100000, digitsX = `${'1'.repeat(N)}x`, spaces = `a${' '.repeat(N)}b`;
  for (const [what, read, want] of [
    ['readNumber of 100,000 digits and an x', () => readNumber(digitsX), null],
    ['readNumber of 100,000 digits and an x in a comma series', () => readNumber(digitsX, true), null],
    ['readNumber of 100,000 digits, a comma and an x', () => readNumber(`${'1'.repeat(N)},x`, true), null],
    ['readNumber of 1. and 100,000 digits and an x', () => readNumber(`1.${'1'.repeat(N)}x`), null],
    ['numberOf of 100,000 digits and an x', () => numberOf(digitsX), null],
    ['unitOf of 100,000 spaces between two letters', () => unitOf(spaces), null],
    ['unitOf of ( and 100,000 spaces before $1', () => unitOf(`(${' '.repeat(N)}$1`), { prefix: '$' }],
    ['cleanData of a cell of 100,000 digits and an x', () => cleanData([['', 'A'], ['a', digitsX]])[1][1] === digitsX, true],
  ]) {
    const t = performance.now();
    const got = read();
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 250) say(`${what} took ${Math.round(ms)} ms`);
  }
};
