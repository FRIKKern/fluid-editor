// The dial beside the Design tab's Rotate field: its mark points at the block's angle, and a drag around it turns the
// block, live while held, one undo step when let go, Escape or a cancel putting the angle back, as a field's scrub does.
// Shift snaps to 15° steps, a double-click puts it back to 0°, and the arrow keys turn it 1° (Shift 15°).

// The angle of the point (x, y) seen from the dial's centre: 0° at 12 o'clock, clockwise, -180° to 180°; whole degrees,
// or with snap the nearest 15°.
export function angleAt(cx, cy, x, y, snap = false) {
  const a = (Math.atan2(x - cx, cy - y) * 180) / Math.PI, step = snap ? 15 : 1;
  const v = Math.round(a / step) * step;
  return v === -180 ? 180 : v + 0; // -0 reads 0
}

export const dialHtml = (v) => `<span class="bp-dial" role="slider" tabindex="0" data-rotate-dial aria-label="Rotate dial" aria-valuemin="-10000" aria-valuemax="10000" aria-valuenow="${v}" aria-valuetext="${v}°"><i style="transform:rotate(${v}deg)" aria-hidden="true"></i></span>`;

const STEP_KEYS = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };

// root: the panel the dial is drawn in, again on each redraw. api.hold() starts a drag on the selected block and returns
// { show(v), cancel(), done() }, or null with nothing selected; api.set(v) stores a value as one undo step.
// wins: the windows a let-go or an Escape can come from (the page and the canvas frame).
export function bindRotateDial(root, api, wins) {
  root.addEventListener('pointerdown', (e) => {
    const dial = e.target.closest?.('[data-rotate-dial]');
    if (!dial || e.button) return;
    e.preventDefault();
    dial.focus();
    const held = api.hold();
    if (!held) return;
    const r = dial.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, x0 = e.clientX, y0 = e.clientY;
    let moved = false;
    const move = (m) => {
      if (!moved && Math.hypot(m.clientX - x0, m.clientY - y0) < 3) return; // a press alone, or the first of a double-click
      moved = true;
      held.show(angleAt(cx, cy, m.clientX, m.clientY, m.shiftKey));
    };
    const on = [...wins().map((w) => [w, 'pointermove', move]), ...wins().flatMap((w) => [[w, 'pointerup', up], [w, 'pointercancel', up], [w, 'keydown', up]])];
    function up(m) {
      if (m.type === 'keydown' && m.key !== 'Escape') return;
      for (const [o, t, f] of on) o.removeEventListener(t, f, true);
      if (!moved) return; // Escape before any turn is the panel's own
      if (m.type === 'keydown') { m.preventDefault(); m.stopImmediatePropagation(); } // Escape mid-turn is a cancel; the block stays selected
      if (m.type === 'pointerup') held.done(); else held.cancel();
    }
    try { dial.setPointerCapture(e.pointerId); } catch {} // a let-go over the canvas frame still ends the drag
    for (const [o, t, f] of on) o.addEventListener(t, f, true);
  });
  root.addEventListener('dblclick', (e) => {
    if (!e.target.closest?.('[data-rotate-dial]')) return;
    e.preventDefault();
    api.set(0);
  });
  root.addEventListener('keydown', (e) => {
    const dial = e.target.closest?.('[data-rotate-dial]'), d = STEP_KEYS[e.key];
    if (!dial || !d || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation(); // the arrows turn the block here, never move it
    api.set(Number(dial.getAttribute('aria-valuenow')) + d * (e.shiftKey ? 15 : 1));
  });
}
