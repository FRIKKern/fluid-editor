// scripts/cases/chrome/chart-escape.mjs: Escape on a focused published chart plot that is not zoomed hides the mark's
// label and clears its outline, the focus staying on the plot; the next ArrowRight shows the first mark again. A zoomed
// plot's Escape stays the zoom's (chart-zoom.js), and the ? sheet (CHART_KEY_ROWS) names Escape.
import { bindChartKeys, CHART_KEY_ROWS } from '../../../app/src/chart-keys.js';

export default ({ errors }) => {
  const handlers = {};
  let resetBtn = null;
  const box = { querySelector: (s) => (s === ':scope > .fe-chart-reset' ? resetBtn : null) };
  const rect = () => ({ left: 0, top: 0, width: 10, height: 10 });
  const marks = ['A, 2024: 1', 'B, 2024: 2'].map((tip) => ({ dataset: { tip }, style: { stroke: '', strokeWidth: '' }, getBoundingClientRect: rect, dispatchEvent() {} }));
  const tip = { hidden: true, textContent: '', style: {} }, live = { textContent: '' };
  const plot = {
    parentElement: box,
    closest: (s) => (s === '.fe-chart-plot' ? plot : null),
    querySelector: (s) => (s === ':scope > .fe-chart-tip' ? tip : null),
    querySelectorAll: (s) => (s === 'svg [data-series]' ? marks : []),
    getBoundingClientRect: rect,
    dispatchEvent() {},
  };
  const d = {
    activeElement: plot,
    defaultView: { getComputedStyle: () => ({ display: 'inline' }), CustomEvent: class { constructor(type) { this.type = type; } } },
    addEventListener: (type, fn) => { (handlers[type] ||= []).push(fn); },
  };
  bindChartKeys(d, () => ({ tip, live }));
  const key = (k) => {
    const e = { key: k, target: plot, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, prevented: false };
    e.preventDefault = () => { e.prevented = true; };
    for (const fn of handlers.keydown || []) fn(e);
    return e;
  };
  const shown = (what) => {
    if (tip.hidden !== false || tip.textContent !== 'A, 2024: 1') errors.push(`chart Escape: ${what} shows '${tip.textContent}' (hidden ${tip.hidden}), not mark 0's label`);
    if (marks[0].style.stroke !== 'currentColor') errors.push(`chart Escape: ${what} left mark 0 without its outline`);
  };

  key('ArrowRight');
  shown('ArrowRight');
  const esc = key('Escape');
  if (!esc.prevented) errors.push('chart Escape: Escape on a plot with a shown label was not taken');
  if (tip.hidden !== true) errors.push('chart Escape: Escape left the label shown');
  if (marks[0].style.stroke !== '' || marks[0].style.strokeWidth !== '') errors.push('chart Escape: Escape left mark 0 outlined');
  if (d.activeElement !== plot) errors.push('chart Escape: Escape moved the focus off the plot');
  key('ArrowRight');
  shown('ArrowRight after Escape');

  resetBtn = {}; // zoomed: the Reset zoom button shows beside the plot
  const zoomEsc = key('Escape');
  if (zoomEsc.prevented || tip.hidden) errors.push('chart Escape: on a zoomed plot Escape took the label, not leaving the key to the zoom');
  resetBtn = null;

  if (!CHART_KEY_ROWS.some((r) => r[0] === 'Escape' && /words/.test(r[1]))) errors.push('chart Escape: the ? sheet rows (CHART_KEY_ROWS) do not name Escape hiding the words');
};
