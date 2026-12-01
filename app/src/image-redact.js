// Edit image's Markup tab, Blur box (ours): the picture under a dragged box is pixelated into squares of its pixels'
// average colour, so nothing under it can be read back. Pure; imports nothing, so image-markup.js can import it.
export const BLUR_TOOL = ['blur', 'Blur box', '<rect x="4" y="6" width="16" height="12" stroke-dasharray="3 2"/><path d="M8 9h3v3H8zM11 12h3v3h-3zM14 9h3v3h-3z"/>'];

// Pixelate px, w by h RGBA, inside box [x, y, width, height] into cell by cell squares from the box's corner, each the
// average of its pixels. Only the part of the box on the picture changes; a box with no area changes nothing.
export function pixelateInto(px, w, h, box, cell) {
  const [bx, by, bw, bh] = box, c = Math.max(1, Math.round(cell));
  const x0 = Math.floor(bx), y0 = Math.floor(by), x1 = Math.min(w, Math.ceil(bx + bw)), y1 = Math.min(h, Math.ceil(by + bh));
  if (!(bw > 0 && bh > 0)) return px;
  for (let cy = y0; cy < y1; cy += c) {
    for (let cx = x0; cx < x1; cx += c) {
      const sx = Math.max(0, cx), sy = Math.max(0, cy), ex = Math.min(x1, cx + c), ey = Math.min(y1, cy + c);
      if (sx >= ex || sy >= ey) continue;
      const sum = [0, 0, 0, 0];
      for (let y = sy; y < ey; y++) for (let x = sx; x < ex; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 4; k++) sum[k] += px[i + k]; }
      const n = (ex - sx) * (ey - sy), avg = sum.map((s) => Math.round(s / n));
      for (let y = sy; y < ey; y++) for (let x = sx; x < ex; x++) { const i = (y * w + x) * 4; for (let k = 0; k < 4; k++) px[i + k] = avg[k]; }
    }
  }
  return px;
}

// A Blur box mark on g, whose transform maps the picture's own pixels to the canvas: its frame's corners in canvas
// pixels, the box around them pixelated in squares of m.w * 2 picture pixels at the canvas's scale.
export function redactInto(g, m) {
  const t = g.getTransform(), [[ox, oy], [ax, ay], [bx, by]] = m.p, ux = ax - ox, uy = ay - oy, vx = bx - ox, vy = by - oy;
  const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, r]) => {
    const x = ox + s * ux + r * vx, y = oy + s * uy + r * vy;
    return [t.a * x + t.c * y + t.e, t.b * x + t.d * y + t.f];
  });
  const W = g.canvas.width, H = g.canvas.height, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const x1 = Math.min(W, Math.ceil(Math.max(...xs))), y1 = Math.min(H, Math.ceil(Math.max(...ys)));
  if (x1 <= x0 || y1 <= y0) return;
  const scale = Math.sqrt(Math.abs(t.a * t.d - t.b * t.c)), d = g.getImageData(x0, y0, x1 - x0, y1 - y0);
  pixelateInto(d.data, x1 - x0, y1 - y0, [0, 0, x1 - x0, y1 - y0], m.w * 2 * scale);
  g.putImageData(d, x0, y0);
}
