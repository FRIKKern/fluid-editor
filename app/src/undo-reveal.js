// After Undo or Redo (ours, not read on the oracle): a change made off screen comes back into view the way Move Up and
// Duplicate Section do (section-moves.js), and the blocks whose area, content or visibility changed flash a short outline.
import { keepSectionInView } from './section-moves.js';

export const FLASH_MS = 600;

// The sections and blocks that differ between two models, in the order of the model shown after the step. A block that
// is gone has nothing to flash; its section still counts as changed.
export function changedParts(before, after) {
  const was = new Map(before.sections.map((s) => [s.id, s]));
  const blocksWere = new Map(before.sections.flatMap((s) => s.blocks.map((b) => [b.id, JSON.stringify(b)])));
  const sids = [], bids = [];
  for (const s of after.sections) {
    const old = was.get(s.id);
    if (old && JSON.stringify(old) === JSON.stringify(s)) continue;
    sids.push(s.id);
    for (const b of s.blocks) if (blocksWere.get(b.id) !== JSON.stringify(b)) bids.push(b.id);
  }
  return { sids, bids };
}

// Scrolls the first changed section into the canvas's view when it has left it and flashes the changed blocks (none
// when the visitor asks for less motion). Returns whether the canvas scrolled.
export function revealChange(beforeJson, after, { win, sectionEl, blockEl }) {
  let before;
  try { before = JSON.parse(beforeJson); } catch { return false; }
  const { sids, bids } = changedParts(before, after);
  const el = sids.map((sid) => sectionEl(sid)).find(Boolean);
  const moved = keepSectionInView(el, win);
  if (win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return moved;
  for (const bid of bids) {
    const b = blockEl(bid);
    if (!b) continue;
    b.classList.remove('is-undo-flash');
    b.classList.add('is-undo-flash');
    win.setTimeout(() => b.classList.remove('is-undo-flash'), FLASH_MS);
  }
  return moved;
}
