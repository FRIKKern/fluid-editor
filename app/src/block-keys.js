// Enter or Space on a focused block that is not selected selects it, as a press does; Enter on a selected Text opens its
// text, as a double-click does. Only the block itself, not a field or button inside it, and no modifier key. Not read on
// the oracle: a keyboard way to reach the arrow moves, resize, Delete and the toolbar.
export function blockKeyAction(e, sel, typeOf) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || (e.key !== 'Enter' && e.key !== ' ')) return null;
  const blk = e.target;
  if (!blk?.matches?.('.fe-block')) return null;
  const bid = blk.dataset.blockId;
  if (sel?.bid !== bid || sel.more?.length) return 'select';
  return e.key === 'Enter' && typeOf(bid) === 'text' ? 'open' : null;
}
