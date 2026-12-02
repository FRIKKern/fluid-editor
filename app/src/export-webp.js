// Export HTML and Export Site also try each picture they redraw as WebP (ours, not read on the oracle): a photo at
// quality 0.82, a picture with see-through parts lossless, and the smaller of the WebP and the JPEG or PNG goes in the
// file. A browser that cannot write WebP (an old Safari) hands back PNG for 'image/webp', so it keeps the JPEG or PNG.
// No imports, no DOM at load: export-shrink.js calls these from its canvas redraw.

export const WEBP_QUALITY = 0.82;

// The bytes a base64 data: address holds.
const bytesOf = (src) => { const b64 = String(src).slice(String(src).indexOf(',') + 1).replace(/\s+/g, ''); return Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0); };

// True when this canvas writes WebP (toDataURL gives back a webp address, not the PNG it falls back to).
export function canWebp(canvas) {
  try { return String(canvas.toDataURL('image/webp')).startsWith('data:image/webp'); } catch { return false; }
}

// The smaller of two data: addresses; one that is not a data: picture loses, and on a tie the second (the JPEG or PNG) stays.
export function smaller(a, b) {
  const ok = (s) => typeof s === 'string' && s.startsWith('data:image/');
  if (!ok(a)) return b;
  if (!ok(b)) return a;
  return bytesOf(a) < bytesOf(b) ? a : b;
}

let able; // whether this browser writes WebP, asked once on a 1x1 canvas
// The canvas as a WebP data: address (lossless when it has see-through parts), or null when the browser cannot write WebP.
export function webpOf(canvas, clear) {
  if (able === undefined) {
    const tiny = typeof document !== 'undefined' ? document.createElement('canvas') : canvas;
    tiny.width = tiny.width || 1; tiny.height = tiny.height || 1;
    able = canWebp(tiny);
  }
  if (!able) return null;
  try {
    const out = canvas.toDataURL('image/webp', clear ? 1 : WEBP_QUALITY);
    return String(out).startsWith('data:image/webp') ? out : null;
  } catch { return null; }
}

const size = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`);
// The words after the shrink note when pictures went out as WebP: ', 9 pictures as WebP: 8.4 MB to 3.1 MB'.
export const webpNote = ({ webp = 0, before = 0, after = 0 } = {}) => (webp ? `, ${webp} picture${webp === 1 ? '' : 's'} as WebP: ${size(before)} to ${size(after)}` : '');
