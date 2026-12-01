// Ours: the description a picture's maker saved inside a JPEG, PNG or WebP file, for a new Image block's alt text
// (picture-drop.js). XMP dc:description or dc:title, else EXIF ImageDescription, else IPTC Caption; camera filler skipped;
// cut to 125 letters at a word. Only the file's first 256 KB are read.
import { cutWords, isCameraName } from './alt-context.js';

export const META_BYTES = 256 * 1024;
const META_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Words a camera or program writes for every picture, not about this one, and a bare file name.
export const isCameraFiller = (text) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!/[\p{L}\p{N}]/u.test(s)) return true;
  if (isCameraName(s) || /^[^\s/\\]+\.(?:jpe?g|png|webp|gif|heic|tiff?|dng|raw)$/i.test(s)) return true;
  return /^(?:[\p{L}-]+ )?digital (?:still )?camera$|^(?:sony|nikon|canon|samsung|lg|huawei) dsc$|^(?:exif_jpeg_picture|default|untitled|no description|image|picture|photo|camera|hdr|created with gimp)$/iu.test(s);
};

const utf8 = (bytes) => new TextDecoder('utf-8').decode(bytes).replace(/\0+$/, '').replace(/\0/g, ' ');
const ascii = (bytes, at, n) => String.fromCharCode(...bytes.subarray(at, at + n));
const unXml = (s) => s.replace(/<[^>]*>/g, '').replace(/&(?:#(\d+)|#x([0-9a-f]+)|(lt|gt|amp|quot|apos));/gi, (m, d, h, n) =>
  (d ? String.fromCodePoint(+d) : h ? String.fromCodePoint(parseInt(h, 16)) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[n.toLowerCase()]));

// XMP: dc:description, then dc:title, as an rdf:Alt list (its first li) or a plain attribute.
function xmpTexts(bytes) {
  const text = new TextDecoder('utf-8').decode(bytes), at = text.indexOf('<x:xmpmeta');
  if (at < 0) return [];
  const close = text.indexOf('</x:xmpmeta>', at), xmp = text.slice(at, close < 0 ? undefined : close);
  return ['description', 'title'].map((k) => {
    const el = new RegExp(`<dc:${k}[^>]*>[\\s\\S]*?<rdf:li[^>]*>([\\s\\S]*?)</rdf:li>`).exec(xmp);
    const attr = new RegExp(`\\sdc:${k}="([^"]*)"`).exec(xmp);
    return unXml((el || attr || [, ''])[1]);
  });
}

// EXIF IFD0's ImageDescription (tag 0x010E) from a TIFF block starting at t.
function exifDescription(bytes, t, end) {
  if (t + 8 > end) return '';
  const order = ascii(bytes, t, 2), le = order === 'II';
  if (!le && order !== 'MM') return '';
  const v = new DataView(bytes.buffer, bytes.byteOffset);
  const u16 = (o) => v.getUint16(o, le), u32 = (o) => v.getUint32(o, le);
  const ifd = t + u32(t + 4);
  if (ifd + 2 > end) return '';
  for (let i = 0, n = u16(ifd); i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > end) return '';
    if (u16(e) !== 0x010e) continue;
    const count = u32(e + 4), from = count <= 4 ? e + 8 : t + u32(e + 8);
    return from + count <= end ? utf8(bytes.subarray(from, from + count)) : '';
  }
  return '';
}

// IPTC Caption (record 2, dataset 120) from a Photoshop APP13 segment.
function iptcCaption(bytes, from, end) {
  for (let i = from; i + 5 <= end; i++) {
    if (bytes[i] !== 0x1c || bytes[i + 1] !== 2 || bytes[i + 2] !== 120) continue;
    const n = (bytes[i + 3] << 8) | bytes[i + 4];
    return i + 5 + n <= end ? utf8(bytes.subarray(i + 5, i + 5 + n)) : '';
  }
  return '';
}

// The EXIF description and IPTC caption by the file's kind: JPEG segments, PNG chunks or WebP RIFF chunks.
function binaryTexts(bytes) {
  const len = bytes.length, v = new DataView(bytes.buffer, bytes.byteOffset, len);
  let exif = '', iptc = '';
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let o = 2; o + 4 <= len && bytes[o] === 0xff;) {
      const mark = bytes[o + 1], size = v.getUint16(o + 2), end = Math.min(len, o + 2 + size);
      if (mark === 0xda || mark === 0xd9) break;
      if (mark === 0xe1 && !exif && ascii(bytes, o + 4, 6) === 'Exif\0\0') exif = exifDescription(bytes, o + 10, end);
      if (mark === 0xed && !iptc && ascii(bytes, o + 4, 13) === 'Photoshop 3.0') iptc = iptcCaption(bytes, o + 18, end);
      o += 2 + size;
    }
  } else if (ascii(bytes, 1, 3) === 'PNG') {
    for (let o = 8; o + 8 <= len;) {
      const size = v.getUint32(o), type = ascii(bytes, o + 4, 4);
      if (type === 'eXIf') { exif = exifDescription(bytes, o + 8, Math.min(len, o + 8 + size)); break; }
      if (type === 'IDAT' || type === 'IEND') break;
      o += 12 + size;
    }
  } else if (ascii(bytes, 0, 4) === 'RIFF' && ascii(bytes, 8, 4) === 'WEBP') {
    for (let o = 12; o + 8 <= len;) {
      const size = v.getUint32(o + 4, true), type = ascii(bytes, o, 4), end = Math.min(len, o + 8 + size);
      if (type === 'EXIF') { exif = exifDescription(bytes, o + 8 + (ascii(bytes, o + 8, 6) === 'Exif\0\0' ? 6 : 0), end); break; }
      o += 8 + size + (size & 1);
    }
  }
  return [exif, iptc];
}

// The first description found that is not camera filler, trimmed and cut at 125 letters at a word, else ''.
export function pictureDescription(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  let texts = [];
  try { texts = [...xmpTexts(b), ...binaryTexts(b)]; } catch { /* a broken file has no description */ }
  for (const t of texts) {
    const s = cutWords(t);
    if (s && !isCameraFiller(s)) return s;
  }
  return '';
}

// A picture file's description, read from its first 256 KB; '' for another kind of file or when reading fails.
export async function readDescription(file) {
  if (!file || !META_TYPES.includes(file.type) || typeof file.slice !== 'function') return '';
  try { return pictureDescription(new Uint8Array(await file.slice(0, META_BYTES).arrayBuffer())); } catch { return ''; }
}
