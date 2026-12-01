// A section's own name, given from its Sections list row (ours, not read on the oracle). A double-click on a row's name, or
// F2 on a focused row, opens a text box in the name's place. Enter or a press away keeps the name (through rename, one undo
// step); Escape keeps the old one. An empty name is passed on as '', so the section goes back to its first words
// (sectionName in section-outline.js). The name is the editor's only: the published page does not show it.
// The box's keys are its own, as in layers-rename.js: Escape closes only the box, not the list.
export function bindSectionRename(list, { rename }) {
  let box = null;
  const rowOf = (sid) => [...list.querySelectorAll('.so-row')].find((r) => r.dataset.sid === sid) || null;
  const close = (keep, refocus) => {
    if (!box) return;
    const b = box, row = b.closest('.so-row'), name = b.value.trim(), was = b.dataset.was, sid = row?.dataset.sid;
    box = null; b.remove();
    const span = row?.querySelector('.so-name');
    if (span) span.hidden = false;
    if (keep && row && name !== was) rename(sid, name);
    // The rows may be new after the rename: the focus goes back to the section's row as drawn now.
    if (refocus && !list.hidden) rowOf(sid)?.focus({ preventScroll: true });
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
    // A press in the box places the caret: it does not show the section or start a row drag.
    for (const t of ['pointerdown', 'click', 'dblclick']) box.addEventListener(t, (e) => e.stopPropagation());
    span.hidden = true; span.after(box); box.focus(); box.select();
  };
  list.addEventListener('dblclick', (e) => {
    const row = e.target.closest('.so-row');
    if (!row || !e.target.closest('.so-name')) return;
    e.preventDefault();
    open(rowOf(row.dataset.sid));
  });
  list.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' || !e.target.matches?.('.so-row')) return;
    e.preventDefault(); e.stopPropagation();
    open(e.target);
  });
  return { open: (sid) => open(rowOf(sid)) };
}
