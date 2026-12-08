// A published Line or Bar Chart's Trend switch (ours, as spreadsheet charts' trendline; not on the oracle). On, each shown
// series gets a straight least-squares line across the plot in its colour, dotted, labelled at its right end with its rise
// per column in the values' own prefix and suffix ('+12 a column'); the plot's spoken name adds 'trend up 12 a column'.
// A series with fewer than two values, or only blanks (drawn as 0), gets none. The fit runs over the columns shown, so a
// zoom (chart-zoom.js) fits it again to them; while Sort bars is on there is no trend (the written order is the x axis).
// These three go into chart-tools.js's script as text, with the exact arithmetic helpers in scope.
import { subnormalUnits, roundedValue } from './chart-float.js';

// The least-squares line through the filled values, x being the column number: its rise per column and its value at
// column 0. null with fewer than two filled values.
export function trendOf(values) {
  const bits = new DataView(new ArrayBuffer(8));
  let count = 0n, sumX = 0n, sumY = 0n, sumXX = 0n, sumXY = 0n;
  values.forEach((v, i) => {
    if (v == null || (typeof v === 'string' && !v.trim())) return;
    const number = +v;
    if (!Number.isFinite(number)) return;
    const x = BigInt(i), y = subnormalUnits(number, bits);
    count++;
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumXY += x * y;
  });
  if (count < 2n) return null;
  // Solve the least-squares normal equations with integer column indices and exact y values, then round each result.
  const denominator = count * sumXX - sumX * sumX;
  const slope = roundedValue(count * sumXY - sumX * sumY, denominator);
  const start = roundedValue(sumXX * sumY - sumX * sumXY, denominator);
  return Number.isFinite(slope) && Number.isFinite(start) ? { slope, start } : null;
}
// '+12 a column', '-2.5 a column'; fmt writes the size of the rise.
export function trendLabel(slope, fmt) {
  return `${slope > 0 ? '+' : slope < 0 ? '-' : ''}${fmt(Math.abs(slope))} a column`;
}
// Draws (or takes away) the plot's trend lines and returns their words for its spoken name. h holds chart-tools.js's
// readers: doc, NS, r3, axis, ends, shownSeries, valueOf, words, centre, labelsOf, trendOf, trendLabel.
export function drawTrend(st, h) {
  const { doc, NS, r3 } = h, said = [];
  st.fits = []; // each line's fit, for its forecast (chart-ahead.js)
  for (const g of st.svg.querySelectorAll(':scope > .fe-chart-trend')) g.remove();
  if (!st.trend || st.sorted) return said;
  const cs = h.labelsOf(st.svg).filter((t) => t.getAttribute('display') !== 'none').map((t) => +t.getAttribute('x')).sort((a, b) => a - b);
  if (cs.length < 2) return said;
  const y = h.axis(st), [L, R] = h.ends(st), step = (cs.at(-1) - cs[0]) / (cs.length - 1);
  const col = (x) => {
    let first = 0, last = cs.length - 1;
    while (first < last) {
      const mid = Math.floor((first + last) / 2);
      if (cs[mid] < x) first = mid + 1;
      else last = mid;
    }
    // If two columns are equally near, keep the earlier one, including coincident centres after zoom rounding.
    if (first > 0 && Math.abs(cs[first - 1] - x) <= Math.abs(cs[first] - x)) first--;
    while (first > 0 && cs[first - 1] === cs[first]) first--;
    return first;
  };
  const hidden = (m) => m.getAttribute('display') === 'none' || m.style.display === 'none';
  for (const k of h.shownSeries(st.svg)) {
    const ms = [...st.svg.querySelectorAll(`${st.bar ? '.fe-chart-bar' : '.fe-chart-point'}[data-series="${k}"]`)].filter((m) => !hidden(m));
    const vs = cs.map(() => null);
    for (const m of ms) vs[col(h.centre(m))] = st.bar ? h.valueOf(m) : +m.dataset.v;
    if (vs.every((v) => !v)) continue;
    const t = h.trendOf(vs);
    if (!t) continue;
    // The values' prefix and suffix, read off the first mark's own value ('$1,500 kr' gives '$' and ' kr').
    const shown = (st.bar ? h.words(ms[0]).split(': ').at(-1) : ms[0].dataset.w) || '', num = /\d[\d,]*(?:\.\d+)?/.exec(shown);
    const pre = num ? shown.slice(0, num.index).replace(/[-−]$/, '') : '', post = num ? shown.slice(num.index + num[0].length) : '';
    const fmt = (v) => `${pre}${(+v.toFixed(2)).toLocaleString('en-US')}${post}`, size = +Math.abs(t.slope).toFixed(2);
    const at = (x) => {
      const column = (x - cs[0]) / (step || 1), value = t.start + t.slope * column;
      if (Number.isFinite(value)) return r3(y(value));
      // Scale both terms before adding. Even an out-of-range value can map to an ordinary SVG coordinate.
      const scale = 2 ** (1 + Math.ceil(Math.log2(Math.max(1, Math.abs(column)))));
      return r3(y(t.start / scale + (t.slope / scale) * column, scale));
    };
    const y0 = at(L), y1 = at(R);
    const colour = st.svg.querySelector(`${st.bar ? '.fe-chart-bar' : '.fe-chart-line'}[data-series="${k}"]`)?.getAttribute(st.bar ? 'fill' : 'stroke') || 'currentColor';
    const g = doc.createElementNS(NS, 'g'), path = doc.createElementNS(NS, 'path'), text = doc.createElementNS(NS, 'text');
    g.setAttribute('class', 'fe-chart-trend');
    g.setAttribute('data-trend', k);
    g.setAttribute('pointer-events', 'none');
    for (const [n, v] of [['d', `M${r3(L)} ${y0}L${r3(R)} ${y1}`], ['fill', 'none'], ['stroke', colour], ['stroke-width', '2'], ['stroke-dasharray', '0.5 4'], ['stroke-linecap', 'round'], ['vector-effect', 'non-scaling-stroke']]) path.setAttribute(n, v);
    for (const [n, v] of [['x', r3(R)], ['y', r3(y1 + 14)], ['text-anchor', 'end'], ['fill', colour], ['font-size', '12']]) text.setAttribute(n, v);
    text.textContent = h.trendLabel(size ? t.slope : 0, fmt);
    g.append(path, text);
    st.svg.append(g);
    st.fits.push({ series: k, trend: t, cols: cs.length, count: vs.filter((v) => v !== null).length, step, fmt, colour });
    said.push(size ? `trend ${t.slope > 0 ? 'up' : 'down'} ${fmt(size)} a column` : 'trend flat');
  }
  return said;
}
