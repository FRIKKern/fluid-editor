// Ours: alt text from the description a picture's maker saved inside the file, for a picture dropped or pasted
// (picture-drop.js): the XMP dc:description or dc:title, else the EXIF ImageDescription, else the IPTC Caption,
// cut to 125 letters at a word. Camera filler ('OLYMPUS DIGITAL CAMERA', 'SONY DSC', a bare file name) is not used.
import { cutWords, isCameraName } from './alt-context.js';

export const META_BYTES = 256 * 1024;
const META_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Bytes as text, UTF-8 when they are, else one letter per byte; no NULs.
const text = (b) => {
  let s;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { s = latin1(b); }
  return s.replace(/\0/g, '');
};
const latin1 = (b) => {
  let s = '';
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
  return s;
};
const unescapeXml = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (m, hex, dec, name) => {
  if (name) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[name.toLowerCase()];
  const n = hex ? parseInt(hex, 16) : Number(dec);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});

// The XMP packet's dc:<tag>: its x-default rdf:li, else its first.
function xmpField(xmp, tag) {
  const m = new RegExp(`<dc:${tag}(?:\\s[^>]*)?(?<!/)>([^]*?)</dc:${tag}>`).exec(xmp);
  if (!m) return '';
  const lis = [...m[1].matchAll(/<rdf:li\b([^>]*)>([^]*?)<\/rdf:li>/g)];
  const li = lis.find((l) => /xml:lang=["']x-default["']/.test(l[1])) || lis[0];
  return li ? unescapeXml(li[2]) : '';
}

// The ImageDescription (0x010E) of IFD0 in the TIFF data at t.
function tiffDescription(b, t) {
  if (t < 0 || t + 8 > b.length) return '';
  const le = b[t] === 0x49 && b[t + 1] === 0x49;
  if (!le && !(b[t] === 0x4d && b[t + 1] === 0x4d)) return '';
  const u16 = (o) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
  const u32 = (o) => (le ? b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24) : (b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
  const ifd = t + u32(t + 4);
  if (ifd + 2 > b.length) return '';
  for (let i = 0, n = u16(ifd); i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > b.length) break;
    if (u16(e) !== 0x010e || u16(e + 2) !== 2) continue;
    const len = u32(e + 4), at = len <= 4 ? e + 8 : t + u32(e + 8);
    return at < b.length ? text(b.subarray(at, Math.min(at + len, b.length))) : '';
  }
  return '';
}

// The IPTC Caption (2:120) in a Photoshop 8BIM 0x0404 resource at r.
function iptcCaption(b, r) {
  if (r < 0) return '';
  let p = r + 6;
  const name = 1 + (b[p] || 0);
  p += name + (name % 2);
  if (p + 4 > b.length) return '';
  const end = Math.min(b.length, p + 4 + ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0);
  for (p += 4; p + 5 <= end && b[p] === 0x1c;) {
    const len = (b[p + 3] << 8) | b[p + 4];
    if (len & 0x8000) break;
    if (b[p + 1] === 2 && b[p + 2] === 120) return text(b.subarray(p + 5, Math.min(p + 5 + len, end)));
    p += 5 + len;
  }
  return '';
}

const BRANDS = 'olympus|sony|nikon|canon|kodak|minolta|konica|pentax|samsung|fujifilm|fuji|panasonic|casio|ricoh|leica|sigma|hp|lg|huawei|xiaomi';
const FILLER = new RegExp(`^(?:(?:${BRANDS})\\s+)?(?:digital\\s+(?:still\\s+)?camera|dsc|digital\\s+image|camera)$`
  + '|^(?:exif_jpeg_picture|default|untitled|image|photo|picture|description|no description|none|n/a)$', 'i');
const FILE_NAME = /^[^\s/\\]+\.(?:jpe?g|png|webp|gif|heic|heif|tiff?|dng|raw|cr2|nef|arw)$/i;

// Words a camera or tool writes for every picture, a camera's file name, or the file's own name: not about the picture.
export function isCameraFiller(words, fileName = '') {
  const s = String(words || '').replace(/\s+/g, ' ').trim();
  if (!/\p{L}/u.test(s) || FILLER.test(s) || FILE_NAME.test(s) || isCameraName(s)) return true;
  const own = String(fileName || '').split(/[/\\]/).pop().toLowerCase();
  return !!own && (s.toLowerCase() === own || s.toLowerCase() === own.replace(/\.[a-z0-9]{1,5}$/, ''));
}

// The description saved in a JPEG, PNG or WebP's bytes (the file's first ones are enough), cut to 125 letters; '' when none.
export function pictureDescription(bytes, fileName = '') {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  const s = latin1(b);
  const x0 = s.indexOf('<x:xmpmeta'), x1 = x0 < 0 ? -1 : s.indexOf('</x:xmpmeta>', x0);
  const xmp = x1 < 0 ? '' : text(b.subarray(x0, x1));
  const exif = s.indexOf('Exif\0\0'), png = s.startsWith('\x89PNG') ? s.indexOf('eXIf') : -1, webp = s.startsWith('RIFF') ? s.indexOf('EXIF') : -1;
  const found = [
    () => xmpField(xmp, 'description'), () => xmpField(xmp, 'title'),
    () => tiffDescription(b, exif < 0 ? -1 : exif + 6) || tiffDescription(b, png < 0 ? -1 : png + 4) || tiffDescription(b, webp < 0 ? -1 : webp + 8),
    () => iptcCaption(b, s.indexOf('8BIM\x04\x04')),
  ];
  for (const get of found) {
    const words = cutWords(get());
    if (words && !isCameraFiller(words, fileName)) return words;
  }
  return '';
}

// readDescription(file): the description in a dropped or pasted JPEG, PNG or WebP, from its first 256 KB; '' when none.
export async function readDescription(file) {
  if (!file || !META_TYPES.includes(file.type)) return '';
  try { return pictureDescription(new Uint8Array(await file.slice(0, META_BYTES).arrayBuffer()), file.name); } catch { return ''; }
}
