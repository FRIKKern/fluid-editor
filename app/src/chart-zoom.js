// A published Line or Bar Chart zoomed into some of its columns (ours, inferred: not read on the oracle). With six or more
// columns, a press and drag across the plot draws a shaded band; letting go draws the chart again with only the columns
// under the band, from the left edge of the plot to its right. A drag that covers one column is a press, as before; one
// finger scrolls the page, as before, and two fingers pinch and pan through __chartZoomTo (chart-pinch.js). Shift+ArrowLeft
// and Shift+ArrowRight on the focused plot drop a column from the right or the left end, down to two. A Reset zoom button shows over the plot while zoomed; it, a double-click on the plot or Escape on
// it shows every column again. The value axis keeps its drawn scale, so heights stay comparable.
// The redraw moves each mark, column label and band line along x (render.js chartHtml's own places, read off the drawn
// column labels); the marks of columns left out are hidden (display none), so the hover label (chart-hover.js) and the keys
// (chart-keys.js) skip them, and the lines are clipped to the plot. Show data's rows (or columns, flipped) follow.
// Pie Charts are left alone. Only the published page (page.html, exportPage) runs this; it binds on the document.
import { CHART_PINCH_SCRIPT } from './chart-pinch.js';

export function bindChartZoom(doc) {
  const win = doc.defaultView;
  if (win.__chartZoom) return;
  win.__chartZoom = true;
  const NS = 'http://www.w3.org/2000/svg';
  const r3 = (v) => +v.toFixed(3), state = new WeakMap();
  let clips = 0, drag = null;
  // Each x in an absolute path (M, L, C, S, Q, T, H; V and Z have none) through f.
  const mapPath = (d, f) => d.replace(/([MLCSQTHV])([^MLCSQTHVZz]*)/g, (_, c, args) => {
    const ns = args.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    return c + ns.map((v, i) => (c === 'H' || (c !== 'V' && i % 2 === 0) ? r3(f(v)) : v)).join(' ');
  });
  const leftOf = (style) => { const m = /left:\s*calc\(([-\d.]+) \*/.exec(style || ''); return m ? +m[1] : null; };
  // The plot's columns, read once: their centres from the column labels, the plot's ends, and every part that moves.
  const read = (plot) => {
    if (state.has(plot)) return state.get(plot);
    const svg = plot.querySelector(':scope > svg');
    if (!svg || svg.classList.contains('fe-chart-pie')) return null;
    const labels = [...svg.querySelectorAll('text.fe-chart-category')], cs = labels.map((t) => +t.getAttribute('x'));
    if (cs.length < 6) return null;
    const line = svg.hasAttribute('data-span'), band = cs[1] - cs[0];
    const near = (x) => cs.reduce((b, c, n) => (Math.abs(c - x) < Math.abs(cs[b] - x) ? n : b), 0);
    const parts = [];
    for (const el of [...svg.querySelectorAll('[data-series]'), ...labels]) {
      const tag = el.tagName.toLowerCase();
      if (tag === 'rect') { const x = +el.getAttribute('x'), w = +el.getAttribute('width'); parts.push({ el, tag, x, w, col: near(x + w / 2) }); }
      else if (tag === 'circle') parts.push({ el, tag, x: +el.getAttribute('cx'), col: near(+el.getAttribute('cx')) });
      else if (tag === 'text') parts.push({ el, tag, x: +el.getAttribute('x'), col: near(+el.getAttribute('x')) });
      else if (tag === 'path') {
        const d = el.getAttribute('d') || '';
        parts.push({ el, tag, d, col: el.classList.contains('fe-chart-zero') ? near(+(/M\s*([-\d.]+)/.exec(d)?.[1] ?? 0)) : null });
      }
    }
    // A Line Chart's upright lines at each column after the first; its axis at the first stays.
    for (const el of svg.querySelectorAll('path.fe-chart-rule')) {
      const d = el.getAttribute('d') || '', m = /^M([-\d.]+) [-\d.]+V/.exec(d);
      if (m && +m[1] > cs[0] + 0.01) parts.push({ el, tag: 'path', d, col: null });
    }
    // A Bar Chart's upright lines are 1px boxes over the picture; the leftmost is its axis and stays.
    const boxes = [...plot.querySelectorAll(':scope > i.fe-chart-rule')].map((el) => ({ el, style: el.getAttribute('style') || '' }))
      .filter((b) => /width:\s*1px/.test(b.style) && leftOf(b.style) !== null);
    const axis = Math.min(...boxes.map((b) => leftOf(b.style)));
    for (const b of boxes) if (leftOf(b.style) > axis) parts.push({ ...b, tag: 'box', v: leftOf(b.style) });
    const z = { plot, svg, labels, cs, line, band, L: line ? cs[0] : cs[0] - band / 2, R: line ? cs.at(-1) : cs.at(-1) + band / 2, parts, a: 0, b: cs.length - 1, f: (x) => x, zoomed: false };
    state.set(plot, z);
    return z;
  };
  // Show data's table: a row per column, or flipped a table column per chart column.
  const follow = (z, shown) => {
    const table = z.plot.closest('.fe-chart')?.parentElement?.querySelector('.fe-chart-table');
    if (!table) return;
    const names = z.labels.map((t) => t.dataset.fullLabel ?? t.textContent), rows = [...(table.tBodies[0]?.rows ?? [])];
    const head = [...(table.tHead?.rows[0]?.cells ?? [])].slice(1).map((c) => c.textContent);
    if (rows.length === names.length && rows.every((r, n) => r.cells[0]?.textContent === names[n])) rows.forEach((r, n) => { r.hidden = !shown(n); });
    else if (head.length === names.length && head.every((t, n) => t === names[n])) for (const r of table.rows) [...r.cells].slice(1).forEach((c, n) => { c.hidden = !shown(n); });
  };
  const button = (z, on) => {
    const box = z.plot.parentElement;
    let btn = box.querySelector(':scope > .fe-chart-reset');
    if (!on) {
      if (btn?.contains(doc.activeElement)) z.plot.focus();
      btn?.remove();
      return;
    }
    if (btn) return;
    btn = doc.createElement('button');
    btn.type = 'button';
    btn.className = 'fe-chart-reset';
    btn.textContent = 'Reset zoom';
    if (win.getComputedStyle(box).position === 'static') box.style.position = 'relative';
    btn.style.cssText = `position:absolute;top:${z.plot.offsetTop}px;right:0;z-index:1;padding:2px 8px;border:1px solid currentColor;border-radius:2px;background:none;color:inherit;font:inherit;font-size:12px;line-height:1.4;cursor:pointer`;
    z.plot.after(btn);
  };
  const reset = (z) => {
    for (const p of z.parts) {
      const { el } = p;
      if (p.tag === 'box') { el.setAttribute('style', p.style); continue; }
      if (p.tag === 'rect') { el.setAttribute('x', p.x); el.setAttribute('width', p.w); }
      else if (p.tag === 'circle') el.setAttribute('cx', p.x);
      else if (p.tag === 'text') el.setAttribute('x', p.x);
      else el.setAttribute('d', p.d);
      el.removeAttribute('display');
      el.style.clipPath = '';
    }
    Object.assign(z, { a: 0, b: z.cs.length - 1, f: (x) => x, zoomed: false });
    follow(z, () => true);
    button(z, false);
    z.plot.dispatchEvent(new win.CustomEvent('fe-chart-zoom', { bubbles: true })); // chart-tools.js fits its trend lines again
  };
  // Columns a to b (in the drawn order) across the whole plot.
  const zoom = (z, a, b) => {
    if (a <= 0 && b >= z.cs.length - 1) { reset(z); return; }
    const { L, R, cs, band, line } = z, xa = line ? cs[a] : cs[a] - band / 2, xb = line ? cs[b] : cs[b] + band / 2, k = (R - L) / (xb - xa);
    const f = (x) => L + k * (x - xa), shown = (n) => n >= a && n <= b;
    if (!z.clip) {
      const cp = doc.createElementNS(NS, 'clipPath'), rect = doc.createElementNS(NS, 'rect');
      cp.id = z.clip = `fe-chart-zoom-${++clips}`;
      for (const [n, v] of [['x', L - 1], ['y', -1000], ['width', R - L + 2], ['height', 3000]]) rect.setAttribute(n, v);
      cp.append(rect);
      z.svg.prepend(cp);
    }
    for (const p of z.parts) {
      const { el } = p;
      if (p.tag === 'box') {
        const c = f(p.v + 0.5);
        el.style.left = `calc(${Math.round(c - 0.5)} * 100cqw / 459)`;
        el.style.display = c < L - 0.5 - k || c > R + 1 + k ? 'none' : ''; // the rounded line at either end stays
        continue;
      }
      if (p.tag === 'rect') { el.setAttribute('x', r3(f(p.x))); el.setAttribute('width', r3(p.w * k)); }
      else if (p.tag === 'circle') el.setAttribute('cx', r3(f(p.x)));
      else if (p.tag === 'text') el.setAttribute('x', r3(f(p.x)));
      else el.setAttribute('d', mapPath(p.d, f));
      if (p.col === null) el.style.clipPath = `url(#${z.clip})`;
      else if (shown(p.col)) el.removeAttribute('display');
      else el.setAttribute('display', 'none');
    }
    Object.assign(z, { a, b, f, zoomed: true });
    follow(z, shown);
    button(z, true);
    z.plot.dispatchEvent(new win.CustomEvent('fe-chart-zoom', { bubbles: true }));
  };
  // The shown column nearest a point on the screen.
  const colAt = (z, clientX) => {
    const m = z.svg.getScreenCTM();
    if (!m) return null;
    const pt = z.svg.createSVGPoint();
    pt.x = clientX;
    pt.y = 0;
    const x = pt.matrixTransform(m.inverse()).x;
    let best = z.a;
    for (let n = z.a; n <= z.b; n++) if (Math.abs(z.f(z.cs[n]) - x) < Math.abs(z.f(z.cs[best]) - x)) best = n;
    return best;
  };
  const stop = () => { drag?.band?.remove(); drag = null; };
  doc.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    const plot = e.target.closest?.('.fe-chart-plot'), z = plot && read(plot);
    if (z) drag = { z, x0: e.clientX, band: null };
  });
  doc.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerType === 'touch') return;
    if (!(e.buttons & 1)) { stop(); return; }
    const p = drag.z.plot.getBoundingClientRect(), x = Math.min(Math.max(e.clientX, p.left), p.right);
    if (!drag.band && Math.abs(x - drag.x0) < 4) return;
    if (!drag.band) {
      drag.band = doc.createElement('span');
      drag.band.className = 'fe-chart-band';
      drag.band.setAttribute('aria-hidden', 'true');
      drag.band.style.cssText = 'position:absolute;top:0;bottom:0;background:currentColor;opacity:.1;pointer-events:none';
      drag.z.plot.append(drag.band);
    }
    drag.band.style.left = `${Math.min(x, drag.x0) - p.left}px`;
    drag.band.style.width = `${Math.abs(x - drag.x0)}px`;
  });
  doc.addEventListener('pointerup', (e) => {
    if (!drag || e.pointerType === 'touch') return;
    const { z, x0, band } = drag;
    stop();
    if (!band) return;
    const i = colAt(z, x0), j = colAt(z, e.clientX);
    if (i !== null && j !== null && i !== j) zoom(z, Math.min(i, j), Math.max(i, j));
  });
  doc.addEventListener('pointercancel', stop);
  doc.addEventListener('selectstart', (e) => { if (drag?.band) e.preventDefault(); });
  doc.addEventListener('dblclick', (e) => {
    const plot = e.target.closest?.('.fe-chart-plot'), z = plot && state.get(plot);
    if (z?.zoomed) reset(z);
  });
  doc.addEventListener('click', (e) => {
    const btn = e.target.closest?.('.fe-chart-reset'), plot = btn?.parentElement?.querySelector(':scope > .fe-chart-plot'), z = plot && state.get(plot);
    if (!z) return;
    plot.focus();
    reset(z);
  });
  // chart-pinch.js's way in: no range reads [a, b, n, left, width] (the screen span of the shown columns), null resets.
  win.__chartZoomTo = (plot, range) => {
    const z = read(plot);
    if (!z) return null;
    if (range === null) { if (z.zoomed) reset(z); }
    else if (range) { const a = Math.max(0, range[0]), b = Math.min(z.cs.length - 1, range[1]); if (b > a) zoom(z, a, b); }
    const m = z.svg.getScreenCTM(), sx = (x) => (m ? m.a * x + m.e : x), left = sx(z.L);
    return [z.a, z.b, z.cs.length, left, sx(z.R) - left];
  };
  // Sort bars (chart-tools.js) moves the columns: a zoom is undone first, and the plot is read again from the new places.
  doc.addEventListener('fe-chart-reorder', (e) => {
    const z = state.get(e.target);
    if (!z) return;
    if (z.zoomed) reset(z);
    state.delete(e.target);
  });
  doc.addEventListener('keydown', (e) => {
    const plot = e.target.closest?.('.fe-chart-plot');
    if (!plot || e.target !== plot || e.altKey || e.ctrlKey || e.metaKey) return;
    const z = read(plot);
    if (!z) return;
    if (e.key === 'Escape' && z.zoomed) { e.preventDefault(); reset(z); return; }
    if (!e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const a = z.a + (e.key === 'ArrowRight' ? 1 : 0), b = z.b - (e.key === 'ArrowLeft' ? 1 : 0);
    if (b > a) zoom(z, a, b);
  });
}
// bindChartZoom's keys in words, for the page's ? sheet (page-keys.js, through chart-keys.js).
export const CHART_ZOOM_KEY_ROWS = [['Shift+Left and Shift+Right', 'Show one column fewer, from the right or the left'], ['Escape', 'Show every column again']];
export const CHART_ZOOM_SCRIPT = `(${bindChartZoom})(document);\n${CHART_PINCH_SCRIPT}`;
