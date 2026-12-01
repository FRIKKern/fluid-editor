// Edit image's Save size (ours): Original saves as it always has; Large, Medium and Small make the picture's long side
// 2500, 1600 or 1000 px, never larger than its crop, as a JPEG at 0.88, or a PNG when a pixel is see-through. The choice
// is kept in this browser's storage for the next picture; a storage that throws, or holds an unknown name, reads Original.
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

// more is drawn between the list and the line under it (Format, image-format.js).
export const sizeListHtml = (pick, more = '') => `<label class="ie-out">Save size <select data-ie-out aria-label="Save size">${SAVE_SIZES.map(([n, l]) => `<option value="${n}"${n === pick ? ' selected' : ''}>${l ? `${n} (${l} px)` : n}</option>`).join('')}</select></label>`
  + `${more}<output class="ie-weight" aria-live="polite"></output>`;

// The picture as a data URL: Original as before; a size as a JPEG, or a PNG when any pixel is not fully opaque.
export function encode(canvas, data, pick) {
  if (!LONG[pick]) return canvas.toDataURL('image/webp', 0.85);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return canvas.toDataURL('image/png');
  return canvas.toDataURL('image/jpeg', 0.88);
}
// What a data URL weighs as a file: "about 340 KB".
export function weightText(url) {
  const b64 = url.slice(url.indexOf(',') + 1), bytes = Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
  return bytes >= 1e6 ? `about ${(bytes / 1e6).toFixed(1)} MB` : `about ${Math.max(1, Math.round(bytes / 1e3))} KB`;
}
