// Export HTML and Export Site give each large picture a phone-sized copy (ours, not read on the oracle). Every data:
// picture the export keeps (Image blocks, a stack's children, section backgrounds, slideshows) wider than PHONE_WIDTH px
// gets a second copy PHONE_WIDTH wide, made as export-shrink.js makes its redraws (JPEG 85%, PNG with see-through parts),
// left out when it would not be smaller. The finished page's <img> then names both in srcset, with sizes="100vw", so a
// phone fetches the copy and a wide screen the full picture. Web addresses, SVG and GIF stay single. The editor's model,
// its Save and page.html keep one picture.

export const PHONE_WIDTH = 1200;

const RASTER = /^data:image\/(png|jpe?g|webp|bmp);base64,/i;
// The bytes a base64 data: address holds (as export-shrink.js counts them; kept here so the two modules do not import each other).
const dataBytes = (src) => { const b64 = String(src).slice(String(src).indexOf(',') + 1).replace(/\s+/g, ''); return Math.floor((b64.length * 3) / 4) - (b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0); };

// { [src]: { src: copy, width: the picture's own width } } for each large data: picture in the model. redraw(src) resolves
// to { width, shrink(maxWidth) } (export-shrink.js canvasRedraw). One picture used twice is drawn once.
export async function phoneCopies(model, redraw) {
  const seen = new Set(), out = {};
  const look = async (src) => {
    try {
      const pic = await redraw(src);
      if (!(pic.width > PHONE_WIDTH)) return;
      const copy = await pic.shrink(PHONE_WIDTH);
      if (typeof copy === 'string' && copy.startsWith('data:image/') && dataBytes(copy) < dataBytes(src)) out[src] = { src: copy, width: pic.width };
    } catch {}
  };
  const walk = async (node) => {
    if (node && typeof node === 'object') { for (const v of Object.values(node)) await walk(v); return; }
    if (typeof node !== 'string' || !RASTER.test(node) || seen.has(node)) return;
    seen.add(node);
    await look(node);
  };
  for (const key of ['sections', 'footer']) if (model?.[key]) await walk(model[key]);
  return out;
}

const unesc = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// The finished page with srcset and sizes on every <img> whose src has a phone copy; one with a srcset of its own stays.
// A tag runs from <img to the first > after it. The tags are found in one pass: /<img\b[^>]*>/gi scanned to the end of
// the page from every <img with no > after it (25,000 of them took seconds), and once no > is left no later <img can
// close either, so the pass stops there.
export function withPhoneCopies(html, copies) {
  if (!copies || !Object.keys(copies).length) return html;
  const withCopy = (tag) => {
    if (/\ssrcset=/i.test(tag)) return tag;
    const m = /\ssrc="([^"]*)"/i.exec(tag);
    const src = m && unesc(m[1]), c = src && Object.hasOwn(copies, src) ? copies[src] : null;
    if (!c) return tag;
    const at = m.index + m[0].length;
    return `${tag.slice(0, at)} srcset="${esc(c.src)} ${PHONE_WIDTH}w, ${esc(src)} ${c.width}w" sizes="100vw"${tag.slice(at)}`;
  };
  if (typeof html !== 'string') return html.replace(/<img\b[^>]*>/gi, withCopy);
  const start = /<img\b/gi;
  let out = '', last = 0;
  for (let m; (m = start.exec(html));) {
    const end = html.indexOf('>', start.lastIndex);
    if (end < 0) break;
    out += html.slice(last, m.index) + withCopy(html.slice(m.index, end + 1));
    last = start.lastIndex = end + 1;
  }
  return last ? out + html.slice(last) : html;
}

// The copy's file beside the original: images/cat.jpg is images/cat-1200.jpg (ext, when given, is the copy's own).
export function copyName(name, ext) {
  const m = /^(.*?)(\.[a-z0-9]{1,5})?$/i.exec(String(name));
  return `${m[1]}-${PHONE_WIDTH}${ext ? `.${ext}` : m[2] || ''}`;
}
