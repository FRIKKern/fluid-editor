// Edit image's Social sizes (ours): a crop frame of a social network's picture shape, and the size Save writes it at.
// Runs in the browser and in Node. A size is [name, width, height] in pixels; its shape is width over height.
export const SOCIAL_SIZES = [
  ['Instagram post', 1080, 1350], ['Instagram story', 1080, 1920], ['Facebook cover', 820, 312],
  ['X header', 1500, 500], ['YouTube thumbnail', 1280, 720], ['LinkedIn banner', 1584, 396],
];
const sizeOf = (size) => (typeof size === 'string' ? SOCIAL_SIZES.find(([n]) => n === size) : size);

// The biggest box of the size's shape inside a W by H picture, centred on focal ([x, y] in fractions) as near as
// the picture's edges let it. A box is [x, y, w, h] in fractions, as ratioBox gives.
export function socialBox(size, W, H, focal = [0.5, 0.5]) {
  const [, sw, sh] = sizeOf(size), r = sw / sh, fw = Math.min(1, (H * r) / W), fh = Math.min(1, W / r / H);
  const at = (f, n) => Math.max(0, Math.min(1 - n, (Number.isFinite(f) ? f : 0.5) - n / 2));
  return [at(focal[0], fw), at(focal[1], fh), fw, fh];
}
// The focal point of the picture as it came in, on the picture turned by rot and then flipped (the editor's order).
export function turnedFocal([x, y] = [0.5, 0.5], rot = 0, flipX = false, flipY = false) {
  let p = [[x, y], [1 - y, x], [1 - x, 1 - y], [y, 1 - x]][((rot / 90) % 4 + 4) % 4];
  if (flipX) p = [1 - p[0], p[1]];
  if (flipY) p = [p[0], 1 - p[1]];
  return p;
}
// The size Save writes: the social size, or the crop's own pixels when the crop is smaller than it.
export function socialOut(size, crop) {
  const [, sw, sh] = sizeOf(size), w = Math.max(1, Math.round(crop[0])), h = Math.max(1, Math.round(crop[1]));
  return w >= sw && h >= sh ? [sw, sh] : [w, h];
}
// The line under the crop's size: empty when the crop is large enough for the social size.
export function socialNote(size, crop) {
  const [, sw, sh] = sizeOf(size), [w, h] = socialOut(size, crop);
  return w === sw && h === sh ? '' : `Smaller than ${sw} x ${sh}: will be saved at ${w} x ${h}`;
}
