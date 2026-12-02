// Duplicate on a group, from the group toolbar, Cmd+D or the block menu: every member is copied and the copies are
// selected as a group, the first-picked block's copy first, as a pasted group is, so they drag off together. Ours.

// duplicateOne(id, suffix) adds a copy of the block and returns its id. Returns the selection.
export function duplicateGroup(sid, ids, duplicateOne) {
  const copies = ids.map((id, n) => duplicateOne(id, ids.length > 1 ? `-${n}` : ''));
  return { sid, bid: copies[0], ...(copies.length > 1 && { more: copies.slice(1) }) };
}
