// An animation row's own name (ours, not read on the oracle): 'Logo spin' in place of 'On Hover' in the Animation tab's list,
// on the Animations switch's marks, in Edit Section's list and timeline, and in the Undo history ('Changed Logo spin'). Kept
// on the row as name, so saved presets keep it too; the published page never reads it. An empty name is no name: the row
// goes back to its trigger's name, as a Layers rename does (layers-rename.js).
import { triggerName } from './animations.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The row's own name, or its trigger's. Pure.
export function rowName(row) {
  const own = typeof row?.name === 'string' ? row.name.trim() : '';
  return own || triggerName(row.trigger);
}

// Names row (in place) from the typed text: the undo step's label, or null when nothing changed.
export function setRowName(row, text) {
  const now = String(text ?? '').trim(), was = typeof row.name === 'string' ? row.name.trim() : '';
  if (now === was) return null;
  if (now) row.name = now; else delete row.name;
  return 'Renamed animation';
}

// The box that takes the name's place in the row.
export function nameBoxHtml(row) {
  return `<input type="text" class="an-name-box" data-anim-rename aria-label="Animation name" value="${esc(rowName(row))}" autocomplete="off" spellcheck="false">`;
}

// The list's rename: a double-click on a row's name or F2 on a focused row opens the box over the row's button. Enter or a
// press away keeps the name (rename(i, text), which makes the step); Escape keeps the old one. The box's keys are its own:
// Cmd+Z in it undoes typing. A row's first press opens that row (its picker), so a second press within the double-click
// time comes back to the list (back()) and opens the box on the row first pressed. row(i): the row as shown.
export function bindAnimRename(panel, { row, rename, back }) {
  let box = null, first = null;
  const btn = (i) => panel.querySelector(`.an-list .an-open[data-i="${i}"]`);
  const close = (keep) => {
    if (!box) return;
    const b = box, i = Number(b.dataset.i);
    box = null; b.remove();
    const o = btn(i);
    if (o) o.hidden = false;
    if (keep) rename(i, b.value);
    btn(i)?.focus();
  };
  const open = (i) => {
    const o = btn(i), r = row(i);
    if (!o || !r || box) return;
    o.insertAdjacentHTML('afterend', nameBoxHtml(r));
    box = o.nextElementSibling; box.dataset.i = String(i); o.hidden = true;
    box.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); close(e.key === 'Enter'); }
    });
    box.addEventListener('blur', () => close(true));
    for (const t of ['pointerdown', 'click']) box.addEventListener(t, (e) => e.stopPropagation());
    box.focus(); box.select();
  };
  panel.addEventListener('click', (e) => {
    const o = e.target.closest?.('.an-list .an-open[data-i]');
    if (e.detail === 1 && o && e.target.closest('.an-name')) { first = { i: Number(o.dataset.i), t: e.timeStamp }; return; }
    if (e.detail !== 2 || !first || e.timeStamp - first.t > 800) return;
    const i = first.i;
    first = null;
    e.preventDefault(); e.stopPropagation();
    back();
    open(i);
  }, true);
  panel.addEventListener('keydown', (e) => {
    if (e.key !== 'F2' || !e.target.matches?.('.an-list .an-open[data-i]')) return;
    e.preventDefault(); e.stopPropagation();
    open(Number(e.target.dataset.i));
  });
  return { open };
}
