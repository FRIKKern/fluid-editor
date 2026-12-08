// Chart Data's totals line (ours, not read on the oracle): under the grid, one column per series lined up under its header,
// its Total, Average, Lowest, Highest, Median and Change as the typed values stand. A cell that is no number is left out and counted (bad);
// an empty cell is left out unnamed. Nothing here is stored: the chart is drawn from the data as before.
import { fullNumber, shortNumber } from './chart-numbers.js';
import { medianOf, changeOf, moreStatsHtml } from './chart-stats-more.js';
import { pieParts } from './pie-slices.js';

const valueOf = (cell) => { const t = String(cell ?? '').trim(); return t === '' ? undefined : Number.isFinite(Number(t)) ? Number(t) : NaN; };

// data: the grid's rows, the header first, the labels in column 0. Average, low, high and median are null for a series with no
// numbers; change (chart-stats-more.js) needs two numeric ends and a nonzero first value.
export function seriesStats(data) {
  return (data[0] || []).slice(1).map((_, k) => {
    const vals = data.slice(1).map((row) => valueOf(row?.[k + 1])).filter((v) => v !== undefined);
    const nums = vals.filter((v) => !Number.isNaN(v));
    let low = Infinity, high = -Infinity, total = 0;
    for (const v of nums) { low = Math.min(low, v); high = Math.max(high, v); total += v; }
    let average = nums.length ? total / nums.length : null;
    if (!Number.isFinite(total)) {
      // Retry in units of the largest magnitude so that cancellation and the mean can still fit.
      const scale = Math.max(Math.abs(low), Math.abs(high)), scaled = nums.reduce((sum, v) => sum + v / scale, 0);
      total = scaled * scale;
      average = Number.isFinite(total) ? total / nums.length : (scaled / nums.length) * scale;
    }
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
