// Favourites in Add Block (ours, not read on the oracle): a tile's star, or F on a focused tile, adds its block type to a
// Favourites group drawn first, above Recent, in the order starred, eight at most; a second press takes it out. Kept in
// browser storage under its own key, never in the page model; a storage that throws reads as empty. Search hides the group.
const FAV_KEY = 'fe-fav-blocks', FAV_MAX = 8;
const STAR = '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>';

export function favBlocks(store) {
  try { const v = JSON.parse(store.getItem(FAV_KEY) || '[]'); return Array.isArray(v) ? [...new Set(v.filter((t) => typeof t === 'string'))].slice(0, FAV_MAX) : []; } catch { return []; }
}
function saveFavs(store, list) { try { store.setItem(FAV_KEY, JSON.stringify(list)); } catch {} }

// The list with the name added at its end, or taken out when it was in; past eight the oldest goes.
export function toggleFav(list, name) {
  return list.includes(name) ? list.filter((n) => n !== name) : [...list, name].slice(-FAV_MAX);
}

// The group's head and tiles, the favourites the menu holds, in their order; nothing when none.
export function favGroupHtml(favs, names, grid) {
  const list = [...new Set(favs)].filter((n) => names.includes(n));
  return list.length ? `<div class="am-head">Favourites</div>${grid(list)}` : '';
}

// The star a tile holds, at its right; filled while the type is a favourite.
export const starHtml = (name, on) => `<span class="am-star${on ? ' is-on' : ''}" data-fav="${name}" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${STAR}</svg></span>`;

export const isFavKey = (e) => (e.key === 'f' || e.key === 'F') && !e.metaKey && !e.ctrlKey && !e.altKey;

// A press on a star toggles its type, kept in the store, before the tile's own press (which would add the block) or a drag
// can start; redraw(name) draws the menu again.
export function bindFavStars(menu, store, redraw) {
  menu.addEventListener('pointerdown', (e) => { if (e.target.closest?.('[data-fav]')) e.stopPropagation(); }, true);
  menu.addEventListener('click', (e) => {
    const star = e.target.closest?.('[data-fav]');
    if (!star) return;
    e.preventDefault();
    e.stopPropagation();
    saveFavs(store, toggleFav(favBlocks(store), star.dataset.fav));
    redraw(star.dataset.fav);
  }, true);
}
