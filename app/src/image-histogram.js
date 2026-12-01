// The histogram under Edit image's Adjust sliders (ours): the brightness spread of the pixels the editor has just
// painted, with the red, green and blue spreads faint behind it. Its luminance is Auto's (image-edit.js autoAdjust).
const W = 276, H = 72, CLIP = 0.01;

// 256 bins of luminance and of each channel, one pixel in every step; clear pixels are left out.
export function histogram(data, step = 1) {
  const lum = new Uint32Array(256), r = new Uint32Array(256), g = new Uint32Array(256), b = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < data.length; i += 4 * step) {
    if (!data[i + 3]) continue;
    const R = data[i], G = data[i + 1], B = data[i + 2];
    lum[Math.round(0.299 * R + 0.587 * G + 0.114 * B)]++; r[R]++; g[G]++; b[B]++; n++;
  }
  return { lum, r, g, b, n };
}

export const meanOf = (bins) => { let s = 0, n = 0; for (let i = 0; i < 256; i++) { s += i * bins[i]; n += bins[i]; } return n ? s / n : 0; };

// Draws into the panel's canvas, if it is there; about 60 000 pixels are read whatever the picture's size.
export function drawHistogram(c, data) {
  if (!c) return;
  const h = histogram(data, Math.max(1, Math.floor(data.length / 4 / 60000)));
  const g = c.getContext('2d');
  g.clearRect(0, 0, W, H);
  // Scaled to the tallest bar inside the ends, so a picture with much pure black or white still shows its middle.
  let top = 1;
  for (const bins of [h.lum, h.r, h.g, h.b]) for (let i = 1; i < 255; i++) top = Math.max(top, bins[i]);
  const bars = (bins, colour) => {
    g.fillStyle = colour;
    for (let i = 0; i < 256; i++) if (bins[i]) { const y = Math.min(H - 6, ((H - 6) * bins[i]) / top); g.fillRect((i * W) / 256, H - y, W / 256 + 0.3, y); }
  };
  bars(h.r, 'rgba(220,40,40,0.22)'); bars(h.g, 'rgba(40,170,60,0.22)'); bars(h.b, 'rgba(40,80,220,0.22)'); bars(h.lum, 'rgba(60,60,60,0.75)');
  const black = h.n > 0 && h.lum[0] / h.n > CLIP, white = h.n > 0 && h.lum[255] / h.n > CLIP;
  // The marks at either end: lit when more than 1 in 100 pixels sit at pure black or pure white.
  g.fillStyle = black ? '#1e88e5' : '#d6d6d6'; g.fillRect(0, 0, 6, 4);
  g.fillStyle = white ? '#e53935' : '#d6d6d6'; g.fillRect(W - 6, 0, 6, 4);
  c.dataset.mean = meanOf(h.lum).toFixed(1);
  c.dataset.black = String(black); c.dataset.white = String(white);
}

export const histogramHtml = (top) => `<canvas class="ie-histo" width="${W}" height="${H}" style="top:${top}px" role="img" aria-label="Histogram"></canvas>`;
