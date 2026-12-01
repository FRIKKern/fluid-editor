// Check Page's weight rows (ours, not read on the oracle): a picture over 1 MB as stored ('Heavy picture (3.4 MB): shrink
// it in Edit image', whose press opens the Image's Content tab with Edit in reach), a heading over 70 letters, which search
// results and phones cut ('Long heading (94 letters)'), and a section with no shown blocks in either view and no
// background picture or video ('Empty section', whose press scrolls to it). sizeOf(src) gives a picture's stored size or
// null when it is not known yet (picture-store.js storedSize); an unknown size is skipped. Pure: no DOM is read.
import { sectionName } from './section-outline.js';

export const HEAVY_BYTES = 1e6, LONG_HEADING = 70;
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (h) => h.replace(/<[^>]*>/g, '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => e[0] !== '#' ? ENT[e.toLowerCase()] ?? m
  : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1))).replace(/\s+/g, ' ').trim();

// An Image block's picture size in bytes as stored, or null when unknown or there is none.
export function pictureBytes(b, sizeOf) {
  if (b?.type !== 'image' || !b.src) return null;
  const n = sizeOf(b.src);
  return typeof n === 'number' && n >= 0 ? n : null;
}

// The letters of each heading (h1 to h6) in a block's html, in order.
export function headingLength(html) {
  return [...String(html || '').matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((m) => [...plain(m[1])].length);
}

const shown = (b) => !(b.layout?.desktop?.hidden && b.layout?.mobile?.hidden);
const backed = (s) => !!(s.bgImage || s.bgVideo || s.bgVideoLink || (s.bgKind === 'Slideshow' && s.bgSlides?.pics?.length));
const blockHtml = (b) => String(b.textHtml ?? (b.type === 'text' ? b.html : '') ?? '');

// One block's rows: { what, tab, field }.
export function blockWeight(b, sizeOf) {
  const out = [], n = pictureBytes(b, sizeOf);
  if (n != null && n > HEAVY_BYTES) out.push({ what: `Heavy picture (${(n / 1e6).toFixed(1)} MB): shrink it in Edit image`, tab: 'Content', field: 'button[data-image-act="edit"]' });
  for (const len of headingLength(blockHtml(b))) if (len > LONG_HEADING) out.push({ what: `Long heading (${len} letters)`, tab: null, field: null });
  return out;
}

// The rows: { sid, bid, what, where, block, tab, field }, section by section; an empty section's row has bid null.
export function weightIssues(model, sizeOf, words = () => '') {
  const out = [];
  for (const s of model?.sections || []) {
    const blocks = s.blocks || [];
    let at = null;
    const where = () => (at ??= blocks.length ? sectionName({ ...s, blocks }, words) : s.name || 'Blank section');
    if (!blocks.some(shown) && !backed(s)) out.push({ sid: s.id, bid: null, what: 'Empty section', where: where(), block: null, tab: null, field: null });
    for (const b of blocks.flatMap((x) => [x, ...(x.children || [])])) {
      for (const r of blockWeight(b, sizeOf)) out.push({ sid: s.id, bid: b.id, where: where(), block: kind(b), ...r });
    }
  }
  return out;
}
