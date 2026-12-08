import { CHART_TABLE_SCRIPT } from './chart-table.js';
import { CHART_FULLSCREEN_SCRIPT } from './chart-fullscreen.js';
import { pieParts, pieSlices } from './pie-slices.js';
import { pieValues } from './chart-values.js';
// A published chart's legend (ours, inferred: not read on the oracle). With more than one item, each item is a button
// (aria-pressed): a press hides the marks of its series (render.js chartHtml gives each bar, zero line, line, point and
// slice a data-series, the legend item's index) and greys the item; a second press shows them again. The value axis
// stays as drawn. Hiding every item leaves the empty plot. A Pie Chart closes the gap instead: the slices left are drawn
// again as a whole disc (or ring, keeping a donut's hole, the svg's data-hole) by pie (pie-slices.js, the renderer's own rule), and their words and the plot's spoken name say
// their shares among them ('New York: 150 (50%)'); showing the slice again puts it back. The editor canvas keeps
// the plain list: only the published page (page.html, exportPage) runs this.
export function bindChartLegends(doc, pie, values) {
  const win = doc.defaultView;
  if (win.__chartLegends) return;
  win.__chartLegends = true;
  const items = (ul) => [...ul.children].filter((e) => e.tagName === 'LI');
  const upgrade = () => {
    for (const ul of doc.querySelectorAll('.chart-block-legend ul')) {
      const lis = items(ul);
      if (lis.length < 2) continue;
      for (const li of lis) {
        if (li.hasAttribute('aria-pressed')) continue;
        li.setAttribute('role', 'button');
        li.setAttribute('tabindex', '0');
        li.setAttribute('aria-pressed', 'true');
        li.style.cursor = 'pointer';
      }
    }
  };
  const toggle = (li) => {
    const shown = li.getAttribute('aria-pressed') === 'false', k = items(li.parentElement).indexOf(li);
    const scope = li.closest('.chart-block-legend').parentElement;
    li.setAttribute('aria-pressed', String(shown));
    li.style.opacity = shown ? '' : '0.4';
    for (const m of scope.querySelectorAll(`[data-series="${k}"]`)) m.style.display = shown ? '' : 'none';
    const plot = scope.querySelector('.fe-chart-plot'), svg = plot?.querySelector('svg.fe-chart-pie');
    if (svg && pie) redraw(plot, svg, items(li.parentElement));
  };
  const redraw = (plot, svg, lis) => {
    const ms = [...svg.querySelectorAll('[data-series]')], off = (m) => lis[+m.dataset.series]?.getAttribute('aria-pressed') === 'false';
    const vs = ms.map((m) => (off(m) ? 0 : +m.dataset.v)), out = pie(vs, +svg.dataset.hole || 0), said = [];
    // Show Values' shares (chart-values.js) move to the slices left and say their new shares; a hidden slice's goes with it.
    const at = values ? values(vs, +svg.dataset.hole || 0) : [];
    for (const t of svg.querySelectorAll('text.fe-chart-value[data-slice]')) {
      const p = at[ms.findIndex((m) => m.dataset.series === t.dataset.slice)];
      t.style.display = p ? '' : 'none';
      if (p) { t.setAttribute('x', p.x); t.setAttribute('y', p.y); t.textContent = `${p.share}%`; }
    }
    ms.forEach((m, n) => {
      if (!out[n]) return;
      if (m.tagName.toLowerCase() === 'path') m.setAttribute('d', out[n].d);
      const words = `${m.dataset.label}: ${m.dataset.w ?? m.dataset.v} (${out[n].share}%)`, t = m.querySelector(':scope > title');
      if (t) t.textContent = words;
      else m.dataset.tip = words;
      said.push(`${m.dataset.label} ${m.dataset.w ?? m.dataset.v} (${out[n].share}%)`.trim());
    });
    plot.setAttribute('aria-label', `${plot.dataset.kind}${said.length ? `: ${said.join(', ')}` : ''}`);
    plot.dispatchEvent(new win.CustomEvent('fe-chart-mark', { bubbles: true })); // a donut's middle sums the slices left (pie-center.js)
  };
  const itemOf = (e) => { const li = e.target.closest?.('.chart-block-legend li[aria-pressed]'); return li && doc.contains(li) ? li : null; };
  doc.addEventListener('click', (e) => { const li = itemOf(e); if (li) toggle(li); });
  doc.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const li = itemOf(e);
    if (!li) return;
    e.preventDefault();
    toggle(li);
  });
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new legends.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
// The Show data button and its table come with it (chart-table.js), and the Enlarge chart button (chart-fullscreen.js).
export const CHART_LEGEND_SCRIPT = `((pieParts) => {
  (${bindChartLegends})(document, ${pieSlices}, ${pieValues});
})(${pieParts});\n${CHART_TABLE_SCRIPT}\n${CHART_FULLSCREEN_SCRIPT}`;
