// Export HTML and Export Site shrink pictures larger than the page needs (ours, not read on the oracle). Every picture
// the model keeps as a data: address (Image blocks, section backgrounds, a video's thumbnail and background fallback, a
// stack's children too) that is wider than MAX_WIDTH px or larger than MAX_BYTES is redrawn at most MAX_WIDTH wide, as
// JPEG at 85% quality, or PNG when it has see-through parts. The smaller file goes in the export; a redraw that comes
// back larger leaves the original. Web addresses, SVG and GIF (vector, moving) stay as they are. The editor's model and
// its Save keep the originals. `redraw(src)` resolves to { width, shrink(maxWidth) }: the editor passes canvasRedraw, a check
// fakes it. Each picture still wider than 1200 px also gets a phone copy in the returned model's phoneCopies (export-srcset.js).
import { phoneCopies } from './export-srcset.js';

export const MAX_WIDTH = 2400, MAX_BYTES = 600 * 1024;

const RASTER = /^data:image\/(png|jpe?g|webp|bmp);base64,/i;

// The bytes a base64 data: address holds.
export function dataBytes(src) {
  const b64 = String(src).slice(String(src).indexOf(',') + 1).replace(/\s+/g, '');
  return Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0);
}

// The browser's redraw: { width } of the picture, and shrink(max) to a data: address at most max (MAX_WIDTH) wide.
export async function canvasRedraw(src) {
  const img = new Image();
  img.src = src;
  await img.decode();
  return {
    width: img.naturalWidth,
    shrink: async (max = MAX_WIDTH) => {
      const w = Math.min(max, img.naturalWidth), h = Math.max(1, Math.round((img.naturalHeight * w) / img.naturalWidth));
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const px = ctx.getImageData(0, 0, w, h).data;
      let clear = false;
      for (let i = 3; i < px.length && !clear; i += 4) clear = px[i] < 255;
      return canvas.toDataURL(clear ? 'image/png' : 'image/jpeg', 0.85);
    },
  };
}

// A copy of the model with its large data: pictures made smaller, and what that saved: { count, before, after } in bytes.
// One picture used twice is redrawn once and counted once. The model is untouched.
export async function shrinkPictures(model, redraw) {
  const copy = JSON.parse(JSON.stringify(model));
  const done = new Map(), sum = { count: 0, before: 0, after: 0 };
  const shrunk = async (src) => {
    const bytes = dataBytes(src);
    try {
      const pic = await redraw(src);
      if (!(pic.width > MAX_WIDTH || bytes > MAX_BYTES)) return src;
      const out = await pic.shrink();
      if (typeof out !== 'string' || !out.startsWith('data:image/') || dataBytes(out) >= bytes) return src;
      sum.count++; sum.before += bytes; sum.after += dataBytes(out);
      return out;
    } catch { return src; }
  };
  const walk = async (node) => {
    if (node && typeof node === 'object') { for (const k of Object.keys(node)) node[k] = await walk(node[k]); return node; }
    if (typeof node !== 'string' || !RASTER.test(node)) return node;
    if (!done.has(node)) done.set(node, shrunk(node));
    return done.get(node);
  };
  for (const key of ['sections', 'footer']) if (copy[key]) await walk(copy[key]);
  copy.phoneCopies = await phoneCopies(copy, redraw);
  return { model: copy, ...sum, phones: Object.keys(copy.phoneCopies).length };
}

const size = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
// The words after 'Exported page.html' when pictures were made smaller: ', 4 pictures made smaller: 18.2 MB to 2.1 MB',
// then ', 6 phone copies' when large pictures got one.
export const shrinkNote = ({ count, before, after, phones = 0 }) => (count ? `, ${count} picture${count === 1 ? '' : 's'} made smaller: ${size(before)} to ${size(after)}` : '')
  + (phones ? `, ${phones} phone cop${phones === 1 ? 'y' : 'ies'}` : '');
