// Enter or Space on a focused block that is not selected selects it, as a press does; Enter on a selected Text opens its
// text, as a double-click does. Only the block itself, not a field or button inside it, and no modifier key. Not read on
// the oracle: a keyboard way to reach the arrow moves, resize, Delete and the toolbar. Shift+Enter or Shift+Space adds the
// block to the selection or takes it out, as a Shift-click does (X8, J14): 'toggle'. A block in a section the canvas does not
// edit now (`editable(sid)` false: the page's while Edit Footer is on, footer-edit.js) takes no key, as it takes no press.
export function blockKeyAction(e, sel, typeOf, editable = () => true) {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.key !== 'Enter' && e.key !== ' ')) return null;
  const blk = e.target;
  if (!blk?.matches?.('.fe-block')) return null;
  if (!editable(blk.closest('section')?.dataset.sectionId)) return null;
  const bid = blk.dataset.blockId;
  if (e.shiftKey) return 'toggle';
  if (sel?.bid !== bid || sel.more?.length) return 'select';
  return e.key === 'Enter' && typeOf(bid) === 'text' ? 'open' : null;
}
