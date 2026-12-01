// Ours: the description a picture's maker saved inside a JPEG, PNG or WebP file, for a dropped or pasted picture's alt
// text (picture-drop.js): the XMP dc:description or dc:title, else the EXIF ImageDescription, else the IPTC Caption,
// trimmed and cut to 125 letters at a word. Camera filler ('OLYMPUS DIGITAL CAMERA', IMG_2041, a file name) is skipped.
import { cutWords, isCameraName } from './alt-context.js';

export const META_BYTES = 256 * 1024;

// Words a camera writes in place of a description, or a bare file or camera name.
const FILLER = /^(?:olympus digital camera|sony dsc|minolta dsc|\w+ dsc|digital camera|kodak digital still camera|exif_jpeg_picture|default|untitled|image|picture|photo|camera|dcim|description)$/i;
export const isCameraFiller = (text) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return !s || FILLER.test(s) || isCameraName(s) || /^[^\s/\\]+\.(?:jpe?g|png|webp|gif|heic|heif|tiff?|bmp|dng|raw)$/i.test(s);
};

const utf8 = (bytes) => new TextDecoder('utf-8').decode(bytes).replace(/\0+/g, ' ');
const latin = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const unXml = (s) => s.replace(/<[^>]*>/g, '').replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

// The dc:<name> of an XMP packet: its x-default rdf:li, else its first one, else its plain text or attribute.
function xmpField(xmp, name) {
  const el = new RegExp(`<dc:${name}\\b[^>]*>([\\s\\S]*?)</dc:${name}>`).exec(xmp);
  if (el) {
    const lis = [...el[1].matchAll(/<rdf:li\b([^>]*)>([\s\S]*?)<\/rdf:li>/g)];
    const li = lis.find((m) => /x-default/.test(m[1])) || lis[0];
    return unXml(li ? li[2] : el[1]);
  }
  const at = new RegExp(`\\bdc:${name}="([^"]*)"`).exec(xmp);
  return at ? unXml(at[1]) : '';
}

// The ImageDescription (0x010E) of a TIFF block's first directory.
function exifDescription(t) {
  if (t.length < 8) return '';
  const le = t[0] === 0x49 && t[1] === 0x49;
  if (!le && !(t[0] === 0x4d && t[1] === 0x4d)) return '';
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const ifd = v.getUint32(4, le);
  if (ifd + 2 > t.length) return '';
  for (let i = 0, n = v.getUint16(ifd, le); i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > t.length) break;
    if (v.getUint16(e, le) !== 0x010e) continue;
    const count = v.getUint32(e + 4, le), at = count <= 4 ? e + 8 : v.getUint32(e + 8, le);
    return at + count <= t.length ? utf8(t.subarray(at, at + count)) : '';
  }
  return '';
}

// The Caption/Abstract (2:120) of IPTC records.
function iptcCaption(b) {
  for (let i = 0; i + 5 <= b.length; i++) {
    if (b[i] !== 0x1c || b[i + 1] !== 2 || b[i + 2] !== 120) continue;
    const len = (b[i + 3] << 8) | b[i + 4];
    return len < 0x8000 ? utf8(b.subarray(i + 5, i + 5 + len)) : '';
  }
  return '';
}

// The file's TIFF (EXIF) and IPTC blocks: JPEG APP1 and APP13 segments, a PNG eXIf chunk, a WebP EXIF chunk.
function blocksOf(b) {
  const out = { tiff: null, iptc: null }, str = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 4 <= b.length && b[i] === 0xff;) {
      const m = b[i + 1], len = (b[i + 2] << 8) | b[i + 3], seg = b.subarray(i + 4, i + 2 + len);
      if (m === 0xda || m === 0xd9) break;
      if (m === 0xe1 && !out.tiff && str(i + 4, 6) === 'Exif\0\0') out.tiff = seg.subarray(6);
      if (m === 0xed && !out.iptc && str(i + 4, 13) === 'Photoshop 3.0') out.iptc = seg;
      i += 2 + len;
    }
  } else if (str(0, 8) === '\x89PNG\r\n\x1a\n') {
    for (let i = 8; i + 8 <= b.length;) {
      const len = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0;
      if (str(i + 4, 4) === 'eXIf') { out.tiff = b.subarray(i + 8, i + 8 + len); break; }
      i += 12 + len;
    }
  } else if (str(0, 4) === 'RIFF' && str(8, 4) === 'WEBP') {
    for (let i = 12; i + 8 <= b.length;) {
      const len = (b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | (b[i + 7] << 24)) >>> 0;
      if (str(i, 4) === 'EXIF') { const t = b.subarray(i + 8, i + 8 + len); out.tiff = str(i + 8, 6) === 'Exif\0\0' ? t.subarray(6) : t; break; }
      i += 8 + len + (len & 1);
    }
  }
  return out;
}

// The description saved in a picture file's bytes (its first 256 KB are enough), cut for alt text, or ''.
export function pictureDescription(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  const text = latin(b);
  const x0 = text.indexOf('<x:xmpmeta'), x1 = x0 < 0 ? -1 : text.indexOf('</x:xmpmeta>', x0);
  const xmp = x0 < 0 ? '' : utf8(b.subarray(x0, x1 < 0 ? b.length : x1));
  const { tiff, iptc } = blocksOf(b);
  for (const raw of [xmp && xmpField(xmp, 'description'), xmp && xmpField(xmp, 'title'), tiff && exifDescription(tiff), iptc && iptcCaption(iptc)]) {
    const s = cutWords(raw || '');
    if (!isCameraFiller(s)) return s;
  }
  return '';
}

// readDescription(file): the description inside a JPEG, PNG or WebP File, from its first 256 KB, or '' (never throws).
export async function readDescription(file) {
  if (!/^image\/(?:jpeg|png|webp)$/.test(file?.type || '')) return '';
  try { return pictureDescription(new Uint8Array(await file.slice(0, META_BYTES).arrayBuffer())); } catch { return ''; }
}
