import { shortNumber } from './chart-numbers.js';
import { unitHtml } from './chart-units.js';
import { centerMarks } from './pie-center.js';
import { markSelection, pickedMarks } from './chart-values-which.js';
import { pieParts } from './pie-slices.js';
// Show Values (ours, not on the oracle): each mark's value written on the chart, as the axis writes it (shortNumber: 150,
// 1.5K), in the chart's text colour. A bar's value sits 5 past its top, or 15 inside it when that would leave the plot; a
// point's sits 10 above it, each with the Value prefix and suffix (chart-units.js); a slice's share ('27%') sits halfway out along its middle, or between the rings of a donut, and
// a slice whose arc there is under 30 long is left without one. A bar's or point's value carries its mark's data-series,
// so a series hidden from the published legend hides its values too (chart-legend.js); a slice's carries data-slice, its row,
// and the legend places it again among the slices left with pieValues. render.js chartHtml appends valueMarks to its marks.
// The published page runs pieValues and pieParts as source so the labels use the same percentages as the slices.
export function pieValues(vs, hole = 0) {
  const { weights, sum, shares, lone } = pieParts(vs), r = hole > 0 ? 50 + 50 * hole : 65;
  let a = -Math.PI / 2;
  return vs.map((v, i) => {
    if (!(v > 0) || !Number.isFinite(v)) return null;
    const fraction = weights[i] / sum;
    const a1 = a + 2 * Math.PI * fraction, m = (a + a1) / 2, thin = (a1 - a) * r < 30, share = shares[i];
    a = a1;
    if (thin) return null;
    return lone && !(hole > 0) ? { x: 229.5, y: 114.5, share } : { x: +(229.5 + r * Math.cos(m)).toFixed(2), y: +(114.5 + r * Math.sin(m)).toFixed(2), share };
  });
}
// geometry: the plot's top T, its value-to-height y, its groups ([label, values]), a bar's [x, width] (barAt) or a point's x
// (px), a Pie's row values and the page's language (chart-numbers.js). A donut's middle (pie-center.js) comes first, with Show Values on or off.
export function valueMarks(c, g) {
  const mid = centerMarks(c, g.rows, g.lang);
  if (!c.values) return mid;
  const text = (x, y, s, at) => `<text x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" text-anchor="middle" class="fe-chart-value"${at}>${s}</text>`;
  // Values (chart-values-which.js): only each series' picked marks get a label. With Highest and lowest the lowest sits under its
  // mark: a point's 18 under it, a bar's 15 inside its top when the bar is 18 tall or more.
  const picks = [];
  const kept = (n, k) => {
    if (!picks[k]) {
      const { indices, low } = markSelection(g.groups.map(([, vs]) => vs[k]), c.which);
      picks[k] = { indices: new Set(indices), low };
    }
    return picks[k].indices.has(n);
  };
  const low = (v, k) => v === picks[k].low;
  if (c.type === 'Pie Chart') { const on = new Set(pickedMarks(g.rows, c.which)); return mid + pieValues(g.rows, c.hole).map((p, n) => (p && on.has(n) ? text(p.x, p.y, `${p.share}%`, ` dominant-baseline="central" data-slice="${n}"`) : '')).join(''); }
  if (c.type === 'Line Chart') return g.groups.map(([, vs], n) => vs.map((v, k) => (kept(n, k) ? text(g.px(n), g.y(v) + (low(v, k) ? 18 : -10), unitHtml(shortNumber(v, g.lang), c), ` data-series="${k}"`) : '')).join('')).join('');
  return g.groups.map(([, vs], n) => vs.map((v, k) => {
    if (!kept(n, k)) return '';
    const [x, w] = g.barAt(n, k), top = g.y(Math.max(g.floor ?? 0, v)), room = top - 18 >= g.T && !(low(v, k) && g.y(g.floor ?? 0) - top >= 18);
    return text(x + w / 2, room ? top - 5 : top + 15, unitHtml(shortNumber(v, g.lang), c), ` data-series="${k}"${room ? '' : ' data-in'}`);
  }).join('')).join('');
}
