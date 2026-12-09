import { cleanData, readNumber } from '../../../app/src/chart-cell-numbers.js';
import { shortNumber } from '../../../app/src/chart-numbers.js';
import { pieGridShares, seriesStats, statNumber } from '../../../app/src/chart-stats.js';
import { changeOf, medianOf } from '../../../app/src/chart-stats-more.js';
import { transposeChart } from '../../../app/src/chart-transpose.js';
import { trendOf } from '../../../app/src/chart-trend.js';
import { aheadValues } from '../../../app/src/chart-ahead.js';
import { pieValues, valueMarks } from '../../../app/src/chart-values.js';
import { pasteCells } from '../../../app/src/dialogs.js';
import { CHART_LEGEND_SCRIPT } from '../../../app/src/chart-legend.js';
import { PIE_CENTER_SCRIPT } from '../../../app/src/pie-center.js';
import { pieParts, pieSlices } from '../../../app/src/pie-slices.js';
import { unitOf } from '../../../app/src/chart-units.js';
import { axisRange, axisTicks, barAxis } from '../../../app/src/chart-y-range.js';
import { bindChartGridStats } from '../../../app/src/chart-grid.js';
import { demoModel } from '../../../app/src/demo.js';
import { exportHtml, renderSection } from '../../../app/src/render.js';

const section = demoModel().sections[0], layout = section.blocks[0].layout;
const render = (chartType, chartData, options = {}) => renderSection({
  ...section, blocks: [{ id: 'c', type: 'shape', standin: 'chart', label: 'Chart', layout, chartType, chartData, ...options }],
}, { sections: [] });

function runPublishedPie(values) {
  const model = demoModel(), labels = ['A', 'B', 'C', 'D'];
  model.sections[0].blocks = [{
    id: 'c', type: 'shape', standin: 'chart', label: 'Chart', layout,
    chartType: 'Pie Chart', chartData: [['Label', 'Value'], ...values.map((v, i) => [labels[i], String(v)])],
    chartDonut: true, chartHole: 50, chartLegend: true, chartValues: true,
  }];
  const html = exportHtml(model, '');
  const scripts = [CHART_LEGEND_SCRIPT, PIE_CENTER_SCRIPT];
  if (!scripts.every((script) => html.includes(script))) return null;

  const element = (dataset = {}) => {
    const attrs = new Map();
    return { dataset, style: {}, getAttribute: (k) => attrs.get(k), hasAttribute: (k) => attrs.has(k),
      setAttribute: (k, v) => attrs.set(k, v) };
  };
  const listeners = new Map();
  const fire = (type, target) => { for (const listener of listeners.get(type) ?? []) listener({ target }); };
  const legend = {}, ul = { children: labels.map(() => ({
    ...element(), tagName: 'LI',
    closest(s) { return s === '.chart-block-legend li[aria-pressed]' ? this : s === '.chart-block-legend' ? legend : null; },
  })) };
  const slices = values.map((v, i) => ({
    ...element({ series: String(i), v: String(v), label: labels[i] }), tagName: 'path', querySelector: () => null,
    closest: (s) => s === '.fe-chart-plot' ? plot : s === '.fe-chart-slice' ? slices[i] : null,
  }));
  const marks = values.map((_, i) => element({ slice: String(i) }));
  const middle = element(), center = { ...element({ size: '24', pre: '', post: '' }), querySelectorAll: () => [middle] };
  const svg = { dataset: { hole: '0.5' }, querySelectorAll: (s) => s === '[data-series]' ? slices : marks };
  const plot = { ...element({ kind: 'Pie Chart' }), querySelector: (s) => s === 'svg.fe-chart-pie' ? svg : center,
    querySelectorAll: () => slices, closest: (s) => s === '.fe-chart-plot' ? plot : null,
    dispatchEvent: (e) => fire(e.type, plot) };
  legend.parentElement = { querySelector: () => plot, querySelectorAll: () => [slices.at(-1)] };
  for (const li of ul.children) li.parentElement = ul;
  const doc = {
    body: {}, contains: (el) => ul.children.includes(el),
    defaultView: { addEventListener() {}, MutationObserver: class { observe() {} },
      CustomEvent: class { constructor(type) { this.type = type; } } },
    querySelectorAll: (s) => s === '.chart-block-legend ul' ? [ul] : [],
    addEventListener: (type, listener) => listeners.set(type, [...(listeners.get(type) ?? []), listener]),
  };
  for (const script of scripts) new Function('document', script)(doc);
  fire('click', ul.children.at(-1));
  fire('fe-chart-mark', slices[1]);
  return { marks, slices, middle };
}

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
  for (const magnitude of [2 ** 664, 1e308]) {
    const cancelledFit = trendOf([magnitude, -magnitude, -magnitude, magnitude, 1, -1]);
    is(`trend slope and intercept retain the residual after cancelling ±${magnitude}`,
      cancelledFit?.slope === -2 / 35 && cancelledFit.start === 1 / 7);
  }
  const small = 6.798566308054619e183, wide = trendOf([small, 1e200, 1e308]);
  is('trend fitting rounds the slope and intercept once across extreme magnitudes',
    wide?.slope === 5e307 && wide.start === -1.6666666666666666e307);
  const symmetric = trendOf([small, 1e200, 1e200, small]);
  is('a symmetric large series gives a zero slope and a correctly rounded intercept',
    symmetric?.slope === 0 && symmetric.start === 5e199);
  is('trend fitting ignores whitespace-only cells', trendOf([5, '  ']) === null);
  is('trend fitting declines a slope beyond the finite number range', trendOf([-max, max]) === null);
  for (const sign of [-1, 1]) {
    const fit = trendOf([sign * max, sign * max, -sign * max, -sign * max]);
    is('a finite trend slope keeps an exact fit even when its intercept exceeds the finite range',
      Number.isFinite(fit?.slope) && fit.start === undefined && fit.at(1.5) === 0
      && fit.at(0.25) === sign * max && fit.at(2.75) === -sign * max
      && Math.abs(fit.at(0, (value, scale) => (value / max) * scale) - sign * 1.2) <= Number.EPSILON);
  }
  const forecast = aheadValues(trendOf([max, max, 0, 0]), 4, 2);
  is('Ahead can forecast finite values from a fit with an overflowing intercept',
    forecast[0] === -max / 2 && Math.abs(forecast[1] / max + 0.9) < Number.EPSILON);

  const flat = axisRange([max], max, ''), negativeFlat = axisRange([-max], '', -max);
  is('an auto end can expand inward from an extreme positive start', finiteAxis(flat) && flat[1] === max);
  is('an auto start can expand inward from an extreme negative end', finiteAxis(negativeFlat) && negativeFlat[0] === -max);
  is('rounded auto limits still cover fractional values', axisRange([3.0000000000001], 0, '')[1] >= 3.0000000000001 && axisRange([-3.0000000000001], '', 0)[0] <= -3.0000000000001);
  is('explicit and bar axes keep finite steps when their spans overflow', finiteAxis(axisRange([-max, max], -max, max)) && finiteAxis(barAxis([-max, max])));
  is('ticks include a bound between steps and a bound beyond the tick cap',
    axisTicks([0, 10, 3]).join(',') === '0,3,6,9,10'
    && axisTicks([0, 10_000, 1]).length === 101 && axisTicks([0, 10_000, 1]).at(-1) === 10_000);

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
  for (const values of [[-b, -a], [a, b], [-a, b], [8e307, max], [-max, 1e308], [-min, min]]) {
    const range = axisRange(values), ticks = axisTicks(range);
    const plotted = render('Line Chart', dataOf(values));
    const [, top, bottom] = /d="M48\.5 ([^ ]+)V([^"]+)" class="fe-chart-rule fe-chart-axis"/.exec(plotted) ?? [];
    const dots = [...plotted.matchAll(/<circle [^>]*cy="([^"]*)" [^>]*class="fe-chart-point"/g)].map(([, y]) => Number(y));
    is(`Line ticks cover ${values} and both points lie within the vertical axis`,
      ticks.every((tick, i) => Number.isFinite(tick) && (i === 0 || tick > ticks[i - 1]))
      && ticks[0] === range[0] && ticks[0] <= values[0] && ticks.at(-1) === range[1] && ticks.at(-1) >= values[1]
      && Number(top) === 13.5 && Number(bottom) === 204.5 && dots.length === 2
      && dots.every((cy) => cy >= Number(top) && cy <= Number(bottom)));
  }
  const pulledBar = render('Bar Chart', dataOf([130, 170, 160]));
  const barTop = /fe-chart-axis" style="left:[^;]*;top:calc\(([^ ]+) [^;]*;width:1px/.exec(pulledBar)?.[1];
  const highestBar = Math.min(...[...pulledBar.matchAll(/<rect [^>]*y="([^"]*)" [^>]*class="fe-chart-bar"/g)].map(([, y]) => Number(y)));
  is('the Bar axis covers a mark that rises above the automatic top tick',
    axisLabels(pulledBar).at(-1) === '160' && Number(barTop) - 0.25 <= highestBar);
  const negativeBar = render('Bar Chart', dataOf([-b, -a]), { chartAxisStart: String(-b), chartAxisEnd: String(-a) });
  const negativeBars = [...negativeBar.matchAll(/<rect [^>]*y="([^"]*)" [^>]*height="([^"]*)" [^>]*class="fe-chart-bar"/g)]
    .map(([, y, height]) => [Number(y), Number(height)]);
  is('a negative-only Bar range keeps both ends of each mark within the vertical axis',
    JSON.stringify(negativeBars) === JSON.stringify([[16, 168], [16, 0]]));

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
  const semicircleLabels = [{ x: 304.5, y: 114.5, share: 50 }, { x: 154.5, y: 114.5, share: 50 }];
  is('two equal subnormal donut slices label the exact middles of their semicircles',
    JSON.stringify(pieValues([min, min], 0.5)) === JSON.stringify(semicircleLabels));
  is('unequal subnormal donut slices place their labels as far around the circle as their normal equivalents',
    JSON.stringify(pieValues([min, 2 * min, 3 * min], 0.5)) === JSON.stringify(pieValues([1, 2, 3], 0.5)));
  is('scaling subnormal geometry keeps the earliest row’s extra percentage when remainders tie',
    pieSlices([min, min, 10 * min], 0.5).map((slice) => slice.share).join() === '9,8,83');
  for (const x of [1, min, max / 4]) {
    is(`exact tied Pie remainders at scale ${x} award points to the first two rows`,
      pieParts([x, x, 4 * x]).shares.join() === '17,17,66');
  }
  is('two equal maximum-value donut slices keep the same label positions as equal small values',
    JSON.stringify(pieValues([max, max], 0.5)) === JSON.stringify(semicircleLabels));
  for (const [values, invalid] of [[[Infinity, 1, 1], 0], [[max, max, NaN], 2]]) {
    const expected = (pair, blank) => {
      const result = [...pair];
      result.splice(invalid, 0, blank);
      return JSON.stringify(result);
    };
    const { weights, sum, shares } = pieParts(values);
    is('non-finite Pie values have zero weight and leave two equal shares',
      sum === 2 && JSON.stringify(weights) === expected([1, 1], 0) && JSON.stringify(shares) === expected([50, 50], 0));
    is('non-finite Pie values leave two finite semicircle paths',
      JSON.stringify(pieSlices(values)) === expected(pieSlices([1, 1]), null));
    is('non-finite Pie values leave two finite donut label positions',
      JSON.stringify(pieValues(values, 0.5)) === expected(semicircleLabels, null));
  }
  const published = runPublishedPie([1, 1, 4, 1]);
  is('the exported legend recalculates slice tooltips and labels with exact ties after hiding a slice',
    published?.slices.map((slice) => slice.dataset.tip).join() === 'A: 1 (17%),B: 1 (17%),C: 4 (66%),'
    && published.marks.map((mark) => mark.textContent).join() === '17%,17%,66%,'
    && published.slices.at(-1).style.display === 'none' && published.marks.at(-1).style.display === 'none');
  is('the exported donut centre uses the same share when focusing a slice after a legend redraw',
    published?.middle.textContent === 'B 1, 17%');
  const tinyDonut = render('Pie Chart', dataOf([min, min]), { chartDonut: true, chartHole: 50, chartValues: true });
  const labelPositions = [...tinyDonut.matchAll(/x="([^"]+)" y="([^"]+)"[^>]*data-slice="\d+">(\d+)%/g)]
    .map(([, x, y, share]) => ({ x: +x, y: +y, share: +share }));
  is('rendering two equal subnormal donut slices emits the centered 50% labels',
    JSON.stringify(labelPositions) === JSON.stringify(semicircleLabels));
  for (const hole of [0, 0.5]) {
    const full = pieSlices([1], hole)[0].d;
    for (const [values, dominant] of [[[min, 1], 1], [[1, min], 0], [[1e-10, 1], 1]]) {
      const slices = pieSlices(values, hole);
      is(`a ${hole ? 'donut' : 'pie'} with values ${values} draws a full circle at collapsed SVG endpoints`,
        slices[dominant].share === 100 && slices[dominant].d === full
        && slices[1 - dominant].share === 0 && slices[1 - dominant].d !== full);
    }
    const visibleRemainder = pieSlices([1, 0.001], hole);
    is(`a ${hole ? 'donut' : 'pie'} keeps the visible gap even when its dominant share rounds to 100%`,
      visibleRemainder[0].share === 100 && visibleRemainder[0].d !== full);
    const dominantHtml = render('Pie Chart', dataOf([min, 1]), { chartDonut: hole > 0 });
    is(`the rendered ${hole ? 'donut' : 'pie'} emits the full path on the dominant slice`,
      dominantHtml.includes(`<path d="${full}"`) && (full.match(/A100 100/g) ?? []).length === 2);
  }
  for (const hole of [0.3, 0.5]) {
    const full = pieSlices([1], hole)[0].d, values = [2e-8, 1];
    const slices = pieSlices(values, hole), disc = pieSlices(values)[1];
    const rendered = render('Pie Chart', dataOf(values), { chartDonut: true, chartHole: hole * 100 });
    is(`a ${hole * 100}% donut draws both circles when only the inner endpoints coincide`,
      disc.d !== pieSlices([1])[0].d && slices[1].d === full && slices[1].share === 100
      && (full.match(new RegExp(`A${hole * 100} ${hole * 100} 0 1 0`, 'g')) ?? []).length === 2
      && rendered.includes(`<path d="${full}"`));
  }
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
  const pasted = pasteCells([['Label', 'Value']], [1, 0], rows);
  is('a tall ragged paste keeps its final wider row and pads the others',
    pasted.length === rows.length + 1 && pasted[1].join() === 'A,1,0' && pasted.at(-1).join() === 'Z,-3,extra');
  const groups = rows.map(([label], i) => [label, [i]]);
  const labels = valueMarks({ type: 'Line Chart', values: true, which: 'extremes' },
    { rows: [], groups, px: (i) => i, y: () => 20, lang: 'en' });
  is('a tall series labels both extrema and places its low value below its point',
    (labels.match(/fe-chart-value/g) || []).length === 2 && /x="0" y="38"/.test(labels)
    && /x="150000" y="10"/.test(labels));

  is('very large tick labels stay short and localized', shortNumber(max) === '1.8E308' && shortNumber(max, 'de') === '1,8E308');
  is('truncating a stored unit never leaves half an emoji', unitOf('abcde💶') === 'abcde');
};
