import { chartHoverScript } from './chart-hover.js';
import { CHART_ZOOM_KEY_ROWS } from './chart-zoom.js';
import { PIE_CENTER_SCRIPT } from './pie-center.js';
import { bindChartSound, melodyOf } from './chart-sound.js';
// A published chart's marks from the keyboard (ours, inferred: not read on the oracle). Tab reaches the plot (render.js gives
// .fe-chart-plot tabindex 0); ArrowRight and ArrowLeft step through its bars, points or slices in drawn order, Home and End go
// to the ends. The focused mark is outlined and a small label over it shows its words ('New York, 2024: 150'), the
// same label a pointer gets (chart-hover.js); that text also goes to a polite live region beside the plot, so a screen reader hears each step.
// A series hidden from the legend is skipped. Leaving the plot hides the label; so does Escape, the focus staying on the plot. Only the published page (page.html,
// exportPage) runs this; it binds on the document, so a redrawn page needs nothing new.
// The label over a plot and the live region beside it, made the first time a mark is shown; the pointer shares them
// (chart-hover.js). Self-contained, as it runs on the page as source.
export function chartTipParts(doc, plot) {
  let tip = plot.querySelector(':scope > .fe-chart-tip');
  if (!tip) {
    tip = doc.createElement('span');
    tip.className = 'fe-chart-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.style.cssText = 'position:absolute;z-index:1;transform:translate(-50%,calc(-100% - 6px));padding:2px 6px;background:#000;color:#fff;font-size:12px;line-height:1.4;white-space:nowrap;pointer-events:none;border-radius:2px';
    plot.append(tip);
  }
  let live = plot.parentElement.querySelector(':scope > .fe-chart-live');
  if (!live) {
    live = doc.createElement('span');
    live.className = 'fe-chart-live';
    live.setAttribute('aria-live', 'polite');
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
    plot.after(live);
  }
  return { tip, live };
}
// The keys read a mark's words: its data-tip once chart-hover.js has lifted them off its <title>, else the <title> itself.
export function bindChartKeys(doc, parts) {
  const win = doc.defaultView;
  if (win.__chartKeys) return;
  win.__chartKeys = true;
  const at = new WeakMap();
  const words = (m) => m.dataset.tip ?? m.querySelector(':scope > title')?.textContent;
  const marks = (plot) => [...plot.querySelectorAll('svg [data-series]')].filter((m) => words(m) !== undefined && win.getComputedStyle(m).display !== 'none');
  const plain = (m) => { m.style.stroke = ''; m.style.strokeWidth = ''; };
  doc.addEventListener('keydown', (e) => {
    const plot = e.target.closest?.('.fe-chart-plot');
    if (!plot || e.target !== plot || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.shiftKey && e.key.startsWith('Arrow') && !plot.querySelector('svg.fe-chart-pie')) return; // the zoom's (chart-zoom.js)
    if (e.key === 'Escape') { // hides the label and outline, the focus stays; a zoomed plot's Escape is the zoom's (chart-zoom.js)
      const was = at.get(plot);
      if (!was || plot.parentElement.querySelector(':scope > .fe-chart-reset')) return;
      e.preventDefault();
      plain(was);
      at.delete(plot);
      const tip = plot.querySelector(':scope > .fe-chart-tip');
      if (tip) tip.hidden = true;
      plot.dispatchEvent(new win.CustomEvent('fe-chart-mark', { bubbles: true }));
      return;
    }
    const ms = marks(plot);
    if (!ms.length) return;
    const was = at.get(plot), i = ms.indexOf(was);
    const next = { ArrowRight: i < 0 ? 0 : Math.min(ms.length - 1, i + 1), ArrowLeft: Math.max(0, i - 1), Home: 0, End: ms.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (was) plain(was);
    const m = ms[next], text = words(m), { tip, live } = parts(doc, plot);
    at.set(plot, m);
    m.style.stroke = 'currentColor';
    m.style.strokeWidth = '2';
    const p = plot.getBoundingClientRect(), r = m.getBoundingClientRect();
    tip.textContent = text;
    tip.style.left = `${r.left - p.left + r.width / 2}px`;
    tip.style.top = `${r.top - p.top}px`;
    tip.hidden = false;
    live.textContent = text;
    m.dispatchEvent(new win.CustomEvent('fe-chart-mark', { bubbles: true })); // a donut's middle names it (pie-center.js)
  });
  doc.addEventListener('focusout', (e) => {
    const plot = e.target.closest?.('.fe-chart-plot');
    if (!plot || e.target !== plot) return;
    const m = at.get(plot), tip = plot.querySelector(':scope > .fe-chart-tip');
    if (m) plain(m);
    at.delete(plot);
    if (tip) tip.hidden = true;
    plot.dispatchEvent(new win.CustomEvent('fe-chart-mark', { bubbles: true }));
  });
}
// bindChartKeys's keys in words, for the page's ? sheet (page-keys.js).
export const CHART_KEY_ROWS = [['Left and Right', 'Previous or next mark, with its words'], ['Home and End', 'First or last mark'], ['Escape', 'Hide the mark\'s words, the plot keeps the focus'], ['S', 'Hear each series as tones, Space or S again stops'], ...CHART_ZOOM_KEY_ROWS];
export const CHART_KEYS_SCRIPT = `(${bindChartKeys})(document, ${chartTipParts});
${chartHoverScript(chartTipParts)}
${PIE_CENTER_SCRIPT}
(${bindChartSound})(document, ${melodyOf}, ${chartTipParts});`;
