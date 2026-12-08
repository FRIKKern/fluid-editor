import { shortNumber } from './chart-numbers.js';
import { unitHtml } from './chart-units.js';
import { pieParts, pieSlices } from './pie-slices.js';
// A donut's middle (ours, as dashboard donuts read; not on the oracle). A Pie Chart with a hole writes the sum of its rows
// above 0 in the hole's centre, 229.5 114.5 (pie-slices.js), as the value axis writes numbers (shortNumber: 550, 2K) with the
// Value prefix and suffix, in the chart's text colour, and under it a small Total, or the chart's Y Axis Title when set. A
// hole under 0.4 writes the number alone, smaller; no hole or a sum of 0 writes nothing. chart-values.js valueMarks appends it.
const esc = (s) => unitHtml(s, null);
export function centerMarks(c, rows, lang = 'en') {
  const sum = (rows || []).reduce((a, v) => a + (v > 0 ? v : 0), 0);
  if (c.type !== 'Pie Chart' || !(c.hole > 0) || !(sum > 0)) return '';
  const wide = c.hole >= 0.4, size = wide ? 24 : 14, title = (c.yTitle || '').trim() || 'Total';
  const text = (y, s, at) => `<text x="229.5" y="${y}" text-anchor="middle" dominant-baseline="central" fill="currentColor" pointer-events="none"${at}>${s}</text>`;
  return `<g class="fe-chart-center" data-size="${size}" data-pre="${esc(c.prefix || '')}" data-post="${esc(c.suffix || '')}">${text(wide ? 108.5 : 114.5, unitHtml(shortNumber(sum, lang), c), ` font-size="${size}" class="fe-chart-center-value"`)}${wide ? text(130.5, esc(title), ' font-size="11" fill-opacity="0.6" class="fe-chart-center-title"') : ''}</g>`;
}
// A slice's words in the middle while it is pointed at or focused: its label, its value and its share ('New York 150, 27%').
export const centerWords = (label, value, share) => `${label ? `${label} ` : ''}${value}, ${share}%`;
// The published swap: chart-hover.js and chart-keys.js fire fe-chart-mark on the slice pointed at or focused, and on the
// plot when it is left; the legend (chart-legend.js) fires it on the plot after a redraw. The middle then shows that slice's
// words, its share among the slices shown (as pieSlices rounds it, so it matches the slice's own words), or the sum of the
// slices shown, in the page's Language (<html lang>, from Page Settings) as render.js wrote it: 1.500 on a German page.
// Self-contained: the page runs it as source.
export function bindPieCenter(doc, short, words, pie) {
  const win = doc.defaultView, lang = doc.documentElement?.lang || 'en';
  if (win.__pieCenter) return;
  win.__pieCenter = true;
  doc.addEventListener('fe-chart-mark', (e) => {
    const plot = e.target.closest?.('.fe-chart-plot'), g = plot?.querySelector('svg.fe-chart-pie .fe-chart-center');
    if (!g) return;
    const [value, title] = g.querySelectorAll('text'), m = e.target.closest('.fe-chart-slice');
    const shown = [...plot.querySelectorAll('svg .fe-chart-slice')].filter((s) => s.style.display !== 'none');
    const sum = shown.reduce((a, s) => a + (+s.dataset.v > 0 ? +s.dataset.v : 0), 0), on = m && shown.includes(m) && sum > 0;
    g.style.display = sum > 0 ? '' : 'none';
    value.textContent = on ? words(m.dataset.label, m.dataset.w ?? m.dataset.v, pie(shown.map((s) => +s.dataset.v))[shown.indexOf(m)]?.share) : `${g.dataset.pre}${short(sum, lang)}${g.dataset.post}`;
    value.setAttribute('font-size', on ? '12' : g.dataset.size);
    if (title) title.style.display = on ? 'none' : '';
  });
}
export const PIE_CENTER_SCRIPT = `((pieParts) => {
  (${bindPieCenter})(document, ${shortNumber}, ${centerWords}, ${pieSlices});
})(${pieParts});`;
