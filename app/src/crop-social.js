// Crop's Social sizes (ours): a shape and a pixel size for a social post, picked under Fit to block. The crop frame takes
// the shape, as a ratio does, round the picture's focal area; the save is that size when the crop holds enough pixels,
// else the crop's own size, named on the line under the size. Runs in the browser and in Node.
export const SOCIAL_SIZES = [
  ['Instagram post', 1080, 1350], ['Instagram story', 1080, 1920], ['Facebook cover', 820, 312],
  ['X header', 1500, 500], ['YouTube thumbnail', 1280, 720], ['LinkedIn banner', 1584, 396],
];
// A row by its name, or the row itself; null for anything else (a ratio name, Custom).
export const socialOf = (size) => (Array.isArray(size) ? size : SOCIAL_SIZES.find(([n]) => n === size) || null);

// The biggest box of the size's shape inside a W by H picture, as fractions [x, y, w, h], its middle on focal
// ([x, y] fractions, the middle when none) and moved back inside where focal sits near an edge.
export function socialBox(size, W, H, focal = null) {
  const s = socialOf(size);
  if (!s) return [0, 0, 1, 1];
  const r = s[1] / s[2], fw = Math.min(1, (H * r) / W), fh = Math.min(1, W / r / H);
  const [cx, cy] = Array.isArray(focal) && focal.every(Number.isFinite) ? focal : [0.5, 0.5];
  const at = (c, n) => Math.max(0, Math.min(1 - n, c - n / 2));
  return [at(cx, fw), at(cy, fh), fw, fh];
}
// The saved size for a crop of crop[0] by crop[1] picture pixels: the size itself, or the crop when it is smaller.
export function socialOut(size, crop) {
  const [, w, h] = socialOf(size), cw = Math.round(crop[0]), ch = Math.round(crop[1]);
  return cw >= w && ch >= h ? [w, h] : [Math.max(1, cw), Math.max(1, ch)];
}
// The line under the size: empty when the crop is large enough.
export function socialNote(size, crop) {
  const s = socialOf(size);
  if (!s) return '';
  const [w, h] = socialOut(s, crop);
  return w === s[1] && h === s[2] ? '' : `Smaller than ${s[1]} x ${s[2]}: will be saved at ${w} x ${h}`;
}
