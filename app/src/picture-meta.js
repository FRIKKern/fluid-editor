// Ours: the description a picture's maker saved inside a JPEG, PNG or WebP file, for a dropped or pasted picture's alt
// text (picture-drop.js): the XMP dc:description or dc:title, else the EXIF ImageDescription, else the IPTC Caption,
// trimmed and cut to 125 letters at a word. Camera filler ('OLYMPUS DIGITAL CAMERA', a bare file name) is not words.
import { cutWords, isCameraName } from './alt-context.js';

export const META_BYTES = 256 * 1024; // only the file's start is read, so a large photo adds as fast as before

const FILLER = new Set(['olympus digital camera', 'sony dsc', 'digital camera', 'samsung camera pictures', 'kodak digital still camera',
  'minolta digital camera', 'konica minolta digital camera', 'default', 'untitled', 'image', 'picture', 'photo', 'description',
  'lead technologies inc. v1.01', 'created with gimp', 'sdim', 'exif_jpeg_picture', 'jpeg', 'camera', 'scan']);

// Words a camera, phone or program writes on its own, not about the picture.
export const isCameraFiller = (text) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(s)) return true;
  return FILLER.has(s.toLowerCase()) || isCameraName(s) || /^[^\s/\\]+\.(?:jpe?g|png|webp|gif|heic|heif|tiff?|dng|raw)$/i.test(s);
};

const latin1 = (b, from = 0, to = b.length) => {
  let s = '';
  for (let i = from; i < to; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, Math.min(to, i + 8192)));
  return s;
};
const text = (b, from, to) => {
  const part = b.subarray(from, to);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(part); } catch { return latin1(part); }
};
const unescapeXml = (s) => s.replace(/<[^>]*>/g, '').replace(/&(?:#x([0-9a-f]+)|#(\d+)|(amp|lt|gt|quot|apos));/gi, (m, hex, dec, name) => {
  if (name) return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[name.toLowerCase()];
  const n = hex ? parseInt(hex, 16) : Number(dec);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
const clean = (s) => cutWords(String(s || '').replace(/\0+$/g, '').replace(/[\0-\x1f]+/g, ' '));

// The XMP packet's dc:description, then dc:title: their first rdf:li (x-default comes first as written), else the inner text.
function xmpTexts(b) {
  const raw = latin1(b), start = raw.search(/<x:xmpmeta\b|<rdf:RDF\b/);
  if (start < 0) return [];
  const endAt = raw.slice(start).search(/<\/x:xmpmeta>|<\/rdf:RDF>/);
  const xml = text(b, start, endAt < 0 ? b.length : start + endAt);
  return ['description', 'title'].map((name) => {
    const m = new RegExp(`<dc:${name}\\b[^>]*>([\\s\\S]*?)</dc:${name}>`).exec(xml);
    if (!m) return '';
    const li = /<rdf:li\b[^>]*>([\s\S]*?)<\/rdf:li>/.exec(m[1]);
    return unescapeXml(li ? li[1] : m[1]);
  });
}

// IFD0's ImageDescription (tag 0x010E, ASCII) of the TIFF data at b[at..end).
function tiffDescription(b, at, end) {
  if (at + 8 > end) return '';
  const le = b[at] === 0x49 && b[at + 1] === 0x49;
  if (!le && !(b[at] === 0x4d && b[at + 1] === 0x4d)) return '';
  const u16 = (o) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
  const u32 = (o) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 0x1000000 : b[o] * 0x1000000 + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]));
  const ifd = at + u32(at + 4);
  if (ifd + 2 > end) return '';
  const n = u16(ifd);
  for (let k = 0; k < n; k++) {
    const e = ifd + 2 + k * 12;
    if (e + 12 > end) return '';
    if (u16(e) !== 0x010e || u16(e + 2) !== 2) continue;
    const count = u32(e + 4), from = count <= 4 ? e + 8 : at + u32(e + 8);
    return from + count <= end ? text(b, from, from + count) : '';
  }
  return '';
}

// IPTC record 2 dataset 120 (Caption-Abstract) in a JPEG's Photoshop APP13 segment.
function iptcCaption(b, from, to) {
  for (let i = from; i + 5 <= to; i++) {
    if (b[i] !== 0x1c || b[i + 1] !== 0x02 || b[i + 2] !== 0x78) continue;
    const n = (b[i + 3] << 8) | b[i + 4];
    return n < 0x8000 && i + 5 + n <= to ? text(b, i + 5, i + 5 + n) : '';
  }
  return '';
}

const ascii = (b, at, s) => [...s].every((c, i) => b[at + i] === c.charCodeAt(0));

// [EXIF ImageDescription, IPTC Caption] from the file's own boxes: JPEG segments, PNG chunks, WebP RIFF chunks.
function exifIptc(b) {
  let exif = '', iptc = '';
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 4 <= b.length && b[i] === 0xff) {
      const marker = b[i + 1];
      if (marker === 0xff) { i++; continue; }
      if (marker === 0xd9 || marker === 0xda) break;
      if ((marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) { i += 2; continue; }
      const len = (b[i + 2] << 8) | b[i + 3], seg = i + 4, end = Math.min(b.length, i + 2 + len);
      if (len < 2) break;
      if (marker === 0xe1 && !exif && ascii(b, seg, 'Exif\0\0')) exif = tiffDescription(b, seg + 6, end);
      if (marker === 0xed && !iptc && ascii(b, seg, 'Photoshop 3.0')) iptc = iptcCaption(b, seg, end);
      i += 2 + len;
    }
  } else if (ascii(b, 0, '\x89PNG\r\n\x1a\n')) {
    for (let i = 8; i + 8 <= b.length;) {
      const len = b[i] * 0x1000000 + ((b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]);
      if (ascii(b, i + 4, 'eXIf')) { exif = tiffDescription(b, i + 8, Math.min(b.length, i + 8 + len)); break; }
      if (ascii(b, i + 4, 'IDAT') || ascii(b, i + 4, 'IEND')) break;
      i += 12 + len;
    }
  } else if (ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')) {
    for (let i = 12; i + 8 <= b.length;) {
      const len = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | (b[i + 7] * 0x1000000), at = i + 8, end = Math.min(b.length, at + len);
      if (ascii(b, i, 'EXIF')) { exif = tiffDescription(b, ascii(b, at, 'Exif\0\0') ? at + 6 : at, end); break; }
      i = at + len + (len & 1);
    }
  }
  return [exif, iptc];
}

// The picture's own description from its bytes (a Uint8Array of the file's start), or '' when it holds none.
export function pictureDescription(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  for (const raw of [...xmpTexts(b), ...exifIptc(b)]) {
    const s = clean(raw);
    if (s && !isCameraFiller(s)) return s;
  }
  return '';
}

// A dropped or pasted file's description, '' for any other type or a file that cannot be read.
export async function readDescription(file) {
  if (!file || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return '';
  try { return pictureDescription(new Uint8Array(await file.slice(0, META_BYTES).arrayBuffer())); } catch { return ''; }
}
