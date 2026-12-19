// A block or a group held in a desktop move and let go over another section's grid lands in that section. Ours, not
// read on the oracle. While held there, that section shows its hover outline and a target ring at the cell under the
// held block's top left, kept inside the columns as a dropped picture is (picture-drop.js); its rows grow to hold it.
// The Mobile view keeps today's rule: the block stays in its own section.
// Alt+Shift+PageUp and Alt+Shift+PageDown move the selection into the section above or below the same way (keyAreas).
import { LAST_LINE } from './render.js';
import { dropCell, placeArea } from './picture-drop.js';
import { closeUp, followNewBlock } from './phone-order.js';

const SECTION = 'section.page-section[data-section-id]';
const OUTLINE = 'rgb(72, 148, 255)'; // the section chrome's hover outline (editor-shell.css .sc-outline)

// The other section under the pointer, with where each held block lands there, or null. Draws the outline and the ring
// there, and hides the own section's ring meanwhile. g: the move gesture; measure(fe): the grid's measure (editor.js).
export function heldAcross(doc, g, e, view, measure) {
  if (view !== 'desktop') { clearAcross(doc, g); return null; }
  // Each grid's box at the first move, in page coordinates: the held section's grid grows after the held block (editor.js
  // updateMove) and pushes the sections below it away from the pointer, so a section is found where it was at the start.
  const W = doc.defaultView, y = e.clientY + W.scrollY;
  g.grids0 ??= [...doc.querySelectorAll(SECTION)].map((s) => {
    const r = s.querySelector('.fluid-engine')?.getBoundingClientRect();
    return r && { sid: s.dataset.sectionId, left: r.left, right: r.right, top: r.top + W.scrollY, bottom: r.bottom + W.scrollY };
  }).filter(Boolean);
  const at = g.grids0.find((q) => q.sid !== g.sid && e.clientX >= q.left && e.clientX < q.right && y >= q.top && y < q.bottom);
  const sec = at && [...doc.querySelectorAll(SECTION)].find((s) => s.dataset.sectionId === at.sid);
  const fe = sec?.querySelector('.fluid-engine');
  if (!fe) { clearAcross(doc, g); return null; }
  const sid = at.sid;
  if (g.across && g.across.sid !== sid) clearAcross(doc, g);
  const m = measure(fe);
  const pushed = fe.getBoundingClientRect().top + W.scrollY - at.top; // how far the held section's growth moved this grid
  const held = [[g.bid, g.orig], ...g.more.map((o) => [o.id, o.orig])];
  const box = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...held.map(([, a]) => a[k])));
  // The cell under the held block's top left, on the grid where it was; the group's box keeps the held block's place in it.
  const [row, col] = dropCell(m, e.clientX - g.grabX, e.clientY - g.grabY + pushed);
  const to = placeArea([row - (g.orig[0] - box[0]), col - (g.orig[1] - box[1])], box, LAST_LINE.desktop, Infinity);
  const dr = to[0] - box[0], dc = to[1] - box[1];
  let ring = fe.querySelector(':scope > .fe-across-ring');
  if (!ring) {
    ring = doc.createElement('div');
    ring.className = 'fe-marks fe-transform-indicator fe-across-ring';
    ring.innerHTML = '<i class="fe-marks-in"></i>';
    fe.style.gridAutoRows = `${m.rowMin}px`; // rows below the section's own, for a ring that reaches past them
    fe.append(ring);
  }
  ring.style.gridArea = to.join(' / ');
  let line = doc.querySelector('.fe-across-outline');
  if (!line) {
    line = doc.createElement('div');
    line.className = 'fe-across-outline';
    Object.assign(line.style, { position: 'fixed', boxSizing: 'border-box', border: `3px solid ${OUTLINE}`, pointerEvents: 'none', zIndex: '2147483000' });
    doc.body.append(line);
  }
  const r = sec.getBoundingClientRect();
  Object.assign(line.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  if (g.tind) g.tind.style.visibility = 'hidden';
  g.across = { sid, areas: new Map(held.map(([id, a]) => [id, [a[0] + dr, a[1] + dc, a[2] + dr, a[3] + dc]])) };
  return g.across;
}

// The outline and the ring go, and the own ring comes back.
export function clearAcross(doc, g) {
  doc.querySelector('.fe-across-outline')?.remove();
  for (const el of doc.querySelectorAll('.fe-across-ring')) { el.parentElement.style.gridAutoRows = ''; el.remove(); }
  if (g?.tind) g.tind.style.visibility = '';
  if (g) g.across = null;
}

// The let go: the held blocks leave `from` and land in `to` on g.across's areas, on top of its blocks, their phone places
// at the end of its phone stack (or where followNewBlock puts them, while it follows the desktop). False when a held
// block is not one of the section's own (a stack's child), and nothing changes. The commit closes up a phone stack that
// follows the desktop (editor.js phoneFollowsMove); a saved section's is closed up here.
export const landAcross = (g, from, to) => moveAcross([g.bid, ...g.more.map((o) => o.id)], g.across.areas, from, to);

// The blocks of `from` with the ids `ids`, each the first block with its id (undefined for one not there), as a find per id
// gave. That find read the section's blocks again for each id, so moving every block of a big section took the square of
// its block count (16,000 blocks about 0.35 s for the key and as long again for the move). The blocks are now read once,
// only as far as an id not yet seen needs, each first id kept in a map; NaN matches no block, as === found none, and
// blocks that are not an array are still searched by their own find.
const blocksOf = (ids, from) => {
  const first = new Map();
  let read = 0;
  return ids.map((id) => {
    if (id === id && first.has(id)) return first.get(id);
    const all = from.blocks;
    if (!Array.isArray(all)) return from.blocks.find((b) => b.id === id);
    while (read < all.length) {
      const b = all[read++];
      if (!first.has(b.id)) first.set(b.id, b);
      if (b.id === id) return b;
    }
    return undefined;
  });
};

// The transfer both ways share: the blocks `ids` leave `from` and land in `to`, each on its desktop area in `areas` (id to area).
export function moveAcross(ids, areas, from, to) {
  const blocks = blocksOf(ids, from);
  if (blocks.some((b) => !b)) return false;
  const gone = blocks.map((b) => b.layout.mobile.area), held = new Set(blocks);
  from.blocks.splice(0, from.blocks.length, ...from.blocks.filter((b) => !held.has(b)));
  if (from.phoneFollows == null) closeUp(from, gone);
  const top = (name) => Math.max(0, ...to.blocks.map((b) => b.layout[name].z || 0));
  let zd = top('desktop'), zm = top('mobile'), end = Math.max(1, ...to.blocks.map((b) => b.layout.mobile.area[2]));
  for (const b of [...blocks].sort((p, q) => (p.layout.desktop.z || 0) - (q.layout.desktop.z || 0))) {
    const d = b.layout.desktop, p = b.layout.mobile, h = p.area[2] - p.area[0];
    d.area = [...areas.get(b.id)];
    d.z = ++zd;
    p.z = ++zm;
    p.area = [end, p.area[1], end + h, p.area[3]];
    end += h;
    if (to.phoneFollows) followNewBlock(to, b);
    to.blocks.push(b);
  }
  to.rows.desktop = Math.max(to.rows.desktop, ...to.blocks.map((b) => b.layout.desktop.area[2] - 1));
  to.rows.mobile = Math.max(to.rows.mobile, ...to.blocks.map((b) => b.layout.mobile.area[2] - 1));
  return true;
}

// Alt+Shift+PageUp and Alt+Shift+PageDown: -1 the section above, 1 the one below, else 0.
export const acrossKey = (e) => (e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey ? { PageUp: -1, PageDown: 1 }[e.key] || 0 : 0);

// Where the blocks `ids` of `from` land in `to` by the key: the same columns, the group's top on `to`'s first free row (below
// its blocks), kept inside the columns as the let go's ring is. Null when one is not the section's own (a stack's child).
export function keyAreas(ids, from, to) {
  const held = blocksOf(ids, from);
  if (held.some((b) => !b)) return null;
  const as = held.map((b) => b.layout.desktop.area);
  const box = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...as.map((a) => a[k])));
  const free = Math.max(1, ...to.blocks.map((b) => b.layout.desktop.area[2]));
  const at = placeArea([free, box[1]], box, LAST_LINE.desktop, Infinity);
  const dr = at[0] - box[0], dc = at[1] - box[1];
  return new Map(ids.map((id, k) => [id, [as[k][0] + dr, as[k][1] + dc, as[k][2] + dr, as[k][3] + dc]]));
}
