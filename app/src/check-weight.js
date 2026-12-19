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

// A heading's letters: each tag, a '<' to the first '>' after it, dropped (a '<' with no '>' after it stays, and so does
// every '<' after it), an entity one letter, runs of space one. One pass: /<[^>]*>/g scanned to the end of the text from
// every '<' with no '>' after it.
const ENTITY = /&(#\d+|#x[0-9a-f]+|[a-z]+);/gi, SPACES = /\s+/g;
const letters = (body) => {
  const parts = [];
  let from = 0;
  for (let lt = body.indexOf('<'); lt >= 0; lt = body.indexOf('<', from)) {
    const gt = body.indexOf('>', lt + 1);
    if (gt < 0) break;
    parts.push(body.slice(from, lt));
    from = gt + 1;
  }
  parts.push(body.slice(from));
  return [...parts.join('').replace(ENTITY, '_').replace(SPACES, ' ').trim()].length;
};

// Where each </hN> (any space before its >) starts and ends, level by level, in order. The space after one </hN is
// never another's, so every character is looked at a bounded number of times.
const SPACE = /\s/;
const closersOf = (s) => {
  const out = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };
  for (let at = s.indexOf('</'); at >= 0; at = s.indexOf('</', at + 1)) {
    const level = s[at + 3];
    if ((s[at + 2] !== 'h' && s[at + 2] !== 'H') || !out[level]) continue;
    let end = at + 4;
    while (end < s.length && SPACE.test(s[end])) end++;
    if (s[end] === '>') out[level].push(at, end + 1);
  }
  return out;
};

// The letters in the longest heading of a block's html (tags dropped, an entity one letter, runs of space one); 0 for none.
// Each heading is what /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1\s*>/gi matched: an <hN to its first '>', then the text to the
// first </hN> of the same level after it. Read in one pass: the regex scanned to the end of the text from every <hN with
// no '>' after it and from every <hN> never closed, which took seconds on a long run of either.
const WORD = /[A-Za-z0-9_]/;
export function headingLength(h) {
  const s = String(h || ''), closers = closersOf(s), next = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  let most = 0, gt = -1;
  for (let lt = s.indexOf('<'); lt >= 0;) {
    const level = s[lt + 2];
    let end = -1;
    if ((s[lt + 1] === 'h' || s[lt + 1] === 'H') && closers[level] && (lt + 3 >= s.length || !WORD.test(s[lt + 3]))) {
      // The first '>' after the opener; the openers only move right, so this does too.
      if (gt < lt + 3) gt = s.indexOf('>', lt + 3);
      if (gt < 0) break;
      const list = closers[level];
      let k = next[level];
      while (k < list.length && list[k] <= gt) k += 2;
      next[level] = k;
      if (k < list.length) {
        most = Math.max(most, letters(s.slice(gt + 1, list[k])));
        end = list[k + 1];
      }
    }
    lt = s.indexOf('<', end < 0 ? lt + 1 : end);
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
