// Ours: the words a picture's maker saved inside a JPEG, PNG or WebP file, for a dropped or pasted picture's alt text
// (picture-drop.js). Read in order: the XMP dc:description or dc:title, else the EXIF ImageDescription, else the IPTC
// Caption; camera filler and bare file names are skipped; the first left is trimmed and cut to 125 letters at a word.
import { cutWords, isCameraName } from './alt-context.js';

export const META_BYTES = 256 * 1024;

const MAKERS = 'olympus|sony|nikon|canon|samsung|konica minolta|minolta|kodak|fujifilm|fuji|pentax|panasonic|casio|ricoh|leica|sigma|hp|lg|huawei|xiaomi|apple';
const FILLER = new RegExp(`^(?:(?:${MAKERS})\\s+)?(?:digital (?:still )?camera|dsc|camera pictures?|digital image)$`, 'i');

// Words a camera or program writes for every picture, not about this one: 'OLYMPUS DIGITAL CAMERA', 'SONY DSC', a file name.
export const isCameraFiller = (text) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return true;
  return FILLER.test(s) || isCameraName(s) || /^(?:exif_jpeg_picture|default|untitled|image|picture|photo)$/i.test(s)
    || /^[^\s/\\]+\.(?:jpe?g|png|webp|gif|heic|heif|tiff?|dng|raw)$/i.test(s);
};

const latin1 = (u) => { let s = ''; for (const c of u) s += String.fromCharCode(c); return s; };
const textOf = (u) => {
  let s;
  try { s = new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { s = latin1(u); }
  return s.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
};
const startsWith = (u, at, ascii) => { for (let i = 0; i < ascii.length; i++) if (u[at + i] !== ascii.charCodeAt(i)) return false; return true; };

// EXIF: the TIFF header and IFD0's ImageDescription (0x010E), ASCII.
function exifDescription(u) {
  try { return exifIn(u); } catch { return ''; }
}
function exifIn(u) {
  let base = 0;
  if (startsWith(u, 0, 'Exif\0\0')) base = 6;
  const le = startsWith(u, base, 'II'), dv = new DataView(u.buffer, u.byteOffset, u.byteLength);
  if (!le && !startsWith(u, base, 'MM')) return '';
  const u16 = (at) => dv.getUint16(at, le), u32 = (at) => dv.getUint32(at, le);
  if (u16(base + 2) !== 42) return '';
  const ifd = base + u32(base + 4), n = u16(ifd);
  for (let i = 0; i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > u.length) break;
    if (u16(e) !== 0x010e || u16(e + 2) !== 2) continue;
    const count = u32(e + 4), at = count <= 4 ? e + 8 : base + u32(e + 8);
    return at + count <= u.length ? textOf(u.subarray(at, at + count)) : '';
  }
  return '';
}

const unxml = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => (
  e[0] === '#' ? String.fromCodePoint(parseInt(e[1] === 'x' || e[1] === 'X' ? e.slice(2) : e.slice(1), e[1] === 'x' || e[1] === 'X' ? 16 : 10))
    : { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()]));

// XMP: dc:description, else dc:title; the x-default language's words, else the first.
function xmpTexts(xml) {
  const out = [];
  for (const tag of ['description', 'title']) {
    const m = new RegExp(`<dc:${tag}\\b[^>]*>([\\s\\S]*?)</dc:${tag}>`).exec(xml) || new RegExp(`\\bdc:${tag}="([^"]*)"`).exec(xml);
    if (!m) continue;
    const lis = [...m[1].matchAll(/<rdf:li\b([^>]*)>([\s\S]*?)<\/rdf:li>/g)];
    const li = lis.find((l) => /xml:lang="x-default"/.test(l[1])) || lis[0];
    out.push(unxml(li ? li[2] : m[1]).replace(/\s+/g, ' ').trim());
  }
  return out;
}

// IPTC in a Photoshop APP13: the 8BIM resource 0x0404, its dataset 2:120 Caption/Abstract.
function iptcCaption(u) {
  let i = 14; // 'Photoshop 3.0\0'
  const be16 = (at) => (u[at] << 8) | u[at + 1], be32 = (at) => ((u[at] << 24) | (u[at + 1] << 16) | (u[at + 2] << 8) | u[at + 3]) >>> 0;
  while (i + 12 <= u.length && startsWith(u, i, '8BIM')) {
    const id = be16(i + 4), nameLen = u[i + 6], name = 1 + nameLen + ((1 + nameLen) % 2);
    const sizeAt = i + 6 + name, size = be32(sizeAt), data = sizeAt + 4;
    if (id === 0x0404) {
      for (let j = data; j + 5 <= Math.min(data + size, u.length);) {
        if (u[j] !== 0x1c) break;
        const len = be16(j + 3);
        if (len & 0x8000) break;
        if (u[j + 1] === 2 && u[j + 2] === 120) return textOf(u.subarray(j + 5, j + 5 + len));
        j += 5 + len;
      }
      return '';
    }
    i = data + size + (size % 2);
  }
  return '';
}

// The candidates in the file, best first: [xmp description, xmp title, exif, iptc], '' where missing.
function candidates(u) {
  const found = { xmp: [], exif: '', iptc: '' };
  const ascii = (a, b) => latin1(u.subarray(a, b));
  if (u[0] === 0xff && u[1] === 0xd8) {
    for (let i = 2; i + 4 <= u.length;) {
      if (u[i] !== 0xff) break;
      const m = u[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      if (m === 0xda || m === 0xd9) break;
      const len = (u[i + 2] << 8) | u[i + 3], body = u.subarray(i + 4, Math.min(i + 2 + len, u.length));
      const xmpHead = 'http://ns.adobe.com/xap/1.0/\0';
      if (m === 0xe1 && startsWith(body, 0, 'Exif\0\0') && !found.exif) found.exif = exifDescription(body);
      else if (m === 0xe1 && startsWith(body, 0, xmpHead) && !found.xmp.length) found.xmp = xmpTexts(textOf(body.subarray(xmpHead.length)));
      else if (m === 0xed && startsWith(body, 0, 'Photoshop 3.0\0') && !found.iptc) found.iptc = iptcCaption(body);
      i += 2 + len;
    }
  } else if (startsWith(u, 0, '\x89PNG\r\n\x1a\n')) {
    for (let i = 8; i + 8 <= u.length;) {
      const len = ((u[i] << 24) | (u[i + 1] << 16) | (u[i + 2] << 8) | u[i + 3]) >>> 0, type = ascii(i + 4, i + 8);
      const body = u.subarray(i + 8, Math.min(i + 8 + len, u.length));
      if (type === 'iTXt' && startsWith(body, 0, 'XML:com.adobe.xmp\0') && body[18] === 0) {
        // keyword, compression flag and method, then a language tag and a translated keyword, each ended by a 0
        let at = 20;
        for (let k = 0; k < 2 && at < body.length; k++) { while (at < body.length && body[at] !== 0) at++; at++; }
        found.xmp = xmpTexts(textOf(body.subarray(at)));
      } else if (type === 'eXIf') found.exif = exifDescription(body);
      else if (type === 'IDAT' || type === 'IEND') break;
      i += 12 + len;
    }
  } else if (startsWith(u, 0, 'RIFF') && startsWith(u, 8, 'WEBP')) {
    for (let i = 12; i + 8 <= u.length;) {
      const type = ascii(i, i + 4), len = (u[i + 4] | (u[i + 5] << 8) | (u[i + 6] << 16) | (u[i + 7] << 24)) >>> 0;
      const body = u.subarray(i + 8, Math.min(i + 8 + len, u.length));
      if (type === 'XMP ') found.xmp = xmpTexts(textOf(body));
      else if (type === 'EXIF') found.exif = exifDescription(body);
      i += 8 + len + (len % 2);
    }
  }
  return [...found.xmp, found.exif, found.iptc];
}

// The picture's own description from its bytes (an ArrayBuffer or Uint8Array), or '' when it has none worth using.
export function pictureDescription(bytes) {
  try {
    const u = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    for (const c of candidates(u)) {
      const s = cutWords(c);
      if (s && !isCameraFiller(s)) return s;
    }
  } catch { /* a broken file has no description */ }
  return '';
}

// The description of a dropped or pasted File, from its first 256 KB only; '' when it cannot be read.
export async function readDescription(file) {
  try {
    if (!/^image\/(?:jpeg|png|webp)$/.test(file?.type || '')) return '';
    return pictureDescription(await file.slice(0, META_BYTES).arrayBuffer());
  } catch { return ''; }
}
