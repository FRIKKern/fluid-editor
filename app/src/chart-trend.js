// A published Line or Bar Chart's Trend switch (ours, as spreadsheet charts' trendline; not on the oracle). On, each shown
// series gets a straight least-squares line across the plot in its colour, dotted, labelled at its right end with its rise
// per column in the values' own prefix and suffix ('+12 a column'); the plot's spoken name adds 'trend up 12 a column'.
// A series with fewer than two values, or only blanks (drawn as 0), gets none. The fit runs over the columns shown, so a
// zoom (chart-zoom.js) fits it again to them; while Sort bars is on there is no trend (the written order is the x axis).
// These three go into chart-tools.js's script as text: each reads only its arguments.

// The least-squares line through the filled values, x being the column number: its rise per column and its value at
// column 0. null with fewer than two filled values.
export function trendOf(values) {
  const ps = [];
  let max = 0;
  values.forEach((v, x) => {
    if (v == null || (typeof v === 'string' && !v.trim()) || !Number.isFinite(+v)) return;
    ps.push([x, +v]);
    max = Math.max(max, Math.abs(v));
  });
  if (ps.length < 2) return null;
  // A power of two rescales nearby values without rounding away bits. Center on the first value before taking the mean.
  const scale = max > 1e150 || (max > 0 && max < 1e-150) ? 2 ** Math.min(1023, Math.floor(Math.log2(max))) : 1;
  const origin = ps[0][1] / scale, delta = (v) => v / scale - origin;
  const mx = ps.reduce((s, p) => s + p[0], 0) / ps.length, my = ps.reduce((s, p) => s + delta(p[1]), 0) / ps.length;
  let sxy = 0, sxx = 0;
  for (const [x, v] of ps) { sxy += (x - mx) * (delta(v) - my); sxx += (x - mx) * (x - mx); }
  const rise = sxy / sxx, slope = rise * scale, start = (origin + (my - rise * mx)) * scale;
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
  const col = (x) => cs.reduce((b, c, n) => (Math.abs(c - x) < Math.abs(cs[b] - x) ? n : b), 0);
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
    const at = (x) => r3(y(t.start + (t.slope * (x - cs[0])) / (step || 1))), y0 = at(L), y1 = at(R);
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
