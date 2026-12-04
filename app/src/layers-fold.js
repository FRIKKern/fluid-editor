// A stack's row in Layers folds its blocks away (ours, not read on the oracle). A disclosure arrow before the stack's icon,
// or ArrowLeft on the focused row, hides its child rows and the row reads its count ('Stack, 3 blocks'); ArrowRight or a
// second press opens it. The folds last while Layers is open and as Previous/Next section walk the page, then reset.
// While the Filter box holds words a stack with a matching child shows it, folded or not; a selected child opens its stack.
// Nothing in the page changes: no undo step.
import { shownRows, matchRow } from './layers-filter.js';

const ARROW = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
const blocksWord = (n) => `${n} block${n === 1 ? '' : 's'}`;

// Whether a folded stack shows its blocks anyway: a child the words match, or a selected child.
const opened = (rows, id, words) => rows.some((r) => r.kidOf === id && (r.on || (words.length && matchRow(r, words))));

// Which rows stay shown: the filter's rows, less the children of a folded stack that is not opened by a match or the selection.
export function foldedRows(rows, folded, words) {
  const keep = shownRows(rows, words);
  for (const r of rows) if (r.kidOf && folded.has(r.kidOf) && !opened(rows, r.kidOf, words)) keep.delete(r.id);
  return keep;
}

// redraw: draws Layers again (the filter's hook then calls rowsShown with the new rows).
export function bindLayersFold(panel, { redraw }) {
  const folded = new Set();
  const toggle = (id, open) => {
    if (open ?? folded.has(id)) folded.delete(id); else folded.add(id);
    const had = document.activeElement?.closest?.('.lp-fold');
    redraw();
    if (had) panel.querySelector(`li[data-layer="${CSS.escape(id)}"] .lp-fold`)?.focus({ preventScroll: true });
  };
  panel.addEventListener('keydown', (e) => {
    const li = e.target;
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
    if (!li.matches?.('li[data-layer]') || !li.querySelector('.lp-fold')) return;
    e.preventDefault(); e.stopPropagation();
    toggle(li.dataset.layer, e.key === 'ArrowRight');
  });
  return {
    // The rows to keep shown; each stack row gets its arrow, and a folded one its count.
    rowsShown(rows, words) {
      for (const r of rows) if (r.kidOf && r.on) folded.delete(r.kidOf); // a selected child opens its stack
      for (const li of panel.querySelectorAll('li[data-layer]')) {
        const id = li.dataset.layer, kids = rows.filter((r) => r.kidOf === id).length;
        if (!kids) continue;
        const open = !folded.has(id) || opened(rows, id, words);
        let btn = li.querySelector('.lp-fold');
        if (!btn) {
          btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'lp-fold'; btn.innerHTML = ARROW;
          btn.addEventListener('pointerdown', (e) => e.stopPropagation()); // a press on the arrow starts no row drag
          btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(id); });
          li.querySelector('.lp-icon')?.before(btn);
          li.dataset.name = li.getAttribute('aria-label') || '';
        }
        btn.setAttribute('aria-label', open ? 'Collapse' : 'Expand');
        btn.setAttribute('aria-expanded', String(open));
        li.classList.toggle('is-folded', !open);
        li.setAttribute('aria-label', open ? li.dataset.name : `${li.dataset.name}, ${blocksWord(kids)}`);
        let count = li.querySelector('.lp-count');
        if (!open && !count) { count = document.createElement('span'); count.className = 'lp-count'; li.querySelector('.lp-name')?.after(count); }
        if (count) { count.textContent = blocksWord(kids); count.hidden = open; }
      }
      return foldedRows(rows, folded, words);
    },
    reset() { folded.clear(); },
  };
}
