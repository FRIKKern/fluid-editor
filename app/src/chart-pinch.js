// A published Line or Bar Chart zoomed by two fingers on a touch screen (ours, as chart apps on phones do; not read on the
// oracle). A pinch outward over a plot of six or more columns zooms into the columns under the fingers where they touched
// (down to two), as a drag does with a mouse (chart-zoom.js); a pinch inward or a double-tap shows every column again, as
// Reset zoom does; a two-finger sideways drag while zoomed pans to the neighbouring columns. One finger still scrolls the
// page. The redraw is chart-zoom.js's own, through zoomTo(plot, range): no range reads the plot's [a, b, n, left, width]
// (shown columns a to b of n, and the screen span they fill), or null when the plot does not zoom; [a, b] zooms; null resets.

// The columns between two touch points ({ x }) on a plot ({ left, width }) showing cols columns side by side, at least two.
export function pinchColumns(a, b, cols, plot) {
  const at = (p) => Math.min(cols - 1, Math.max(0, Math.floor(((p.x - plot.left) / plot.width) * cols)));
  let lo = Math.min(at(a), at(b)), hi = Math.max(at(a), at(b));
  if (hi === lo) { if (hi < cols - 1) hi++; else lo--; }
  return [Math.max(0, lo), hi];
}

// A range of columns moved by a sideways drag of dx pixels (fingers left show the columns to the right), within 0 to n - 1.
export function panColumns(range, dx, colWidth, n) {
  const [a, b] = range;
  const by = Math.min(n - 1 - b, Math.max(-a, Math.round(-dx / colWidth))) || 0;
  return [a + by, b + by];
}

// Runs inside the page's script with pinchColumns and panColumns written beside it (CHART_PINCH_SCRIPT); binds on the document.
export function bindChartPinch(doc, zoomTo) {
  const win = doc.defaultView;
  if (win.__chartPinch) return;
  win.__chartPinch = true;
  let g = null, tap = null, down = null;
  const plotOf = (t) => t?.closest?.('.fe-chart-plot');
  const two = (e) => [...e.touches].slice(0, 2).map((t) => ({ x: t.clientX, y: t.clientY }));
  const gap = (p) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), mid = (p) => (p[0].x + p[1].x) / 2;
  doc.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) { const t = e.touches[0]; down = { x: t.clientX, y: t.clientY }; }
    if (e.touches.length !== 2) { if (e.touches.length > 2) g = null; return; }
    const plot = plotOf(e.target), s = plot && zoomTo(plot);
    if (!s) { g = null; return; }
    const p = two(e);
    g = { plot, s, p, d: gap(p), m: mid(p), mode: null, last: `${s[0]},${s[1]}` };
    tap = null;
  }, { passive: true });
  doc.addEventListener('touchmove', (e) => {
    if (!g || e.touches.length !== 2) return;
    if (e.cancelable) e.preventDefault(); // the page does not zoom under a chart's pinch; one finger still scrolls
    const p = two(e), dd = gap(p) - g.d, dm = mid(p) - g.m, [a, b, n, left, width] = g.s, cols = b - a + 1;
    if (!g.mode) {
      if (Math.abs(dd) > 24) g.mode = 'pinch';
      else if (Math.abs(dm) > 12 && (a > 0 || b < n - 1)) g.mode = 'pan';
      else return;
    }
    if (g.mode === 'pinch') {
      g.mode = 'done';
      if (dd < 0) { zoomTo(g.plot, null); return; }
      if (cols <= 2) return;
      const [i, j] = pinchColumns(g.p[0], g.p[1], cols, { left, width });
      zoomTo(g.plot, [a + i, a + j]);
    } else if (g.mode === 'pan') {
      const r = panColumns([a, b], dm, width / cols, n), key = `${r[0]},${r[1]}`;
      if (key !== g.last) { g.last = key; zoomTo(g.plot, r); }
    }
  }, { passive: false });
  doc.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) g = null;
    if (e.touches.length || e.changedTouches.length !== 1) { tap = null; return; }
    // A double-tap on a zoomed plot shows every column again.
    const plot = plotOf(e.target), s = plot && zoomTo(plot), t = e.changedTouches[0], now = Date.now();
    if (!s || !down || Math.abs(t.clientX - down.x) > 10 || Math.abs(t.clientY - down.y) > 10) { tap = null; return; }
    if (tap && tap.plot === plot && now - tap.at < 350 && Math.abs(t.clientX - tap.x) < 30 && Math.abs(t.clientY - tap.y) < 30) {
      tap = null;
      if (s[0] > 0 || s[1] < s[2] - 1) { if (e.cancelable) e.preventDefault(); zoomTo(plot, null); }
      return;
    }
    tap = { plot, at: now, x: t.clientX, y: t.clientY };
  });
  doc.addEventListener('touchcancel', () => { g = null; tap = null; });
  // Safari's own page pinch, over a chart that zooms.
  doc.addEventListener('gesturestart', (e) => { const plot = plotOf(e.target); if (plot && zoomTo(plot)) e.preventDefault(); });
}

// The page's script: the helpers written beside bindChartPinch in one closure, zooming through chart-zoom.js's redraw.
export const CHART_PINCH_SCRIPT = `(() => { const pinchColumns = ${pinchColumns}, panColumns = ${panColumns}; (${bindChartPinch})(document, (plot, range) => window.__chartZoomTo ? window.__chartZoomTo(plot, range) : null); })();`;
