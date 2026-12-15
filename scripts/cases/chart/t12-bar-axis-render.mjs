// Render every Bar axis in CAP-T12YSCALE, CAP-T12BARAXIS, CAP-T12BARAXIS2 and CAP-T12CHARTSERIES.
// Also exercise numeric edge cases, Goal and the published chart tools.
import { readFileSync } from 'node:fs';
import { renderSection } from '../../../app/src/render.js';
import { demoModel } from '../../../app/src/demo.js';
import { axisRange, barAxis, lineAxis } from '../../../app/src/chart-y-range.js';
import { fullNumber, shortNumber } from '../../../app/src/chart-numbers.js';
import { seriesStats } from '../../../app/src/chart-stats.js';
import { CHART_TOOLS_SCRIPT } from '../../../app/src/chart-tools.js';
import { matchesBarAxis } from '../../lib/bar-axis.mjs';

const read = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}`, import.meta.url), 'utf8'));
const fix = (v) => +v.toPrecision(12);
const parseTick = (x) => fix(parseFloat(x) * ({ K: 1e3, M: 1e6, B: 1e9 }[x.slice(-1)] ?? 1));
const expTicks = ({ from, to, step }) => Array.from({ length: Math.round((to - from) / step) + 1 }, (_, n) => fix(from + n * step));
const j = (a) => JSON.stringify(a);

const base = demoModel().sections[0], layout = base.blocks[0].layout;
const renderChart = (block) => renderSection({
  ...base,
  blocks: [{ id: 'c', layout, type: 'shape', standin: 'chart', label: 'Chart', ...block }],
}, { sections: [] });
const renderBar = (vals, flip) => renderChart({
  chartType: 'Bar Chart',
  chartFlip: flip,
  chartData: [['Label', 'Population'], ['New York', String(vals[0])], ['Las Vegas', String(vals[1])], ['San Francisco', String(vals[2])]],
});
const tickStringsOf = (html) => [...html.matchAll(/text-anchor="end" class="fe-chart-text">([^<]*)</g)].map((m) => m[1]);
const ticksOf = (html) => tickStringsOf(html).map(parseTick);

// Minimal SVG/DOM harness to run the published tools script on rendered chart HTML.
function runPublishedTool(html, tool, arrange, {
  ahead, table, tableAt = 'bind', onReorder, afterFirstSort, primeSort = false, resortFromLegend = false,
} = {}) {
  let svgReads = 0;
  const matchOne = (node, s, direct) => {
    if (s.startsWith(':scope > ')) return direct && matchOne(node, s.slice(9), true);
    let q = s;
    const tagM = /^[a-z]+/i.exec(q);
    if (tagM) { if (node.tagName.toLowerCase() !== tagM[0].toLowerCase()) return false; q = q.slice(tagM[0].length); }
    for (const [, cls] of q.matchAll(/\.([\w-]+)/g)) if (!node.classList.contains(cls)) return false;
    for (const [, k, v] of q.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) {
      const got = node.getAttribute(k);
      if (got == null || (v !== undefined && got !== v)) return false;
    }
    return true;
  };
  const mk = (tag, attrs = {}, text = '') => {
    const el = {
      tagName: tag,
      attrs: { ...attrs },
      className: attrs.class || '',
      dataset: {},
      style: {},
      textContent: text,
      children: [],
      parentElement: null,
      classList: { contains: (c) => String(el.className || el.attrs.class || '').split(/\s+/).includes(c) },
      getAttribute: (k) => {
        if (k === 'x' || k === 'width' || k === 'cx' || k === 'd') svgReads++;
        if (k in el.attrs) return el.attrs[k];
        if (k === 'class') return el.className || null;
        if (k.startsWith('data-')) {
          const dk = k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          if (dk in el.dataset) return String(el.dataset[dk]);
        }
        return null;
      },
      setAttribute: (k, v) => { el.attrs[k] = String(v); if (k === 'class') el.className = String(v); },
      add: (option) => el.append(option),
      append: (...nodes) => {
        for (const n of nodes) { n.remove(); n.parentElement = el; el.children.push(n); }
      },
      insertBefore: (node, next) => {
        node.remove();
        node.parentElement = el;
        el.children.splice(el.children.indexOf(next), 0, node);
      },
      before: (node) => el.parentElement.insertBefore(node, el),
      after: (node) => {
        node.parentElement = el.parentElement;
        el.parentElement.children.splice(el.parentElement.children.indexOf(el) + 1, 0, node);
      },
      replaceWith: (node) => {
        node.remove();
        node.parentElement = el.parentElement;
        el.parentElement.children[el.parentElement.children.indexOf(el)] = node;
        el.parentElement = null;
      },
      remove: () => {
        if (!el.parentElement) return;
        const siblings = el.parentElement.children;
        siblings.splice(siblings.indexOf(el), 1);
        el.parentElement = null;
      },
      dispatchEvent() {},
      querySelector: (sel) => el.querySelectorAll(sel)[0] ?? null,
      querySelectorAll: (sel) => {
        const parts = sel.split(',').map((s) => s.trim());
        const out = [];
        const walk = (node, depth) => {
          for (const c of node.children) {
            if (parts.some((p) => matchOne(c, p, depth === 1))) out.push(c);
            walk(c, depth + 1);
          }
        };
        walk(el, 1);
        return out;
      },
      closest: (sel) => {
        const sub = sel.split(/\s+/), last = sub.pop();
        let cur = el;
        while (cur) {
          if (matchOne(cur, last, true) && (!sub.length || cur.parentElement?.closest(sub.join(' ')))) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
    };
    for (const [k, v] of Object.entries(attrs)) if (k.startsWith('data-')) el.dataset[k.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
    return el;
  };
  const parseAttrs = (s) => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  const plotSvg = /<svg ([^>]*)data-value-axis="[^"]+"[^>]*>/.exec(html)?.[0] ?? '';
  const body = mk('body'), box = mk('div', { class: 'fe-chart' }), plot = mk('div', { class: 'fe-chart-plot', 'aria-label': 'Chart' }), svg = mk('svg', parseAttrs(plotSvg));
  let restoreAfterReorder, reorders = 0;
  plot.dispatchEvent = (event) => {
    if (event.type !== 'fe-chart-reorder' || !onReorder || ++reorders !== (primeSort ? 3 : 1)) return;
    restoreAfterReorder = onReorder(svg);
    onReorder = undefined;
  };
  body.append(box); box.append(plot);
  for (const [, attrs] of html.matchAll(/<i (class="fe-chart-rule [^>]*)><\/i>/g)) plot.append(mk('i', parseAttrs(attrs)));
  plot.append(svg);
  for (const m of html.matchAll(/<text ([^>]*)>([^<]*)<\/text>/g)) svg.append(mk('text', parseAttrs(m[1]), m[2]));
  for (const [, tag, attrs, title] of html.matchAll(/<(rect|circle) ([^>]*)><title>([^<]*)<\/title><\/\1>/g)) {
    const mark = mk(tag, parseAttrs(attrs));
    mark.append(mk('title', {}, title));
    svg.append(mark);
  }
  for (const [, attrs] of html.matchAll(/<path ([^>]*class="fe-chart-line"[^>]*)\/>/g)) svg.append(mk('path', parseAttrs(attrs)));
  arrange?.(svg);
  const legendItem = mk('li', { 'aria-pressed': 'true' });
  if (resortFromLegend) {
    const legend = mk('div', { class: 'chart-block-legend' });
    legend.append(legendItem);
    box.append(legend);
  }
  let attachTable, tableOrder, appendedOneByOne = true, titleRowAppends = 0;
  if (table) {
    const [, attrs, markup] = /<table (class="fe-chart-table"[^>]*)>([\s\S]*?)<\/table>/.exec(html);
    const tableEl = mk('table', parseAttrs(attrs)), tbody = mk('tbody'), thead = mk('thead');
    const singleAppend = (el, titleRow = false) => {
      const append = el.append;
      el.append = (...nodes) => {
        appendedOneByOne &&= nodes.length === 1;
        if (titleRow) titleRowAppends += nodes.length;
        append(...nodes);
      };
    };
    for (const section of [thead, tbody]) {
      const source = markup.split('<' + section.tagName + '>')[1].split('</' + section.tagName + '>')[0];
      for (const [, cells] of source.matchAll(/<tr>([\s\S]*?)<\/tr>/g)) {
        const row = mk('tr');
        for (const [, tag, attrs, text] of cells.matchAll(/<(th|td)\b([^>]*)>([^<]*)<\/\1>/g)) row.append(mk(tag, parseAttrs(attrs), text));
        row.cells = row.children;
        singleAppend(row, row.cells.some((cell) => cell.attrs.scope === 'colgroup'));
        section.append(row);
      }
      section.rows = section.children;
      singleAppend(section);
    }
    tableEl.tBodies = [tbody];
    tableEl.tHead = thead;
    tableEl.rows = [...thead.rows, ...tbody.rows];
    tableEl.append(thead, tbody);
    attachTable = () => body.append(tableEl);
    if (tableAt === 'bind') attachTable();
    tableOrder = () => {
      if (!tableEl.parentElement) return;
      return (table === 'columns' ? tableEl.rows : tbody.rows).map((row) => row.cells.map((cell) => cell.textContent));
    };
  }
  const listeners = {};
  const win = { MutationObserver: class { observe() {} }, CustomEvent: class { constructor(type) { this.type = type; } }, matchMedia: () => ({ matches: true }), setTimeout: (f) => f(), Option: function (text, value) { return mk('option', { value }, text); } };
  const doc = {
    defaultView: win,
    body,
    querySelectorAll: (s) => body.querySelectorAll(s),
    createElement: (t) => mk(t),
    createComment: () => mk('#comment'),
    createElementNS: (_, t) => mk(t),
    addEventListener: (ev, fn) => { (listeners[ev] ??= []).push(fn); },
  };
  new Function('document', CHART_TOOLS_SCRIPT)(doc);
  if (tableAt === 'first-sort') attachTable();
  const button = body.querySelectorAll('button').find((b) => b.dataset.chartTool === tool);
  const click = () => { for (const fn of listeners.click) fn({ target: button }); };
  if (primeSort) { click(); click(); }
  svgReads = 0;
  click();
  if (tool === 'sort') {
    const bars = () => svg.querySelectorAll('.fe-chart-bar');
    const values = () => bars().map((bar) => +bar.dataset.v);
    const positions = () => bars().map((bar) => +bar.attrs.x);
    const result = { bars: values(), svgReads };
    if (restoreAfterReorder || afterFirstSort || tableOrder) {
      result.barX = positions();
      result.tableAfterFirstSort = tableOrder?.();
      restoreAfterReorder?.();
      const restoreAfterSortOff = afterFirstSort?.(svg);
      if (tableAt === 'restore' || tableAt === 'after-sort') attachTable();
      result.tableAfterRestore = tableOrder?.();
      if (resortFromLegend) {
        for (const fn of listeners.click) fn({ type: 'click', target: legendItem });
        result.afterLegend = values();
        result.tableAfterLegend = tableOrder();
      }
      click();
      result.afterSortOff = values();
      result.afterSortOffX = positions();
      result.afterSortOffLabels = svg.querySelectorAll('text.fe-chart-category').map((t) => t.textContent);
      result.tableAfterSortOff = tableOrder?.();
      restoreAfterSortOff?.();
      click();
      result.afterSortOn = values();
      result.afterSortOnX = positions();
      result.afterSortOnLabels = svg.querySelectorAll('text.fe-chart-category').map((t) => t.textContent);
      result.tableAfterSortOn = tableOrder?.();
      result.appendedOneByOne = appendedOneByOne;
      result.titleRowAppends = titleRowAppends;
    }
    return result;
  }
  if (ahead) {
    const pick = body.querySelector('[data-chart-ahead]');
    pick.value = String(ahead);
    for (const fn of listeners.change) fn({ target: pick });
  }
  const g = svg.querySelector(`:scope > .fe-chart-${tool}`);
  const d = g?.querySelector('path')?.getAttribute('d') || '';
  const [y, endY] = [...d.matchAll(/[ML][-\d.]+ ([-\d.]+)(?=[HL]|$)/g)].map((m) => Number(m[1]));
  const forecast = svg.querySelector('[data-ahead]')?.querySelector('text')?.textContent;
  return { text: g?.querySelector('text')?.textContent ?? null, y, endY, d, forecast, spoken: plot.getAttribute('aria-label') };
}

export default ({ is }) => {
  // 18 seen bar charts from CAP-T12YSCALE.json (A-I).
  for (const [k, r] of Object.entries(read('CAP-T12YSCALE.json').reads)) {
    for (const [kind, flip] of [['bar', false], ['flippedBar', true]]) {
      const got = ticksOf(renderBar(r.values, flip)), want = expTicks(r[kind]);
      is(`T12 bar axis render: CAP-T12YSCALE ${k} ${kind} ticks ${j(want)} (got ${j(got)})`, j(got) === j(want));
    }
  }
  // 16 seen bar charts from CAP-T12BARAXIS.json (J-Q).
  const ba = read('CAP-T12BARAXIS.json').readByEye, bap = read('CAP-T12BARAXIS-PREDICTED.json').predicted;
  for (const [k, p] of Object.entries(bap)) {
    for (const [kind, flip] of [['bar', false], ['flip', true]]) {
      const rA = ba[`A ${k} ${kind}`], rB = ba[`B ${k} ${kind}`];
      const agree = rA.from === rB.from && rA.to === rB.to && rA.step === rB.step;
      const got = ticksOf(renderBar(p.values, flip)), want = expTicks(rA);
      is(`T12 bar axis render: CAP-T12BARAXIS ${k} ${kind} ticks ${j(want)} (got ${j(got)})`, agree && j(got) === j(want));
    }
  }
  // Both reads must agree, and the rendered ticks must match the reads, including R and V.
  const ba2 = read('CAP-T12BARAXIS2.json').readByEye, ba2p = read('CAP-T12BARAXIS2-PREDICTED.json').predicted;
  is('T12 bar axis render: all eight R-Y pairs', Object.keys(ba2p).join('') === 'RSTUVWXY');
  for (const [k, p] of Object.entries(ba2p)) {
    const rBar = ba2[`A ${k} bar`];
    const cats = [...renderBar(p.values, false).matchAll(/<text ([^>]*class="fe-chart-text fe-chart-category")>/g)];
    const tilted = /^yes/.test(rBar.tilted);
    is(`T12 bar axis render: CAP-T12BARAXIS2 ${k} tilt ${/^yes/.test(rBar.tilted) ? 'tilted' : 'flat'}`, cats.length === 3 && cats.every(([, attrs]) => attrs.includes('rotate:-') === tilted));
    for (const [kind, flip] of [['bar', false], ['flip', true]]) {
      const rA = ba2[`A ${k} ${kind}`], rB = ba2[`B ${k} ${kind}`];
      const agree = rA.from === rB.from && rA.to === rB.to && rA.step === rB.step;
      const got = ticksOf(renderBar(p.values, flip));
      const want = expTicks(rA);
      is(`T12 bar axis render: CAP-T12BARAXIS2 ${k} ${kind} ticks ${j(want)} (got ${j(got)})`, agree && j(got) === j(want));
    }
  }
  // 3-series captured chart (CAP-T12CHARTSERIES.json, seen.bar3 & seen.flip3 in CAP-T12YSCALE-PREDICTED.json):
  const seen3 = read('CAP-T12YSCALE-PREDICTED.json').seen;
  const data3 = [['Label', 'Population', 'Bb', 'Cc'], ['New York', '150', '200', '50'], ['Las Vegas', '250', '100', '120'], ['San Francisco', '150', '300', '220']];
  const bar3Ticks = ticksOf(renderChart({ chartType: 'Bar Chart', chartFlip: false, chartData: data3 }));
  const flip3Ticks = ticksOf(renderChart({ chartType: 'Bar Chart', chartFlip: true, chartData: data3 }));
  for (const [key, got] of [['flip3', flip3Ticks], ['bar3', bar3Ticks]]) {
    is(`T12 bar axis render: CAP-T12CHARTSERIES ${key} ticks ${j(expTicks(seen3[key]))} (got ${j(got)})`, j(got) === j(expTicks(seen3[key])));
  }
  const wantR = ba2['A R flip'];
  is('Bar axis scoring rejects absent ticks', !matchesBarAxis({ ticks: [], upright: true }, wantR));
  is('Bar axis scoring rejects a horizontal axis', !matchesBarAxis({ ticks: expTicks(wantR), upright: false }, wantR));
  is('Bar axis scoring rejects the former R miss', !matchesBarAxis({ ticks: [0, 100, 200, 300, 400], upright: true }, wantR));

  // Close floating-point endpoints and non-finite inputs must terminate.
  const closeData = [['Label', 'V'], ['a', '1.234567890123'], ['b', '1.234567890124']];
  for (const flip of [false, true]) {
    const t = ticksOf(renderChart({ chartType: 'Bar Chart', chartFlip: flip, chartData: closeData }));
    is(`T12 bar axis render: close floats bar flip=${flip} terminates with valid ticks (${j(t)})`, t.length >= 2 && t.every(Number.isFinite) && t[0] <= 0 && t.at(-1) >= 1.234567890124);
  }
  const closePie = renderChart({ chartType: 'Pie Chart', chartData: closeData });
  is('T12 bar axis render: close floats Pie Chart terminates and draws slices', /fe-chart-slice/.test(closePie));
  const closeLine = lineAxis([1.234567890123, 1.234567890124]);
  const ulpLine = lineAxis([1, 1 + Number.EPSILON]);
  is(`T12 bar axis render: close/1-ulp lineAxis terminates with distinct endpoints (${j(closeLine)}, ${j(ulpLine)})`, closeLine[1] > closeLine[0] && closeLine[2] > 0 && ulpLine[1] > ulpLine[0] && ulpLine[2] > 0);
  for (const type of ['Bar Chart', 'Line Chart', 'Pie Chart']) {
    const infHtml = renderChart({ chartType: type, chartData: [['Label', 'V'], ['a', 'Infinity'], ['b', '-Infinity'], ['c', 'NaN'], ['d', '10']] });
    is(`T12 bar axis render: ${type} with Infinity/-Infinity/NaN terminates cleanly`, infHtml.includes('fe-chart-plot'));
  }
  const infBar = barAxis([Infinity, -Infinity, NaN]), infRange = axisRange([Infinity, 10], '', '');
  is(`T12 bar axis render: direct non-finite barAxis/axisRange return finite axes (${j(infBar)}, ${j(infRange)})`, infBar.every(Number.isFinite) && infBar[1] > infBar[0] && infRange.every(Number.isFinite) && infRange[1] > infRange[0]);

  // P2 regression: Goal 170 on [130, 150] with Auto bounds stays visible in both orientations (no pull-down below Goal).
  for (const flip of [false, true]) {
    const gHtml = renderChart({ chartType: 'Bar Chart', chartFlip: flip, chartGoal: '170', chartData: [['Label', 'V'], ['a', '130'], ['b', '150']] });
    const gTicks = ticksOf(gHtml);
    is(`T12 bar axis render: Goal 170 on [130, 150] flip=${flip} stays visible (${j(gTicks)})`, gTicks.at(-1) >= 170 && gHtml.includes('class="fe-chart-goal"') && gHtml.includes('Goal 170'));
  }
  // Without a Goal, oracle set D ([130, 170, 160]) still pulls down to 160.
  is('T12 bar axis render: set D without Goal still ends at 160', j(ticksOf(renderBar([130, 170, 160], false))) === j([0, 40, 80, 120, 160]));

  // P2 regression: published Average on [-20, 10, 40, 50] draws Avg 20 at the 20 gridline (y=100), not the 40 gridline (y=58).
  const mixedHtml = renderChart({ chartType: 'Bar Chart', chartData: [['Label', 'V'], ['A', '-20'], ['B', '10'], ['C', '40'], ['D', '50']] });
  const mixedAvg = runPublishedTool(mixedHtml, 'avg');
  is(`T12 bar axis render: published Average of [-20, 10, 40, 50] draws Avg 20 at y=100 (${j(mixedAvg)})`, mixedAvg.text === 'Avg 20' && Math.abs(mixedAvg.y - 100) < 0.01);
  // Negative mean: [-50, -40, -10, 20] has mean -20 on axis [-50, 50, 50] (B=184, T=16 => y(0)=100, y(-20)=133.6).
  const negMeanHtml = renderChart({ chartType: 'Bar Chart', chartData: [['Label', 'V'], ['A', '-50'], ['B', '-40'], ['C', '-10'], ['D', '20']] });
  const negMeanAvg = runPublishedTool(negMeanHtml, 'avg');
  is(`T12 bar axis render: published Average of [-50, -40, -10, 20] draws Avg -20 at y=133.6, not clamped to y(0)=100 (${j(negMeanAvg)})`, negMeanAvg.text === 'Avg -20' && Math.abs(negMeanAvg.y - 133.6) < 0.01);

  const a = 2 ** 664;
  const trendData = [['Label', 'V'], ...[a, -a, -a, a, 1, -1].map((v, n) => [`Column ${n}`, String(v)])];
  const trend = runPublishedTool(renderChart({ chartType: 'Bar Chart', chartData: trendData }), 'trend');
  is('the published Trend switch draws and labels the residual slope',
    trend.text === '-0.06 a column' && /^M[\d.]+ [\d.]+L[\d.]+ [\d.]+$/.test(trend.d));

  const max = Number.MAX_VALUE, min = Number.MIN_VALUE;
  const overlayData = (values) => [['Label', 'V'], ...values.map((v, i) => [`Column ${i}`, String(v)])];
  // Check both endpoints against the bar positions. Label widths move the left
  // and right margins, even for flat labels. The first and last bars are inset
  // by 5.5% of their bands, and published path coordinates round to .001.
  const overlay = (tool, values, options = {}) => {
    const html = renderChart({ chartType: 'Bar Chart', chartData: overlayData(values), ...options });
    const result = runPublishedTool(html, tool);
    const bars = [...html.matchAll(/<rect x="([^"]+)" y="[^"]+" width="([^"]+)" [^>]*class="fe-chart-bar"/g)];
    if (bars.length === values.length) {
      const w = Number(bars[0][2]), inset = w * 0.055 / 0.89;
      result.left = +(Number(bars[0][1]) - inset).toFixed(3);
      result.right = +(Number(bars.at(-1)[1]) + w + inset).toFixed(3);
    }
    return result;
  };
  for (const [first, prefix, suffix] of [
    ['1e-7', '', ''], ['2.5E+3', '', ''], ['1e-7', '$', ''], ['1e-7', '', '%'],
    ['1e-7', '', ' kg'], ['1e-7', '', ' ms'], ['1e-7', '', 'e'], ['1e-7', '', 'E-7'],
  ]) {
    const values = first === '2.5E+3' ? [first, 2510, 2520, 2530] : [first, 10, 20, 30];
    const html = renderChart({ chartType: 'Line Chart', chartData: overlayData(values), chartPrefix: prefix, chartSuffix: suffix });
    const got = runPublishedTool(html, 'trend', undefined, { ahead: 1 });
    const rise = `${prefix}10${suffix}`, expected = `${prefix}${first === '2.5E+3' ? '2,540' : '40'}${suffix}`;
    is(`published Line Trend and Ahead keep units ${j([prefix, suffix])} with a first value of ${first}`,
      got.text === `+${rise} a column` && got.forecast === `~${expected}`
      && got.spoken === `Chart, trend up ${rise} a column, about ${expected} one column on`);
  }
  const withUnits = overlay('trend', [1e-7, 10, 20, 30], { chartPrefix: '$', chartSuffix: ' ms' });
  is('published Bar Trend keeps the configured units with a scientific first value', withUnits.text === '+$10 ms a column');

  const widest = 'AAAAAAAAAAA';
  const mixed = Array.from({ length: 12 }, (_, i) => [i === 11 ? widest : String(i), String(i + 1)]);
  const mixedWidthHtml = renderChart({ chartType: 'Bar Chart', chartData: [['Label', 'V'], ...mixed] });
  const gridOf = (svg) => svg.parentElement.querySelectorAll('i.fe-chart-rule').map((rule) => rule.attrs.style);
  let firstX, firstWidth, firstGrid;
  const rememberFirst = (svg) => {
    firstX = Number(svg.querySelector('text.fe-chart-category').attrs.x);
    firstWidth = Number(svg.querySelector('.fe-chart-bar').attrs.width);
    firstGrid = gridOf(svg);
  };
  runPublishedTool(mixedWidthHtml, 'sort', rememberFirst, {
    afterFirstSort(svg) {
      const label = svg.querySelector('text.fe-chart-category');
      const bar = svg.querySelector('.fe-chart-bar');
      const angle = Number(/rotate:-([\d.]+)deg/.exec(label.attrs.style)?.[1]);
      const x = Number(label.attrs.x);
      // Poppins Regular A advances 0.674 em at 16px. The tilted text ends at the bar centre.
      const left = x - widest.length * 0.674 * 16 * Math.cos(angle * Math.PI / 180);
      is(`Sort keeps the widest tilted label inside the SVG when it moves to the first slot (left ${left})`,
        label.textContent === widest && angle === 44 && label.attrs['text-anchor'] === 'end'
        && x > firstX && left >= 0 && Number(bar.attrs.width) < firstWidth
        && Math.abs(x - Number(bar.attrs.x) - bar.attrs.width / 2) < 0.001);
      const grid = gridOf(svg), band = bar.attrs.width / 0.89, axis = x - band / 2;
      is('Sort keeps the value axis and first band edge aligned with the resized bars',
        grid[1]?.startsWith(`left:calc(${Math.round(axis)} *`)
        && grid.at(-2 * mixed.length)?.startsWith(`left:calc(${Math.round(axis + band)} *`)
        && Math.abs(svg.querySelector('text[class="fe-chart-text"]').attrs.x - (axis - 10)) < 0.001);
      return () => {
        const first = svg.querySelector('text.fe-chart-category');
        is('Sort off restores the original first centre, bar width and grid',
          first.textContent === '0' && Math.abs(first.attrs.x - firstX) < 0.001
          && Math.abs(svg.querySelector('.fe-chart-bar').attrs.width - firstWidth) < 0.001 && j(gridOf(svg)) === j(firstGrid));
      };
    },
  });

  const sortHtml = renderChart({ chartType: 'Bar Chart', chartData: overlayData([10, 40, 20, 30]) });
  let removed = 0;
  const withoutLabels = runPublishedTool(sortHtml, 'sort', undefined, {
    onReorder(svg) {
      const labels = svg.querySelectorAll('text.fe-chart-category');
      removed = labels.length;
      labels.forEach((label) => label.remove());
      return () => svg.append(...labels);
    },
  });
  is('first Sort preserves the bars when a reorder listener removes all column labels',
    removed === 4 && withoutLabels.svgReads === 0 && j(withoutLabels.bars) === j([10, 40, 20, 30]));
  is('Sort recovers after the labels are restored and Sort is toggled off and on',
    j(withoutLabels.afterSortOff) === j([10, 40, 20, 30]) && j(withoutLabels.afterSortOn) === j([40, 30, 20, 10]));
  for (const [values, restore, removeBar, primeSort] of [
    [[10, 40, 20, 30], 'insertBefore'],
    [[10, 40, 20, 30], 'append'],
    [[40, 10, 20, 30], 'insertBefore'],
    [[40, 10, 20, 30], 'append'],
    [[10, 40, 20, 30], 'append', false, true],
    [[10, 40, 20, 30], 'insertBefore', true],
    [[10, 40, 20, 30], 'append', true],
  ]) {
    const html = renderChart({ chartType: 'Bar Chart', chartData: overlayData(values) });
    let originalX;
    const partial = runPublishedTool(html, 'sort', undefined, {
      primeSort,
      onReorder(svg) {
        const [, label, nextLabel] = svg.querySelectorAll('text.fe-chart-category');
        const bars = svg.querySelectorAll('.fe-chart-bar');
        const [, bar, nextBar] = bars;
        originalX = bars.map((m) => +m.attrs.x);
        label.remove();
        if (removeBar) bar.remove();
        return () => {
          if (restore === 'insertBefore') {
            nextLabel.before(label);
            if (removeBar) nextBar.before(bar);
          } else {
            svg.append(label);
            if (removeBar) svg.append(bar);
          }
        };
      },
    });
    const scenario = `${j(values)}, ${removeBar ? 'label and bar' : 'label'} restored via ${restore}${primeSort ? ' with a cached order' : ''}`;
    if (!removeBar) {
      is(`Sort preserves bar positions during a partial label removal (${scenario})`,
        partial.svgReads === 0 && j(partial.bars) === j(values) && j(partial.barX) === j(originalX)
        && j(partial.afterSortOff) === j(values));
    }
    const descending = [40, 30, 20, 10];
    is(`Sort restores the bars, label order and x slots after a partial removal (${scenario}, x ${j(partial.afterSortOnX)})`,
      j(partial.afterSortOn) === j(descending)
      && partial.afterSortOnX.every((x, i) => Math.abs(x - originalX[i]) < 0.001)
      && j(partial.afterSortOnLabels) === j(descending.map((value) => `Column ${values.indexOf(value)}`)));
  }
  const writtenBars = [10, 40, 20, 30], sortedBars = [40, 30, 20, 10];
  const writtenLabels = ['A', 'B', 'C', 'D'], sortedLabels = ['B', 'D', 'C', 'A'];
  const onlyBar = (svg) => {
    const bar = svg.querySelectorAll('.fe-chart-bar').find((m) => +m.dataset.v === 40);
    bar.remove();
    return () => svg.append(bar);
  };
  let writtenX;
  const trackSlots = (svg) => { writtenX = svg.querySelectorAll('.fe-chart-bar').map((bar) => +bar.attrs.x); };
  const matchesSlots = (xs, slots = writtenX) => xs.length === slots.length && xs.every((x, i) => Math.abs(x - slots[i]) < 0.001);
  const absentInitially = runPublishedTool(sortHtml, 'sort', trackSlots, { onReorder: onlyBar });
  is('Sort off restores the written order and slots of a bar absent during the first reorder',
    j(absentInitially.bars) === j([30, 20, 10]) && j(absentInitially.afterSortOff) === j(writtenBars)
    && matchesSlots(absentInitially.afterSortOffX));
  is('Sort on moves the restored bar and the other bars to distinct slots',
    j(absentInitially.afterSortOn) === j(sortedBars) && matchesSlots(absentInitially.afterSortOnX));
  const absentAfterMoving = runPublishedTool(sortHtml, 'sort', trackSlots, { afterFirstSort: onlyBar });
  is('Sort on recovers a bar removed while it occupied its sorted slot and restored after Sort off',
    j(absentAfterMoving.bars) === j(sortedBars) && j(absentAfterMoving.afterSortOff) === j([10, 20, 30])
    && matchesSlots(absentAfterMoving.afterSortOffX, [writtenX[0], writtenX[2], writtenX[3]])
    && j(absentAfterMoving.afterSortOn) === j(sortedBars) && matchesSlots(absentAfterMoving.afterSortOnX));

  const tableData = (table, names, values) => table === 'rows'
    ? names.map((label, i) => [label, String(values[i])])
    : [['Label', ...names], ['V', ...values.map(String)]];
  const chartWithTable = (table, names, options = {}) => renderChart({
    chartType: 'Bar Chart', chartFlip: table === 'columns',
    chartData: table === 'rows' ? [['Label', 'V'], ...tableData(table, names, writtenBars)] : tableData(table, names, writtenBars),
    ...options,
  });
  const longNames = writtenLabels.map((s) => 'Long category with the same start ' + s);
  const longHtml = chartWithTable('rows', longNames);
  const longSort = runPublishedTool(longHtml, 'sort', undefined, { table: 'rows' });
  is('Sort matches each ellipsized bar to its full table label and restores the original order',
    (longHtml.match(/…<\/text>/g) ?? []).length === 4
    && j(longSort.tableAfterFirstSort) === j(tableData('rows', [1, 3, 2, 0].map((i) => longNames[i]), sortedBars))
    && j(longSort.tableAfterSortOff) === j(tableData('rows', longNames, writtenBars)));
  const withoutSecondBar = (restore) => (svg) => {
    const [, label, nextLabel] = svg.querySelectorAll('text.fe-chart-category');
    const [, bar, nextBar] = svg.querySelectorAll('.fe-chart-bar');
    const nodes = [[label, nextLabel], [bar, nextBar]];
    for (const [node] of nodes) node.remove();
    return () => {
      for (const [node, next] of nodes) {
        if (restore === 'insertBefore') svg.insertBefore(node, next);
        else svg.append(node);
      }
    };
  };
  for (const chartXTitle of ['', 'Categories']) {
    const html = chartWithTable('columns', writtenLabels, { chartXTitle, chartYTitle: 'Units' });
    const got = runPublishedTool(html, 'sort', undefined, { table: 'columns' });
    const displayed = (labels, values) => [['', 'Units'], [chartXTitle || 'Label', ...labels], ['V', ...values.map(String)]];
    const sorted = displayed(sortedLabels, sortedBars), written = displayed(writtenLabels, writtenBars);
    is(`flipped Show data sorts the columns in lockstep with the bars and preserves the Units title row (X title ${j(chartXTitle)})`,
      got.titleRowAppends === 0 && j(got.bars) === j(sortedBars) && j(got.tableAfterFirstSort) === j(sorted)
      && j(got.afterSortOff) === j(writtenBars) && j(got.tableAfterSortOff) === j(written)
      && j(got.afterSortOn) === j(sortedBars) && j(got.tableAfterSortOn) === j(sorted));
  }
  const squareTable = (labels, values) => [
    ['Label', ...labels],
    ...writtenLabels.map((label) => [label, ...values.map(String)]),
  ];
  const groupedBars = (values) => values.flatMap((value) => writtenLabels.map(() => value));
  for (const chartYTitle of ['', 'Units']) {
    const chartData = squareTable(writtenLabels, writtenBars);
    const html = renderChart({ chartType: 'Bar Chart', chartFlip: true, chartYTitle, chartData });
    const title = chartYTitle ? [['', chartYTitle]] : [];
    const written = [...title, ...chartData], sorted = [...title, ...squareTable(sortedLabels, sortedBars)];
    for (const tableAt of ['bind', 'first-sort']) {
      const got = runPublishedTool(html, 'sort', undefined, { table: 'columns', tableAt });
      is(`flipped Sort reorders headers and all body cells with matching row labels (Y title ${j(chartYTitle)}, table at ${tableAt})`,
        got.titleRowAppends === 0 && j(got.bars) === j(groupedBars(sortedBars))
        && j(got.tableAfterFirstSort) === j(sorted) && j(got.tableAfterSortOff) === j(written)
        && j(got.afterSortOff) === j(groupedBars(writtenBars)) && j(got.afterSortOffLabels) === j(writtenLabels)
        && j(got.afterSortOn) === j(groupedBars(sortedBars)) && j(got.afterSortOnLabels) === j(sortedLabels)
        && j(got.tableAfterSortOn) === j(sorted));
    }
  }
  for (const table of ['rows', 'columns']) {
    const namedHtml = chartWithTable(table, writtenLabels);
    const writtenTable = tableData(table, writtenLabels, writtenBars), sortedTable = tableData(table, sortedLabels, sortedBars);
    const got = runPublishedTool(namedHtml, 'sort', undefined, { table });
    is('Sort bars moves individual Show data ' + table + ' and restores their original order',
      got.appendedOneByOne && j(got.tableAfterFirstSort) === j(sortedTable) && j(got.tableAfterSortOff) === j(writtenTable));
    for (const restore of ['insertBefore', 'append']) {
      for (const resortFromLegend of [false, true]) {
        const tableAt = resortFromLegend ? 'restore' : 'bind';
        const got = runPublishedTool(namedHtml, 'sort', undefined, { table, tableAt, resortFromLegend, onReorder: withoutSecondBar(restore) });
        const scenario = `B restored via ${restore}, Show data ${table}${resortFromLegend ? ', after legend re-sort' : ''}`;
        if (resortFromLegend) {
          is(`a legend re-sort updates the chart and the table still in written order (${scenario})`,
            j(got.afterLegend) === j(sortedBars) && j(got.tableAfterLegend) === j(sortedTable));
        }
        is(`Sort off restores the written chart and table (${scenario})`,
          j(got.afterSortOff) === j(writtenBars) && j(got.afterSortOffLabels) === j(writtenLabels)
          && j(got.tableAfterSortOff) === j(writtenTable));
        is(`Sort on reorders the restored chart and table (${scenario})`,
          j(got.afterSortOn) === j(sortedBars) && j(got.afterSortOnLabels) === j(sortedLabels)
          && j(got.tableAfterSortOn) === j(sortedTable));
      }
    }

    const repeated = ['X', 'X', 'X', 'X'];
    const repeatedHtml = chartWithTable(table, repeated);
    const writtenTableWithRepeats = tableData(table, repeated, writtenBars);
    const sortedTableWithRepeats = tableData(table, repeated, sortedBars);
    const late = runPublishedTool(repeatedHtml, 'sort', undefined, { table, tableAt: 'after-sort' });
    is(`Show data ${table} attached after a full Sort stays in sync with repeated labels`,
      j(late.bars) === j(sortedBars) && late.tableAfterFirstSort === undefined
      && j(late.tableAfterRestore) === j(writtenTableWithRepeats)
      && j(late.afterSortOff) === j(writtenBars) && j(late.tableAfterSortOff) === j(writtenTableWithRepeats)
      && j(late.afterSortOn) === j(sortedBars) && j(late.tableAfterSortOn) === j(sortedTableWithRepeats));
    for (const restore of ['insertBefore', 'append']) {
      for (const tableAt of ['bind', 'first-sort', 'restore']) {
        for (const resortFromLegend of [false, true]) {
          const got = runPublishedTool(repeatedHtml, 'sort', undefined, { table, tableAt, resortFromLegend, onReorder: withoutSecondBar(restore) });
          const scenario = `Show data ${table} attached at ${tableAt}, second bar restored via ${restore}${resortFromLegend ? ', with legend re-sort' : ''}`;
          const firstTable = tableAt === 'restore' ? undefined : writtenTableWithRepeats;
          is(`a partial Sort keeps the full table in written order (${scenario})`,
            j(got.bars) === j([30, 20, 10]) && j(got.tableAfterFirstSort) === j(firstTable)
            && j(got.tableAfterRestore) === j(writtenTableWithRepeats));
          if (resortFromLegend) {
            is(`a legend re-sort orders the chart and table together with repeated labels (${scenario})`,
              j(got.afterLegend) === j(sortedBars) && j(got.tableAfterLegend) === j(sortedTableWithRepeats));
          }
          is(`Sort off restores written bar and table order with repeated labels (${scenario})`,
            j(got.afterSortOff) === j(writtenBars) && j(got.afterSortOffLabels) === j(repeated)
            && j(got.tableAfterSortOff) === j(writtenTableWithRepeats));
          is(`Sort on sorts bars and table together with repeated labels (${scenario})`,
            j(got.afterSortOn) === j(sortedBars) && j(got.afterSortOnLabels) === j(repeated)
            && j(got.tableAfterSortOn) === j(sortedTableWithRepeats));
        }
      }
    }
  }
  const coincident = runPublishedTool(sortHtml, 'sort', (svg) => {
    svg.querySelectorAll('text.fe-chart-category').forEach((label, i) => {
      label.setAttribute('x', [30, 10, 10, 50][i]);
    });
    svg.querySelectorAll('.fe-chart-bar').forEach((bar, i) => {
      bar.setAttribute('width', 2);
      bar.setAttribute('x', [20, 10, 40, 60][i] - 1);
    });
  });
  is('Sort bars assigns duplicate centres and equidistant marks to the earliest column in SVG order',
    j(coincident.bars) === j([40, 30, 10, 20]));

  for (const size of [1000, 2000, 4000]) {
    const data = overlayData(Array.from({ length: size }, (_, i) => i + 1));
    const html = renderChart({ chartType: 'Bar Chart', chartData: data });
    const { bars, svgReads } = runPublishedTool(html, 'sort');
    is(`first Sort bars click for ${size} bars sorts the marks with five geometry reads per bar (${svgReads})`,
      bars.length === size && bars.every((v, i) => v === size - i) && svgReads === 5 * size);
  }

  const extremeTrend = overlay('trend', [max, min, -max, -min]);
  is(`published Bar Trend draws both ends across an overflowing axis span (${extremeTrend.d})`,
    extremeTrend.d === `M${extremeTrend.left} 32.8L${extremeTrend.right} 167.2`);
  const extremeLineTrend = overlay('trend', [max, min, -max, -min], { chartType: 'Line Chart' });
  is(`published Line Trend draws both ends across an overflowing axis span (${extremeLineTrend.d})`,
    extremeLineTrend.d === 'M48.5 53.3L400.5 163.7');
  const extrapolated = overlay('trend', [0, 0, max, max]);
  is(`published Bar Trend projects a fitted end beyond MAX_VALUE to a finite SVG position (${extrapolated.d})`,
    extrapolated.d === `M${extrapolated.left} 184L${extrapolated.right} -34.4`);
  const beyondIntercept = [max, max, -max, -max];
  const barIntercept = overlay('trend', beyondIntercept);
  const lineIntercept = overlay('trend', beyondIntercept, { chartType: 'Line Chart' });
  is(`published Bar Trend projects an overflowing intercept (${barIntercept.d})`,
    barIntercept.d === `M${barIntercept.left} -34.4L${barIntercept.right} 234.4` && barIntercept.text?.startsWith('-'));
  is(`published Line Trend projects an overflowing intercept (${lineIntercept.d})`,
    lineIntercept.d === 'M48.5 -1.9L400.5 218.9' && lineIntercept.text?.startsWith('-'));

  const orderedHtml = renderChart({ chartType: 'Line Chart', chartData: overlayData([5, 10, 30, 40, 50]),
    chartAxisStart: '0', chartAxisEnd: '100' });
  const ordered = runPublishedTool(orderedHtml, 'trend');
  const reversed = runPublishedTool(orderedHtml, 'trend', (svg) => { svg.children.reverse(); });
  is('published Trend still maps each mark to its column when the SVG order is reversed',
    !!ordered.d && reversed.d === ordered.d && reversed.text === ordered.text);
  const tied = runPublishedTool(orderedHtml, 'trend', (svg) => {
    const columns = svg.querySelectorAll('text.fe-chart-category');
    const points = svg.querySelectorAll('.fe-chart-point');
    [50, 50, 70, 90, 110].forEach((x, i) => columns[i].setAttribute('x', x));
    [50, 60, 70, 90, 110].forEach((x, i) => points[i].setAttribute('cx', x));
  });
  is('published Trend resolves coincident centres and an equidistant mark to the earliest column',
    tied.text === '+10 a column' && tied.d === 'M50 182.1L110 108.5');

  // Six tilted Column labels lift the baseline to 146.
  // The mean lies halfway down the remaining plot (16 to 146).
  const cancelled = [max, max, -max, -max, 1, 1];
  const avg = overlay('avg', cancelled, { chartPrefix: '$', chartSuffix: ' kr' });
  const gridMean = seriesStats(overlayData(cancelled))[0].average;
  is(`published Average matches the grid’s cancellation-safe mean (${j(avg)})`,
    gridMean === 1 / 3 && avg.text === `Avg ${+gridMean.toFixed(2)}` && avg.d === `M${avg.left} 81H${avg.right}`);
  const lineAvg = overlay('avg', cancelled, { chartType: 'Line Chart' });
  is(`published Line Average matches the grid across opposite extreme values (${j(lineAvg)})`,
    lineAvg.text === 'Avg 0.33' && lineAvg.d === 'M48.5 108.5H400.5');
  const positiveAvg = overlay('avg', [max, max, max, max]);
  is(`published Average stays at the tops of four identical maximum bars (${positiveAvg.d})`,
    positiveAvg.d === `M${positiveAvg.left} 16H${positiveAvg.right}` && positiveAvg.text === `Avg ${max.toLocaleString('en-US')}`);
  const tinyAvg = overlay('avg', [min, 3 * min, 5 * min, 7 * min], {
    chartAxisStart: '0', chartAxisEnd: String(8 * min),
  });
  is(`published Average projects a subnormal mean at the midpoint of a subnormal span (${tinyAvg.d})`,
    tinyAvg.d === `M${tinyAvg.left} 100H${tinyAvg.right}`);

  // P3 regression: tiny nonzero ticks (1e-21) stay distinguishable instead of all formatting as '0'.
  const tinyLabels = tickStringsOf(renderChart({ chartType: 'Bar Chart', chartData: [['Label', 'V'], ['a', '1e-21'], ['b', '1e-21']] }));
  is(`T12 bar axis render: 1e-21 ticks are distinct nonzero labels (${j(tinyLabels)})`, tinyLabels.length === 6 && tinyLabels[0] === '0' && new Set(tinyLabels).size === 6 && tinyLabels.slice(1).every((t) => t !== '0'));
  is(`T12 bar axis render: shortNumber/fullNumber format sub-threshold values cleanly (${shortNumber(2e-22)}, ${fullNumber(1e-21)}, ${shortNumber(1.5e-21, 'de')})`, shortNumber(0) === '0' && shortNumber(2e-22) !== '0' && shortNumber(2e-22) !== shortNumber(4e-22) && fullNumber(1e-21) !== '0' && shortNumber(1.5e-21, 'de').includes(','));

  // Edge cases: uncovered negative start (-30, 40) terminates and spans values; negative bars have positive rect height; all zeros render.
  const unc = barAxis([-30, 40], false);
  is(`T12 bar axis render: uncovered negative start [-30, 40] returns valid axis (${j(unc)})`, Array.isArray(unc) && unc[0] <= -30 && unc[1] >= 40 && unc[2] > 0);
  const negHtml = renderBar([-20, 45, 30], false);
  const heights = [...negHtml.matchAll(/<rect [^>]*height="([^"]*)"[^>]*class="fe-chart-bar"/g)].map((m) => Number(m[1]));
  is(`T12 bar axis render: Q (-20, 45, 30) draws three non-negative bars (${j(heights)})`, heights.length === 3 && heights.every((h) => h > 0));
  const zeroAxis = barAxis([0, 0, 0], false);
  is(`T12 bar axis render: all zeros gives valid axis (${j(zeroAxis)})`, Array.isArray(zeroAxis) && zeroAxis[1] > zeroAxis[0] && zeroAxis[2] > 0);
  const emptyAxis = barAxis([], false);
  is(`T12 bar axis render: empty values gives valid axis (${j(emptyAxis)})`, Array.isArray(emptyAxis) && emptyAxis[1] > emptyAxis[0] && emptyAxis[2] > 0);
};
