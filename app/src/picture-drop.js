// A picture file dropped from the computer on a section adds an Image block at the cell under the drop.
// Ours, not read on the oracle. The size and type are refused as Add an Image's Replace refuses them. A new Image's alt
// text is the description saved inside the file (picture-meta.js); a replaced Image keeps its own.
import { LAST_LINE } from './render.js';
import { keepTint } from './image-tint.js';
import { isPageDrop } from './page-file.js';
import { isTextDrop } from './text-drop.js';
import { readDescription } from './picture-meta.js';

const PICTURE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
export const MAX_PICTURE = 20 * 1024 * 1024;

// The grid line at or before a point: the track it falls in, from a measure() of the section's grid.
const lineAt = (starts, v) => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= v) i++; return i + 1; };
export function dropCell(m, x, y) {
  const rowStart = [];
  let top = m.r.top;
  for (const h of m.rows) { rowStart.push(top); top += h + m.rg; }
  return [lineAt(rowStart, y), lineAt(m.colStart, x)];
}
// The block's area with its top left at the cell, kept inside the section's columns and rows.
export function placeArea([row, col], [r0, c0, r1, c1], lastLine, rows) {
  const w = c1 - c0, h = r1 - r0;
  const c = Math.max(2, Math.min(col, lastLine - 1 - w));
  const r = Math.max(1, Math.min(row, rows - h + 1));
  return [r, c, r + h, c + w];
}
export const pictureRefusal = (file) => (file.size > MAX_PICTURE ? 'That picture is over 20 MB' : PICTURE_TYPES.includes(file.type) ? null : 'That file is not a picture');

// ed: { off() the canvas takes no drop now, sectionOf(sid) the grid's measure or null, hover(sid), read(file) a picture
// or null, refuse(text), add(sid, fill) Add Block's new Image, selected, given to fill(block, section, view) and drawn, one undo step,
// addMany(sid, fills) one new Image per fill, in order, selected together, one undo step, isImage(sid, bid),
// replace(sid, bid, fill) the Image's picture changed by fill(block) as its panel's Replace does, selected, one undo step }.
// hover(sid, bid) outlines the Image block a picture would replace, else the section (bid null).
// On the phone the new block keeps the place the phone stack gives it, as Add Block's does.
export function bindPictureDrop(doc, ed) {
  // A page file (.json) is page-file.js's to open, and text files are text-drop.js's, not a picture.
  const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes('Files') && !isPageDrop(e) && !isTextDrop(e);
  const sidOf = (e) => e.target.closest?.('section.page-section[data-section-id]')?.dataset.sectionId || null;
  // The Image block under the drop: the target's, else the topmost block at the point (a ring drawn over it).
  const BLOCK = '.fe-block[data-block-id]';
  const imageOf = (e, sid) => {
    const el = e.target.closest?.(BLOCK) || [...(doc.elementsFromPoint?.(e.clientX, e.clientY) || [])].find((n) => n.matches(BLOCK));
    const bid = el?.closest('section.page-section')?.dataset.sectionId === sid ? el.dataset.blockId : null;
    return bid && ed.isImage(sid, bid) ? bid : null;
  };
  doc.addEventListener('dragover', (e) => {
    if (!hasFiles(e) || ed.off()) return;
    e.preventDefault(); // else the browser opens the file in the frame
    const sid = sidOf(e);
    e.dataTransfer.dropEffect = sid ? 'copy' : 'none';
    if (sid) ed.hover(sid, e.dataTransfer.items?.length > 1 ? null : imageOf(e, sid));
  });
  doc.addEventListener('drop', async (e) => {
    if (!hasFiles(e) || ed.off()) return;
    e.preventDefault();
    const sid = sidOf(e), files = [...(e.dataTransfer.files || [])], m = sid && ed.sectionOf(sid);
    if (!m || !files.length) return;
    const cell = dropCell(m, e.clientX, e.clientY);
    if (files.length > 1) { await dropMany(ed, sid, files, cell); return; }
    const file = files[0];
    const no = pictureRefusal(file);
    if (no) { ed.refuse(no); return; }
    const bid = imageOf(e, sid);
    const pic = await ed.read(file);
    if (!pic) { ed.refuse('That file is not a picture'); return; }
    // On an Image block: its picture replaced, its place, size, crop shape, design and link kept.
    if (bid && ed.isImage(sid, bid)) {
      ed.replace(sid, bid, (b) => { Object.assign(b, { src: pic.src, aspect: pic.aspect, filename: file.name }); keepTint(b, 'tint', pic.tint); delete b.empty; });
      return;
    }
    const alt = await readDescription(file); // the file's own description, set in the add's one undo step
    ed.add(sid, (b, s, bp) => {
      Object.assign(b, { src: pic.src, aspect: pic.aspect, filename: file.name }); keepTint(b, 'tint', pic.tint);
      if (alt) b.alt = alt;
      delete b.empty;
      if (bp !== 'desktop') return;
      b.layout.desktop.area = placeArea(cell, b.layout.desktop.area, LAST_LINE.desktop, s.rows.desktop);
      s.rows.desktop = Math.max(s.rows.desktop, ...s.blocks.map((o) => o.layout.desktop.area[2] - 1));
    });
  });
}

// Several files dropped at once: one Image block per picture, the first at the drop cell, each next one to the right
// of the one before, and past the last column on the next rows below the ones placed. A file that is not a picture or
// is over 20 MB is skipped and named in the note. All in ed.addMany's one undo step, selected together.
async function dropMany(ed, sid, files, cell) {
  const pics = [], skipped = [];
  for (const file of files) {
    const no = pictureRefusal(file), pic = !no && await ed.read(file);
    if (pic) pics.push({ file, pic, alt: await readDescription(file) });
    else skipped.push(`${file.name} ${no === 'That picture is over 20 MB' ? 'is over 20 MB' : 'is not a picture'}`);
  }
  if (!pics.length) { ed.refuse(`Nothing added, ${skipped.join(', ')}`); return; }
  const place = placeInRow(cell);
  ed.addMany(sid, pics.map(({ file, pic, alt }) => (b, s, bp) => {
    Object.assign(b, { src: pic.src, aspect: pic.aspect, filename: file.name }); keepTint(b, 'tint', pic.tint);
    if (alt) b.alt = alt;
    delete b.empty;
    if (bp === 'desktop') place(b, s);
  }));
  if (skipped.length) ed.refuse(`${pics.length} added, ${skipped.join(', ')}`);
}

// place(block, section) for blocks dropped together: the first at the cell, each next one to the right of the one before,
// and past the last column on the next rows below the ones placed; the section's desktop rows grown to hold them.
export function placeInRow(cell) {
  let at = cell, rowEnd = 0;
  return (b, s) => {
    const [r0, c0, r1, c1] = b.layout.desktop.area, w = c1 - c0;
    if (at[1] + w > LAST_LINE.desktop - 1 && at[1] !== cell[1]) at = [rowEnd, cell[1]];
    const area = placeArea(at, b.layout.desktop.area, LAST_LINE.desktop, Math.max(s.rows.desktop, at[0] + r1 - r0 - 1));
    b.layout.desktop.area = area;
    rowEnd = Math.max(rowEnd, area[2]);
    at = [area[0], area[3]];
    s.rows.desktop = Math.max(s.rows.desktop, ...s.blocks.map((o) => o.layout.desktop.area[2] - 1));
  };
}

// A picture pasted from the clipboard (a screenshot, Copy Image) with pasted text's rules (text-paste.js): the file is
// refused as a dropped one is, else Add Block's Image holds it, placed by place(block, section). ed as bindPictureDrop's.
export async function pastePicture(ed, sid, file, place) {
  const no = pictureRefusal(file);
  if (no) { ed.refuse(no); return; }
  const pic = await ed.read(file);
  if (!pic) { ed.refuse('That file is not a picture'); return; }
  const alt = await readDescription(file);
  ed.add(sid, (b, s) => {
    Object.assign(b, { src: pic.src, aspect: pic.aspect, filename: file.name }); keepTint(b, 'tint', pic.tint);
    if (alt) b.alt = alt;
    delete b.empty;
    place(b, s);
  });
}
