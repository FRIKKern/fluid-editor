// Check Page's weight rows (ours, not read on the oracle): a picture over 1 MB as stored ('Heavy picture (3.4 MB)'),
// whose press opens the Image's Content tab with Edit image in reach; a heading over 70 letters, which search results
// and phones cut ('Long heading (94 letters)'); and a section with no shown blocks in either view and no background
// picture or video ('Empty section'), whose press scrolls to it. Pure: no DOM is read and nothing is changed.
import { storedPicture } from './picture-store.js';

const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const HEAVY = 1e6, LONG = 70;

// A picture's size as stored: a data address's own length, a 'store:' reference's entry in the picture store; null
// when it is not known yet (an outside address, or a stored picture this tab has not read).
export function storedSize(src) {
  const s = String(src || '');
  if (s.startsWith('data:')) return s.length;
  const m = /^store:([0-9a-f]{32})$/.exec(s);
  const got = m && storedPicture(m[1]);
  return typeof got === 'string' ? got.length : null;
}

// An Image block's picture size in bytes, or null when it has none or its size is unknown.
export function pictureBytes(b, sizeOf = storedSize) {
  if (b?.type !== 'image' || !b.src) return null;
  const n = sizeOf(b.src);
  return Number.isFinite(n) ? n : null;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const words = (h) => h.replace(/<[^>]*>/g, '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (e, n) => (n[0] === '#'
  ? String.fromCodePoint(n[1] === 'x' || n[1] === 'X' ? parseInt(n.slice(2), 16) : +n.slice(1)) : ENT[n.toLowerCase()] ?? e))
  .replace(/\s+/g, ' ').trim();
// The letters in the longest heading (h1 to h6) of a Text's html, spaces between words counted; 0 when it has none.
export function headingLength(html) {
  let most = 0;
  for (const m of String(html || '').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)) most = Math.max(most, [...words(m[2])].length);
  return most;
}

// A block's weight rows: { what, tab, field }.
export function blockWeight(b, sizeOf = storedSize) {
  const out = [], n = pictureBytes(b, sizeOf);
  if (n != null && n > HEAVY) out.push({ what: `Heavy picture (${(n / 1e6).toFixed(1)} MB): shrink it in Edit image`, tab: 'Content', field: '[data-image-act="edit"]' });
  const len = headingLength(b.textHtml ?? (b.type === 'text' ? b.html : ''));
  if (len > LONG) out.push({ what: `Long heading (${len} letters)`, tab: null, field: null });
  return out;
}

const shown = (b) => !(b.layout?.desktop?.hidden && b.layout?.mobile?.hidden);
const backed = (s) => !!(s.bgImage || s.bgVideo || s.bgVideoLink || (s.bgKind === 'Slideshow' && s.bgSlides?.length));
// True for a section a visitor sees nothing in: no block shown in either view and no background picture or video.
export const emptySection = (s) => !(s.blocks || []).some(shown) && !backed(s);

// Every weight row of the page: { sid, bid, what, block, tab, field }; a section's row has bid null, block 'Section'.
export function weightIssues(model, sizeOf = storedSize) {
  const out = [];
  for (const s of model?.sections || []) {
    if (emptySection(s)) out.push({ sid: s.id, bid: null, what: 'Empty section', block: 'Section', tab: null, field: null });
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      for (const w of blockWeight(b, sizeOf)) out.push({ sid: s.id, bid: b.id, block: kind(b), ...w });
    }
  }
  return out;
}
