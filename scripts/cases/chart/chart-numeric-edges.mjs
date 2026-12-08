import { cleanData, readNumber } from '../../../app/src/chart-cell-numbers.js';
import { shortNumber } from '../../../app/src/chart-numbers.js';
import { seriesStats, shareOf, statNumber } from '../../../app/src/chart-stats.js';
import { changeOf, medianOf } from '../../../app/src/chart-stats-more.js';
import { transposeChart } from '../../../app/src/chart-transpose.js';
import { trendOf } from '../../../app/src/chart-trend.js';
import { unitOf } from '../../../app/src/chart-units.js';
import { axisRange, barAxis } from '../../../app/src/chart-y-range.js';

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
  is('an out-of-range total is displayed as unavailable', statNumber(huge.total) === '–');
  is('percentage change across opposite large values is finite', changeOf([-1e308, 1e308])?.pct === 200);
  is('an unrepresentable percentage change is unavailable', changeOf([min, max]) === null);
  is('a pie hover share needs a finite positive total and value', shareOf('5', Infinity) === '' && shareOf('-3', 5) === '' && shareOf('5', -3) === '');

  const largeTrend = trendOf([-1e308, null, 1e308]);
  is('trend fitting preserves a finite slope across a large gap', largeTrend?.slope === 1e308 && largeTrend.start === -1e308);
  is('trend fitting retains subnormal changes', trendOf([min, 2 * min])?.slope === min);
  is('trend fitting ignores whitespace-only cells', trendOf([5, '  ']) === null);
  is('trend fitting declines a slope beyond the finite number range', trendOf([-max, max]) === null);

  const flat = axisRange([max], max, ''), negativeFlat = axisRange([-max], '', -max);
  is('an auto end can expand inward from an extreme positive start', finiteAxis(flat) && flat[1] === max);
  is('an auto start can expand inward from an extreme negative end', finiteAxis(negativeFlat) && negativeFlat[0] === -max);
  is('rounded auto limits still cover fractional values', axisRange([3.0000000000001], 0, '')[1] >= 3.0000000000001 && axisRange([-3.0000000000001], '', 0)[0] <= -3.0000000000001);
  is('explicit and bar axes keep finite steps when their spans overflow', finiteAxis(axisRange([-max, max], -max, max)) && finiteAxis(barAxis([-max, max])));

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
