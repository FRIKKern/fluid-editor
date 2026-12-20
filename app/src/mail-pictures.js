// The mail preview can draw only bytes already here. Never load an address in order to
// package a message. A caller may supply a Map from source (including cid:) to raster data.
import { INLINE_IMAGE_DATA } from './markdown.js';

// A readable copy of a picture the editor has already loaded. Canvas refuses to read
// cross-origin pixels without CORS. Leave those out, just like an unfinished upload.
export function loadedPictures(doc) {
  const pictures = new Map();
  for (const img of doc?.images || []) {
    const src = img.getAttribute('src');
    if (!src || /^data:/i.test(src) || !img.complete || !img.naturalWidth || pictures.has(src)) continue;
    try {
      const canvas = doc.createElement('canvas');
      const scale = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      pictures.set(src, canvas.toDataURL('image/png'));
    } catch { /* The fallback in the message keeps the alt text. */ }
  }
  return pictures;
}

// The editor uses raster data directly. Export writes the same pictures as inline
// MIME parts. An unavailable source never leaves a dangling Content-ID reference.
export function mailPictures(model, local = new Map(), attach = false) {
  const parts = new Map(), missing = new Set();
  const reserved = new Set();
  if (attach) {
    for (const ref of [...local.keys(), ...Object.keys(model.phoneCopies || {})]) {
      if (/^cid:/i.test(ref)) reserved.add(ref.slice(4));
    }
  }
  let id = 0;
  const source = (src) => {
    if (!src) return '';
    const data = /^data:/i.test(src) ? src : local.get(src) || model.phoneCopies?.[src]?.src;
    if (typeof data !== 'string' || !INLINE_IMAGE_DATA.test(data)) {
      missing.add(src);
      return '';
    }
    if (!attach) return data;
    const named = /^cid:([a-z0-9._+@-]+)$/i.exec(src)?.[1];
    const key = named ? 'cid:' + named : data;
    if (!parts.has(key)) {
      let cid = named;
      if (!cid) {
        do { cid = 'picture-' + ++id + '@fluid.local'; } while (reserved.has(cid));
      }
      const contentType = data.slice(5, data.indexOf(';')).toLowerCase();
      parts.set(key, { cid, contentType, contentDisposition: 'inline', encoding: 'base64', content: data.slice(data.indexOf(',') + 1) });
    }
    return 'cid:' + parts.get(key).cid;
  };
  return { source, parts, missing };
}
