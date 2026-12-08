// A published Line or Bar Chart's two switches (ours, not on the oracle). With four or more columns, a row of small buttons
// sits above the plot, each with aria-pressed. Average draws a dashed line across the plot at each shown series' mean, in
// the series' colour, labelled 'Avg 42.5'; hiding a series from the legend (chart-legend.js) takes its line away, showing
// it puts it back. Sort bars (Bar Charts only) reorders the columns from highest to lowest by their first shown series,
// ties in the written order: labels, bars, zero lines and values slide to their new places (at once for reduced motion), and
// turning it off puts the written order back. The marks also move in the document, so the keys (chart-keys.js) step through
// them as shown, the hover label (chart-hover.js) reads them where they are, and an open Show data table's rows (or columns,
// flipped) follow. A zoom (chart-zoom.js) is undone first and read again from the new places. The plot's spoken name says
// 'sorted, highest first' while sorted. render.js chartHtml draws nothing new: this reads each mark's data-series, x and
// words as drawn. Trend (chart-trend.js) draws each shown series' straight trend line; it greys while Sort bars is on, and a
// zoom fits it to the shown columns. A Line Chart's Ahead choice beside it (chart-ahead.js) runs each trend on past the last
// column as a dotted forecast. Pie Charts are left alone. Only the published page (page.html, exportPage) runs this.
import { trendOf, trendLabel, drawTrend } from './chart-trend.js';
import { aheadValues, nextLabels, drawAhead } from './chart-ahead.js';
import { subnormalUnits, roundedValue } from './chart-float.js';

export function bindChartTools(doc, fitTrend, trendText, drawTrends, valuesAhead, labelsAhead, drawAheads) {
  const win = doc.defaultView;
  if (win.__chartTools) return;
  win.__chartTools = true;
  const NS = 'http://www.w3.org/2000/svg';
  const r3 = (v) => +v.toFixed(3), state = new WeakMap(), home = new WeakMap();
  const labelsOf = (svg) => [...svg.querySelectorAll('text.fe-chart-text[text-anchor="middle"]')];
  const words = (m) => m.dataset.tip ?? m.querySelector(':scope > title')?.textContent ?? '';
  // A bar's value is the end of its words ('New York, 2024: 1,500'); a bar drawn at 0 for a negative value keeps its own.
  const valueOf = (m) => { const v = Number(words(m).split(': ').at(-1).replace(/,/g, '')); return Number.isFinite(v) ? v : 0; };
  const shownSeries = (svg) => {
    const ks = new Set();
    for (const m of svg.querySelectorAll('.fe-chart-bar, .fe-chart-line')) if (m.style.display !== 'none') ks.add(+m.dataset.series);
    return [...ks].sort((a, b) => a - b);
  };
  const centre = (el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'rect') return +el.getAttribute('x') + +el.getAttribute('width') / 2;
    if (tag === 'path') { const ns = [...(el.getAttribute('d') || '').matchAll(/[MH]\s*([-\d.]+)/g)].map((m) => +m[1]); return ns.length ? (ns[0] + ns.at(-1)) / 2 : 0; }
    return +el.getAttribute(tag === 'circle' ? 'cx' : 'x');
  };
  const read = (plot) => {
    const svg = plot.querySelector(':scope > svg');
    if (!svg || svg.classList.contains('fe-chart-pie') || !svg.querySelector('.fe-chart-bar, .fe-chart-line')) return null;
    if (labelsOf(svg).length < 4) return null;
    if (!state.has(plot)) state.set(plot, { svg, bar: !!svg.querySelector('.fe-chart-bar'), avg: false, trend: false, ahead: 0, said: [], sorted: false, order: null, name: plot.getAttribute('aria-label') || '' });
    return state.get(plot);
  };
  // The plot's ends along x, from the column labels shown (so a zoomed plot's too): a Bar's bands reach half a band past its
  // first and last labels, a Line's ends are its first and last points.
  const ends = (st) => {
    const cs = labelsOf(st.svg).filter((t) => t.getAttribute('display') !== 'none').map((t) => +t.getAttribute('x')).sort((a, b) => a - b);
    const half = st.bar && cs.length > 1 ? (cs[1] - cs[0]) / 2 : 0;
    return [cs[0] - half, cs.at(-1) + half];
  };
  // The value axis as drawn, from two marks of different values: a bar's tip (top for > 0, bottom for < 0) or baseline (0), a point's centre.
  const axis = (st) => {
    const tips = [], zeros = [];
    let hasNeg = false;
    for (const m of st.svg.querySelectorAll(st.bar ? '.fe-chart-bar' : '.fe-chart-point')) {
      if (st.bar) {
        const v = valueOf(m), y = +m.getAttribute('y'), h = +m.getAttribute('height');
        if (v < 0 && h > 0) { hasNeg = true; tips.push([v, y + h]); zeros.push([0, y]); }
        else { zeros.push([0, y + h]); if (v > 0 && h > 0) tips.push([v, y]); }
      } else tips.push([+m.dataset.v, +m.getAttribute('cy')]);
    }
    const at = [...tips, ...zeros];
    const a = at[0], b = at.find((p) => p[0] !== a?.[0]);
    if (!a) return () => 0;
    if (!b) return () => a[1];
    const k = (b[1] - a[1]) / (b[0] - a[0]);
    return (v) => (st.bar && !hasNeg ? Math.min(a[1] + k * (Math.max(0, v) - a[0]), zeros[0][1]) : a[1] + k * (v - a[0]));
  };
  const drawAverage = (st) => {
    for (const g of st.svg.querySelectorAll(':scope > .fe-chart-avg')) g.remove();
    if (!st.avg) return;
    const y = axis(st), [L, R] = ends(st);
    for (const k of shownSeries(st.svg)) {
      const ms = [...st.svg.querySelectorAll(`${st.bar ? '.fe-chart-bar' : '.fe-chart-point'}[data-series="${k}"]`)];
      if (!ms.length) continue;
      const mean = ms.reduce((s, m) => s + (st.bar ? valueOf(m) : +m.dataset.v), 0) / ms.length, at = r3(y(mean));
      const colour = st.svg.querySelector(`${st.bar ? '.fe-chart-bar' : '.fe-chart-line'}[data-series="${k}"]`)?.getAttribute(st.bar ? 'fill' : 'stroke') || 'currentColor';
      const g = doc.createElementNS(NS, 'g'), path = doc.createElementNS(NS, 'path'), text = doc.createElementNS(NS, 'text');
      g.setAttribute('class', 'fe-chart-avg');
      g.setAttribute('data-avg', k);
      g.setAttribute('pointer-events', 'none');
      for (const [n, v] of [['d', `M${r3(L)} ${at}H${r3(R)}`], ['fill', 'none'], ['stroke', colour], ['stroke-width', '1.5'], ['stroke-dasharray', '6 4'], ['vector-effect', 'non-scaling-stroke']]) path.setAttribute(n, v);
      for (const [n, v] of [['x', r3(R)], ['y', r3(at - 4)], ['text-anchor', 'end'], ['fill', colour], ['font-size', '12']]) text.setAttribute(n, v);
      text.textContent = `Avg ${(+mean.toFixed(2)).toLocaleString('en-US')}`;
      g.append(path, text);
      st.svg.append(g);
    }
  };
  const h = { doc, NS, r3, axis, ends, shownSeries, valueOf, words, centre, labelsOf, trendOf: fitTrend, trendLabel: trendText, aheadValues: valuesAhead, nextLabels: labelsAhead };
  // The plot's spoken name: 'sorted, highest first' while sorted, and each trend line's words.
  const speak = (plot, st) => {
    const extra = (st.sorted ? ', sorted, highest first' : '') + st.said.map((w) => `, ${w}`).join('');
    plot.setAttribute('aria-label', extra ? st.name.replace(/:|$/, (m) => extra + m) : st.name);
  };
  // Each trend's words, followed by its forecast's when Ahead draws one.
  const trend = (plot, st) => {
    const said = drawTrends(st, h), more = drawAheads(st, h, st.ahead);
    st.said = said.flatMap((w, n) => (more[n] ? [w, more[n]] : [w]));
    speak(plot, st);
  };
  // Each element into the place its column's element now takes: one category at a time, so bars stay under their values.
  const permute = (els, rank) => {
    const next = els.map((el, i) => [el, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([el]) => el);
    const marks = els.map((el) => { const c = doc.createComment(''); el.before(c); return c; });
    next.forEach((el, i) => marks[i].replaceWith(el));
  };
  const sort = (plot, st) => {
    plot.dispatchEvent(new win.CustomEvent('fe-chart-reorder', { bubbles: true })); // chart-zoom.js undoes a zoom and forgets it
    const { svg } = st, labels = labelsOf(svg), cs = labels.map((t) => +t.getAttribute('x'));
    const marks = [...svg.querySelectorAll('[data-series]')];
    if (!st.order) {
      st.order = labels.map((_, n) => n);
      labels.forEach((t, n) => home.set(t, n));
      for (const m of marks) home.set(m, cs.reduce((b, c, n) => (Math.abs(c - centre(m)) < Math.abs(cs[b] - centre(m)) ? n : b), 0));
    }
    const first = shownSeries(svg)[0], by = new Map();
    if (first !== undefined) for (const m of svg.querySelectorAll(`.fe-chart-bar[data-series="${first}"]`)) by.set(home.get(m), valueOf(m));
    const order = st.order.slice().sort((a, b) => a - b);
    if (st.sorted && first !== undefined) order.sort((a, b) => (by.get(b) ?? 0) - (by.get(a) ?? 0) || a - b);
    const was = new Map(st.order.map((g, s) => [g, s])), now = new Map(order.map((g, s) => [g, s]));
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const el of [...labels, ...marks]) {
      const g = home.get(el);
      if (g === undefined) continue;
      const dx = cs[now.get(g)] - cs[was.get(g)];
      if (!dx) continue;
      if (el.tagName.toLowerCase() === 'path') el.setAttribute('d', (el.getAttribute('d') || '').replace(/([MH])\s*([-\d.]+)/g, (_, c, v) => c + r3(+v + dx)));
      else el.setAttribute('x', r3(+el.getAttribute('x') + dx));
      if (!still && el.animate) el.animate([{ transform: `translateX(${-dx}px)` }, { transform: 'translateX(0)' }], { duration: 450, easing: 'cubic-bezier(.2, .7, .3, 1)' });
    }
    const rank = (el) => now.get(home.get(el)) ?? -1;
    permute(labels, rank);
    permute(marks.filter((m) => m.tagName.toLowerCase() !== 'text'), rank);
    permute(marks.filter((m) => m.tagName.toLowerCase() === 'text'), rank);
    // Show data's table: a row per column, or flipped a table column per chart column, in the shown order.
    const table = plot.closest('.fe-chart')?.parentElement?.querySelector('.fe-chart-table');
    if (table) {
      const names = labels.map((t) => t.textContent), rows = [...(table.tBodies[0]?.rows ?? [])];
      const head = [...(table.tHead?.rows[0]?.cells ?? [])].slice(1).map((c) => c.textContent);
      const pick = (list) => order.map((g) => list[was.get(g)]);
      if (rows.length === names.length && rows.every((r, n) => r.cells[0]?.textContent === names[n])) table.tBodies[0].append(...pick(rows));
      else if (head.length === names.length && head.every((t, n) => t === names[n])) for (const r of table.rows) { const cells = [...r.cells]; r.append(...pick(cells.slice(1))); }
    }
    st.order = order;
    speak(plot, st);
  };
  const upgrade = () => {
    for (const plot of doc.querySelectorAll('.fe-chart-plot')) {
      const box = plot.parentElement, st = read(plot);
      if (!st || box.querySelector(':scope > .fe-chart-tools')) continue;
      const row = doc.createElement('div');
      row.className = 'fe-chart-tools';
      row.style.cssText = 'display:flex;justify-content:flex-end;gap:6px;margin:0 0 6px';
      for (const [tool, text] of [['avg', 'Average'], ['trend', 'Trend'], ...(st.bar ? [['sort', 'Sort bars']] : [])]) {
        const b = doc.createElement('button');
        b.type = 'button';
        b.dataset.chartTool = tool;
        b.textContent = text;
        b.setAttribute('aria-pressed', 'false');
        b.style.cssText = 'padding:2px 8px;border:1px solid currentColor;border-radius:2px;background:none;color:inherit;font:inherit;font-size:12px;line-height:1.4;cursor:pointer';
        row.append(b);
      }
      // A Line Chart's Ahead choice, after Trend: how many columns its forecast runs past the last.
      if (!st.bar) {
        const pick = doc.createElement('select');
        pick.dataset.chartAhead = '';
        pick.setAttribute('aria-label', 'Trend ahead');
        pick.title = 'Ahead';
        for (const [v, t] of [['0', 'Ahead: Off'], ['1', 'Ahead: 1'], ['2', 'Ahead: 2'], ['3', 'Ahead: 3']]) pick.add(new win.Option(t, v));
        pick.value = String(st.ahead);
        pick.style.cssText = 'padding:2px 4px;border:1px solid currentColor;border-radius:2px;background:none;color:inherit;font:inherit;font-size:12px;line-height:1.4;cursor:pointer';
        row.querySelector('[data-chart-tool="trend"]').after(pick);
      }
      plot.before(row);
    }
  };
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('.fe-chart-tools [data-chart-tool]'), plot = b?.closest('.fe-chart-tools').parentElement.querySelector(':scope > .fe-chart-plot'), st = plot && read(plot);
    if (!st) return;
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    b.style.background = on ? 'rgba(127, 127, 127, .25)' : 'none';
    if (b.dataset.chartTool === 'avg') { st.avg = on; drawAverage(st); }
    else if (b.dataset.chartTool === 'trend') { st.trend = on; trend(plot, st); }
    else {
      st.sorted = on;
      sort(plot, st);
      // Trend (and its Ahead) reads the written order: it greys while sorted and comes back with it.
      for (const t of b.parentElement.querySelectorAll('[data-chart-tool="trend"], [data-chart-ahead]')) { t.disabled = on; t.style.opacity = on ? '.4' : ''; t.style.cursor = on ? 'default' : 'pointer'; }
      trend(plot, st);
    }
  });
  // A series hidden or shown from the legend: once the legend has done its part, the means and the order follow.
  const legend = (e) => {
    const li = e.target.closest?.('.chart-block-legend li[aria-pressed]');
    if (!li || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
    const plot = li.closest('.chart-block-legend').parentElement?.querySelector('.fe-chart-plot'), st = plot && state.get(plot);
    if (!st) return;
    win.setTimeout(() => { drawAverage(st); if (st.sorted) sort(plot, st); trend(plot, st); });
  };
  doc.addEventListener('click', legend);
  doc.addEventListener('change', (e) => {
    const pick = e.target.closest?.('.fe-chart-tools [data-chart-ahead]'), plot = pick?.closest('.fe-chart-tools').parentElement.querySelector(':scope > .fe-chart-plot'), st = plot && read(plot);
    if (!st) return;
    st.ahead = +pick.value || 0;
    trend(plot, st);
  });
  // A zoom (chart-zoom.js) shows other columns: the trend lines are fitted to them again.
  doc.addEventListener('fe-chart-zoom', (e) => { const st = state.get(e.target); if (st?.trend) trend(e.target, st); });
  doc.addEventListener('keydown', legend);
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new charts.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const CHART_TOOLS_SCRIPT = `((subnormalUnits, roundedValue) => {
  (${bindChartTools})(document, ${trendOf}, ${trendLabel}, ${drawTrend}, ${aheadValues}, ${nextLabels}, ${drawAhead});
})(${subnormalUnits}, ${roundedValue});`;
