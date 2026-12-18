// A Filter blocks box under the Layers title (ours, not read on the oracle). Typing narrows the rows to the blocks whose
// Layers name or kind word holds every typed word, case and accents ignored; a stack stays shown, one step in, when one of
// its children matches. ArrowDown goes to the first shown row, Enter picks that row's block, Escape empties the box (a
// second Escape closes Layers as before). The words last while the rows are drawn again and are dropped on reset.
// The words also find a block by what it holds (layers-words.js): such a row shows the words, marked, under its name.
import { bindLayersChips } from './layers-chips.js';
import { hitLine } from './layers-words.js';

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const filterWords = (q) => fold(q).split(/\s+/).filter(Boolean);

// A row ({ label, type, hay }) matches when its name, its kind or what its block holds has each of the words.
export function matchRow(row, words) {
  const hay = `${fold(row.label)} ${fold(row.type)} ${fold(row.hay)}`;
  return words.every((w) => hay.includes(w));
}

// Which rows stay shown: matching rows, and a stack whose child matches. All of them with no words.
export function shownRows(rows, words) {
  if (!words.length) return new Set(rows.map((r) => r.id));
  const shown = new Set(rows.filter((r) => matchRow(r, words)).map((r) => r.id));
  for (const r of rows) if (r.kidOf && shown.has(r.id)) shown.add(r.kidOf);
  return shown;
}

// The first row whose id is id, as rows.find((r) => r.id === id) gives it, for one row after another. Each li looked
// through the rows from the top, so a Layers list of 40,000 blocks took 2 to 4 s a keystroke. The rows are now read
// once, in order and only as far as an id asks, each first id kept: a hole ahead of the match throws where find threw.
// Rows that are not a plain array, an own find, or a changed Array.prototype.find take rows.find as before.
const FIND = Array.prototype.find;
function rowFinder(rows) {
  if (!Array.isArray(rows) || Object.getPrototypeOf(rows) !== Array.prototype || Object.hasOwn(rows, 'find') || Array.prototype.find !== FIND) {
    return (id) => rows.find((r) => r.id === id);
  }
  const first = new Map();
  let read = 0;
  return (id) => {
    if (typeof id !== 'string') return rows.find((r) => r.id === id);
    if (first.has(id)) return first.get(id);
    while (read < rows.length) {
      const r = rows[read++], k = r.id;
      if (typeof k === 'string' && !first.has(k)) first.set(k, r);
      if (k === id) return r;
    }
    return undefined;
  };
}

// The grey line under a row's name with the words its block holds marked; none when line is ''.
function showHit(li, line) {
  let hit = li.querySelector('.lp-hit');
  li.classList.toggle('has-hit', !!line);
  if (!line) { hit?.remove(); return; }
  if (!hit) { hit = document.createElement('span'); hit.className = 'lp-hit'; hit.setAttribute('aria-hidden', 'true'); li.append(hit); }
  hit.innerHTML = line;
  const name = li.querySelector('.lp-name'), end = li.querySelector('.lp-lock');
  hit.style.left = `${name ? name.offsetLeft : 17}px`;
  hit.style.right = `${end ? Math.max(17, li.clientWidth - end.offsetLeft + 6) : 17}px`;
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
    const words = filterWords(box.value);
    const rowOf = rowFinder(rows);
    for (const li of panel.querySelectorAll('li[data-layer]')) {
      li.hidden = !keep.has(li.dataset.layer);
      const row = rowOf(li.dataset.layer);
      showHit(li, !li.hidden && words.length && row?.hay ? hitLine(row.hay, words) : '');
    }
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
