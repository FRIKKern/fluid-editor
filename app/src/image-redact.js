// Markup's Blur box (ours): the picture inside a dragged box pixelated into squares of its pixels' average colour, so
// nothing under it can be read back. The square's side is the Width times two in the picture's own pixels.
export const BLUR_TOOL = ['blur', 'Blur box', '<rect x="4" y="6" width="16" height="12"/><path d="M4 12h16M12 6v12M8 6v12M16 6v12M4 9h16M4 15h16" stroke-width="1"/>'];

// px: RGBA bytes of a w by h picture; box: [x, y, width, height] in its pixels, may lie partly off it; cell: a square's side.
// Squares start at the box's corner; each takes the rounded average of the pixels of it that are on the picture.
export function pixelateInto(px, w, h, [bx, by, bw, bh], cell) {
  if (!(bw > 0 && bh > 0)) return px;
  const s = Math.max(1, cell), sum = [0, 0, 0, 0];
  for (let cy = by; cy < by + bh; cy += s) {
    const y0 = Math.max(0, Math.round(cy)), y1 = Math.min(h, Math.round(Math.min(cy + s, by + bh)));
    if (y1 <= y0) continue;
    for (let cx = bx; cx < bx + bw; cx += s) {
      const x0 = Math.max(0, Math.round(cx)), x1 = Math.min(w, Math.round(Math.min(cx + s, bx + bw)));
      if (x1 <= x0) continue;
      sum.fill(0);
      for (let y = y0; y < y1; y++) for (let x = x0, i = (y * w + x0) * 4; x < x1; x++, i += 4) { sum[0] += px[i]; sum[1] += px[i + 1]; sum[2] += px[i + 2]; sum[3] += px[i + 3]; }
      const n = (x1 - x0) * (y1 - y0), avg = sum.map((v) => Math.round(v / n));
      for (let y = y0; y < y1; y++) for (let x = x0, i = (y * w + x0) * 4; x < x1; x++, i += 4) { px[i] = avg[0]; px[i + 1] = avg[1]; px[i + 2] = avg[2]; px[i + 3] = avg[3]; }
    }
  }
  return px;
}

// A Blur box mark onto a 2D context whose transform is set to the picture's pixels: its frame (middle and the ends of
// its two half axes) mapped to the canvas, the canvas pixels under it pixelated, and only the box itself written back.
export function redactInto(g, m) {
  const t = g.getTransform(), W = g.canvas.width, H = g.canvas.height;
  const [[ox, oy], [ax, ay], [bx, by]] = m.p, ux = ax - ox, uy = ay - oy, vx = bx - ox, vy = by - oy;
  const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, r]) => t.transformPoint(new DOMPoint(ox + s * ux + r * vx, oy + s * uy + r * vy)));
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y), lx = Math.min(...xs), ly = Math.min(...ys), hx = Math.max(...xs), hy = Math.max(...ys);
  const x0 = Math.max(0, Math.floor(lx)), y0 = Math.max(0, Math.floor(ly)), x1 = Math.min(W, Math.ceil(hx)), y1 = Math.min(H, Math.ceil(hy));
  if (x1 - x0 < 1 || y1 - y0 < 1) return;
  const d = g.getImageData(x0, y0, x1 - x0, y1 - y0);
  pixelateInto(d.data, d.width, d.height, [lx - x0, ly - y0, hx - lx, hy - ly], 2 * m.w * Math.hypot(t.a, t.b));
  const c = document.createElement('canvas');
  c.width = d.width; c.height = d.height;
  c.getContext('2d').putImageData(d, 0, 0);
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.beginPath(); g.moveTo(q[0].x, q[0].y); for (const p of q.slice(1)) g.lineTo(p.x, p.y); g.closePath(); g.clip();
  g.drawImage(c, x0, y0);
  g.restore();
}
