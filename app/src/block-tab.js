// The ids of the blocks shown in the view, in layout order: by top row, then left column, then their order in the section.
export function layoutOrder(blocks, lay) {
  return (blocks || []).filter((b) => lay(b)?.area && !lay(b).hidden)
    .map((b, k) => ({ id: b.id, a: lay(b).area, k }))
    .sort((p, q) => p.a[0] - q.a[0] || p.a[1] - q.a[1] || p.k - q.k)
    .map((x) => x.id);
}

// Tab and Shift+Tab on a selected block: the next or previous block of its section in reading order, by top row, then
// left column, in the view on screen (its phone rows in Mobile), going round. Blocks hidden in the view, or with no
// place in it, are left out; a stack's children are not in the section's list. Ours, not read on the oracle.
// lay(b) is the block's layout in the view; current the block the order starts from. null: no block to go to.
export function nextInOrder(blocks, lay, current, back = false) {
  const order = layoutOrder(blocks, lay);
  const at = order.indexOf(current);
  if (at < 0 || order.length < 2) return null;
  return order[(at + (back ? -1 : 1) + order.length) % order.length];
}

// The block Tab starts from: a keydown with Tab alone (Shift for back) on a selected block that has the focus. A group
// goes on from its first-picked block. A field, button or text inside the block keeps its own Tab.
export function tabFrom(e, sel) {
  if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey || !sel) return null;
  const blk = e.target;
  if (!blk?.matches?.('.fe-block')) return null;
  const bid = blk.dataset.blockId;
  return bid === sel.bid || sel.more?.includes(bid) ? sel.bid : null;
}

// Alt+Tab and Alt+Shift+Tab on a focused block of the selection's section: the focus alone goes to the next or previous
// block in reading order, the selection kept, so Shift+Enter can add that block to it from the keyboard (J14; ours, not
// read on the oracle). Tab alone selects as it goes. The block the focus leaves, or null.
export function focusFrom(e, sel) {
  if (e.key !== 'Tab' || !e.altKey || e.metaKey || e.ctrlKey || !sel) return null;
  const blk = e.target;
  return blk?.matches?.('.fe-block') ? blk.dataset.blockId : null;
}
