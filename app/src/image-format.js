// Edit image's Format (ours), beside Save size: Automatic saves as it always has (a sized picture as a JPEG at 0.88, a
// PNG when a pixel is see-through); WebP and JPEG at a Quality of High, Medium or Low; PNG. JPEG lays see-through
// pixels on white; WebP in a browser that cannot write it falls back to Automatic. Both say so under the choice. The
// choice is kept in this browser's storage for the next picture; a storage that throws, or holds an unknown name, reads Automatic.
const KEY = 'fe.imageSaveFormat';
export const FORMATS = ['Automatic', 'WebP', 'JPEG', 'PNG'];
export const QUALITIES = [['High', 0.9], ['Medium', 0.8], ['Low', 0.65]];
const Q = Object.fromEntries(QUALITIES);
const TYPES = { WebP: 'image/webp', JPEG: 'image/jpeg', PNG: 'image/png' };
const ENDS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' };
const AUTOMATIC = { format: 'Automatic', quality: 'High' };

// The type and quality a choice writes: { type, quality? }, with fallback: true when WebP cannot be written here and
// flattened: true when JPEG lays see-through pixels on white.
export function formatFor(choice, hasAlpha, canWebp) {
  const auto = hasAlpha ? { type: 'image/png' } : { type: 'image/jpeg', quality: 0.88 }, f = choice?.format;
  if (!TYPES[f]) return auto;
  if (f === 'WebP' && !canWebp) return { ...auto, fallback: true };
  if (f === 'PNG') return { type: 'image/png' };
  return { type: TYPES[f], quality: Q[choice.quality] ?? Q.High, ...(f === 'JPEG' && hasAlpha && { flattened: true }) };
}
// The file name with the ending its type has: fileEnding('photo.png', 'image/webp') is 'photo.webp'.
export function fileEnding(name, type) {
  const end = ENDS[type], dot = String(name).lastIndexOf('.');
  return end ? `${dot > 0 ? String(name).slice(0, dot) : name}.${end}` : name;
}
const known = (v) => FORMATS.includes(v?.format) && Object.hasOwn(Q, v?.quality);
export const keptFormat = (store = globalThis.localStorage) => { try { const v = JSON.parse(store.getItem(KEY)); return known(v) ? { format: v.format, quality: v.quality } : { ...AUTOMATIC }; } catch { return { ...AUTOMATIC }; } };
export const keepFormat = (v, store = globalThis.localStorage) => { if (known(v)) try { store.setItem(KEY, JSON.stringify({ format: v.format, quality: v.quality })); } catch { /* kept nowhere */ } };

let webp;
const canWebp = () => (webp ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 1; return c.toDataURL('image/webp').startsWith('data:image/webp'); })());
const seeThrough = (data) => { for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true; return false; };

// The picture in the chosen format: { src, type, note }. Automatic, and WebP fallen back, take automatic()'s data URL
// and type null, so nothing about the picture's name changes.
export function encodeAs(canvas, data, choice, automatic) {
  const f = formatFor(choice, seeThrough(data), canWebp());
  const note = f.fallback ? 'WebP is not available in this browser' : f.flattened ? 'See-through parts are laid on white' : '';
  if (!TYPES[choice?.format] || f.fallback) return { src: automatic(), type: null, note };
  let c = canvas;
  if (f.flattened) {
    c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0);
  }
  return { src: c.toDataURL(f.type, f.quality), type: f.type, note };
}

// Drawn inline, so the shell's style sheet does not grow: beside Save size, with its note under it.
const SEL = ' style="height:24px;font:inherit;margin-left:6px"';
const options = (list, on) => list.map((n) => `<option value="${n}"${n === on ? ' selected' : ''}>${n}</option>`).join('');
export const formatListHtml = (v) => '<div class="ie-fmt" style="position:absolute;left:650px;top:5px;display:flex;gap:12px;align-items:center;font-size:12px;white-space:nowrap">'
  + `<label>Format<select data-ie-format aria-label="Format"${SEL}>${options(FORMATS, v.format)}</select></label>`
  + `<label${v.format === 'WebP' || v.format === 'JPEG' ? '' : ' hidden'}>Quality<select data-ie-quality aria-label="Quality"${SEL}>${options(QUALITIES.map(([n]) => n), v.quality)}</select></label></div>`
  + '<output class="ie-fnote" aria-live="polite" style="position:absolute;left:650px;top:34px;font-size:11px;color:#707070;white-space:nowrap"></output>';
