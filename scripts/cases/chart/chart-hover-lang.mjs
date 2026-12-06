// A published chart on a German page (<html lang="de">) keeps its German numbers after a hover: the scripts the page runs as
// source (pie-center.js, chart-hover.js) write in the page's Language as render.js did. A donut whose sum is 1500 reads 1.500
// in its middle again after the plot is left (not 1.5K), and a Line Chart's column label keeps its $ prefix: $1.500. An
// English page still reads 1.5K and $1,500. Run on small stand-in documents: only what the two scripts touch.
import { PIE_CENTER_SCRIPT } from '../../../app/src/pie-center.js';
import { chartHoverScript } from '../../../app/src/chart-hover.js';

const el = (props = {}) => {
  const at = {};
  return { dataset: {}, style: {}, ...props, setAttribute: (k, v) => { at[k] = v; }, getAttribute: (k) => at[k], removeAttribute: (k) => { delete at[k]; }, at };
};
const docOf = (lang) => {
  const on = {};
  const doc = { documentElement: { lang }, body: {}, addEventListener: (t, f) => { (on[t] ||= []).push(f); }, querySelectorAll: () => [], fire: (t, e) => (on[t] || []).forEach((f) => f(e)) };
  doc.defaultView = { CustomEvent: class { constructor(t) { this.type = t; } }, MutationObserver: class { observe() {} }, getComputedStyle: (m) => ({ display: m.style.display || '' }) };
  return doc;
};

// The donut's middle after a plot-leave fe-chart-mark: the sum of the slices shown, 1000 + 500.
const donutMiddle = (lang) => {
  const doc = docOf(lang), value = el({ textContent: '' }), title = el();
  const g = el({ dataset: { pre: '', post: '', size: '24' }, querySelectorAll: () => [value, title] });
  const slices = [el({ dataset: { v: '1000', label: 'A' } }), el({ dataset: { v: '500', label: 'B' } })];
  const plot = el({ querySelector: () => g, querySelectorAll: () => slices });
  new Function('document', PIE_CENTER_SCRIPT)(doc);
  doc.fire('fe-chart-mark', { target: { closest: (s) => (s === '.fe-chart-plot' ? plot : null) } });
  return value.textContent;
};

// A Line Chart's column label with a $ prefix, the pointer over its second column (1000, then 1500), as render.js writes data-w.
const columnLabel = (lang, w) => {
  const doc = docOf(lang), tip = { hidden: true, style: {}, textContent: '' }, box = () => ({ left: 0, top: 0, width: 0, height: 0 });
  const pts = [['One', 10, '1000'], ['Two', 20, '1500']].map(([col, cx, v]) => {
    const p = el({ dataset: { col, series: '0', v, w: w(+v) }, getBoundingClientRect: box });
    p.setAttribute('cx', String(cx));
    return p;
  });
  const svg = el({ dataset: {}, querySelector: (s) => (s === '.fe-chart-guide' ? el() : null), querySelectorAll: () => pts, getScreenCTM: () => ({ inverse: () => null }), createSVGPoint: () => ({ matrixTransform() { return { x: this.x }; } }) });
  const plot = el({ querySelector: (s) => (s === 'svg' ? svg : null), getBoundingClientRect: box });
  globalThis.__hoverTip = tip;
  new Function('document', chartHoverScript('() => ({ tip: globalThis.__hoverTip })'))(doc);
  doc.fire('pointermove', { pointerType: 'mouse', clientX: 20, clientY: 0, target: { closest: (s) => (s === '.fe-chart-plot' ? plot : null) } });
  delete globalThis.__hoverTip;
  return tip.textContent;
};

export default function chartHoverLang({ is }) {
  const de = donutMiddle('de'), en = donutMiddle('en');
  is(`chart hover lang: a German donut's middle reads 1.500 after the plot is left (${de})`, de === '1.500');
  is(`chart hover lang: an English donut's middle still reads 1.5K (${en})`, en === '1.5K');
  const deLabel = columnLabel('de', (v) => `$${new Intl.NumberFormat('de').format(v)}`);
  const enLabel = columnLabel('en', (v) => `$${new Intl.NumberFormat('en').format(v)}`);
  is(`chart hover lang: a German column label keeps its $ and reads $1.500 (${deLabel})`, deLabel === 'Two: $1.500 (+$500, +50%)');
  is(`chart hover lang: an English column label still reads $1,500 (${enLabel})`, enLabel === 'Two: $1,500 (+$500, +50%)');
}
