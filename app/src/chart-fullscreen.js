// A published Line, Bar or Pie Chart can be enlarged to fill the screen (ours, as the Map's full screen, map-fullscreen.js).
// An Enlarge chart button sits at the chart's top right (shown on hover and focus, always on a touch screen), and F with the
// plot focused does the same: the chart block (title, plot, legend, caption, Show data) fills the screen; the plot, drawn
// to its box's width (site.css), grows with it, and its legend, hover, keys, zoom and pinch keep working on the same marks.
// On a phone held upright it asks the screen to turn to landscape where the browser lets it. Escape, the button (now Exit
// full screen) or the browser's own exit or Back leave it and give the focus back to the plot. Where the browser cannot make
// one element full screen (an iPhone), the block covers the window as a fixed layer and the page holds still. Print hides
// the button. Only the published page (page.html, exportPage) runs this, as source.

export const fsLabelFor = (on) => (on ? 'Exit full screen' : 'Enlarge chart');
// 'native' when the browser can make an element full screen, else 'overlay'.
export const chartFsMode = (doc) => {
  const can = (o) => !!(o && (o.requestFullscreen || o.webkitRequestFullscreen));
  return doc.fullscreenEnabled !== false && (can(doc.documentElement) || can(doc)) ? 'native' : 'overlay';
};

// Names fsLabelFor and chartFsMode, which CHART_FULLSCREEN_SCRIPT puts beside it.
export function bindChartFullscreen(doc) {
  const win = doc.defaultView;
  if (win.__chartFullscreen) return;
  win.__chartFullscreen = true;
  const ICON = '<svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 6V1h5M12 1h5v5M17 12v5h-5M6 17H1v-5"/></svg>';
  const blockOf = (el) => el?.closest?.('.sqs-block-chart');
  const plotOf = (blk) => blk?.querySelector('.fe-chart-plot');
  const btnOf = (blk) => blk?.querySelector('.fe-chart > .fe-chart-fs');
  const upgrade = () => {
    for (const box of doc.querySelectorAll('.sqs-block-chart .fe-chart')) {
      if (box.querySelector(':scope > .fe-chart-fs') || !box.querySelector(':scope > .fe-chart-plot')) continue;
      const b = doc.createElement('button');
      b.type = 'button';
      b.className = 'fe-chart-fs';
      b.innerHTML = ICON;
      b.setAttribute('aria-label', fsLabelFor(false));
      b.title = fsLabelFor(false);
      box.append(b);
    }
  };
  const mark = (blk, on) => {
    blk.classList.toggle('is-fs', on);
    const b = btnOf(blk);
    if (b) { b.setAttribute('aria-label', fsLabelFor(on)); b.title = fsLabelFor(on); }
    win.dispatchEvent(new win.Event('resize')); // anything drawn to the plot's size draws again
  };
  const shown = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  let overlay = null, keptOverflow = '', pushed = false, going = 0;
  const turn = () => {
    const o = win.screen?.orientation;
    if (o?.lock && win.matchMedia?.('(orientation: portrait) and (pointer: coarse)').matches) o.lock('landscape').catch(() => {});
  };
  const leave = (blk) => {
    blk.classList.remove('is-fs-overlay');
    mark(blk, false);
    try { win.screen?.orientation?.unlock?.(); } catch { /* not locked */ }
    plotOf(blk)?.focus?.({ preventScroll: true });
  };
  const cover = (blk) => {
    if (overlay) return;
    overlay = blk;
    keptOverflow = doc.documentElement.style.overflow;
    doc.documentElement.style.overflow = 'hidden'; // the page holds still under the chart
    blk.classList.add('is-fs-overlay');
    mark(blk, true);
    try { win.history.pushState(win.history.state, ''); pushed = true; } catch { pushed = false; } // Back closes it
  };
  const enter = (blk) => {
    if (chartFsMode(doc) === 'native') {
      const ask = blk.requestFullscreen || blk.webkitRequestFullscreen;
      try {
        const p = ask.call(blk);
        if (p?.then) p.then(turn, () => cover(blk)); // refused: the window instead
        else turn();
        return;
      } catch { /* the window instead */ }
    }
    cover(blk);
  };
  const exit = (blk, back) => {
    if (overlay === blk) {
      overlay = null;
      doc.documentElement.style.overflow = keptOverflow;
      leave(blk);
      if (pushed && !back) { going++; win.history.back(); }
      pushed = false;
      return;
    }
    if (shown() === blk) (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc); // fullscreenchange does the rest
  };
  const toggle = (blk) => (blk.classList.contains('is-fs') ? exit(blk) : enter(blk));
  const changed = () => {
    const now = shown();
    for (const blk of doc.querySelectorAll('.sqs-block-chart.is-fs:not(.is-fs-overlay)')) if (blk !== now) leave(blk);
    if (now?.classList?.contains('sqs-block-chart')) mark(now, true);
  };
  doc.addEventListener('fullscreenchange', changed);
  doc.addEventListener('webkitfullscreenchange', changed);
  // Our own back() fires a popstate too: that one is not the visitor's Back.
  win.addEventListener('popstate', () => { if (going) { going--; return; } if (overlay) exit(overlay, true); });
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('.fe-chart-fs'), blk = blockOf(b);
    if (blk && doc.contains(blk)) toggle(blk);
  });
  doc.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && overlay && !e.defaultPrevented) { e.preventDefault(); exit(overlay); return; } // a zoom is undone first (chart-zoom.js)
    const plot = e.target.classList?.contains('fe-chart-plot') ? e.target : null;
    if (plot && (e.key === 'f' || e.key === 'F') && blockOf(plot)) { e.preventDefault(); toggle(blockOf(plot)); }
  });
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new charts.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}

// Appended to CHART_LEGEND_SCRIPT (chart-legend.js): the functions as text, so the page needs no module.
export const CHART_FULLSCREEN_SCRIPT = `{ const fsLabelFor = ${fsLabelFor}, chartFsMode = ${chartFsMode};\n(${bindChartFullscreen})(document); }`;
