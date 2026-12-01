// Edit image's Social sizes (ours, not read on the oracle): a pick under Crop's Fit to block frames the picture to a social
// network's shape, round its focal point, and saves it at that network's size when the crop holds enough pixels.
export const SOCIAL_SIZES = [
  ['Instagram post', 1080, 1350], ['Instagram story', 1080, 1920], ['Facebook cover', 820, 312],
  ['X header', 1500, 500], ['YouTube thumbnail', 1280, 720], ['LinkedIn banner', 1584, 396],
];
// size: a name in SOCIAL_SIZES or its row; undefined when it is neither.
export const socialOf = (size) => (Array.isArray(size) ? size : SOCIAL_SIZES.find(([n]) => n === size));

// The biggest box of the size's shape inside a W x H picture, as [x, y, w, h] in fractions, its middle as near the
// focal point [fx, fy] (fractions from the top left) as the picture's edges let it be.
export function socialBox(size, W, H, [fx, fy] = [0.5, 0.5]) {
  const s = socialOf(size);
  if (!s) return [0, 0, 1, 1];
  const r = s[1] / s[2], fw = Math.min(1, (H * r) / W), fh = Math.min(1, W / r / H);
  const at = (f, n) => Math.max(0, Math.min(1 - n, f - n / 2));
  return [at(fx, fw), at(fy, fh), fw, fh];
}
// The size the picture saves at: the size itself, or the crop's own pixels when it is smaller than that.
export function socialOut(size, [w, h]) {
  const s = socialOf(size);
  return w >= s[1] - 0.5 && h >= s[2] - 0.5 ? [s[1], s[2]] : [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
}
// The line under the saved size: empty when the crop is large enough.
export function socialNote(size, crop) {
  const s = socialOf(size), [w, h] = socialOut(size, crop);
  return w === s[1] && h === s[2] ? '' : `Smaller than ${s[1]} x ${s[2]}: will be saved at ${w} x ${h}`;
}
// The crop's frame still holds the size's shape: within 1 percent of its width over height.
export const socialHolds = (size, [w, h]) => { const s = socialOf(size); return !!s && Math.abs((w / h) / (s[1] / s[2]) - 1) < 0.01; };
