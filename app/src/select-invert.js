// Cmd+Shift+A (Ctrl+Shift+A on other systems) with blocks of a section selected picks that section's other blocks
// instead, as a group, the way Cmd+A picks them all (select-all.js), so all but one or two can be moved or styled at
// once. Blocks hidden in this layout and a stack's children stay out. With nothing selected, or every block already
// selected, it does nothing. No undo step. Ours, not read on the oracle.

export const isInvertKey = (e) => !!(e && (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === 'KeyA');

// The selection to set ({ sid, bid, more }), or null when nothing is selected or nothing is left to pick.
export function invertPick({ sel, section, view }) {
  const s = sel?.sid && sel.bid && section(sel.sid);
  if (!s) return null;
  const picked = new Set([sel.bid, ...(sel.more || [])]);
  const ids = s.blocks.filter((b) => b.layout?.[view] && !b.layout[view].hidden && !picked.has(b.id)).map((b) => b.id);
  if (!ids.length) return null;
  return { sid: sel.sid, bid: ids[0], more: ids.slice(1) };
}
