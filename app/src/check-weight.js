// Check Page's weight rows (ours, not read on the oracle): a picture over 1 MB as stored ('Heavy picture (3.4 MB): shrink
// it in Edit image', whose press opens the Image's Content tab with Edit in reach), a heading over 70 letters, which search
// results and phones cut ('Long heading (94 letters)'), and a section with no block shown in either view and no picture
// or video behind it ('Empty section', whose press scrolls to it). A picture's size is its own as stored: the picture
// store's entry for a 'store:' reference, else the data address's length; a picture not yet read, or one from another
// site, is unknown and skipped. Pure: nothing on the page changes.
import { dataUrlBytes } from './block-panel.js';
import { pictureOf } from './picture-store.js';
import { sectionName } from './section-outline.js';

const HEAVY = 1e6, LONG = 70;
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const html = (b) => String(b.textHtml ?? (b.type === 'text' ? b.html : '') ?? '');

// The bytes of a picture address as stored, or null when unknown.
export const storedSize = (src) => { const d = pictureOf(src); return d && /^data:/.test(d) ? dataUrlBytes(d) : null; };

// An Image block's picture bytes as sizeOf gives them (src -> bytes or null); null for any other block or no picture.
export const pictureBytes = (b, sizeOf = storedSize) => (b?.type === 'image' && b.src ? sizeOf(b.src) ?? null : null);

// The letters in the longest heading of a block's html (tags dropped, an entity one letter, runs of space one); 0 for none.
export function headingLength(h) {
  let most = 0;
  for (const m of String(h || '').matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi)) {
    const text = m[2].replace(/<[^>]*>/g, '').replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, '_').replace(/\s+/g, ' ').trim();
    most = Math.max(most, [...text].length);
  }
  return most;
}

// A block's weight rows as [what, tab, field].
export function blockWeight(b, sizeOf = storedSize) {
  const out = [], bytes = pictureBytes(b, sizeOf), n = headingLength(html(b));
  if (bytes != null && bytes > HEAVY) out.push([`Heavy picture (${(bytes / 1e6).toFixed(1)} MB): shrink it in Edit image`, 'Content', 'button[data-image-act="edit"]']);
  if (n > LONG) out.push([`Long heading (${n} letters)`, null, null]);
  return out;
}

// True when no block shows in desktop or mobile view and no picture, slideshow or video sits behind the section.
export function emptySection(s) {
  const shown = (b) => !b.layout?.desktop?.hidden || !b.layout?.mobile?.hidden;
  if ((s.blocks || []).some(shown)) return false;
  const k = s.bgKind;
  if (k === 'Video') return !(s.bgVideo || s.bgVideoLink);
  if (k === 'Slideshow') return !s.bgSlides?.pics?.length;
  return k === 'Art' || k === 'Gradient' || !s.bgImage;
}

// The rows: { sid, bid, what, where, block, tab, field }, section by section; an empty section's row has bid null.
export function weightIssues(model, sizeOf = storedSize, words = () => '') {
  const out = [];
  for (const s of model.sections || []) {
    const where = sectionName(s, words);
    if (emptySection(s)) out.push({ sid: s.id, bid: null, what: 'Empty section', where, block: 'Section', tab: null, field: null });
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      for (const [what, tab, field] of blockWeight(b, sizeOf)) out.push({ sid: s.id, bid: b.id, what, where, block: kind(b), tab, field });
    }
  }
  return out;
}
