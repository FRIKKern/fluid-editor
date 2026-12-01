// A section's own name (ours, not read on the oracle). A double-click on a row of the Sections list, or F2 on a focused
// row, opens a text box in the name's place. Enter or a press away keeps the name (through rename, one undo step);
// Escape keeps the old one. An empty name is passed on as '', so the section goes back to its first words.
// The box's keys are its own, as in layers-rename.js. The name is the editor's only: the published page does not show it.
export function bindSectionRename(list, { rename }) {
  let box = null;
  const rowOf = (sid) => [...list.querySelectorAll('.so-row')].find((r) => r.dataset.sid === sid);
  const close = (keep, refocus) => {
    if (!box) return;
    const b = box, row = b.closest('.so-row'), name = b.value.trim(), was = b.dataset.was, sid = row?.dataset.sid;
    box = null; b.remove();
    const span = row?.querySelector('.so-name');
    if (span) span.hidden = false;
    if (keep && row && name !== was) rename(sid, name);
    // The rows may be new after the rename: the focus goes back to the section's row as drawn now.
    if (refocus) rowOf(sid)?.focus({ preventScroll: true });
  };
  const open = (row) => {
    const span = row?.querySelector('.so-name');
    if (!span || box) return;
    box = document.createElement('input');
    box.className = 'so-name-box'; box.value = span.textContent; box.dataset.was = span.textContent;
    box.setAttribute('aria-label', 'Section name'); box.spellcheck = false;
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter', true); }
    });
    box.addEventListener('blur', () => close(true, false));
    // A press in the box places the caret: it does not show the section nor start a row drag.
    for (const t of ['pointerdown', 'click', 'dblclick']) box.addEventListener(t, (e) => e.stopPropagation());
    span.hidden = true; span.after(box); box.focus(); box.select();
  };
  // The row's first press shows its section, which may draw the rows again: the box opens on the row as drawn now.
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.so-row');
    if (e.detail !== 2 || !row || e.target.closest('.so-eye, .so-name-box')) return;
    const sid = row.dataset.sid;
    setTimeout(() => open(rowOf(sid)), 0);
  }, true);
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' || !e.target.matches?.('.so-row')) return;
    e.preventDefault(); e.stopPropagation();
    open(e.target);
  }, true);
  return { editing: () => !!box };
}

// The section's own name on a small label at the outline's top left, shown while the section is hovered or selected.
// A section with no name of its own has no label.
export function drawNameTag(outline, name) {
  if (!outline) return;
  let tag = outline.querySelector('.sc-name');
  if (!name) { tag?.remove(); return; }
  if (!tag) { tag = document.createElement('span'); tag.className = 'sc-name'; outline.append(tag); }
  if (tag.textContent !== name) tag.textContent = name;
}
