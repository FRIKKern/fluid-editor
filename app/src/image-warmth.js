// Warmth and Tint in Edit image's Adjust tab (ours, not read on the oracle). Applied after Saturation and before the
// filter, so a Black and White filter still gives grey. Runs in the browser and in Node.
export const WARMTH_ROWS = [['Warmth', -100, 100], ['Tint', -100, 100]];

const STEP = 0.2 / 100; // a full slider moves a channel by 20 per cent of its room
// One channel moved by d (-0.2 to 0.2) of its room, the nearer of its distance to black and to white, so black stays
// black and white stays white while the middle tones move most.
const shift = (x, d) => x + d * Math.min(x, 255 - x);

// Warmth: red up and blue down (cool below 0). Tint: green the other way from red and blue (green below 0, magenta above).
export function warmPixel(r, g, b, warmth, tint) {
  const w = warmth * STEP, t = tint * STEP;
  return [shift(r, w + t / 2), shift(g, -t), shift(b, -w + t / 2)];
}
