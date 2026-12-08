// Chart Data's totals line (ours, not read on the oracle): under the grid, one column per series lined up under its header,
// its Total, Average, Lowest, Highest, Median and Change as the typed values stand. A cell that is no number is left out and counted (bad);
// an empty cell is left out unnamed. Nothing here is stored: the chart is drawn from the data as before.
import { fullNumber, shortNumber } from './chart-numbers.js';
import { medianOf, changeOf, moreStatsHtml } from './chart-stats-more.js';
import { pieParts } from './pie-slices.js';

const valueOf = (cell) => { const t = String(cell ?? '').trim(); return t === '' ? undefined : Number.isFinite(Number(t)) ? Number(t) : NaN; };

const floatBits = new DataView(new ArrayBuffer(8));
const implicitBit = 1n << 52n;

// Every finite binary64 value is an integer multiple of the smallest subnormal, 2^-1074.
function subnormalUnits(value) {
  floatBits.setFloat64(0, value);
  const bits = floatBits.getBigUint64(0);
  const exponent = (bits >> 52n) & 0x7ffn;
  const fraction = bits & (implicitBit - 1n);
  const units = exponent === 0n ? fraction : (implicitBit | fraction) << (exponent - 1n);
  return value < 0 ? -units : units;
}

// Round the exact quotient once, to the nearest binary64 value, with ties to even.
function roundedValue(units, count) {
  const negative = units < 0n;
  const magnitude = negative ? -units : units;
  const divisor = BigInt(count);
  const whole = magnitude / divisor;
  const shift = Math.max(0, whole.toString(2).length - 53);
  const step = divisor << BigInt(shift);
  let significand = whole >> BigInt(shift);
  const twiceRemainder = 2n * (magnitude - significand * step);
  if (twiceRemainder > step || (twiceRemainder === step && significand % 2n !== 0n)) significand++;
  const value = Number(significand) * 2 ** (shift - 1074);
  return negative ? -value : value;
}

// data: the grid's rows, the header first, the labels in column 0. Average, low, high and median are null for a series with no
// numbers; change (chart-stats-more.js) needs two numeric ends and a nonzero first value.
export function seriesStats(data) {
  return (data[0] || []).slice(1).map((_, k) => {
    const vals = data.slice(1).map((row) => valueOf(row?.[k + 1])).filter((v) => v !== undefined);
    const nums = vals.filter((v) => !Number.isNaN(v));
    let low = Infinity, high = -Infinity, units = 0n;
    for (const v of nums) {
      low = Math.min(low, v);
      high = Math.max(high, v);
      units += subnormalUnits(v);
    }
    const total = roundedValue(units, 1);
    const average = nums.length ? roundedValue(units, nums.length) : null;
    return { total, average, low: nums.length ? low : null, high: nums.length ? high : null, bad: vals.length - nums.length,
      median: medianOf(nums), change: changeOf(vals) };
  });
}

// As the chart's axis writes numbers: 1,250 and 12.5 (two decimals at most), ten thousand and more shortened (15K, 1.5M).
export const statNumber = (v) => (!Number.isFinite(v) ? '–' : Math.abs(v) >= 10000 ? shortNumber(v) : fullNumber(Math.round(v * 100) / 100));

// One column per series at its header's place in the grid (165 + 110 per series), top the line's place under the + row.
export const statsHtml = (stats, top = 0) => `<div class="dl-stats" role="group" aria-label="Series totals" style="top:${top}px">${stats.map((s, k) => {
  const none = s.average == null, line = (name, v) => `<span>${name} ${none ? '–' : statNumber(v)}</span>`;
  return `<div class="dl-stat" style="left:${165 + 110 * k}px">${line('Total', s.total)}${line('Average', s.average)}${line('Lowest', s.low)}${line('Highest', s.high)}${moreStatsHtml({ median: statNumber(s.median), change: s.change })}${s.bad ? `<span class="dl-stat-bad">${s.bad} not a number</span>` : ''}</div>`;
}).join('')}</div>`;

// Only the first series' positive values draw slices. Use their shares for the hover titles.
export const pieGridShares = (data) => {
  const values = data.slice(1).map((row) => valueOf(row?.[1]) || 0);
  const { shares } = pieParts(values);
  return values.map((v, i) => (v > 0 ? `${shares[i]}%` : ''));
};
