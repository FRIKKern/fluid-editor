// Cmd+click (Ctrl+click off a Mac) where blocks overlap picks the next block below the one selected there, by z, going
// round to the top one after the bottom; with none of them selected, the top one (ours, not read on the oracle).
// A stack counts as one block: only a block that sits right in the section's grid is a pick. Blocks hidden in this
// view are skipped.
// Cmd counts everywhere, as the editor's other Cmd keys do; Ctrl only off a Mac, where Ctrl+click is the context menu.
const MAC = /Mac|iPhone|iPad/.test(globalThis.navigator?.userAgentData?.platform || globalThis.navigator?.platform || '');
export const isPickUnder = (e) => (e.metaKey || (!MAC && e.ctrlKey)) && !e.shiftKey && !e.altKey;

// els: the frame's elementsFromPoint at the press; fe: the section's .fluid-engine; blocks: the section's blocks;
// lay: a block's layout in this view; sel: the selection. Gives the id to select, or null when no block is under the point.
export function pickUnder({ els, fe, blocks, lay, sel, sid }) {
  const under = new Set();
  for (const el of els) {
    let b = el.closest?.('.fe-block');
    while (b && b.parentElement !== fe) b = b.parentElement?.closest('.fe-block');
    if (b) under.add(b.dataset.blockId);
  }
  // Top first, as the Layers rows are sorted.
  const ids = [...blocks].filter((b) => under.has(b.id) && lay(b) && !lay(b).hidden).sort((a, b) => lay(b).z - lay(a).z).map((b) => b.id);
  if (!ids.length) return null;
  const at = sel && sel.sid === sid && !sel.more?.length ? ids.indexOf(sel.bid) : -1;
  return ids[(at + 1) % ids.length];
}
