// scripts/cases/chart/pie-shares-total.mjs: a Pie Chart's shown shares add up to 100. pieSlices rounds by largest remainder
// (ties to the earlier row), so three equal slices read 34, 33 and 33, not 33 each; 150 and 400 still read 27 and 73; a
// value of 0 stays null. Show Values' labels (pieValues) say the same shares as the slices' words.
import { pieSlices } from '../../../app/src/pie-slices.js';
import { pieValues } from '../../../app/src/chart-values.js';

export default ({ is }) => {
  const shares = (vs) => pieSlices(vs).map((s) => (s ? s.share : null));
  const sum = (xs) => xs.reduce((t, x) => t + (x ?? 0), 0);
  const three = shares([1, 1, 1]);
  is(`pie shares: pieSlices([1, 1, 1]) reads 34, 33, 33 (${three.join(', ')})`, three.join(',') === '34,33,33');
  const two = shares([150, 400]);
  is(`pie shares: pieSlices([150, 400]) still reads 27 and 73 (${two.join(', ')})`, two.join(',') === '27,73');
  const zero = shares([0, 5]);
  is(`pie shares: pieSlices([0, 5]) keeps null for the 0 (${zero.join(', ')})`, zero[0] === null && zero[1] === 100);
  for (const vs of [[1, 1, 1], [1, 1, 1, 1, 1, 1, 1], [150, 250, 150], [1, 2, 3, 4, 5, 6], [0, 3, 0, 3, 3]]) {
    is(`pie shares: pieSlices([${vs.join(', ')}]) adds up to 100 (${shares(vs).join(', ')})`, sum(shares(vs)) === 100);
  }
  const labels = pieValues([1, 1, 1]).map((p) => p && p.share);
  is(`pie shares: Show Values on three equal slices writes 34, 33, 33 (${labels.join(', ')})`, labels.join(',') === '34,33,33');
};
