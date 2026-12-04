// A section's own name, given from its Sections list row (ours, not read on the oracle), as layers-rename.js names a block.
// A double-click on a row's name, or F2 on a focused row, opens a text box in the name's place. Enter or a press away keeps
// the name (through rename, one undo step); Escape keeps the old one. An empty name is passed on as '', so the section goes
// back to its automatic name, its first words. The name is the editor's only: the published page does not show it.
// The box's keys are its own: Cmd+Z undoes typing, and Escape closes only the box, not the list.
export function bindSectionRename(list, { rename }) {
  let box = null;
  const rowOf = (sid) => [...list.querySelectorAll('.so-row')].find((r) => r.dataset.sid === sid) || null;
  const close = (keep, refocus) => {
    if (!box) return;
    const b = box, row = b.closest('.so-row'), name = b.value.trim(), sid = row?.dataset.sid;
    box = null; b.remove();
    const span = row?.querySelector('.so-name');
    if (span) span.hidden = false;
    if (keep && sid && name !== b.dataset.was) rename(sid, name);
    // The rows may be new after the rename: the focus goes back to the section's row as drawn now.
    if (refocus && sid) rowOf(sid)?.focus({ preventScroll: true });
  };
  const open = (row) => {
    if (box && !box.isConnected) box = null; // the list was drawn again under an open box
    const span = row?.querySelector('.so-name');
    if (!span || box) return;
    box = document.createElement('input');
    box.className = 'so-name-box'; box.value = span.textContent; box.dataset.was = span.textContent;
    box.setAttribute('aria-label', 'Section name'); box.spellcheck = false;
    box.style.cssText = 'flex:1;min-width:0;font:inherit;padding:1px 4px;border:1px solid #4894ff;border-radius:3px;outline:none';
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter', true); }
    });
    box.addEventListener('blur', () => close(true, false));
    // A press in the box places the caret: it does not show the section or start a row drag.
    for (const t of ['pointerdown', 'click', 'dblclick']) box.addEventListener(t, (e) => e.stopPropagation());
    span.hidden = true; span.after(box); box.focus(); box.select();
  };
  list.addEventListener('dblclick', (e) => {
    const row = e.target.closest('.so-row');
    if (row && e.target.closest('.so-name')) open(row);
  });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' || !e.target.matches?.('.so-row')) return;
    e.preventDefault(); e.stopPropagation();
    open(e.target);
  });
  return { close };
}

// The name on the section's outline: a small tag at its top left while the section is hovered or selected; none unnamed.
export function sectionNameTag(outline, name) {
  if (!outline) return;
  let tag = outline.querySelector('.sc-name');
  if (!name) { tag?.remove(); return; }
  if (!tag) {
    tag = document.createElement('span');
    tag.className = 'sc-name'; tag.setAttribute('aria-hidden', 'true');
    tag.style.cssText = 'position:absolute;left:0;top:0;max-width:240px;padding:0 6px;background:#4894ff;color:#fff;font:500 11px/18px "Helvetica Neue",Helvetica,Arial,sans-serif;border-bottom-right-radius:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none';
    outline.append(tag);
  }
  tag.textContent = name;
}
