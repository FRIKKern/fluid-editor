import { shortNumber } from './chart-numbers.js';
import { unitHtml } from './chart-units.js';
import { centerMarks } from './pie-center.js';
// Show Values (ours, not on the oracle): each mark's value written on the chart, as the axis writes it (shortNumber: 150,
// 1.5K), in the chart's text colour. A bar's value sits 5 past its top, or 15 inside it when that would leave the plot; a
// point's sits 10 above it, each with the Value prefix and suffix (chart-units.js); a slice's share ('27%') sits halfway out along its middle, or between the rings of a donut, and
// a slice whose arc there is under 30 long is left without one. A bar's or point's value carries its mark's data-series,
// so a series hidden from the published legend hides its values too (chart-legend.js); a slice's carries data-slice, its row,
// and the legend places it again among the slices left with pieValues. render.js chartHtml appends valueMarks to its marks.
// pieValues is self-contained: the published page runs it as source.
export function pieValues(vs, hole = 0) {
  const sum = vs.reduce((a, v) => a + (v > 0 ? v : 0), 0), lone = vs.filter((v) => v > 0).length === 1, r = hole > 0 ? 50 + 50 * hole : 65;
  let a = -Math.PI / 2;
  return vs.map((v) => {
    if (!(v > 0)) return null;
    const a1 = a + (2 * Math.PI * v) / sum, m = (a + a1) / 2, thin = (a1 - a) * r < 30, share = Math.round((100 * v) / sum);
    a = a1;
    if (thin) return null;
    return lone && !(hole > 0) ? { x: 229.5, y: 114.5, share } : { x: +(229.5 + r * Math.cos(m)).toFixed(2), y: +(114.5 + r * Math.sin(m)).toFixed(2), share };
  });
}
// geometry: the plot's top T, its value-to-height y, its groups ([label, values]), a bar's [x, width] (barAt) or a point's x
// (px), and a Pie's row values. A donut's middle (pie-center.js) comes first, with Show Values on or off.
export function valueMarks(c, g) {
  const mid = centerMarks(c, g.rows);
  if (!c.values) return mid;
  const text = (x, y, s, at) => `<text x="${+x.toFixed(2)}" y="${+y.toFixed(2)}" text-anchor="middle" class="fe-chart-value"${at}>${s}</text>`;
  if (c.type === 'Pie Chart') return mid + pieValues(g.rows, c.hole).map((p, n) => (p ? text(p.x, p.y, `${p.share}%`, ` dominant-baseline="central" data-slice="${n}"`) : '')).join('');
  if (c.type === 'Line Chart') return g.groups.map(([, vs], n) => vs.map((v, k) => text(g.px(n), g.y(v) - 10, unitHtml(shortNumber(v), c), ` data-series="${k}"`)).join('')).join('');
  return g.groups.map(([, vs], n) => vs.map((v, k) => {
    const [x, w] = g.barAt(n, k), top = g.y(Math.max(g.floor ?? 0, v)), room = top - 18 >= g.T;
    return text(x + w / 2, room ? top - 5 : top + 15, unitHtml(shortNumber(v), c), ` data-series="${k}"${room ? '' : ' data-in'}`);
  }).join('')).join('');
}
