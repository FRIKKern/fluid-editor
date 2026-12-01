// Gutter drag (ours, not read on the oracle): with Show Grid on and no block held, pointing at the gutter between two
// columns (or two rows) of a section shows a resize cursor and a thin handle; a drag sets the section's Column gap (or
// Row gap) live, every gutter following, with the value beside the handle ('24 px'), as Edit Section's Custom gap rows
// would (0 to 50). Shift snaps to 4 px steps. The let go is one undo step; Escape or a cancelled pointer puts it back.
export const GAP_MAX = 50;
const HIT = 4; // px either side of a gutter's middle that still take it

// The gap a drag of d px along axis ('col' or 'row') sets, from the section's measure (editor.js measure()).
export function gapFrom(m, d, axis, snap = false) {
  const v = (axis === 'col' ? m.cg : m.rg) + d;
  return Math.min(GAP_MAX, Math.max(0, snap ? Math.round(v / 4) * 4 : Math.round(v)));
}

// The gutter under (x, y): between content columns n and n + 1 (the outer margin columns have none), else between
// rows n and n + 1. at: its middle; from, to: its span across the section.
export function gutterAt(m, x, y) {
  const { r } = m;
  if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
  const reach = (g) => Math.max(HIT, g / 2);
  for (let n = 1; n < m.cols.length - 2; n++) {
    const at = (m.colEnd[n] + m.colStart[n + 1]) / 2;
    if (Math.abs(x - at) <= reach(m.cg)) return { axis: 'col', n, at, from: r.top, to: r.bottom };
  }
  let y0 = r.top;
  for (let n = 0; n < m.rows.length - 1; n++) {
    y0 += m.rows[n];
    const at = y0 + m.rg / 2;
    if (Math.abs(y - at) <= reach(m.rg)) return { axis: 'row', n: n + 1, at, from: m.colStart[1], to: m.colEnd[m.cols.length - 2] };
    y0 += m.rg;
  }
  return null;
}
// Gutter n of axis in a measure, for the handle that follows a drag.
function gutterOf(m, axis, n) {
  if (axis === 'col') return n + 1 < m.cols.length - 1 ? { at: (m.colEnd[n] + m.colStart[n + 1]) / 2, from: m.r.top, to: m.r.bottom } : null;
  if (n >= m.rows.length) return null;
  const y = m.r.top + m.rows.slice(0, n).reduce((a, h) => a + h, 0) + (n - 1) * m.rg;
  return { at: y + m.rg / 2, from: m.colStart[1], to: m.colEnd[m.cols.length - 2] };
}

// ready(): Show Grid is on, nothing held, not in Preview; section(target): the section id whose grid the pointer is on,
// off its blocks, or null; measure(sid); begin(sid): { set(axis, v), end(keep) }, the editor's model steps.
export function bindGapDrag({ ready, section, measure, begin }) {
  let doc = null, handle = null, label = null, drag = null;
  const css = 'html.fe-gap-col, html.fe-gap-col * { cursor: col-resize !important; } html.fe-gap-row, html.fe-gap-row * { cursor: row-resize !important; }';
  const hide = () => {
    handle?.remove(); label?.remove(); handle = label = null;
    doc?.documentElement.classList.remove('fe-gap-col', 'fe-gap-row');
  };
  const draw = (axis, g, m, v) => {
    if (!handle) {
      handle = doc.createElement('div'); handle.className = 'fe-gap-handle';
      handle.style.cssText = 'position:fixed;z-index:2147483000;pointer-events:none;background:rgba(32,114,255,.18);border:1px solid #2072ff;box-sizing:border-box;border-radius:2px';
      doc.body.append(handle);
    }
    const w = Math.max(4, axis === 'col' ? m.cg : m.rg);
    Object.assign(handle.style, axis === 'col'
      ? { left: `${g.at - w / 2}px`, top: `${g.from}px`, width: `${w}px`, height: `${g.to - g.from}px` }
      : { left: `${g.from}px`, top: `${g.at - w / 2}px`, width: `${g.to - g.from}px`, height: `${w}px` });
    doc.documentElement.classList.toggle('fe-gap-col', axis === 'col');
    doc.documentElement.classList.toggle('fe-gap-row', axis === 'row');
    if (v == null) { label?.remove(); label = null; return; }
    if (!label) {
      label = doc.createElement('div'); label.className = 'fe-gap-label';
      label.style.cssText = 'position:fixed;z-index:2147483001;pointer-events:none;padding:2px 6px;border-radius:4px;background:#2072ff;color:#fff;font:600 11px/16px system-ui,sans-serif;white-space:nowrap';
      doc.body.append(label);
    }
    label.textContent = `${v} px`;
    Object.assign(label.style, axis === 'col' ? { left: `${g.at + w / 2 + 6}px`, top: `${drag.y - 8}px` } : { left: `${drag.x + 10}px`, top: `${g.at + w / 2 + 6}px` });
  };
  const hit = (e) => {
    if (!ready()) return null;
    const sid = section(e.target), m = sid && measure(sid), g = m && gutterAt(m, e.clientX, e.clientY);
    return g ? { sid, m, g } : null;
  };
  const hover = (e) => {
    if (drag) return;
    const h = e.buttons ? null : hit(e);
    if (h) draw(h.g.axis, h.g, h.m); else if (handle) hide();
  };
  const move = (e) => {
    e.stopImmediatePropagation();
    drag.x = e.clientX; drag.y = e.clientY;
    const d = drag.g.axis === 'col' ? e.clientX - drag.x0 : e.clientY - drag.y0, v = gapFrom(drag.m, d, drag.g.axis, e.shiftKey);
    if (v !== drag.v) { drag.v = v; drag.step.set(drag.g.axis, v); }
    const m = measure(drag.sid), g = m && gutterOf(m, drag.g.axis, drag.g.n);
    if (g) draw(drag.g.axis, g, m, v);
  };
  const stop = (e) => {
    if (e.type === 'keydown' && e.key !== 'Escape') return;
    if (e.type === 'keydown') { e.preventDefault(); e.stopImmediatePropagation(); }
    const { step } = drag; listen(false); drag = null; hide();
    if (e.type === 'pointerup') { // the click that follows the let go is the drag's, not a press on the canvas
      const eat = (c) => { c.stopImmediatePropagation(); c.preventDefault(); };
      doc.addEventListener('click', eat, { capture: true, once: true });
      doc.defaultView.setTimeout(() => doc.removeEventListener('click', eat, true), 0);
    }
    step.end(e.type === 'pointerup');
  };
  const on = () => [[doc.defaultView, 'pointermove', move], [doc.defaultView, 'pointerup', stop], [doc.defaultView, 'pointercancel', stop], [doc.defaultView, 'keydown', stop], [window, 'keydown', stop]];
  const listen = (add) => { for (const [o, t, f] of on()) o[add ? 'addEventListener' : 'removeEventListener'](t, f, true); };
  const down = (e) => {
    if (e.button !== 0 || drag) return;
    const h = hit(e);
    if (!h) return;
    e.preventDefault(); e.stopImmediatePropagation();
    drag = { sid: h.sid, m: h.m, g: h.g, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, v: gapFrom(h.m, 0, h.g.axis), step: begin(h.sid) };
    try { doc.documentElement.setPointerCapture(e.pointerId); } catch {} // the section is redrawn each move; a let go off the canvas still ends it
    listen(true);
    draw(h.g.axis, h.g, h.m, drag.v);
  };
  // The canvas document, again after each load.
  const watch = (d) => {
    doc = d; handle = label = null; drag = null;
    const st = d.createElement('style'); st.textContent = css; d.head.append(st);
    d.addEventListener('pointerdown', down, true);
    d.addEventListener('pointermove', hover);
    d.addEventListener('pointerleave', () => { if (!drag) hide(); });
  };
  return { watch, hide };
}
