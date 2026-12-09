// A published Line Chart's Ahead choice, next to its Trend switch (chart-tools.js; ours, as a spreadsheet trendline's forward
// forecast; not on the oracle): Off, 1, 2 or 3 columns, Off at first and kept per chart for the visit. With Trend on and 1 to 3
// ahead, each shown series' trend line runs on past the last column into a pale strip at the plot's right, dotted and fainter
// than the trend, to a small open dot labelled with its expected value in the values' own prefix and suffix ('~1,480'); the
// plot's spoken name adds 'about 1,480 three columns on'. The strip's columns are named '+1', '+2', '+3', or the next months
// when the labels are months ('Jan', 'January'). A series with fewer than three values gets none; a zoom (chart-zoom.js) shows
// it only while the last column is in view; reduced motion draws it at once. A Bar Chart's plot reaches the picture's right
// edge, so it has no room past its last column and no Ahead. These three go into chart-tools.js's script as text: each reads
// only its arguments.

// The trend's values at the ahead columns after n columns: x is the column number, as trendOf (chart-trend.js) fits it.
export function aheadValues(trend, n, ahead) {
  if (!trend) return [];
  return Array.from({ length: Math.max(0, ahead | 0) }, (_, i) => {
    const value = trend.at ? trend.at(n + i) : trend.start + trend.slope * (n + i);
    return +value.toFixed(6);
  });
}
// The ahead columns' names: the next months when every label is a month (short or long, cased as the last one is written), else '+1'.
export function nextLabels(labels, ahead) {
  const abbr = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const full = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const month = (t) => { const w = String(t ?? '').trim().toLowerCase(); return abbr.includes(w) ? abbr.indexOf(w) : full.indexOf(w); };
  const n = Math.max(0, ahead | 0), last = String(labels.at(-1) ?? '').trim();
  if (!labels.length || !labels.every((t) => month(t) >= 0)) return Array.from({ length: n }, (_, i) => `+${i + 1}`);
  const words = labels.some((t) => String(t ?? '').trim().length > 3) ? full : abbr, up = last === last.toUpperCase(), cap = last[0] === last[0].toUpperCase();
  const write = (w) => (up ? w.toUpperCase() : cap ? w[0].toUpperCase() + w.slice(1) : w);
  return Array.from({ length: n }, (_, i) => write(words[(month(last) + i + 1) % 12]));
}
// Draws (or takes away) the plot's forecasts from the trend fits drawTrend left on st.fits, and returns their words, one per
// fit ('' for none). h holds chart-tools.js's readers: doc, NS, r3, axis, labelsOf, aheadValues, nextLabels.
export function drawAhead(st, h, ahead) {
  const { doc, NS, r3 } = h, fits = st.fits || [], said = fits.map(() => '');
  for (const g of st.svg.querySelectorAll(':scope > .fe-chart-ahead')) g.remove();
  if (!st.trend || st.sorted || st.bar || !(ahead > 0) || !fits.length) return said;
  const labels = h.labelsOf(st.svg), shown = labels.filter((t) => t.getAttribute('display') !== 'none');
  // The last column must be in view: a zoom that leaves it out shows no forecast.
  if (!labels.length || labels.at(-1).getAttribute('display') === 'none' || shown.length < 2) return said;
  const xe = +labels.at(-1).getAttribute('x'), ly = +labels.at(-1).getAttribute('y') || 0, step = fits[0].step || 1;
  const vb = (st.svg.getAttribute('viewBox') || '0 0 459 229').split(/[\s,]+/).map(Number), W = vb[2] || 459, H = vb[3] || 229;
  const [T, B] = (st.svg.getAttribute('data-span') || `8 ${H - 28}`).split(' ').map(Number);
  const gap = Math.min(step, (W - 6 - xe) / ahead), y = h.axis(st), far = ['one column', 'two columns', 'three columns'][ahead - 1] || `${ahead} columns`;
  if (!(gap > 2)) return said;
  const still = doc.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const make = (tag, attrs) => { const el = doc.createElementNS(NS, tag); for (const [n, v] of attrs) el.setAttribute(n, v); return el; };
  const g = make('g', [['class', 'fe-chart-ahead'], ['pointer-events', 'none']]);
  g.append(make('rect', [['x', r3(xe)], ['y', r3(T - 4)], ['width', r3(gap * ahead + 4)], ['height', r3(B - T + 4)], ['fill', 'currentColor'], ['fill-opacity', '0.06']]));
  h.nextLabels(labels.map((t) => t.textContent), ahead).forEach((w, i) => {
    const t = make('text', [['x', r3(xe + gap * (i + 1))], ['y', r3(ly)], ['text-anchor', 'middle'], ['fill', 'currentColor'], ['fill-opacity', '0.6'], ['font-size', '10']]);
    t.textContent = w;
    g.append(t);
  });
  fits.forEach((f, n) => {
    if (f.count < 3) return;
    const last = h.aheadValues(f.trend, f.cols, ahead).at(-1);
    if (!Number.isFinite(last)) return;
    const fy = (v, scale) => r3(Math.min(H - 4, Math.max(4, y(v, scale))));
    const y0 = f.trend.at(f.cols - 1, fy), x1 = r3(xe + gap * ahead), y1 = fy(last), end = f.fmt(Math.abs(last));
    const sign = last < 0 ? '-' : '';
    const s = make('g', [['data-ahead', f.series]]);
    s.append(
      make('path', [['d', `M${r3(xe)} ${y0}L${x1} ${y1}`], ['fill', 'none'], ['stroke', f.colour], ['stroke-width', '1.5'], ['stroke-opacity', '0.5'], ['stroke-dasharray', '0.5 6'], ['stroke-linecap', 'round'], ['vector-effect', 'non-scaling-stroke']]),
      make('circle', [['cx', x1], ['cy', y1], ['r', '3'], ['fill', 'none'], ['stroke', f.colour], ['stroke-width', '1.5'], ['stroke-opacity', '0.7']]),
    );
    const t = make('text', [['x', r3(Math.min(W - 2, x1 + 4))], ['y', r3(y1 - 7)], ['text-anchor', 'end'], ['fill', f.colour], ['font-size', '11']]);
    t.textContent = `~${sign}${end}`;
    s.append(t);
    g.append(s);
    said[n] = `about ${sign}${end} ${far} on`;
  });
  st.svg.append(g);
  if (!still && g.animate) g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  return said;
}
