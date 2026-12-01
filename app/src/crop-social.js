// Crop's Social sizes (ours): the shapes and pixel sizes the big networks show a picture at. A pick sets the crop frame
// to that shape round the picture's focal point and saves the picture at exactly that size when the crop holds enough
// pixels; a smaller crop saves at its own size, and the line under the size says so.
import { ratioBox } from './image-edit.js';

export const SOCIAL_SIZES = [
  { name: 'Instagram post', w: 1080, h: 1350 },
  { name: 'Instagram story', w: 1080, h: 1920 },
  { name: 'Facebook cover', w: 820, h: 312 },
  { name: 'X header', w: 1500, h: 500 },
  { name: 'YouTube thumbnail', w: 1280, h: 720 },
  { name: 'LinkedIn banner', w: 1584, h: 396 },
];
export const socialOf = (name) => SOCIAL_SIZES.find((s) => s.name === name) || null;

// The biggest box of the size's shape inside a W x H picture, its middle on focal ([x, y] fractions from the top
// left) as near as the picture's edges allow. A box is [x, y, w, h] in fractions, as ratioBox gives.
export function socialBox(size, W, H, focal = [0.5, 0.5]) {
  const [, , fw, fh] = ratioBox(null, W, H, size.w / size.h);
  const at = (f, s) => Math.max(0, Math.min(1 - s, (Number.isFinite(f) ? f : 0.5) - s / 2));
  return [at(focal[0], fw), at(focal[1], fh), fw, fh];
}
// The crop, w by h in picture pixels, holds the whole size (half a pixel of rounding allowed).
const holds = (size, crop) => crop[0] >= size.w - 0.5 && crop[1] >= size.h - 0.5;
// The size the picture saves at: the network's own, or the crop's when it is smaller.
export const socialOut = (size, crop) => (holds(size, crop) ? [size.w, size.h] : [Math.max(1, Math.round(crop[0])), Math.max(1, Math.round(crop[1]))]);
// The line under the size: empty when the crop is large enough.
export function socialNote(size, crop) {
  if (holds(size, crop)) return '';
  const [w, h] = socialOut(size, crop);
  return `Smaller than ${size.w} x ${size.h}: will be saved at ${w} x ${h}`;
}
// The list under the Social sizes button: one Tab stop, the arrows move along it (image-editor.js onKey).
export const socialListHtml = (on) => `<div class="ie-social" role="menu" aria-label="Social sizes">${SOCIAL_SIZES.map((s, i) => `<button type="button" role="menuitemradio" aria-checked="${s.name === on}" tabindex="${i ? -1 : 0}" data-ie-social="${s.name}"><span>${s.name}</span><small>${s.w} x ${s.h}</small></button>`).join('')}</div>`;
