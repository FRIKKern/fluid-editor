// The ids of the blocks shown in the view, in layout order: by top row, then left column, then their order in the section.
export function layoutOrder(blocks, lay) {
  return (blocks || []).filter((b) => lay(b)?.area && !lay(b).hidden)
    .map((b, k) => ({ id: b.id, a: lay(b).area, k }))
    .sort((p, q) => p.a[0] - q.a[0] || p.a[1] - q.a[1] || p.k - q.k)
    .map((x) => x.id);
}

// Tab and Shift+Tab on a selected block: the next or previous block of its section in reading order, by top row, then
// left column, in the view on screen (its phone rows in Mobile). Blocks hidden in the view, or with no place in it, are
// left out; a stack's children are not in the section's list. Past the section's last block (before its first) Tab goes
// to the first (last) block of the next (previous) section that shows one, so the walk leaves the section instead of going
// round (scout 6 slice 4). Ours, not read on the oracle.
// sections: the editable sections shown, in page order; lay(b) the block's layout in the view; current the block the order
// starts from. { sid, bid } to go to; 'out' past the page's last (before its first) block, where the browser's own order
// takes the focus on, to the top bar for Shift+Tab; null when current is not in its section's order.
export function tabStep(sections, lay, sid, current, back = false) {
  const at = sections.findIndex((s) => s.id === sid), order = layoutOrder(sections[at]?.blocks, lay), here = order.indexOf(current);
  if (here < 0) return null;
  const next = order[here + (back ? -1 : 1)];
  if (next) return { sid, bid: next };
  for (let i = at + (back ? -1 : 1); i >= 0 && i < sections.length; i += back ? -1 : 1) {
    const there = layoutOrder(sections[i].blocks, lay);
    if (there.length) return { sid: sections[i].id, bid: back ? there.at(-1) : there[0] };
  }
  return 'out';
}

// The block Tab starts from: a keydown with Tab alone (Shift for back) on a selected block that has the focus. While a
// group is picked Tab only walks the focus over the blocks, so Shift+Enter can take one out of it or add one (J14). A
// field, button or text inside the block keeps its own Tab.
export function tabFrom(e, sel) {
  if (e.key !== 'Tab' || e.metaKey || e.ctrlKey || e.altKey || !sel || sel.more?.length) return null;
  const blk = e.target;
  if (!blk?.matches?.('.fe-block')) return null;
  const bid = blk.dataset.blockId;
  return bid === sel.bid || sel.more?.includes(bid) ? sel.bid : null;
}
