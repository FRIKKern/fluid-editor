// Cmd+Shift+A (Ctrl+Shift+A on other systems) with blocks of a section selected picks that section's other blocks
// instead, as a group, as Cmd+A picks them all (select-all.js): all but one or two can then be moved or styled at once.
// Blocks hidden in this layout and a stack's children stay out, as with Cmd+A. No undo step. Ours, not read on the oracle.

export const isInvertKey = (e) => !!((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === 'KeyA');

// The selection to set ({ sid, bid, more }), or null with nothing selected or every shown block already selected.
export function invertPick({ sel, section, view }) {
  if (!sel?.sid || !sel.bid || !section) return null;
  const picked = new Set([sel.bid, ...(sel.more || [])]);
  const ids = (section.blocks || []).filter((b) => b.layout?.[view] && !b.layout[view].hidden && !picked.has(b.id)).map((b) => b.id);
  return ids.length ? { sid: sel.sid, bid: ids[0], more: ids.slice(1) } : null;
}
