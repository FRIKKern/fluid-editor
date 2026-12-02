// Removing the selected block or group in one undo step: Delete's step (the key, the block menu's Delete, the group toolbar's Remove), and Cmd+X's after it copies them to the block clip
// (ours: the oracle's right-click menu shows no Cut). Undo brings the blocks back; the clip stays as cut.
// removed: told 'Removed 2 blocks' after the step, for the note with its Undo (undo-toast.js).
export function removeSelection(sel, { snapshot, removeOne, unselect, render, commit, removed }, cut = false) {
  const before = snapshot();
  const ids = [sel.bid, ...(sel.more || [])];
  for (const id of ids) removeOne(sel.sid, id);
  unselect();
  render(sel.sid);
  const n = ids.length, gone = `Removed ${n} block${n > 1 ? 's' : ''}`;
  commit(before, cut ? (n > 1 ? `Cut ${n} blocks` : 'Cut a block') : gone);
  removed?.(gone);
}
