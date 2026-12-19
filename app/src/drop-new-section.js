// A block or a group held in a desktop drag over the line between two sections, or the line under the last one (from
// another section: under its own last section a drag down grows it), shows a
// 'New section' slot there; let go, a blank section takes that place holding the held blocks at their own columns from
// row 1, with the old section's background and colours, in one undo step. Ours, not read on the oracle. The Mobile view keeps today's rule.
import { clearAcross } from './drag-across.js';

const SECTION = 'section.page-section[data-section-id]';
const OUTLINE = 'rgb(72, 148, 255)'; // the section chrome's hover outline, as drag-across.js draws it
export const GAP_BAND = 12; // px either side of the line
export const NEW_SECTION_LABEL = 'Moved to a new section';

// rects: the sections' boxes top to bottom ({ top, bottom }). The index the new section takes (1 to rects.length: between
// rects[k - 1] and rects[k], or after the last), or -1 when y is not within GAP_BAND of a line.
export function gapAt(rects, y) {
  for (let k = 1; k <= rects.length; k++) {
    const line = k < rects.length ? (rects[k - 1].bottom + rects[k].top) / 2 : rects[k - 1].bottom;
    if (Math.abs(y - line) <= GAP_BAND) return k;
  }
  return -1;
}

// While held: the slot under the pointer, as { after: the section id it follows }, else null. open(sid): an editable section.
export function heldGap(doc, g, e, view, open) {
  const secs = view === 'desktop' ? [...doc.querySelectorAll(SECTION)].filter((s) => open(s.dataset.sectionId)) : [];
  // The held block's section stands at its height before the drag: its grid follows the held block down (HOLD.json), which
  // would push the line below it away from the pointer; held on the line, the grid goes back (updateMove).
  const i = secs.findIndex((s) => s.dataset.sectionId === g.sid), grown = i < 0 || g.secH0 == null ? 0 : Math.max(0, secs[i].getBoundingClientRect().height - g.secH0);
  const rects = secs.map((s, n) => { const r = s.getBoundingClientRect(); return n < i || !grown ? r : { left: r.left, width: r.width, top: n > i ? r.top - grown : r.top, bottom: r.bottom - grown }; });
  const k = gapAt(rects, e.clientY);
  // Under the held block's own section when it is the last, a drag down grows that section, as on the oracle (HOLD.json,
  // CAP-DESKMOVE5 t5 and CAP-DESKMOVE9 v4 in neworder-check): no slot there.
  if (k < 0 || (k === rects.length && secs[k - 1].dataset.sectionId === g.sid)) { clearGap(doc, g); return null; }
  let slot = doc.querySelector('.fe-gap-slot');
  if (!slot) {
    slot = doc.createElement('div');
    slot.className = 'fe-gap-slot';
    slot.textContent = 'New section';
    Object.assign(slot.style, { position: 'fixed', boxSizing: 'border-box', height: '40px', border: `2px dashed ${OUTLINE}`, background: 'rgba(72, 148, 255, 0.12)', color: OUTLINE, font: '600 13px/36px sans-serif', textAlign: 'center', pointerEvents: 'none', zIndex: '2147483000' });
    doc.body.append(slot);
  }
  const r = rects[k - 1], line = k < rects.length ? (r.bottom + rects[k].top) / 2 : r.bottom;
  Object.assign(slot.style, { left: `${r.left}px`, width: `${r.width}px`, top: `${line - 20}px` });
  if (g.across) clearAcross(doc, g); // the slot wins over the section beside it
  if (g.tind) g.tind.style.visibility = 'hidden';
  g.gap = { after: secs[k - 1].dataset.sectionId };
  return g.gap;
}

// The slot goes, and the own ring comes back.
export function clearGap(doc, g) {
  doc.querySelector('.fe-gap-slot')?.remove();
  if (g?.gap && g.tind) g.tind.style.visibility = '';
  if (g) g.gap = null;
}

// The new section's areas: each held block's, moved up so the group's top is row 1, columns kept. Null when one of ids
// is not a block of `from` itself (a stack's child). Each id is looked up in a map of the blocks' ids, not by a walk
// of every block: a group of 40,000 held blocks took about 2.6 s. The map keeps each id's first block, as that walk did,
// and stops at a missing block, where the walk for an id not found before it would throw.
export function newSectionAreas(ids, from) {
  let at = null, gap = -1, blocks;
  const read = () => {
    blocks = from.blocks;
    at = new Map();
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (b == null) { gap = i; break; }
      const id = b.id;
      if (!at.has(id)) at.set(id, b);
    }
  };
  // Read when the first id is looked up, as the walk was; anything but a list of blocks is walked as before. NaN is no
  // block's id to ===; past a missing block the walk reads it and throws, so this does too.
  const find = (id) => {
    if (!at) { if (!Array.isArray(from.blocks)) return from.blocks.find((b) => b.id === id); read(); }
    return id === id && at.has(id) ? at.get(id) : gap < 0 ? undefined : blocks[gap].id;
  };
  const as = ids.map((id) => find(id)?.layout.desktop.area);
  if (as.some((a) => !a)) return null;
  const dr = 1 - Math.min(...as.map((a) => a[0]));
  return new Map(ids.map((id, k) => [id, [as[k][0] + dr, as[k][1], as[k][2] + dr, as[k][3]]]));
}

// The blank section `blank` dressed as `from`: its theme and every background setting.
export function dressLike(blank, from) {
  for (const [k, v] of Object.entries(from)) if (k === 'theme' || /^bg[A-Z]/.test(k)) blank[k] = structuredClone(v);
  return blank;
}
