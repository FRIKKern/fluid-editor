import { CHART_ZOOM_SCRIPT } from './chart-zoom.js';
import { CHART_TOOLS_SCRIPT } from './chart-tools.js';
// A published chart draws itself the first time it comes into view (ours, not read on the oracle: its canvas animation was
// not read; the timing is ours). Each plot starts as fe-chart-wait: a Bar Chart's bars flat on the baseline, a Line Chart's
// line clipped away at its left end and its points hidden, a Pie Chart's disc masked away (site.css). When at least a tenth
// of it is in view it becomes fe-chart-in, and the bars rise to their values, the line draws from left to right and the
// Pie's slices are uncovered clockwise from twelve o'clock, over about 0.6 s; after that it stays drawn. A visitor
// who asks for reduced motion gets the finished chart: nothing is marked, and site.css drops the wait state under that
// query too. The published page (page.html, exportPage) runs this, and the first Preview (preview-scripts.js); the editor
// canvas shows the finished chart, and a plot drawn after this ran (a redraw) is never marked and shows finished as well.
export function bindChartMotion(doc) {
  const win = doc.defaultView;
  if (win.__chartMotion || !win.IntersectionObserver) return;
  win.__chartMotion = true;
  if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const plot = e.target;
      seen.unobserve(plot);
      // Read a mark's style first, so the browser has the waiting state to move from even when the plot was in view at load.
      const mark = plot.querySelector('.fe-chart-bar, .fe-chart-line, .fe-chart-pie');
      if (mark) win.getComputedStyle(mark).getPropertyValue(mark.matches('.fe-chart-pie') ? '--fe-sweep' : 'transform');
      plot.classList.replace('fe-chart-wait', 'fe-chart-in');
    }
  }, { threshold: 0.1 });
  for (const plot of doc.querySelectorAll('.fe-chart-plot')) {
    if (!plot.querySelector('.fe-chart-bar, .fe-chart-line, .fe-chart-pie .fe-chart-slice')) continue; // an empty chart stays as it is
    plot.classList.add('fe-chart-wait');
    seen.observe(plot);
  }
}
// A Line or Bar Chart's drag-to-zoom (chart-zoom.js) and its Average and Sort bars switches (chart-tools.js) come with it.
export const CHART_MOTION_SCRIPT = `(${bindChartMotion})(document);\n${CHART_ZOOM_SCRIPT}\n${CHART_TOOLS_SCRIPT}`;
