// Ours: the description a picture's maker saved inside the file, as alt text for a dropped or pasted picture
// (picture-drop.js). XMP dc:description or dc:title first, else the EXIF ImageDescription, else the IPTC Caption,
// from a JPEG, PNG or WebP's first bytes; trimmed, cut at 125 letters at a word. Camera filler is not a description.
import { cutWords, isCameraName } from './alt-context.js';

export const META_BYTES = 256 * 1024;

const utf8 = (bytes) => new TextDecoder('utf-8').decode(bytes);
const latin1 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return s; };
const clean = (text) => String(text || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();

// Words a camera or phone writes in every picture, not about this one: OLYMPUS DIGITAL CAMERA, SONY DSC, a file name.
const FILLER = new Set(['default', 'untitled', 'image', 'picture', 'photo', 'no title', 'title', 'description', 'exif_jpeg_picture', 'jpeg', 'camera']);
export const isCameraFiller = (text) => {
  const s = clean(text);
  if (!s || !/\p{L}/u.test(s)) return true;
  return FILLER.has(s.toLowerCase()) || isCameraName(s)
    || /^(?:[\p{L}\d-]+\s+)?digital\s+(?:still\s+)?camera$/iu.test(s)
    || /^(?:[\p{L}\d-]+\s+)?dsc$/iu.test(s)
    || /^\S+\.(?:jpe?g|png|webp|gif|heic|heif|tiff?|dng|raw|cr2|nef|arw)$/i.test(s);
};

const unescapeXml = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(lt|gt|amp|quot|apos));/gi, (_, h, d, n) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }[n.toLowerCase()]));

// The first element <open...>body</close> in s from at, as /<open\b([^>]*)>([\s\S]*?)<\/close>/ finds it, in one pass:
// [its attributes, its body, the index after it], or null. A later open has its > and its close no earlier, so when the
// first open (a word end after its name) has no > or no close after it, none has: the regex retried every open to the end.
const WORD_CHAR = /\w/;
function element(s, open, close, at) {
  let p = s.indexOf(open, at);
  while (p >= 0 && WORD_CHAR.test(s.charAt(p + open.length))) p = s.indexOf(open, p + 1);
  if (p < 0) return null;
  const gt = s.indexOf('>', p + open.length);
  if (gt < 0) return null;
  const end = s.indexOf(close, gt + 1);
  return end < 0 ? null : [s.slice(p + open.length, gt), s.slice(gt + 1, end), end + close.length];
}
// The text with its tags left out, as .replace(/<[^>]*>/g, '') does: a < with no > after it, and all after, stays.
function dropTags(s) {
  let out = '', i = 0;
  for (;;) {
    const lt = s.indexOf('<', i), gt = lt < 0 ? -1 : s.indexOf('>', lt + 1);
    if (gt < 0) return out + s.slice(i);
    out += s.slice(i, lt);
    i = gt + 1;
  }
}

// An XMP packet's dc:<name>: the x-default rdf:li, else the first one.
export function xmpField(xml, name) {
  xml = `${xml}`; // ToString as RegExp#exec does: a Symbol throws its TypeError
  const m = element(xml, `<dc:${name}`, `</dc:${name}>`, 0);
  if (!m) return '';
  const lis = [];
  for (let li = element(m[1], '<rdf:li', '</rdf:li>', 0); li; li = element(m[1], '<rdf:li', '</rdf:li>', li[2])) lis.push(li);
  const li = lis.find((l) => /xml:lang=["']x-default["']/.test(l[0])) || lis[0];
  return unescapeXml(li ? li[1] : dropTags(m[1]));
}
function fromXmp(bytes) {
  const s = latin1(bytes);
  const at = s.indexOf('<x:xmpmeta') >= 0 ? s.indexOf('<x:xmpmeta') : s.indexOf('<rdf:RDF');
  if (at < 0) return [];
  const close = s.indexOf('</x:xmpmeta>', at) >= 0 ? s.indexOf('</x:xmpmeta>', at) + 12 : s.indexOf('</rdf:RDF>', at) >= 0 ? s.indexOf('</rdf:RDF>', at) + 10 : s.length;
  const xml = utf8(bytes.subarray(at, close));
  return [xmpField(xml, 'description'), xmpField(xml, 'title')];
}

// A TIFF block (EXIF): IFD0's ImageDescription (0x010E, ASCII).
function fromTiff(t) {
  if (t.length < 8) return '';
  const le = t[0] === 0x49 && t[1] === 0x49;
  if (!le && !(t[0] === 0x4d && t[1] === 0x4d)) return '';
  const dv = new DataView(t.buffer, t.byteOffset, t.byteLength);
  const u16 = (o) => dv.getUint16(o, le), u32 = (o) => dv.getUint32(o, le);
  const ifd = u32(4);
  if (ifd + 2 > t.length) return '';
  for (let i = 0, n = u16(ifd); i < n; i++) {
    const e = ifd + 2 + i * 12;
    if (e + 12 > t.length) break;
    if (u16(e) !== 0x010e || u16(e + 2) !== 2) continue;
    const count = u32(e + 4), off = count <= 4 ? e + 8 : u32(e + 8);
    if (off + count > t.length) return '';
    return utf8(t.subarray(off, off + count)).replace(/\0[\s\S]*$/, '');
  }
  return '';
}

// Photoshop resources (JPEG APP13): IPTC-NAA (0x0404) record 2, dataset 120, the Caption.
function fromPhotoshop(p) {
  let i = 0;
  while (i + 12 <= p.length && p[i] === 0x38 && p[i + 1] === 0x42 && p[i + 2] === 0x49 && p[i + 3] === 0x4d) { // 8BIM
    const id = (p[i + 4] << 8) | p[i + 5];
    let o = i + 6 + p[i + 6] + 1; if (o % 2) o++;
    if (o + 4 > p.length) return '';
    const size = ((p[o] << 24) >>> 0) + (p[o + 1] << 16) + (p[o + 2] << 8) + p[o + 3], data = p.subarray(o + 4, o + 4 + size);
    if (id === 0x0404) {
      for (let j = 0; j + 5 <= data.length && data[j] === 0x1c;) {
        const len = (data[j + 3] << 8) | data[j + 4];
        if (len & 0x8000) return '';
        if (data[j + 1] === 2 && data[j + 2] === 120) return utf8(data.subarray(j + 5, j + 5 + len));
        j += 5 + len;
      }
      return '';
    }
    i = o + 4 + size + (size % 2);
  }
  return '';
}

const ascii = (b, at, s) => [...s].every((c, k) => b[at + k] === c.charCodeAt(0));
const be32 = (b, o) => ((b[o] << 24) >>> 0) + (b[o + 1] << 16) + (b[o + 2] << 8) + b[o + 3];
const le32 = (b, o) => b[o] + (b[o + 1] << 8) + (b[o + 2] << 16) + ((b[o + 3] << 24) >>> 0);
const exifBody = (d) => (ascii(d, 0, 'Exif\0\0') ? d.subarray(6) : d);

// The EXIF and IPTC texts in a JPEG, PNG or WebP's bytes.
function containerTexts(b) {
  const out = { exif: '', iptc: '' };
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i + 4 <= b.length && b[i] === 0xff;) {
      const mark = b[i + 1];
      if (mark === 0xd8 || (mark >= 0xd0 && mark <= 0xd7) || mark === 0x01) { i += 2; continue; }
      if (mark === 0xda || mark === 0xd9) break;
      const len = (b[i + 2] << 8) | b[i + 3], d = b.subarray(i + 4, i + 2 + len);
      if (mark === 0xe1 && !out.exif && ascii(d, 0, 'Exif\0')) out.exif = fromTiff(d.subarray(6));
      if (mark === 0xed && !out.iptc && ascii(d, 0, 'Photoshop 3.0\0')) out.iptc = fromPhotoshop(d.subarray(14));
      i += 2 + len;
    }
  } else if (ascii(b, 0, '\x89PNG')) {
    for (let i = 8; i + 8 <= b.length;) {
      const len = be32(b, i), d = b.subarray(i + 8, i + 8 + len);
      if (ascii(b, i + 4, 'eXIf') && !out.exif) out.exif = fromTiff(exifBody(d));
      if (ascii(b, i + 4, 'IEND')) break;
      i += 12 + len;
    }
  } else if (ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')) {
    for (let i = 12; i + 8 <= b.length;) {
      const len = le32(b, i), d = b.subarray(i + 8, i + 8 + len);
      if (ascii(b, i, 'EXIF') && !out.exif) out.exif = fromTiff(exifBody(d));
      i += 8 + len + (len % 2);
    }
  }
  return out;
}

// The first description in the bytes that is not camera filler, cut to 125 letters at a word; '' when none.
export function pictureDescription(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
  const isPicture = (b[0] === 0xff && b[1] === 0xd8) || ascii(b, 0, '\x89PNG') || (ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP'));
  if (!isPicture) return '';
  const { exif, iptc } = containerTexts(b);
  for (const raw of [...fromXmp(b), exif, iptc]) {
    const s = clean(raw);
    if (s && !isCameraFiller(s)) return cutWords(s);
  }
  return '';
}

// The description inside a picture file, from its first 256 KB only; '' when it has none or cannot be read.
export async function readDescription(file) {
  try { return pictureDescription(new Uint8Array(await file.slice(0, META_BYTES).arrayBuffer())); } catch { return ''; }
}
