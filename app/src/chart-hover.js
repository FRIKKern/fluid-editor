import { CHART_CHANGE_SOURCE } from './chart-change.js';
import { fullNumber } from './chart-numbers.js';
// A published chart under the pointer (ours, inferred: the oracle's canvas marks were not read). Each mark's words move off
// its <title> into a data-tip when this starts, so the browser's own slow tooltip never doubles the label. On a Bar Chart's
// bar or a Pie Chart's slice the pointer shows those words in the label the arrow keys use (chart-keys.js), over the mark.
// On a Line Chart the pointer anywhere in the plot picks the nearest column: a thin upright guide is drawn there, each
// shown series' point on it grows, and the label lists the column and each series ('Two: A 150, B 50'). A series hidden
// from the legend is left out. Leaving the plot hides it all; a touch shows it where the finger lifts. Only the published
// page (page.html, exportPage) runs this; it binds on the document and lifts the words of a redrawn page too.
// With change (chartHoverScript, below), each series also says its change from the column before as written: the point before
// it in its own line, so a zoomed chart's first shown column names the hidden one ('A 150 (+30, +25% since One)')
// (chart-change.js). Flipped, the columns are the series and each row is compared with the row before.
export function bindChartHover(doc, parts, change) {
  const win = doc.defaultView;
  if (win.__chartHover) return;
  win.__chartHover = true;
  const NS = 'http://www.w3.org/2000/svg';
  const lift = () => {
    for (const t of doc.querySelectorAll('.fe-chart-plot svg [data-series] > title')) {
      t.parentElement.dataset.tip = t.textContent;
      t.remove();
    }
  };
  const seen = (m) => win.getComputedStyle(m).display !== 'none';
  const grown = new Set();
  const mark = (el) => el.dispatchEvent(new win.CustomEvent('fe-chart-mark', { bubbles: true })); // a donut's middle (pie-center.js)
  let on = null;
  const clear = () => {
    for (const m of grown) m.setAttribute('r', m.dataset.r);
    grown.clear();
    if (!on) return;
    const tip = on.querySelector(':scope > .fe-chart-tip'), guide = on.querySelector('.fe-chart-guide');
    if (tip) tip.hidden = true;
    if (guide) guide.setAttribute('display', 'none');
    mark(on);
    on = null;
  };
  const show = (plot, text, r) => {
    const { tip } = parts(doc, plot), p = plot.getBoundingClientRect();
    tip.textContent = text;
    tip.style.left = `${r.left - p.left + r.width / 2}px`;
    tip.style.top = `${r.top - p.top}px`;
    tip.hidden = false;
    on = plot;
  };
  // A number as the chart writes this point's value: its separators in the page's Language (<html lang>, as render.js wrote
  // data-w: 1.500 on a German page), and the Value prefix and suffix around them (data-w).
  const fmtOf = (c) => {
    const lang = doc.documentElement?.lang || 'en', num = (n) => change.fullNumber(n, lang);
    const full = num(+c.dataset.v), w = c.dataset.w ?? full, k = w.indexOf(full);
    const [pre, post] = k < 0 ? ['', ''] : [w.slice(0, k), w.slice(k + full.length)];
    return (n) => `${pre}${num(n)}${post}`;
  };
  const changeLabel = (svg, col) => change.labelWithChanges(col[0].dataset.col, col.map((c) => {
    const line = [...svg.querySelectorAll(`.fe-chart-point[data-series="${c.dataset.series}"]`)], p = line[line.indexOf(c) - 1];
    return { name: c.dataset.name ?? '', prev: p ? +p.dataset.v : null, now: +c.dataset.v, since: p && !seen(p) ? p.dataset.col : '' };
  }), fmtOf(col[0])); // one unit for the whole chart
  const column = (plot, x, y) => {
    const svg = plot.querySelector('svg'), pts = [...svg.querySelectorAll('.fe-chart-point')];
    if (!pts.length) return false;
    const m = svg.getScreenCTM();
    if (!m) return false;
    const pt = svg.createSVGPoint();
    pt.x = x;
    pt.y = y;
    const sx = pt.matrixTransform(m.inverse()).x;
    let best = null;
    for (const c of pts) { const cx = +c.getAttribute('cx'); if (best === null || Math.abs(cx - sx) < Math.abs(best - sx)) best = cx; }
    const col = pts.filter((c) => +c.getAttribute('cx') === best && seen(c));
    if (!col.length) return true;
    let guide = svg.querySelector('.fe-chart-guide');
    if (!guide) {
      guide = doc.createElementNS(NS, 'path');
      guide.setAttribute('class', 'fe-chart-guide');
      guide.setAttribute('stroke', 'currentColor');
      guide.setAttribute('stroke-opacity', '0.4');
      guide.setAttribute('stroke-width', '1');
      guide.setAttribute('vector-effect', 'non-scaling-stroke');
      guide.setAttribute('pointer-events', 'none');
      svg.insertBefore(guide, svg.querySelector('.fe-chart-line'));
    }
    const [top, bottom] = (svg.dataset.span || '0 229').split(' ');
    guide.setAttribute('d', `M${best} ${top}V${bottom}`);
    guide.removeAttribute('display');
    for (const c of col) {
      c.dataset.r ??= c.getAttribute('r');
      c.setAttribute('r', String((+c.dataset.r || 4) * 1.5)); // a point drawn at r 0 (Points off) shows on the guide
      grown.add(c);
    }
    const vals = col.map((c) => (c.dataset.name !== undefined ? `${c.dataset.name} ${c.dataset.w ?? c.dataset.v}` : c.dataset.w ?? c.dataset.v));
    const high = col.map((c) => c.getBoundingClientRect()).reduce((a, b) => (b.top < a.top ? b : a));
    show(plot, change ? changeLabel(svg, col) : `${col[0].dataset.col}: ${vals.join(', ')}`, high);
    return true;
  };
  const point = (x, y, target) => {
    const plot = target?.closest?.('.fe-chart-plot');
    clear();
    if (!plot) return;
    if (column(plot, x, y)) return;
    const m = target.closest('[data-tip]');
    if (m && plot.contains(m) && seen(m)) { show(plot, m.dataset.tip, m.getBoundingClientRect()); mark(m); }
  };
  doc.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch') point(e.clientX, e.clientY, e.target); });
  doc.addEventListener('pointerout', (e) => {
    if (e.pointerType === 'touch' || !on || (e.relatedTarget && on.contains(e.relatedTarget))) return;
    clear();
  });
  doc.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') point(e.clientX, e.clientY, doc.elementFromPoint(e.clientX, e.clientY)); });
  lift();
  // A redraw of the page (page.html draws a newer Save in place) brings new marks with their <title>.
  new win.MutationObserver(lift).observe(doc.body, { childList: true, subtree: true });
}
// The pointer's script for the published page: the label parts (chart-keys.js chartTipParts) and the change words, as source.
export const chartHoverScript = (parts) => `(${bindChartHover})(document, ${parts}, (() => {
const fullNumber = ${fullNumber};
${CHART_CHANGE_SOURCE}
return { fullNumber, labelWithChanges };
})());`;
