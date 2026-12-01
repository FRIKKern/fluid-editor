// An animation row's own name (ours, not read on the oracle): 'Logo spin' in place of 'On Hover' in the Animation tab's
// list (the trigger in small words after it), on the Animations switch's marks, in Edit Section's Animations list and its
// timeline, and in the Undo history's step names. Kept on the row as name, so a reload and a saved preset keep it; the
// published page never reads it (render.js leaves it out of the file). A double-click on a list row's name, or F2 on a
// focused row, opens a box in the name's place, as Layers rename does (layers-rename.js): Enter or a press away keeps the
// name, Escape the old one, an empty name goes back to the trigger's name. The box's keys are its own: Cmd+Z undoes typing.
import { triggerName } from './animations.js';
import { escapeHtml as esc } from './render.js';

// The row's own name, else its trigger's name. Pure.
export const rowName = (row) => (typeof row?.name === 'string' && row.name.trim()) || triggerName(row.trigger);

// Gives row the name text ('' or spaces take it away): the undo step's label, or null when nothing changed.
export function setRowName(row, text) {
  const name = String(text ?? '').replace(/\s+/g, ' ').trim(), was = typeof row.name === 'string' ? row.name.trim() : '';
  if (name === was) return null;
  if (name) row.name = name; else delete row.name;
  return 'Renamed animation';
}

// The box that stands in the name's place while it is typed.
export const nameBoxHtml = (row) => `<input type="text" class="an-name-box" data-an-name-box value="${esc(rowName(row))}" aria-label="Animation name" spellcheck="false">`;

// panel: the block Edit panel; rows(): the shown rows by model index; rename(i, text): the one undo step; list(): shows
// the list again. A row's first press opens it at once, so a double-click's second press lands on the view it opened: that
// press goes back to the list and opens the box there.
export function bindAnimRename(panel, { rows, rename, list }) {
  let box = null, first = null;
  const close = (keep) => {
    if (!box) return;
    const b = box, i = Number(b.dataset.i), text = b.value;
    box = null; b.remove();
    const btn = panel.querySelector(`.an-list .an-open[data-i="${i}"]`);
    if (btn) btn.hidden = false;
    if (keep) rename(i, text);
    panel.querySelector(`.an-list .an-open[data-i="${i}"]`)?.focus();
  };
  const open = (btn) => {
    const i = Number(btn?.dataset.i), row = rows()[i], span = btn?.querySelector('.an-name');
    if (!row || !span || box) return;
    const t = document.createElement('template');
    t.innerHTML = nameBoxHtml(row);
    box = t.content.firstElementChild;
    box.dataset.i = String(i);
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter'); }
    });
    box.addEventListener('blur', () => close(true));
    for (const k of ['pointerdown', 'click', 'dblclick']) box.addEventListener(k, (e) => e.stopPropagation());
    btn.hidden = true; btn.after(box); box.focus(); box.select();
  };
  panel.addEventListener('click', (e) => {
    const btn = e.target.closest('.an-list .an-open[data-i]');
    if (e.detail === 1) { first = btn && e.target.closest('.an-name') ? { i: btn.dataset.i, at: Date.now() } : null; return; }
    if (e.detail !== 2 || !first || Date.now() - first.at > 600) return;
    const { i } = first;
    first = null;
    e.stopPropagation(); e.preventDefault();
    if (!btn) list();
    open(panel.querySelector(`.an-list .an-open[data-i="${i}"]`));
  }, true);
  panel.addEventListener('keydown', (e) => {
    const btn = e.key === 'F2' && e.target.closest?.('.an-list .an-open[data-i]');
    if (!btn) return;
    e.preventDefault(); e.stopPropagation();
    open(btn);
  });
}
