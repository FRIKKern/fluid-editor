// Warmth and Tint in Edit image's Adjust tab (ours, not read on the oracle). Runs in the browser and in Node.
// The two rows come after the oracle's seven; image-edit.js applies them after Saturation and before the filter.
export const WARMTH_ROWS = [['Warmth', -100, 100], ['Tint', -100, 100]];
export const WARMTH_ICON = {
  Warmth: '<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  Tint: '<path d="M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z"/><path d="M12 9v11"/>',
};

// How far a channel may move: 20 per cent of its room, weighted by how far it is from both ends,
// so black stays black and white stays white.
const room = (x) => (x * (255 - x)) / 255;
// Warmth moves red up and blue down (the other way below 0); Tint moves green down toward magenta, red and
// blue up by half as much (the other way below 0, toward green).
export function warmPixel(r, g, b, warmth = 0, tint = 0) {
  const w = (warmth || 0) * 0.002, t = (tint || 0) * 0.002;
  return [r + (w + t / 2) * room(r), g - t * room(g), b + (t / 2 - w) * room(b)];
}
