// Check Page's weight rows (ours, not read on the oracle): a picture over 1 MB as stored ('Heavy picture (3.4 MB): shrink
// it in Edit image', pressing it opens the Image's Content tab with Edit in reach), a heading over 70 letters, which
// search results and phones cut ('Long heading (94 letters)'), and a section with no block shown in either view and no
// background picture or video ('Empty section', pressing it scrolls to the section). A picture's size is the stored
// picture's own: the picture store's entry or the data address's length; a picture not read yet is unknown and skipped.
// Pure: nothing is changed and no DOM is read.
import { storedPicture } from './picture-store.js';
import { sectionName } from './section-outline.js';

const HEAVY = 1e6, LONG = 70;
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const html = (b) => String(b.textHtml ?? (b.type === 'text' ? b.html : '') ?? '');

// The bytes a data address holds, from its length; null for anything else.
export function dataBytes(src) {
  const m = /^data:[^,]*?(;base64)?,/.exec(src || '');
  if (!m) return null;
  const body = src.slice(m[0].length);
  if (!m[1]) { try { return new TextEncoder().encode(decodeURIComponent(body)).length; } catch { return body.length; } }
  return Math.floor(body.length * 3 / 4) - (body.endsWith('==') ? 2 : body.endsWith('=') ? 1 : 0);
}
// A picture address's stored size: a 'store:' reference reads the picture store's entry; null when unknown.
export const storedSize = (src) => {
  const ref = /^store:([0-9a-f]{32})$/.exec(String(src || ''));
  return dataBytes(ref ? storedPicture(ref[1]) : src);
};

// An Image block's picture size in bytes, or null when it has none or it is not known.
export function pictureBytes(b, sizeOf = storedSize) {
  if (b?.type !== 'image' || !b.src) return null;
  const n = sizeOf(b.src);
  return Number.isFinite(n) ? n : null;
}

// A heading's letters as read: its text with the tags gone, an entity one letter, spaces run together.
export const headingLength = (h) => String(h || '').replace(/<[^>]*>/g, '').replace(/&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, 'x').replace(/\s+/g, ' ').trim().length;

// One block's rows: [{ what, tab, field }].
export function blockWeight(b, sizeOf = storedSize) {
  const out = [], n = pictureBytes(b, sizeOf);
  if (n != null && n > HEAVY) out.push({ what: `Heavy picture (${(n / 1e6).toFixed(1)} MB): shrink it in Edit image`, tab: 'Content', field: '[data-image-act="edit"]' });
  for (const m of html(b).matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
    const len = headingLength(m[1]);
    if (len > LONG) out.push({ what: `Long heading (${len} letters)`, tab: null, field: null });
  }
  return out;
}

const shown = (b) => !(b.layout?.desktop?.hidden && b.layout?.mobile?.hidden);
const backed = (s) => s.bgKind === 'Video' ? !!(s.bgVideo || s.bgVideoLink) : s.bgKind !== 'Art' && s.bgKind !== 'Gradient' && !!s.bgImage;
// True when a section shows nothing: no block shown in either view and no background picture or video.
export const emptySection = (s) => !(s.blocks || []).some(shown) && !backed(s);

// Every weight row of the page: { sid, bid, what, where, block, tab, field }; a section's row has bid null.
export function weightIssues(model, sizeOf = storedSize, words = () => '') {
  const out = [];
  for (const s of model?.sections || []) {
    const where = sectionName(s, words);
    if (emptySection(s)) out.push({ sid: s.id, bid: null, what: 'Empty section', where, block: 'Section', tab: null, field: null });
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      for (const w of blockWeight(b, sizeOf)) out.push({ sid: s.id, bid: b.id, where, block: kind(b), ...w });
    }
  }
  return out;
}
