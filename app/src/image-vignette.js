// Edit image's Vignette and Grain (ours, not read on the oracle): two Adjust rows after Tint, both 0 by default.
// Imports nothing, so image-edit.js can read it at load.
export const VIGNETTE_ROWS = [['Vignette', -100, 100], ['Grain', 0, 100]];

// How far a pixel's channels move: 1 leaves it, below 1 toward black, above 1 toward white. The oval follows the
// picture's own shape (w by h, the crop as drawn): nothing moves inside 35 per cent of the way out, then it eases in
// to three quarters of the way to black or white at the corners at -100 or 100.
export function vignetteFactor(x, y, w, h, amount) {
  if (!amount) return 1;
  const dx = (x + 0.5 - w / 2) / (w / 2), dy = (y + 0.5 - h / 2) / (h / 2), d = Math.min(1, Math.hypot(dx, dy) / Math.SQRT2);
  const t = Math.max(0, (d - 0.35) / 0.65), k = t * t * (3 - 2 * t) * 0.75 * (Math.abs(amount) / 100);
  return amount < 0 ? 1 - k : 1 + k;
}
// One pixel moved by f: below 1 each channel is scaled toward 0, above 1 it moves by f - 1 of its room toward 255.
export const edgePixel = (r, g, b, f) => (f <= 1 ? [r * f, g * f, b * f] : [r + (255 - r) * (f - 1), g + (255 - g) * (f - 1), b + (255 - b) * (f - 1)]);
// Grain at pixel i: levels to add to all three channels, up to 25 either way at 100. A hash of i and seed, never
// Math.random, so the same picture redrawn gets the same grain and a dragged slider does not shimmer.
export function grainAt(i, seed, amount) {
  if (!amount) return 0;
  let h = Math.imul(i ^ Math.imul(seed, 0x9e3779b1), 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return ((h >>> 0) / 4294967295 - 0.5) * amount * 0.5;
}
// Both over RGBA pixels w by h, after the colour work: the vignette, then the grain. The seed is the picture's size.
export function vignetteGrain(px, w, h, vignette, grain) {
  const seed = w * 65537 + h;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const o = i * 4, f = vignetteFactor(x, y, w, h, vignette), n = grainAt(i, seed, grain);
    let r = px[o], g = px[o + 1], b = px[o + 2];
    if (f !== 1) [r, g, b] = edgePixel(r, g, b, f);
    px[o] = r + n; px[o + 1] = g + n; px[o + 2] = b + n;
  }
}
