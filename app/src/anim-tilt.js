// Follow's Tilt motion (ours, not read on the oracle): the block leans toward the pointer in 3D while the pointer is over
// the block or its section (the row's On), up to the row's Max Angle, 2 to 30 degrees, 10 to start. The follow player
// (animations.js) chases the two angles with the row's Smoothing and Bounce, as it does Repel and Attract. These run as
// text in an export too (animations.js MOTION_SCRIPT), so each stands alone.
export function tiltMax(a) { const v = parseFloat(a.max); return Number.isFinite(v) ? Math.min(30, Math.max(2, v)) : 10; }
// The two turns for a pointer at x, y over a box: rotateY by how far right of the middle (max at the right edge), rotateX by
// how far above it, so the block's face turns toward the pointer. Off the box: null.
export function tiltAt(rect, x, y, max) {
  const hx = rect.width / 2, hy = rect.height / 2;
  if (!(hx > 0 && hy > 0) || x < rect.left || x > rect.left + rect.width || y < rect.top || y > rect.top + rect.height) return null;
  const k = (v) => Math.max(-1, Math.min(1, v));
  return { rx: max * k((rect.top + hy - y) / hy) + 0, ry: max * k((x - rect.left - hx) / hx) + 0 };
}
// The box the row watches, on the page, by layout: the block's own turn does not move it.
export function tiltRect(el, a) {
  const box = a.on === 'Section' ? el.closest('section') || el : el;
  let top = 0, left = 0;
  for (let e = box; e; e = e.offsetParent) { top += e.offsetTop; left += e.offsetLeft; }
  return { left, top, width: box.offsetWidth, height: box.offsetHeight };
}
