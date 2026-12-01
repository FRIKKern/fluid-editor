// Tilt, a Follow row's third Motion beside Repel and Attract (ours, not read on the oracle): while the pointer is over the
// block or its section (the row's On) the block turns toward it in 3D, by up to its Max angle, with a little perspective.
// The row's Smoothing and Bounce spring it there and back, as they do Repel and Attract (animations.js chaser).
export const TILT = { min: 2, max: 30, start: 10 };
// The row's Max angle in degrees, held to 2..30; 10 when it has none.
export function tiltMax(a) { const m = parseFloat(a.max); return Number.isFinite(m) ? Math.min(30, Math.max(2, m)) : 10; }
// The two turns, in degrees, for a pointer at (x, y) over rect: rx about the X axis, ry about the Y axis. The face turns
// toward the pointer: at the right edge ry is max, at the bottom edge rx is -max. Off the rect there is none (null).
export function tiltAt(rect, x, y, max) {
  const hw = rect.width / 2, hh = rect.height / 2;
  const nx = hw ? (x - rect.left - hw) / hw : 0, ny = hh ? (y - rect.top - hh) / hh : 0;
  if (Math.abs(nx) > 1 || Math.abs(ny) > 1) return null;
  return { rx: 0 - max * ny, ry: 0 + max * nx };
}
