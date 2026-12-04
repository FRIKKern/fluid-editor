// Edit image's Format (ours), beside Save size: Automatic saves as it always has (a JPEG at 0.88, a PNG when a pixel is
// see-through); WebP and JPEG at a Quality of High, Medium or Low; PNG. JPEG lays see-through pixels on white and says
// so; a browser that cannot write WebP falls back to Automatic and says so. The choice is kept in this browser's storage.
const KEY = 'fe.imageFormat';
export const FORMATS = ['Automatic', 'WebP', 'JPEG', 'PNG'];
export const QUALITIES = [['High', 0.9], ['Medium', 0.8], ['Low', 0.65]];
const TYPE = { WebP: 'image/webp', JPEG: 'image/jpeg', PNG: 'image/png' };
const Q = Object.fromEntries(QUALITIES);
const ENDS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const AUTO = { format: 'Automatic', quality: 'High' };

// A choice read back whole: an unknown format is Automatic, an unknown quality High.
const sure = (c) => ({ format: FORMATS.includes(c?.format) ? c.format : 'Automatic', quality: Object.hasOwn(Q, c?.quality) ? c.quality : 'High' });
export const hasQuality = (format) => format === 'WebP' || format === 'JPEG';

// The type and quality to write: { type, quality? }, with fallback: true when WebP cannot be written here, and
// flattened: true when a JPEG lays see-through pixels on white.
export function formatFor(choice, hasAlpha, canWebp) {
  const { format, quality } = sure(choice);
  if (format === 'WebP' && !canWebp) return { ...formatFor(AUTO, hasAlpha, canWebp), fallback: true };
  if (format === 'Automatic') return hasAlpha ? { type: 'image/png' } : { type: 'image/jpeg', quality: 0.88 };
  if (format === 'PNG') return { type: 'image/png' };
  return { type: TYPE[format], quality: Q[quality], ...(format === 'JPEG' && hasAlpha ? { flattened: true } : {}) };
}
// The line under the choice for what formatFor gave, or '' when there is nothing to say.
export const formatNote = (f) => (f.fallback ? 'WebP is not available in this browser' : f.flattened ? 'See-through parts are laid on white' : '');

// A file name with the ending of type: its own ending, if any, replaced.
export function fileEnding(name, type) {
  const s = String(name ?? '').trim(), end = ENDS[type];
  return s && end ? `${s.replace(/\.[a-z0-9]{1,5}$/i, '')}.${end}` : s;
}

export const keptFormat = (store = globalThis.localStorage) => { try { return sure(JSON.parse(store.getItem(KEY))); } catch { return { ...AUTO }; } };
export const keepFormat = (c, store = globalThis.localStorage) => { try { store.setItem(KEY, JSON.stringify(sure(c))); } catch { /* kept nowhere */ } };

// Whether this browser's canvas writes WebP (one that cannot gives a PNG instead).
export const webpWorks = () => { try { const c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').startsWith('data:image/webp'); } catch { return false; } };

export const formatListHtml = (c) => `<label class="ie-out">Format <select data-ie-fmt aria-label="Format">${FORMATS.map((n) => `<option value="${n}"${n === c.format ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`
  + `<select class="ie-q" data-ie-q aria-label="Quality" title="Quality"${hasQuality(c.format) ? '' : ' hidden'}>${QUALITIES.map(([n]) => `<option value="${n}"${n === c.quality ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
