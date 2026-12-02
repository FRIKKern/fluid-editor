// A block's own name, given from its Layers row (ours, not read on the oracle). A double-click on a row's name, or F2 on a
// focused row, opens a text box in the name's place. Enter or a press away keeps the name (through rename, one undo step);
// Escape keeps the old one. An empty name is passed on as '', so the block goes back to its automatic name.
// The box's keys are its own, as in page-rename.js: Cmd+Z undoes typing, and Escape closes only the box.
export function bindLayersRename(panel, { rename }) {
  let box = null;
  const close = (keep, refocus) => {
    if (!box) return;
    const b = box, li = b.closest('li[data-layer]'), name = b.value.trim(), was = b.dataset.was, id = li?.dataset.layer;
    box = null; b.remove();
    const span = li?.querySelector('.lp-name');
    if (span) span.hidden = false;
    if (keep && li && name !== was) rename(id, name);
    // The rows may be new after the rename: the focus goes back to the block's row as drawn now.
    if (refocus) [...panel.querySelectorAll('li[data-layer]')].find((r) => r.dataset.layer === id)?.focus();
  };
  const open = (li) => {
    const span = li?.querySelector('.lp-name');
    if (!span || box) return;
    box = document.createElement('input');
    box.className = 'lp-name-box'; box.value = span.textContent; box.dataset.was = span.textContent;
    box.setAttribute('aria-label', 'Layer name'); box.spellcheck = false;
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter', true); }
    });
    box.addEventListener('blur', () => close(true, false));
    // A press in the box places the caret: it does not pick the row or start a row drag.
    for (const t of ['pointerdown', 'click']) box.addEventListener(t, (e) => e.stopPropagation());
    span.hidden = true; span.after(box); box.focus(); box.select();
  };
  // The row's first press picks its block and redraws the rows, so the second press's row is a new one: the box opens on
  // the row as drawn after that press, found again by its block.
  panel.addEventListener('click', (e) => {
    const li = e.target.closest('li[data-layer]');
    if (e.detail !== 2 || !li || !e.target.closest('.lp-name')) return;
    const id = li.dataset.layer;
    setTimeout(() => open([...panel.querySelectorAll('li[data-layer]')].find((r) => r.dataset.layer === id)), 0);
  }, true);
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' || !e.target.matches('li[data-layer]')) return;
    e.preventDefault(); e.stopPropagation();
    open(e.target);
  });
}
