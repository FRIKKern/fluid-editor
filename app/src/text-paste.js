// Text pasted from another app onto the page, with nothing being written, no field focused and no block copied, becomes
// a new Text block: in the selected block's section, else the one under the pointer, at the first free place 6 columns
// wide from the section's top, holding the text cleaned as a paste into a text is (paste.js). Ours, not read on the
// oracle (its clipboard did not reach the page in the probe, U11). A paste carrying a block Copy's mark, or no words
// with a block copied, pastes the block clip instead (block-clip.js). A picture file on the clipboard goes first, as an
// Image block at the first free place its size fits (picture-drop.js pastePicture).
import { pastesClip } from './block-clip.js';
import { pastePicture } from './picture-drop.js';
import { cleanPaste } from './paste.js';
import { LAST_LINE } from './render.js';

const W = 6, H = 2;

// The first desktop area W by H, row by row from the top and left to right, that no block's area overlaps.
export function freeArea(blocks, w = W, h = H) {
  const areas = blocks.map((b) => b.layout.desktop.area);
  const bottom = Math.max(1, ...areas.map((a) => a[2]));
  for (let r = 1; r < bottom; r++) {
    for (let c = 2; c + w <= LAST_LINE.desktop - 1; c++) {
      if (!areas.some(([r0, c0, r1, c1]) => r < r1 && r0 < r + h && c < c1 && c0 < c + w)) return [r, c, r + h, c + w];
    }
  }
  return [bottom, 2, bottom + h, 2 + w];
}

// ed: { off() no paste onto the page now (text being written, a gesture, Preview), to() the section id or null,
// section(sid), add(sid, fill) Add Block's new Text, selected, given to fill(block), drawn, one undo step,
// clip(sid) paste the block clip there, one undo step, came() a paste event came, so Cmd+V's own fallback stands down,
// picture: picture-drop.js's ed, for a pasted picture file }.
export function bindTextPaste(doc, ed) {
  doc.addEventListener('paste', (e) => {
    ed.came();
    if (e.defaultPrevented || ed.off() || e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
    const sid = ed.to(), s = sid && ed.section(sid), dt = e.clipboardData;
    if (!s) return;
    if (pastesClip(dt)) { e.preventDefault(); ed.clip(sid); return; }
    if (!dt) return;
    const file = dt.files?.[0];
    if (file) {
      e.preventDefault();
      pastePicture(ed.picture, sid, file, (b, sec) => {
        const [r0, c0, r1, c1] = b.layout.desktop.area, area = freeArea(sec.blocks.filter((o) => o !== b), c1 - c0, r1 - r0);
        b.layout.desktop.area = area;
        sec.rows.desktop = Math.max(sec.rows.desktop, area[2] - 1);
      });
      return;
    }
    const html = cleanPaste(doc, dt.getData('text/html'), dt.getData('text/plain')).map((n) => n.outerHTML).join('');
    if (!html) return;
    e.preventDefault();
    const rows = s.rows.desktop, area = freeArea(s.blocks);
    ed.add(sid, (b) => {
      b.html = html;
      b.layout.desktop.area = area;
      s.rows.desktop = Math.max(rows, area[2] - 1);
    });
  });
}
