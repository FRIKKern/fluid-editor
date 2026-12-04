import { invertPick, isInvertKey } from './select-invert.js';

// Cmd+A (Ctrl+A on other systems) picks every block of a section that shows in this layout, as a group, as Shift-clicking
// each would (X8, J14): the group outline and toolbar show and the arrow keys move them all. With a block selected it is
// that block's section; with nothing selected, the section under the pointer. Blocks hidden in this layout and a stack's
// children stay out. No undo step. Not while a Text is written in or a field has the keys (the caller returns before
// then for a Text; a field is checked here). Ours, not read on the oracle.
//
// Returns the selection to set ({ sid, bid, more }), or null when the key is not this one or there is nothing to pick:
// then the browser's own Cmd+A goes on.
// Cmd+Shift+A swaps a selection for the section's other blocks (select-invert.js).
export function selectAllPick(e, { sel, hoverSid, section, view, busy }) {
  if (isInvertKey(e)) return busy || e.target?.closest?.('input, textarea, select, [contenteditable="true"]') ? null : invertPick({ sel, section, view });
  if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.code !== 'KeyA' || busy) return null;
  if (e.target?.closest?.('input, textarea, select, [contenteditable="true"]')) return null;
  const sid = sel?.sid || hoverSid;
  const s = sid && section(sid);
  if (!s) return null;
  const ids = s.blocks.filter((b) => b.layout?.[view] && !b.layout[view].hidden).map((b) => b.id);
  if (!ids.length) return null;
  // The block already picked stays the lead, so the toolbar keeps its place; a stack child picked from Layers gives way.
  const lead = ids.includes(sel?.bid) ? sel.bid : ids[0];
  return { sid, bid: lead, more: ids.filter((id) => id !== lead) };
}
