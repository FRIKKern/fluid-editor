import { isFavKey } from './block-favs.js';
// The Add Block menu from the keyboard (J14). Ours, not read on the oracle. Enter in Search adds the first tile shown, as a
// press on it does (nothing on No Results); a tile's whole name typed adds that tile, shown first or not, even where the
// search shows another or No Results (Calendar, Archive, OpenTable, Page Link): named(q) gives the type, add(type) adds it.
// ArrowDown there focuses the first tile. On a tile ArrowLeft and ArrowRight go
// one tile back or on, ArrowUp and ArrowDown a row of the grid (ArrowUp from the top row back to Search), Home and End to
// the first and the last tile; Enter or Space adds it. A letter typed on a tile goes back to Search with that letter added,
// and Backspace there goes back deleting Search's last one, so the tiles are searched again. Escape is the editor's, and
// closes the menu as before.
const tiles = (menu) => [...menu.querySelectorAll('button[data-add]')].filter((b) => b.getClientRects().length);

// The tile in the next row up or down whose left edge is nearest this one's: the rows run on across the group heads.
function rowStep(list, at, down) {
  const r = list[at].getBoundingClientRect();
  const rows = list.map((b) => b.getBoundingClientRect()).filter((q) => (down ? q.top > r.top + 1 : q.top < r.top - 1));
  if (!rows.length) return null;
  const top = down ? Math.min(...rows.map((q) => q.top)) : Math.max(...rows.map((q) => q.top));
  let best = null, gap = Infinity;
  for (const b of list) {
    const q = b.getBoundingClientRect();
    if (Math.abs(q.top - top) > 1) continue;
    const d = Math.abs(q.left - r.left);
    if (d < gap) { gap = d; best = b; }
  }
  return best;
}

export function addBlockMenuKeys(menu, { named = () => null, add = () => {} } = {}) {
  const go = (b) => { if (b) { b.focus({ preventScroll: true }); b.scrollIntoView?.({ block: 'nearest' }); } };
  menu.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const list = tiles(menu), n = list.length;
    if (e.target.matches?.('[data-am="search"]')) {
      if (e.key === 'Enter') {
        e.preventDefault();
        const q = e.target.value.trim().toLowerCase(), shown = q && list.find((b) => b.dataset.add.toLowerCase() === q);
        const name = !shown && q && named(q);
        if (name) add(name); else (shown || list[0])?.click();
      }
      else if (e.key === 'ArrowDown' && n) { e.preventDefault(); go(list[0]); }
      else return;
      e.stopPropagation();
      return;
    }
    const at = list.indexOf(e.target);
    if (at < 0) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); list[at].click(); }
    else if (isFavKey(e)) { e.preventDefault(); list[at].querySelector('[data-fav]')?.click(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(list[Math.min(n - 1, Math.max(0, at + (e.key === 'ArrowRight' ? 1 : -1)))]); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const to = rowStep(list, at, e.key === 'ArrowDown');
      if (to) go(to);
      else if (e.key === 'ArrowUp') menu.querySelector('[data-am="search"]')?.focus({ preventScroll: true });
    } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(list[e.key === 'Home' ? 0 : n - 1]); }
    else if (e.key === 'Backspace' || [...e.key].length === 1) {
      const search = menu.querySelector('[data-am="search"]');
      if (!search) return;
      e.preventDefault();
      search.value = e.key === 'Backspace' ? search.value.slice(0, -1) : search.value + e.key;
      // The editor's input listener draws the tiles for the new text and puts the caret at its end.
      search.focus({ preventScroll: true });
      search.dispatchEvent(new Event('input', { bubbles: true }));
    } else return;
    // The editor's own keys (arrows move a selected block) stay out of the menu.
    e.stopPropagation();
  });
}
