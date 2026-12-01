// Check Page's weight rows (ours, not read on the oracle): what makes a page slow or awkward rather than hard to use. A
// picture over 1 MB as stored ('Heavy picture (3.4 MB): shrink it in Edit image'; the press opens the Image's Content tab
// with Edit in reach), a heading over 70 letters, which search results and phones cut ('Long heading (94 letters)'), and a
// section with no block shown in either view and no background picture or video ('Empty section'; the press scrolls to
// it). sizeOf(src) gives a picture's stored bytes, or null while it is not read yet: that picture is skipped. Pure: no DOM.
import { sectionName } from './section-outline.js';

const HEAVY = 1e6, LONG = 70;
const kind = (b) => (b.type ? b.type[0].toUpperCase() + b.type.slice(1) : 'Block');
const html = (b) => String(b.textHtml ?? (b.type === 'text' ? b.html : '') ?? '');

// An Image's stored size in bytes, or null when it has no picture or its size is not known yet.
export function pictureBytes(b, sizeOf) {
  if (b?.type !== 'image' || !b.src) return null;
  const n = sizeOf(b.src);
  return n > 0 ? n : null;
}

// The letters in the longest heading of a Text's html (tags dropped, an entity one letter, spaces squeezed); 0 for none.
export function headingLength(h) {
  let most = 0;
  for (const m of String(h || '').matchAll(/<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/gi)) {
    const words = m[1].replace(/<[^>]*>/g, '').replace(/&#?\w+;/g, 'x').replace(/\s+/g, ' ').trim();
    most = Math.max(most, [...words].length);
  }
  return most;
}

// A section's background draws a picture or a video (as render.js's bgMedia picks it).
const hasBackdrop = (s) => s.bgKind === 'Video' ? !!(s.bgVideo || s.bgVideoLink)
  : s.bgKind === 'Slideshow' ? !!s.bgSlides?.pics?.length
  : s.bgKind !== 'Art' && s.bgKind !== 'Gradient' && !!s.bgImage;
const shown = (b) => !(b.layout?.desktop?.hidden && b.layout?.mobile?.hidden);

// The rows: { sid, bid, what, where, block, tab, field }, section by section; an empty section's row has bid null.
export function weightIssues(model, sizeOf, words = () => '') {
  const out = [];
  for (const s of model.sections || []) {
    const where = sectionName(s, words);
    if (!(s.blocks || []).some(shown) && !hasBackdrop(s)) out.push({ sid: s.id, bid: null, what: 'Empty section', where, block: 'Section', tab: null, field: null });
    for (const b of (s.blocks || []).flatMap((x) => [x, ...(x.children || [])])) {
      const row = (what, tab = null, field = null) => out.push({ sid: s.id, bid: b.id, what, where, block: kind(b), tab, field });
      const bytes = pictureBytes(b, sizeOf);
      if (bytes > HEAVY) row(`Heavy picture (${(bytes / 1e6).toFixed(1)} MB): shrink it in Edit image`, 'Content', '[data-image-act="edit"]');
      const n = headingLength(html(b));
      if (n > LONG) row(`Long heading (${n} letters)`);
    }
  }
  return out;
}
