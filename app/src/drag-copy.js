// Alt (Option) held at a block's press makes the drag a copy: on the let go each moved block stays where it was, and
// a copy of it lands where the drag left it, with a new id, at the front, and the copies are selected. A group copies
// every member, keeping their places relative to each other. Ours, not read on the oracle.
export const DRAG_COPY_LABEL = 'Duplicated a block by dragging';

// moves: the held block first, then the group's other members, each { id, target } (target null: it stays put).
// copy(id, suffix) adds a copy of the block and returns its id; place(id, area) puts it at area, in front of the rest.
// Returns the selection: the held block's copy, the others' copies with it.
export function dropCopies(sid, moves, { copy, place }) {
  const ids = moves.map(({ id, target }, n) => {
    const cid = copy(id, moves.length > 1 ? `-${n}` : '');
    if (target) place(cid, target);
    return cid;
  });
  return { sid, bid: ids[0], ...(ids.length > 1 && { more: ids.slice(1) }) };
}
