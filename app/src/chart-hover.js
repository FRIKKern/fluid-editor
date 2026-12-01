// A published chart under the pointer (ours, inferred: the oracle's canvas marks were not read). Each mark's words move off
// its <title> into a data-tip when this starts, so the browser's own slow tooltip never doubles the label. On a Bar Chart's
// bar or a Pie Chart's slice the pointer shows those words in the label the arrow keys use (chart-keys.js), over the mark.
// On a Line Chart the pointer anywhere in the plot picks the nearest column: a thin upright guide is drawn there, each
// shown series' point on it grows, and the label lists the column and each series ('Two: A 150, B 50'). A series hidden
// from the legend is left out. Leaving the plot hides it all; a touch shows it where the finger lifts. Only the published
// page (page.html, exportPage) runs this; it binds on the document and lifts the words of a redrawn page too.
export function bindChartHover(doc, parts) {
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
    show(plot, `${col[0].dataset.col}: ${vals.join(', ')}`, high);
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
