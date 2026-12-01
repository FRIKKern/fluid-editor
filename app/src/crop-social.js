// Edit image's Social sizes (ours): a crop shape and an exact saved size for each place a picture is posted.
// A pick is the crop's ratio by its name, so a drag keeps its shape; the save is that size when the crop is big enough.
export const SOCIAL_SIZES = [
  { name: 'Instagram post', w: 1080, h: 1350 },
  { name: 'Instagram story', w: 1080, h: 1920 },
  { name: 'Facebook cover', w: 820, h: 312 },
  { name: 'X header', w: 1500, h: 500 },
  { name: 'YouTube thumbnail', w: 1280, h: 720 },
  { name: 'LinkedIn banner', w: 1584, h: 396 },
];
export const socialOf = (name) => SOCIAL_SIZES.find((s) => s.name === name) || null;

// The biggest box of the size's shape inside a W x H picture, centred on focal ([x, y] in fractions) and kept inside it.
export function socialBox(size, W, H, focal = [0.5, 0.5]) {
  const r = size.w / size.h, fw = Math.min(1, (H * r) / W), fh = Math.min(1, W / r / H);
  const at = (c, s) => Math.max(0, Math.min(1 - s, c - s / 2));
  return [at(focal[0], fw), at(focal[1], fh), fw, fh];
}
// The block's focal point as it stands on the turned picture: rot clockwise, then the flips, as the editor draws it.
export function socialFocal(focal, rot = 0, flipX = false, flipY = false) {
  let [x, y] = Array.isArray(focal) ? focal : [0.5, 0.5];
  for (let r = ((rot % 360) + 360) % 360; r > 0; r -= 90) [x, y] = [1 - y, x];
  return [flipX ? 1 - x : x, flipY ? 1 - y : y];
}
// crop: the crop's w x h in picture pixels. Big enough saves at the size; else at the crop's own, never enlarged.
const bigEnough = (size, [w, h]) => w >= size.w - 0.5 && h >= size.h - 0.5;
export const socialOut = (size, crop) => (bigEnough(size, crop) ? [size.w, size.h] : crop.map((v) => Math.max(1, Math.round(v))));
export const socialNote = (size, crop) => {
  if (bigEnough(size, crop)) return '';
  const [w, h] = socialOut(size, crop);
  return `Smaller than ${size.w} x ${size.h}: will be saved at ${w} x ${h}`;
};
