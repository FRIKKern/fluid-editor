// A published Line or Bar Chart's two switches (ours, not on the oracle). With four or more columns, a row of small buttons
// sits above the plot, each with aria-pressed. Average draws a dashed line across the plot at each shown series' mean, in
// the series' colour, labelled 'Avg 42.5'; hiding a series from the legend (chart-legend.js) takes its line away, showing
// it puts it back. Sort bars (Bar Charts only) reorders the columns from highest to lowest by their first shown series,
// ties in the written order: labels, bars, zero lines and values slide to their new places (at once for reduced motion), and
// turning it off puts the written order back. The marks also move in the document, so the keys (chart-keys.js) step through
// them as shown, the hover label (chart-hover.js) reads them where they are, and an open Show data table's rows (or columns,
// flipped) follow. A zoom (chart-zoom.js) is undone first and read again from the new places. The plot's spoken name says
// 'sorted, highest first' while sorted. This reads the axis bounds and each mark's data-series, x and value from render.js.
// Trend (chart-trend.js) draws each shown series' straight trend line; it greys while Sort bars is on, and a zoom fits it
// to the shown columns. A Line Chart's Ahead choice beside it (chart-ahead.js) runs each trend on past the last
// column as a dotted forecast. Pie Charts are left alone. Only the published page (page.html, exportPage) runs this.
import { trendOf, trendLabel, drawTrend } from './chart-trend.js';
import { aheadValues, nextLabels, drawAhead } from './chart-ahead.js';
import { subnormalUnits, roundedValue } from './chart-float.js';
import { barSlot } from './chart-labels.js';
import { withUnit } from './chart-units.js';

export function bindChartTools(doc, fitTrend, trendText, drawTrends, valuesAhead, labelsAhead, drawAheads) {
  const win = doc.defaultView;
  if (win.__chartTools) return;
  win.__chartTools = true;
  const NS = 'http://www.w3.org/2000/svg';
  const r3 = (v) => +v.toFixed(3), state = new WeakMap(), home = new WeakMap(), slotOf = new WeakMap();
  const labelsOf = (svg) => [...svg.querySelectorAll('text.fe-chart-category')];
  const centresOf = (svg) => {
    const cs = labelsOf(svg).filter((t) => t.getAttribute('display') !== 'none').map((t) => +t.getAttribute('x'));
    if (cs.some((x, i) => i > 0 && x < cs[i - 1])) cs.sort((a, b) => a - b);
    return cs;
  };
  // Use the original value even when the label is localized or the mark is drawn at the baseline.
  const valueOf = (m) => +m.dataset.v;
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
  const tableOf = (plot) => plot.closest('.fe-chart')?.parentElement?.querySelector('.fe-chart-table');
  const tableParts = (table) => {
    const headRow = table.tHead?.rows[table.tHead.rows.length - 1];
    return { headRow, rows: [...(table.tBodies[0]?.rows ?? [])], columns: [...(headRow?.cells ?? [])].slice(1) };
  };
  const tableFlipped = (table) => table.dataset?.flip === '1' || table.getAttribute?.('data-flip') === '1';
  const partOrder = (flipped) => flipped ? ['columns', 'rows'] : ['rows', 'columns'];
  const matchingPart = (parts, names, flipped) => {
    for (const part of partOrder(flipped)) {
      const elements = parts[part];
      if (elements.length === names.length && elements.every((el, n) => (
        (part === 'rows' ? el.cells[0]?.textContent : el.textContent) === names[n]
      ))) return part;
    }
  };
  const rememberTable = (st, elements, order) => {
    const groups = st.tableGroups ??= new WeakMap();
    elements.forEach((el, n) => { if (!groups.has(el)) groups.set(el, order[n]); });
  };
  const trackedPositions = (parts, groups, now, flipped) => {
    if (!groups) return;
    for (const part of partOrder(flipped)) {
      const elements = parts[part];
      if (elements.length !== now.size) continue;
      const positions = new Map(elements.map((el, i) => [groups.get(el), i]));
      if (positions.size === now.size && [...positions.keys()].every((g) => now.has(g))) return { part, positions };
    }
  };
  const read = (plot) => {
    const svg = plot.querySelector(':scope > svg');
    if (!svg || svg.classList.contains('fe-chart-pie') || !svg.querySelector('.fe-chart-bar, .fe-chart-line')) return null;
    const labels = labelsOf(svg);
    if (labels.length < 4) return null;
    if (!state.has(plot)) state.set(plot, {
      svg, bar: !!svg.querySelector('.fe-chart-bar'), avg: false, trend: false, ahead: 0, said: [], sorted: false,
      order: null, name: plot.getAttribute('aria-label') || '',
      written: new Map(labels.map((t, n) => [t, n])), nextWritten: labels.length,
    });
    const st = state.get(plot);
    // Capture written identities before the first Sort can move or temporarily lose any labels.
    const table = st.bar && !st.order && !st.tableGroups && tableOf(plot);
    if (table) {
      const flipped = tableFlipped(table);
      const parts = tableParts(table), part = matchingPart(parts, labels.map((t) => t.dataset.fullLabel ?? t.textContent), flipped);
      if (part) rememberTable(st, parts[part], labels.map((t) => st.written.get(t)));
    }
    return st;
  };
  // The plot's ends along x, from the column labels shown (so a zoomed plot's too): a Bar's bands reach half a band past its
  // first and last labels, a Line's ends are its first and last points.
  const ends = (st, cs = centresOf(st.svg)) => {
    const half = st.bar && cs.length > 1 ? (cs[1] - cs[0]) / 2 : 0;
    return [cs[0] - half, cs.at(-1) + half];
  };
  const axis = (st) => {
    const [base, end, top, bottom] = st.svg.getAttribute('data-value-axis').split(' ').map(Number);
    const span = end - base;
    return (value, scale = 1) => {
      const v = st.bar && base >= 0 ? Math.max(value, base / scale) : value;
      const distance = v - base;
      let fraction = distance / span;
      if (scale !== 1 || !Number.isFinite(span) || !Number.isFinite(distance)) {
        const unit = scale * 2, offset = v / 2 - base / unit;
        fraction = Number.isFinite(span) ? (offset / span) * unit : offset / (end / unit - base / unit);
      }
      // Keep far off-plot extrapolations within the SVG renderer's float32 coordinate range.
      const limit = 2 ** 120;
      return Math.max(-limit, Math.min(limit, bottom + (top - bottom) * fraction));
    };
  };
  const drawAverage = (st) => {
    for (const g of st.svg.querySelectorAll(':scope > .fe-chart-avg')) g.remove();
    if (!st.avg) return;
    const y = axis(st), [L, R] = ends(st);
    const bits = new DataView(new ArrayBuffer(8));
    for (const k of shownSeries(st.svg)) {
      const ms = [...st.svg.querySelectorAll(`${st.bar ? '.fe-chart-bar' : '.fe-chart-point'}[data-series="${k}"]`)];
      if (!ms.length) continue;
      const units = ms.reduce((sum, m) => sum + subnormalUnits(valueOf(m), bits), 0n);
      const mean = roundedValue(units, BigInt(ms.length)), at = r3(y(mean));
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
  const h = { doc, NS, r3, axis, ends, shownSeries, valueOf, withUnit, centre, centresOf, labelsOf, trendOf: fitTrend, trendLabel: trendText, aheadValues: valuesAhead, nextLabels: labelsAhead };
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
  // The value axis and grid are HTML rules behind the SVG. As in chartHtml,
  // the baseline and axis come first, then row/tick pairs, then band/tick pairs.
  const resizeGrid = (plot, svg, left, right, count, band) => {
    const u = (x) => `calc(${x} * 100cqw / 459)`;
    const rules = plot.querySelectorAll(':scope > i.fe-chart-rule');
    // Keep the literal calc() expressions that chart-zoom reads from the style.
    const place = (rule, x, width) => {
      let style = rule.getAttribute('style').replace(/left:[^;]+/, 'left:' + u(x));
      if (width !== undefined) style = style.replace(/width:[^;]+/, 'width:' + u(width));
      rule.setAttribute('style', style);
    };
    const firstEdge = rules.length - 2 * count;
    for (let i = 0; i + 1 < rules.length; i += 2) {
      if (i < firstEdge) {
        const start = i === 0 ? left - 5 : left;
        place(rules[i], start, Math.round(right) - start);
        place(rules[i + 1], i === 0 ? left : left - 5);
      } else {
        const x = Math.round(left + band * (1 + (i - firstEdge) / 2));
        place(rules[i], x);
        place(rules[i + 1], x);
      }
    }
    for (const t of svg.querySelectorAll('text[class="fe-chart-text"]')) t.setAttribute('x', left - 10);
    svg.querySelector('text[data-axis="x"]')?.setAttribute('x', (left + right) / 2);
    const goal = svg.querySelector('path.fe-chart-goal');
    if (goal) goal.setAttribute('d', goal.getAttribute('d').replace(/^M[-\d.]+/, 'M' + left));
  };
  const resizeMark = (el, slot, left, band, per) => {
    const tag = el.tagName.toLowerCase();
    let target = left + band * (slot + 0.5);
    if (el.dataset.series !== undefined) {
      const [x, w] = barSlot(left, band, per, slot, +el.dataset.series);
      if (tag === 'path') {
        const d = el.getAttribute('d');
        el.setAttribute('d', d.replace(/^M[-\d.]+/, 'M' + x).replace(/H[-\d.]+$/, 'H' + (x + w)));
        return x - parseFloat(d.slice(1));
      }
      if (tag === 'rect') el.setAttribute('width', w);
      target = tag === 'rect' ? x : x + w / 2;
    }
    const dx = target - +el.getAttribute('x');
    el.setAttribute('x', target);
    return dx;
  };
  const sort = (plot, st) => {
    plot.dispatchEvent(new win.CustomEvent('fe-chart-reorder', { bubbles: true })); // chart-zoom.js undoes a zoom and forgets it
    const { svg } = st, domLabels = labelsOf(svg);
    const first = shownSeries(svg)[0];
    const firstBars = first !== undefined ? [...svg.querySelectorAll(`.fe-chart-bar[data-series="${first}"]`)] : [];
    if (!domLabels.length || firstBars.length > domLabels.length) return;
    let labels = domLabels, cs = labels.map((t) => +t.getAttribute('x'));
    // A restored label can be appended after its original slot, even with the same cached columns.
    let slots;
    if (cs.some((x, i) => i > 0 && x < cs[i - 1])) {
      slots = cs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x);
      labels = slots.map(({ i }) => domLabels[i]);
      cs = slots.map(({ x }) => x);
    }
    const marks = [...svg.querySelectorAll('[data-series]')];
    if (!st.order || st.order.length !== labels.length || labels.some((t) => !home.has(t))) {
      const groupOf = (t) => {
        let g = st.written.get(t);
        if (g === undefined) { g = st.nextWritten++; st.written.set(t, g); }
        return g;
      };
      st.order = labels.map(groupOf);
      labels.forEach((t, n) => { home.set(t, st.order[n]); slotOf.set(t, n); });
      // Index the distinct centres while keeping document order for coincident or equidistant columns.
      const entries = [];
      cs.forEach((x, n) => {
        if (n === 0 || x !== cs[n - 1]) entries.push({ x, slot: n, domIndex: slots?.[n].i ?? n });
      });
      for (const m of marks) {
        const x = centre(m);
        let lo = 0, hi = entries.length;
        while (lo < hi) {
          const mid = Math.floor((lo + hi) / 2);
          if (entries[mid].x < x) lo = mid + 1;
          else hi = mid;
        }
        const left = entries[lo - 1], right = entries[lo];
        let nearest = left ?? right;
        if (left && right) {
          const dl = x - left.x, dr = right.x - x;
          nearest = dl < dr || (dl === dr && left.domIndex < right.domIndex) ? left : right;
        }
        home.set(m, st.order[nearest.slot]);
        slotOf.set(m, nearest.slot);
      }
    }
    const order = st.order.slice().sort((a, b) => a - b);
    const unhomed = marks.filter((m) => !home.has(m));
    if (unhomed.length) {
      // A mark absent during indexing is still at its written slot, even if its label has moved.
      const buckets = new Map();
      const bucketOf = (m) => {
        const key = m.tagName + ':' + m.dataset.series;
        if (!buckets.has(key)) buckets.set(key, new Set());
        return buckets.get(key);
      };
      for (const m of marks) if (home.has(m)) bucketOf(m).add(home.get(m));
      for (const m of unhomed) {
        const claimed = bucketOf(m), x = centre(m), hasFree = claimed.size < order.length;
        let slot = 0, distance = Infinity;
        for (let n = 0; n < order.length; n++) {
          if (hasFree && claimed.has(order[n])) continue;
          const dx = Math.abs(x - cs[n]);
          if (dx < distance) { slot = n; distance = dx; }
        }
        home.set(m, order[slot]);
        slotOf.set(m, slot);
        claimed.add(order[slot]);
      }
    }
    const by = new Map();
    for (const m of firstBars) by.set(home.get(m), valueOf(m));
    if (st.sorted && first !== undefined) order.sort((a, b) => (by.get(b) ?? 0) - (by.get(a) ?? 0) || a - b);
    const was = new Map(st.order.map((g, s) => [g, s])), now = new Map(order.map((g, s) => [g, s]));
    // Render supplies each tilted label's margin at the chart's original angle.
    // Refit the bands only for a complete set of columns with a new margin.
    const [count, per, right] = svg.dataset.barLayout?.split(' ').map(Number) ?? [];
    const left = +labels[was.get(order[0])].dataset.firstLeft;
    const resize = count === labels.length && Number.isFinite(left) && left !== +labels[0].dataset.firstLeft;
    const band = resize ? (right - left) / count : 0;
    if (resize) resizeGrid(plot, svg, left, right, count, band);
    const still = win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const el of [...labels, ...marks]) {
      const g = home.get(el);
      if (g === undefined) continue;
      const toSlot = now.get(g), fromSlot = slotOf.get(el) ?? was.get(g);
      slotOf.set(el, toSlot);
      const dx = resize ? resizeMark(el, toSlot, left, band, per) : cs[toSlot] - cs[fromSlot];
      if (!dx) continue;
      if (!resize) {
        if (el.tagName.toLowerCase() === 'path') el.setAttribute('d', (el.getAttribute('d') || '').replace(/([MH])\s*([-\d.]+)/g, (_, c, v) => c + r3(+v + dx)));
        else el.setAttribute('x', r3(+el.getAttribute('x') + dx));
      }
      if (!still && el.animate) el.animate([{ transform: `translateX(${-dx}px)` }, { transform: 'translateX(0)' }], { duration: 450, easing: 'cubic-bezier(.2, .7, .3, 1)' });
    }
    const rank = (el) => now.get(home.get(el)) ?? -1;
    permute(domLabels, rank);
    permute(marks.filter((m) => m.tagName.toLowerCase() !== 'text'), rank);
    permute(marks.filter((m) => m.tagName.toLowerCase() === 'text'), rank);
    // Show data's table: a row per column, or flipped a table column per chart column, in the shown order.
    const table = tableOf(plot);
    if (table) {
      const parts = tableParts(table);
      const flipped = tableFlipped(table);
      let { part, positions } = trackedPositions(parts, st.tableGroups, now, flipped) ?? {};
      if (!part) {
        const names = labels.map((t) => t.dataset.fullLabel ?? t.textContent);
        // A new table starts in written order, even when repeated labels also match the displayed order.
        let previous = order.slice().sort((a, b) => a - b);
        part = matchingPart(parts, previous.map((g) => names[was.get(g)]), flipped);
        if (!part) {
          previous = st.order;
          part = matchingPart(parts, names, flipped);
        }
        if (part) {
          rememberTable(st, parts[part], previous);
          positions = new Map(previous.map((g, i) => [g, i]));
        }
      }
      const pick = (list) => order.map((g) => list[positions.get(g)]);
      if (part === 'rows') {
        for (const row of pick(parts.rows)) table.tBodies[0].append(row);
      } else if (part === 'columns') {
        for (const row of [...(parts.headRow ? [parts.headRow] : []), ...parts.rows]) {
          for (const cell of pick([...row.cells].slice(1))) row.append(cell);
        }
      }
    }
    if (resize && st.avg) drawAverage(st);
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
export const CHART_TOOLS_SCRIPT = `((subnormalUnits, roundedValue, withUnit, barSlot) => {
  (${bindChartTools})(document, ${trendOf}, ${trendLabel}, ${drawTrend}, ${aheadValues}, ${nextLabels}, ${drawAhead});
})(${subnormalUnits}, ${roundedValue}, ${withUnit}, ${barSlot});`;
