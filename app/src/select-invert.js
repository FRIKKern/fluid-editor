// Cmd+Shift+A (Ctrl+Shift+A on other systems) with blocks of a section selected picks the section's other blocks shown in
// this layout instead, as a group, the way Cmd+A picks them all (select-all.js): all but one or two can then be moved or
// styled at once. Blocks hidden in this layout and a stack's children stay out. Nothing selected, or every shown block
// already picked: nothing happens. No undo step. Ours, not read on the oracle.

export const isInvertKey = (e) => !!e && !!(e.metaKey || e.ctrlKey) && !!e.shiftKey && !e.altKey && e.code === 'KeyA';

// section is the editor's lookup by section id, or the section itself. Returns { sid, bid, more } or null.
export function invertPick({ sel, section, view }) {
  if (!sel?.sid || !sel.bid) return null;
  const s = typeof section === 'function' ? section(sel.sid) : section;
  if (!s?.blocks) return null;
  const picked = new Set([sel.bid, ...(sel.more || [])]);
  const rest = s.blocks.filter((b) => b.layout?.[view] && !b.layout[view].hidden && !picked.has(b.id)).map((b) => b.id);
  if (!rest.length) return null;
  return { sid: sel.sid, bid: rest[0], more: rest.slice(1) };
}
