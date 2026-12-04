// Edit image's Warmth and Tint (ours, not read on the oracle): two Adjust rows after Shadows, both 0 by default.
// Imports nothing, so image-edit.js can read it at load.
export const WARMTH_ROWS = [['Warmth', -100, 100], ['Tint', -100, 100]];

// One channel moved by k (-0.2 to 0.2) of its room, the nearer of its distances to 0 and 255: black and white stay put.
const shift = (x, k) => x + k * Math.min(x, 255 - x);
// Warmth -100 cool to 100 warm: red up and blue down by up to 20 per cent of their room, the other way below 0.
// Tint -100 green to 100 magenta: green moves the other way from red and blue, which move half as far.
export function warmPixel(r, g, b, warmth, tint) {
  const w = warmth / 500, t = tint / 500;
  return [shift(r, w + t / 2), shift(g, -t), shift(b, t / 2 - w)];
}
