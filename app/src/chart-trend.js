// A published Line or Bar Chart's Trend switch (ours, as spreadsheet charts' trendline; not on the oracle). On, each shown
// series gets a straight least-squares line across the plot in its colour, dotted, labelled at its right end with its rise
// per column in the values' own prefix and suffix ('+12 a column'); the plot's spoken name adds 'trend up 12 a column'.
// A series with fewer than two values, or only blanks (drawn as 0), gets none. The fit runs over the columns shown, so a
// zoom (chart-zoom.js) fits it again to them; while Sort bars is on there is no trend (the written order is the x axis).
// These three go into chart-tools.js's script as text, with the exact arithmetic helpers in scope.
import { subnormalUnits, roundedValue } from './chart-float.js';

// The least-squares line through the filled values, x being the column number. Keep the exact fit for projection
// even when its value at column 0 is too large for a Number.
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
  const rise = count * sumXY - sumX * sumY, intercept = sumXX * sumY - sumX * sumXY;
  const slope = roundedValue(rise, denominator), start = roundedValue(intercept, denominator);
  if (!Number.isFinite(slope)) return null;
  return {
    slope,
    ...(Number.isFinite(start) ? { start } : {}),
    at(column, project) {
      // Include the exact binary64 column coordinate, which can be fractional at the ends of a Bar plot.
      const units = (intercept << 1074n) + rise * subnormalUnits(column, bits);
      let divisor = denominator << 1074n, value = roundedValue(units, divisor), scale = 1;
      if (!project) return value;
      while (!Number.isFinite(value)) {
        divisor <<= 1n;
        scale *= 2;
        value = roundedValue(units, divisor);
      }
      return project(value, scale);
    },
  };
}
// '+12 a column', '-2.5 a column'; fmt writes the size of the rise.
export function trendLabel(slope, fmt) {
  return `${slope > 0 ? '+' : slope < 0 ? '-' : ''}${fmt(Math.abs(slope))} a column`;
}
// Draws (or takes away) the plot's trend lines and returns their words for its spoken name. h holds chart-tools.js's
// readers: doc, NS, r3, axis, ends, shownSeries, valueOf, words, centre, centresOf, trendOf, trendLabel.
export function drawTrend(st, h) {
  const { doc, NS, r3 } = h, said = [];
  st.fits = []; // each line's fit, for its forecast (chart-ahead.js)
  for (const g of st.svg.querySelectorAll(':scope > .fe-chart-trend')) g.remove();
  if (!st.trend || st.sorted) return said;
  const cs = h.centresOf(st.svg);
  if (cs.length < 2) return said;
  const y = h.axis(st), [L, R] = h.ends(st, cs), step = (cs.at(-1) - cs[0]) / (cs.length - 1);
  // Keep the first index of each centre, including centres that coincide after zoom rounding.
  const columns = [];
  for (let i = 0; i < cs.length; i++) if (i === 0 || cs[i] !== cs[i - 1]) columns.push(i);
  const hidden = (m) => m.getAttribute('display') === 'none' || m.style.display === 'none';
  for (const k of h.shownSeries(st.svg)) {
    const ms = [...st.svg.querySelectorAll(`${st.bar ? '.fe-chart-bar' : '.fe-chart-point'}[data-series="${k}"]`)].filter((m) => !hidden(m));
    const vs = cs.map(() => null);
    let cursor = 0, furthest = -Infinity, hasValue = false, count = 0;
    for (const m of ms) {
      const x = h.centre(m);
      let first = 0, last = cursor;
      if (x >= furthest) {
        furthest = x;
        while (cursor < columns.length - 1 && cs[columns[cursor]] < x) cursor++;
        first = cursor;
      } else {
        // Find out-of-order marks without moving the forward cursor back.
        while (first < last) {
          const mid = Math.floor((first + last) / 2);
          if (cs[columns[mid]] < x) first = mid + 1;
          else last = mid;
        }
      }
      if (first > 0 && x - cs[columns[first - 1]] <= Math.abs(cs[columns[first]] - x)) first--;
      vs[columns[first]] = st.bar ? h.valueOf(m) : +m.dataset.v;
    }
    for (const v of vs) {
      if (v !== null) count++;
      if (v) hasValue = true;
    }
    if (!hasValue) continue;
    const t = h.trendOf(vs);
    if (!t) continue;
    // The values' prefix and suffix, read off the first mark's own value ('$1,500 kr' gives '$' and ' kr').
    const shown = (st.bar ? h.words(ms[0]).split(': ').at(-1) : ms[0].dataset.w) || '', num = /\d[\d,]*(?:\.\d+)?/.exec(shown);
    const pre = num ? shown.slice(0, num.index).replace(/[-−]$/, '') : '', post = num ? shown.slice(num.index + num[0].length) : '';
    const fmt = (v) => `${pre}${(+v.toFixed(2)).toLocaleString('en-US')}${post}`, size = +Math.abs(t.slope).toFixed(2);
    const at = (x) => r3(t.at((x - cs[0]) / (step || 1), y));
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
    st.fits.push({ series: k, trend: t, cols: cs.length, count, step, fmt, colour });
    said.push(size ? `trend ${t.slope > 0 ? 'up' : 'down'} ${fmt(size)} a column` : 'trend flat');
  }
  return said;
}
