// Edit image's Save size (ours): Original saves as it always has; Large, Medium and Small make the picture's long side
// 2500, 1600 or 1000 px, never larger than its crop, as a JPEG at 0.88, or a PNG when a pixel is see-through. The choice
// is kept in this browser's storage for the next picture; a storage that throws, or holds an unknown name, reads Original.
import { formatFor } from './image-format.js';

const KEY = 'fe.imageSaveSize';
export const SAVE_SIZES = [['Original', 0], ['Large', 2500], ['Medium', 1600], ['Small', 1000]];
const LONG = Object.fromEntries(SAVE_SIZES);

// w by h made to fit long px on its long side, never larger than it is.
export function fitSize(w, h, long) {
  const k = Math.min(1, long / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}
export const savedPick = (store = globalThis.localStorage) => { try { const v = store.getItem(KEY); return Object.hasOwn(LONG, v) ? v : 'Original'; } catch { return 'Original'; } };
export const keepPick = (v, store = globalThis.localStorage) => { if (Object.hasOwn(LONG, v)) try { store.setItem(KEY, v); } catch { /* kept nowhere */ } };
// The size to write: crop is the crop's own w by h in picture pixels, original the size Original saves at.
export const outSize = (pick, crop, original) => (LONG[pick] ? fitSize(crop[0], crop[1], LONG[pick]) : original.slice(0, 2));

// more: the Format choice (image-format.js) drawn beside Save size; after them, on their line, the file's weight and a note.
export const sizeListHtml = (pick, more = '') => `<div class="ie-outs"><label class="ie-out">Save size <select data-ie-out aria-label="Save size">${SAVE_SIZES.map(([n, l]) => `<option value="${n}"${n === pick ? ' selected' : ''}>${l ? `${n} (${l} px)` : n}</option>`).join('')}</select></label>${more}`
  + '<div class="ie-weigh"><output class="ie-weight" aria-live="polite"></output><output class="ie-fmt-note" aria-live="polite"></output></div></div>';

// The picture as a data URL, and what formatFor chose (Format, image-format.js). Automatic, or a WebP this browser cannot
// write, saves as before: Original as a WebP at 0.85; a size as a JPEG, or a PNG when any pixel is not fully opaque.
export function encode(canvas, data, pick, choice = { format: 'Automatic' }, canWebp = true) {
  let alpha = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) { alpha = true; break; }
  const f = formatFor(choice, alpha, canWebp), auto = f.fallback || choice.format === 'Automatic' || !choice.format;
  if (auto && !LONG[pick]) return { url: canvas.toDataURL('image/webp', 0.85), f };
  if (!f.flattened) return { url: canvas.toDataURL(f.type, f.quality), f };
  const c = document.createElement('canvas'), g = c.getContext('2d'); // JPEG has no see-through: lay the picture on white
  c.width = canvas.width; c.height = canvas.height;
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0);
  return { url: c.toDataURL(f.type, f.quality), f };
}
// What a data URL weighs as a file: "about 340 KB". scale: the file's pixels over the url's, for a small trial encode.
export function weightText(url, scale = 1) {
  const b64 = url.slice(url.indexOf(',') + 1), bytes = (Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0)) * scale;
  return bytes >= 1e6 ? `about ${(bytes / 1e6).toFixed(1)} MB` : `about ${Math.max(1, Math.round(bytes / 1e3))} KB`;
}
