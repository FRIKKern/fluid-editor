// Favourites in Add Block (ours, not read on the oracle). Every tile shows a star when pointed at or focused; a press on it,
// or F on a focused tile (add-block-keys.js), stars that block type, and a second press takes it out. Starred types stay
// first in a Favourites group above Recent, in the order starred, eight at most (a ninth drops the oldest). Kept in browser
// storage under its own key, never in the page model; a storage that throws reads as empty. Search hides the group.
const FAV_KEY = 'fe-fav-blocks', FAV_MAX = 8;

export function favBlocks(store) {
  try { const v = JSON.parse(store.getItem(FAV_KEY) || '[]'); return Array.isArray(v) ? [...new Set(v.filter((t) => typeof t === 'string'))].slice(0, FAV_MAX) : []; } catch { return []; }
}
function saveFavs(store, list) { try { store.setItem(FAV_KEY, JSON.stringify(list)); } catch {} }

// The list with name added at its end, or taken out when it is there already.
export const toggleFav = (list, name) => (list.includes(name) ? list.filter((n) => n !== name) : [...list, name].slice(-FAV_MAX));

// The group: its head and the starred tiles the menu has, drawn by the menu's own grid. Empty when none is starred.
export function favGroupHtml(favs, names, grid) {
  const list = favs.filter((n) => names.includes(n));
  return list.length ? `<div class="am-favs"><div class="am-head">Favourites</div>${grid(list)}</div>` : '';
}

// The star inside a tile: no text of its own (CSS draws it), so a tile's words and its icon stay as they were.
export const favStarHtml = (name, on) => `<span class="am-star" data-fav="${name}" aria-hidden="true"${on ? ' data-on' : ''}></span>`;

export const isFavKey = (e) => (e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey;

// A press on a star toggles it before the menu's own click would add the block; draw() draws the menu again, and a tile
// that had the focus keeps it (the one outside Favourites, where there is one).
export function bindFavStar(menu, store, draw) {
  menu.addEventListener('click', (e) => {
    const star = e.target.closest?.('[data-fav]');
    if (!star) return;
    e.preventDefault();
    e.stopPropagation();
    const name = star.dataset.fav, had = menu.contains(document.activeElement) && document.activeElement.matches('button[data-add]');
    saveFavs(store, toggleFav(favBlocks(store), name));
    draw();
    if (!had) return;
    const tiles = [...menu.querySelectorAll('button[data-add]')].filter((b) => b.dataset.add === name);
    (tiles.find((b) => !b.closest('.am-favs')) || tiles[0])?.focus({ preventScroll: true });
  }, true);
}
