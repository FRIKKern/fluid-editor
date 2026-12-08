import { cleanData, readNumber } from '../../../app/src/chart-cell-numbers.js';
import { shortNumber } from '../../../app/src/chart-numbers.js';
import { pieGridShares, seriesStats, statNumber } from '../../../app/src/chart-stats.js';
import { changeOf, medianOf } from '../../../app/src/chart-stats-more.js';
import { transposeChart } from '../../../app/src/chart-transpose.js';
import { trendOf } from '../../../app/src/chart-trend.js';
import { pieSlices } from '../../../app/src/pie-slices.js';
import { unitOf } from '../../../app/src/chart-units.js';
import { axisRange, barAxis } from '../../../app/src/chart-y-range.js';
import { bindChartGridStats } from '../../../app/src/chart-grid.js';
import { demoModel } from '../../../app/src/demo.js';
import { renderSection } from '../../../app/src/render.js';

const section = demoModel().sections[0], layout = section.blocks[0].layout;
const render = (chartType, chartData, options = {}) => renderSection({
  ...section, blocks: [{ id: 'c', type: 'shape', standin: 'chart', label: 'Chart', layout, chartType, chartData, ...options }],
}, { sections: [] });

export default ({ is }) => {
  const max = Number.MAX_VALUE, min = Number.MIN_VALUE;
  const dataOf = (values) => [['Label', 'Value'], ...values.map((v) => ['', String(v)])];
  const stats = (values) => seriesStats(dataOf(values))[0];
  const finiteAxis = (axis) => axis.every(Number.isFinite) && axis[0] < axis[1] && axis[2] > 0;

  is('a grouped chart value retains all representable digits', readNumber('1 234 567 890 123') === 1234567890123);
  is('an overflowing chart value with a magnitude suffix is rejected', readNumber(`${'9'.repeat(305)}M`) === null);
  is('a second negative sign cannot turn a negative value positive', readNumber('-$-12') === null && readNumber('(−12)') === null);
  const comma = cleanData(dataOf(['1\u202f234,567', '1.234']));
  is('a space-grouped value with a decimal comma disambiguates dots in its column', comma[1][1] === '1234.567' && comma[2][1] === '1234');

  const huge = stats([1e308, 1e308]);
  is('the average and median of two finite large values stay finite', huge.average === 1e308 && huge.median === 1e308);
  is('the median of identical subnormal values keeps the value', medianOf([min, min, min, min]) === min && medianOf([min, min]) === min && medianOf([0, min * 2]) === min && medianOf([max, max]) === max);
  const cancelled = stats([1e308, 1e308, -1e308]);
  is('cancellation recovers an in-range total after an intermediate overflow', cancelled.total === 1e308 && cancelled.average === 1e308 / 3);
  const residual = stats([1e308, 1e308, 1, -1e308, -1e308]);
  is(`extreme cancellation preserves the small residual (total ${residual.total}, average ${residual.average})`,
    residual.total === 1 && residual.average === 0.2);
  const halfway = stats([1, 2 ** -53, 0]);
  is('the total rounds ties to even and the average rounds from the exact sum',
    halfway.total === 1 && halfway.average === 0.33333333333333337);
  const tiny = stats([max, max, 3 * min, -max, -max]);
  is('extreme cancellation keeps subnormal totals and rounds their averages', tiny.total === 3 * min && tiny.average === min);
  is('an out-of-range total is displayed as unavailable', statNumber(huge.total) === '–');
  is('percentage change across opposite large values is finite', changeOf([-1e308, 1e308])?.pct === 200);
  is('an unrepresentable percentage change is unavailable', changeOf([min, max]) === null);
  is('a Pie hover share needs a finite positive value', pieGridShares(dataOf([Infinity, -3, 0, 5, ''])).join(',') === ',,,100%,');

  const largeTrend = trendOf([-1e308, null, 1e308]);
  is('trend fitting preserves a finite slope across a large gap', largeTrend?.slope === 1e308 && largeTrend.start === -1e308);
  is('trend fitting retains subnormal changes', trendOf([min, 2 * min])?.slope === min);
  const a = 1e200, b = 1.0000000000000001e200, clustered = trendOf([a, a, b, b]);
  is('trend fitting preserves the slope between adjacent large floating-point values',
    clustered?.slope === (2 * (b - a)) / 5 && clustered.start === a);
  is('trend fitting ignores whitespace-only cells', trendOf([5, '  ']) === null);
  is('trend fitting declines a slope beyond the finite number range', trendOf([-max, max]) === null);

  const flat = axisRange([max], max, ''), negativeFlat = axisRange([-max], '', -max);
  is('an auto end can expand inward from an extreme positive start', finiteAxis(flat) && flat[1] === max);
  is('an auto start can expand inward from an extreme negative end', finiteAxis(negativeFlat) && negativeFlat[0] === -max);
  is('rounded auto limits still cover fractional values', axisRange([3.0000000000001], 0, '')[1] >= 3.0000000000001 && axisRange([-3.0000000000001], '', 0)[0] <= -3.0000000000001);
  is('explicit and bar axes keep finite steps when their spans overflow', finiteAxis(axisRange([-max, max], -max, max)) && finiteAxis(barAxis([-max, max])));

  const extremes = dataOf([-max, 0, max]);
  const bar = render('Bar Chart', extremes), line = render('Line Chart', extremes);
  const bars = [...bar.matchAll(/<rect [^>]*y="([^"]*)" [^>]*height="([^"]*)" [^>]*class="fe-chart-bar"/g)]
    .map(([, y, height]) => [Number(y), Number(height)]);
  const points = [...line.matchAll(/<circle [^>]*cy="([^"]*)" [^>]*class="fe-chart-point"/g)].map(([, y]) => Number(y));
  is('Bar SVG draws extreme finite marks on each side of the zero line with finite grid coordinates',
    JSON.stringify(bars) === JSON.stringify([[100, 84], [100, 0], [16, 84]]) && !/NaN|Infinity/.test(bar));
  is('Line SVG places the extreme endpoints and zero at the two bounds and center with finite grid coordinates',
    JSON.stringify(points) === JSON.stringify([200.5, 108.5, 16.5]) && !/NaN|Infinity/.test(line));
  for (const type of ['Bar Chart', 'Line Chart']) {
    const html = render(type, dataOf([0, max]), { chartAxisStart: '0', chartAxisEnd: String(max) });
    is(`${type} SVG also stays finite when only the pixel multiplication would overflow`, !/NaN|Infinity/.test(html));
  }
  const offsetLine = render('Line Chart', dataOf([8e307, max]));
  is('the highest tick stays finite when adding the step to a large nonzero start would round to infinity',
    !/NaN|Infinity/.test(offsetLine));
  const axisLabels = (html) => [...html.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map(([, label]) => label);
  const nearbyLabels = axisLabels(render('Line Chart', dataOf([1e18, 1.001e18])));
  is('six nearby large axis ticks have distinct labels', nearbyLabels.length === 6 && new Set(nearbyLabels).size === 6);
  const adjacent = 1 + Number.EPSILON;
  const adjacentLabels = axisLabels(render('Line Chart', dataOf([1, adjacent]), {
    chartAxisStart: '1', chartAxisEnd: String(adjacent),
  }));
  is('the bounds of a one-ULP range retain their distinct labels', adjacentLabels.length === 2 && adjacentLabels[0] !== adjacentLabels[1]);
  const asymmetric = render('Line Chart', dataOf([-max, 1e308]));
  is('an asymmetric extreme line axis extends to the highest point',
    axisLabels(asymmetric).at(-1) === '1E308' && asymmetric.includes('d="M48.5 13.5V204.5" class="fe-chart-rule fe-chart-axis"'));

  const shared = dataOf([6, 4, -6, 0]);
  const cells = shared.flatMap((row, r) => row.map((value, k) => ({
    value, dataset: { dlCell: `${r},${k}` }, removeAttribute() { delete this.title; },
  })));
  const grid = { dataset: {}, style: {}, querySelector: () => null, querySelectorAll: () => cells, insertAdjacentHTML() {} };
  globalThis.MutationObserver = class { observe() {} };
  try {
    bindChartGridStats({ querySelector: () => grid, addEventListener() {} }, () => true);
  } finally { delete globalThis.MutationObserver; }
  const gridShares = cells.filter((cell) => /^[1-9]\d*,1$/.test(cell.dataset.dlCell)).map((cell) => cell.title ?? '');
  const chartShares = [...render('Pie Chart', shared).matchAll(/<title>[^<]*\((\d+%)\)<\/title>/g)].map(([, share]) => share);
  is('Pie grid tooltips match the chart’s 60% and 40% and omit zero and negative values',
    chartShares.join(',') === '60%,40%' && gridShares.join(',') === '60%,40%,,');
  is('the signed total stays available in the grid statistics', seriesStats(shared)[0].total === 4);
  is('Pie grid tooltips use the same largest-remainder rounding as the slices',
    pieGridShares(dataOf([1, 1, 1, -1])).join(',') === '34%,33%,33%,');
  is('two equal subnormal Pie values draw exactly the same two semicircles as normal values',
    JSON.stringify(pieSlices([min, min])) === JSON.stringify(pieSlices([1, 1])));
  const largePie = dataOf([max, max, -max]);
  const largePieHtml = render('Pie Chart', largePie, { chartValues: true });
  is('Pie grid, slice titles and value labels stay in agreement when the positive sum overflows',
    pieGridShares(largePie).join(',') === '50%,50%,'
    && [...largePieHtml.matchAll(/<title>[^<]*\((\d+%)\)<\/title>/g)].map(([, share]) => share).join(',') === '50%,50%'
    && (largePieHtml.match(/data-slice="\d+">50%<\/text>/g) || []).length === 2 && !/NaN|Infinity/.test(largePieHtml));

  const rows = Array.from({ length: 150_000 }, () => ['A', '1']);
  rows.push(['Z', '-3', 'extra']);
  let tallStats, tallAxis, swapped;
  try { tallStats = seriesStats([['Label', 'Value'], ...rows])[0]; } catch {}
  try { tallAxis = axisRange(rows.map((r) => r[1]), '', ''); } catch {}
  try { swapped = transposeChart(rows); } catch {}
  is('series statistics accept tall charts', tallStats?.low === -3 && tallStats.high === 1 && tallStats.total === 149_997);
  is('axis fitting accepts tall charts', tallAxis && finiteAxis(tallAxis) && tallAxis[0] <= -3 && tallAxis[1] >= 1);
  is('a tall ragged chart transposes without losing blank or extra cells', swapped?.length === 3 && swapped[2].length === rows.length && swapped[2][0] === '' && swapped[2].at(-1) === 'extra');

  is('very large tick labels stay short and localized', shortNumber(max) === '1.8E308' && shortNumber(max, 'de') === '1,8E308');
  is('truncating a stored unit never leaves half an emoji', unitOf('abcde💶') === 'abcde');
};
