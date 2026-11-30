// A block panel's Stroke choices (No Stroke, Solid, Dashed) are one Tab stop, as on the oracle (CAP-T12STROKEKEYS.json, a Text
// block, R4 and R5 alike; R3 read the Tabs only). Tab from the field before reaches the picked choice, and the next Tab leaves the
// group; Shift+Tab comes back to the picked one. With the focus on a choice, ArrowRight and ArrowDown pick the next one and
// ArrowLeft and ArrowUp the one before, the focus on it. The markup gives only the picked choice tabindex 0 (block-panel.js
// strokeSegs). The key stops at the panel, so the block does not move. The click draws the panel again, so the focus then goes
// to the choice it picked, found again by its place among the panel's choices.
// Not read: an arrow past the last choice or before the first (ours goes round, as a group of native radio inputs does, which the
// oracle's are), Shift or another modifier with an arrow, other block kinds (every panel that draws strokeSegs gets this), the
// phone view.
export const STROKE = '[role=radio][data-dset="stroke"]';
export function strokeArrows(panel) {
  panel.addEventListener('keydown', (e) => {
    const t = e.target.closest?.(STROKE);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!t || !step || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const group = [...t.parentElement.querySelectorAll(STROKE)];
    const to = group[(group.indexOf(t) + step + group.length) % group.length];
    const k = [...panel.querySelectorAll(STROKE)].indexOf(to);
    to.click();
    [...panel.querySelectorAll(STROKE)][k]?.focus();
  });
}
