import { CHART_TABLE_SCRIPT } from './chart-table.js';
// A published chart's legend (ours, inferred: not read on the oracle). With more than one item, each item is a button
// (aria-pressed): a press hides the marks of its series (render.js chartHtml gives each bar, zero line, line, point and
// slice a data-series, the legend item's index) and greys the item; a second press shows them again. The value axis
// stays as drawn. Hiding every item leaves the empty plot. The editor canvas keeps the plain list: only the published
// page (page.html, exportPage) runs this.
export function bindChartLegends(doc) {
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
// The Show data button and its table come with it (chart-table.js).
export const CHART_LEGEND_SCRIPT = `(${bindChartLegends})(document);\n${CHART_TABLE_SCRIPT}`;
