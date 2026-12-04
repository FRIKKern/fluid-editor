// The Site Styles pack popovers (Themes, Fonts, Colors, Buttons, Forms) from the keyboard (ours). The popover sits after
// the whole panel, so Tab never reached it: a card opened by a key puts the focus on the picked tile, else the first; the
// arrows, Home and End move between tiles (the focus-in preview shows each pack); Escape, or Tab out past either end,
// closes it and gives the card the focus back. A redraw after a pick keeps the focus on the same tile.
export const PACK_TILE = 'button[data-ss-pick]';

// The tile index a key moves to among n tiles from at: the arrows go round, Home and End go to the ends; null for any other key.
export function packStep(key, at, n) {
  if (!n) return null;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  const d = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 0;
  if (!d) return null;
  if (at < 0 || at >= n) return d > 0 ? 0 : n - 1;
  return (at + d + n) % n;
}

// The tile a key-opened popover focuses: the picked one (aria-pressed), else the first.
export function packFocusTarget(tiles) {
  const list = [...tiles];
  return list.find((t) => t.getAttribute('aria-pressed') === 'true') || list[0] || null;
}

export function focusPackTile(pop) {
  if (pop.hidden) return null;
  const t = packFocusTarget(pop.querySelectorAll(PACK_TILE));
  t?.focus();
  return t;
}

// Redraws the popover; a tile that held the focus before holds it after.
export function packRedraw(pop, draw, active) {
  const was = active && pop.contains(active) ? active.closest?.(PACK_TILE) : null;
  const key = was ? [was.dataset.ssPick, was.dataset.v] : null;
  draw();
  if (!key) return;
  const t = [...pop.querySelectorAll(PACK_TILE)].find((x) => x.dataset.ssPick === key[0] && x.dataset.v === key[1]);
  t?.focus({ preventScroll: true });
}

// opener() is the open popover's card; close() closes the popover.
export function bindPackKeys({ pop, opener, close }) {
  pop.addEventListener('keydown', (e) => {
    if (pop.hidden || e.defaultPrevented) return;
    let out = e.key === 'Escape';
    if (e.key === 'Tab') {
      const all = [...pop.querySelectorAll('button:not([disabled])')];
      out = e.target === (e.shiftKey ? all[0] : all[all.length - 1]);
    }
    if (out) {
      const card = opener();
      e.preventDefault(); e.stopPropagation();
      close();
      card?.focus();
      return;
    }
    const tiles = [...pop.querySelectorAll(PACK_TILE)];
    const at = tiles.indexOf(e.target);
    if (at < 0) return;
    const to = packStep(e.key, at, tiles.length);
    if (to == null) return;
    e.preventDefault();
    tiles[to].focus();
  });
}
