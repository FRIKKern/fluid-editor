// Shift+ArrowUp is Move Forward and Shift+ArrowDown Move Backward, as the toolbar's tips name them (TOOLBARS.json); on the
// oracle Shift+ArrowDown leaves the block's area and takes one undo step, Shift+ArrowRight takes none (KEYS.json).
// Shift+ArrowLeft and Shift+ArrowRight do nothing. Not read: the z values after the key, a group, the phone view.
// Alt+Shift+ArrowUp is Arrange's Move to front and Alt+Shift+ArrowDown its Move to back (ours, not read on the oracle).
export function zKeyStep(e) {
  if (!e.shiftKey || e.metaKey || e.ctrlKey) return null;
  if (e.altKey) return e.key === 'ArrowUp' ? 'front' : e.key === 'ArrowDown' ? 'back' : null;
  return e.key === 'ArrowUp' ? 'forward' : e.key === 'ArrowDown' ? 'backward' : null;
}

// zEndOrder's picked ids go in a Set once (each block asked ids.includes, so a long pick in a long section took the square
// of its length). The Set is made at the first block, where includes was first read, so an empty section touches no ids. Only a
// plain array takes it: Array.prototype its own prototype, no includes of its own, the built-in includes, and each id a
// plain value read by index as includes reads it (a hole is undefined; no iterator runs). Anything else keeps its own
// includes, read and called per block as before.
const builtInIncludes = Array.prototype.includes;
function pickedIds(ids) {
  if (!Array.isArray(ids) || Object.getPrototypeOf(ids) !== Array.prototype || Object.getOwnPropertyDescriptor(ids, 'includes') || Array.prototype.includes !== builtInIncludes) return null;
  const set = new Set();
  for (let i = 0; i < ids.length; i++) {
    const own = Object.getOwnPropertyDescriptor(ids, i);
    if (own ? !('value' in own) : i in ids) return null; // a getter, or an index the prototype holds
    set.add(own ? own.value : undefined);
  }
  return set;
}

// The ids to take to the front or back one by one, so a group keeps its own order: the backmost first to the front,
// the frontmost first to the back. None when the selection is already there, as the Arrange menu greys those rows.
export function zEndOrder(blocks, ids, step, zOf) {
  let set;
  const picked = (id) => ((set ??= pickedIds(ids) ?? false) ? set.has(id) : ids.includes(id));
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
