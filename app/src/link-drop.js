// A link or picture dragged from another browser tab and dropped on a section adds a block at the cell under the drop:
// a picture's address (or a dragged picture) an Image showing it, a YouTube or Vimeo address a Video playing it, any
// other web address a Button labelled with the link's own words, else the site's name, linking there. Each keeps the
// size its kind is added with, inside the section's columns, one undo step. An address safeUrl refuses adds nothing.
// Ours, not read on the oracle. Files are picture-drop.js's and page-file.js's.
import { dropCell, placeArea } from './picture-drop.js';
import { linkBlock } from './text-paste.js';
import { safeUrl } from './markdown.js';
import { LAST_LINE } from './render.js';

const WEB = /^https?:\/\/\S+$/i;
const web = (u) => { const t = String(u || '').trim(); return WEB.test(t) && safeUrl(t) ? t : null; };

// What a drop's data makes: [name, fill(block)] for Add Block, or null. dt: getData(type); parse(html) a document.
export function droppedLink(dt, parse) {
  const list = (dt.getData('text/uri-list') || '').split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith('#'));
  const html = dt.getData('text/html') || '', page = html ? parse(html) : null;
  const a = page?.querySelector('a[href]'), img = page?.querySelector('img[src]');
  // A picture dragged by itself, not inside a link: its own address.
  const pic = !a && web(img?.getAttribute('src'));
  if (pic) return ['Image', (b) => { b.src = pic; delete b.empty; }];
  const url = web(list) || web(a?.getAttribute('href')) || (!list && web(dt.getData('text/plain')));
  if (!url) return null;
  const known = linkBlock(url);
  if (known) return known;
  const words = a && web(a.getAttribute('href')) === url ? a.textContent.replace(/\s+/g, ' ').trim() : '';
  let site = '';
  try { site = new URL(url).hostname.replace(/^www\./i, ''); } catch { return null; }
  const label = words || site;
  return ['Button', (b) => { b.label = label; b.href = url; }];
}

// ed: { off() the canvas takes no drop now, sectionOf(sid) the grid's measure or null, hover(sid),
// add(sid, fill, name) Add Block's new block of that name, selected, given to fill(block, section, view), drawn, one undo step }.
export function bindLinkDrop(doc, ed) {
  let inside = false; // a drag that began on this page is not one from another tab
  doc.addEventListener('dragstart', () => { inside = true; });
  doc.addEventListener('dragend', () => { inside = false; });
  const linky = (e) => {
    const types = [...(e.dataTransfer?.types || [])];
    return !inside && !types.includes('Files') && (types.includes('text/uri-list') || types.includes('text/html'));
  };
  const sidOf = (e) => (e.target.closest?.('input, textarea, select, [contenteditable="true"]') ? null : e.target.closest?.('section.page-section[data-section-id]')?.dataset.sectionId || null);
  doc.addEventListener('dragover', (e) => {
    if (!linky(e) || ed.off()) return;
    const sid = sidOf(e);
    if (!sid) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    ed.hover(sid);
  });
  doc.addEventListener('drop', (e) => {
    if (!linky(e) || ed.off() || e.defaultPrevented) return;
    const sid = sidOf(e), m = sid && ed.sectionOf(sid);
    if (!m) return;
    e.preventDefault();
    const made = droppedLink(e.dataTransfer, (html) => new DOMParser().parseFromString(html, 'text/html'));
    if (!made) return;
    const [name, fill] = made, cell = dropCell(m, e.clientX, e.clientY);
    ed.add(sid, (b, s, bp) => {
      fill(b);
      if (bp !== 'desktop') return;
      b.layout.desktop.area = placeArea(cell, b.layout.desktop.area, LAST_LINE.desktop, Math.max(s.rows.desktop, cell[0] + b.layout.desktop.area[2] - b.layout.desktop.area[0] - 1));
      s.rows.desktop = Math.max(s.rows.desktop, ...s.blocks.map((o) => o.layout.desktop.area[2] - 1));
    }, name);
  });
}
