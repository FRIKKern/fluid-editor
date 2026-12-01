// A Filter blocks box under the Layers title (ours, not read on the oracle). Typing narrows the rows to the blocks whose
// Layers name or kind word holds every typed word, case and accents ignored; a stack stays shown, one step in, when one of
// its children matches. ArrowDown goes to the first shown row, Enter picks that row's block, Escape empties the box (a
// second Escape closes Layers as before). The words last while the rows are drawn again and are dropped on reset.
import { bindLayersChips } from './layers-chips.js';

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const filterWords = (q) => fold(q).split(/\s+/).filter(Boolean);

// A row ({ label, type }) matches when its name or its kind holds each of the words.
export function matchRow(row, words) {
  const hay = `${fold(row.label)} ${fold(row.type)}`;
  return words.every((w) => hay.includes(w));
}

// Which rows stay shown: matching rows, and a stack whose child matches. All of them with no words.
export function shownRows(rows, words) {
  if (!words.length) return new Set(rows.map((r) => r.id));
  const shown = new Set(rows.filter((r) => matchRow(r, words)).map((r) => r.id));
  for (const r of rows) if (r.kidOf && shown.has(r.id)) shown.add(r.kidOf);
  return shown;
}

// fold (layers-fold.js) may fold stacks away: its rowsShown takes the place of shownRows.
export function bindLayersFilter(panel, fold = null) {
  const box = document.createElement('input');
  box.type = 'search'; box.className = 'lp-filter'; box.placeholder = 'Filter blocks';
  box.setAttribute('aria-label', 'Filter blocks'); box.spellcheck = false; box.autocomplete = 'off';
  const none = document.createElement('p');
  none.className = 'lp-none'; none.textContent = 'No blocks match';
  let rows = [];
  const shownLis = () => [...panel.querySelectorAll('li[data-layer]')].filter((li) => !li.hidden);
  const apply = () => {
    const keep = chips.narrow(rows, fold ? fold.rowsShown(rows, filterWords(box.value)) : shownRows(rows, filterWords(box.value)));
    for (const li of panel.querySelectorAll('li[data-layer]')) li.hidden = !keep.has(li.dataset.layer);
    none.hidden = keep.size > 0;
  };
  const chips = bindLayersChips(() => apply()); // Hidden, Locked and Phone changes chips under the box (layers-chips.js)
  box.addEventListener('input', apply);
  // A press in the box places the caret: it does not start a row drag.
  box.addEventListener('pointerdown', (e) => e.stopPropagation());
  box.addEventListener('keydown', (e) => {
    const first = shownLis()[0];
    if (e.key === 'ArrowDown') { e.preventDefault(); e.stopPropagation(); first?.focus(); return; }
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); first?.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
    if (e.key === 'Escape' && box.value) { e.preventDefault(); e.stopPropagation(); box.value = ''; apply(); }
  });
  return {
    // paint fills the panel with its title and rows; the box goes under the title, keeping its words and its focus.
    draw(paint, next) {
      const had = document.activeElement === box, at = [box.selectionStart, box.selectionEnd];
      paint();
      rows = next;
      const title = panel.querySelector('.lp-title');
      if (title) title.after(box); else panel.prepend(box);
      box.after(chips.el); chips.update(rows);
      panel.querySelector('.lp-list')?.after(none);
      apply();
      if (had) { box.focus({ preventScroll: true }); try { box.setSelectionRange(at[0], at[1]); } catch { /* no caret */ } }
    },
    reset() { box.value = ''; chips.reset(); },
  };
}
