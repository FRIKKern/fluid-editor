// Shift+ArrowUp is Move Forward and Shift+ArrowDown Move Backward, as the toolbar's tips name them (TOOLBARS.json); on the
// oracle Shift+ArrowDown leaves the block's area and takes one undo step, Shift+ArrowRight takes none (KEYS.json).
// Shift+ArrowLeft and Shift+ArrowRight do nothing. Not read: the z values after the key, a group, the phone view.
// Alt+Shift+ArrowUp is Arrange's Move to front and Alt+Shift+ArrowDown its Move to back (ours, not read on the oracle).
export function zKeyStep(e) {
  if (!e.shiftKey || e.metaKey || e.ctrlKey) return null;
  if (e.altKey) return e.key === 'ArrowUp' ? 'front' : e.key === 'ArrowDown' ? 'back' : null;
  return e.key === 'ArrowUp' ? 'forward' : e.key === 'ArrowDown' ? 'backward' : null;
}

// The ids to take to the front or back one by one, so a group keeps its own order: the backmost first to the front,
// the frontmost first to the back. None when the selection is already there, as the Arrange menu greys those rows.
// The ids go in a Set once (each block asked ids.includes, so a long pick in a long section took the square of its
// length); anything but a plain array keeps its own includes, as before.
export function zEndOrder(blocks, ids, step, zOf) {
  const picked = Array.isArray(ids) && ids.includes === Array.prototype.includes ? ((set) => (id) => set.has(id))(new Set(ids)) : (id) => ids.includes(id);
  const mine = blocks.filter((b) => picked(b.id)), rest = blocks.filter((b) => !picked(b.id));
  const front = step === 'front';
  if (!rest.length || (front ? Math.min(...mine.map(zOf)) >= Math.max(...rest.map(zOf)) : Math.max(...mine.map(zOf)) <= Math.min(...rest.map(zOf)))) return [];
  return mine.sort((x, y) => (front ? zOf(x) - zOf(y) : zOf(y) - zOf(x))).map((b) => b.id);
}

// Arrange from the block menu on a selection: the steps that move it, each { id, how } for one block or { ids, how } for a
// group's one step forward or backward. Front and back take the members one by one in zEndOrder, so the group keeps its own
// order; forward and backward take the group as Shift+ArrowUp and Shift+ArrowDown do (J14; ours, not read on the oracle).
export function groupArrange(blocks, ids, how, z) {
  if (how === 'front' || how === 'back') return zEndOrder(blocks, ids, how, z).map((id) => ({ id, how }));
  return ids.length > 1 ? [{ ids, how }] : [{ id: ids[0], how }];
}

// The Arrange rows' grey state for a selection: top when the whole group is already at the front, bottom at the back.
export function arrangeEnds(blocks, ids, z) {
  return { top: !zEndOrder(blocks, ids, 'front', z).length, bottom: !zEndOrder(blocks, ids, 'back', z).length };
}
