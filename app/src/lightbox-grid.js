// Every picture as a grid in the open image Lightbox (ours, as photo galleries' grid view; not read on the oracle).
// With five or more Lightbox pictures on the page an All pictures button sits top left (G from the keyboard); it turns
// the lightbox into a grid of every picture in page order, as many columns as fit at about 180px, each tile named by
// its alt, else 'Image 3', the shown one outlined and aria-current. A press, or Enter, on a tile shows that picture
// large again by pressing Next as often as it takes (lightbox-gallery.js does the same); Escape goes back to the
// picture that was shown. The arrow keys move through the tiles by row and column, Home and End to the ends. Tiles load
// lazily as they scroll into the grid. The slideshow's Play stops while the grid shows. Fewer than five pictures keep
// the strip only. It names nothing outside itself and its two helpers (it runs as a string after the strip's script).
export const GRID_MIN = 5;
// How many columns of about `tile` px fit in `width`: one at least.
export function gridCols(width, tile) {
  return Math.max(1, Math.floor(width / tile));
}
// The tile a key moves to from tile i, in a grid of n tiles in `cols` columns; a move off the grid stays put.
export function gridMove(i, key, cols, n) {
  if (key === 'ArrowLeft') return Math.max(0, i - 1);
  if (key === 'ArrowRight') return Math.min(n - 1, i + 1);
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return i;
}
export function bindLightboxGrid(d, cols, move, min) {
  const TILE = 180, ICON = 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z';
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1 || 0;
  const gridOf = (box) => box.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const shown = (box) => box.classList.contains('is-grid');
  const fit = (box) => { const g = gridOf(box); if (g) g.style.gridTemplateColumns = `repeat(${cols(g.clientWidth, TILE)}, 1fr)`; };
  const open = (box) => {
    if (shown(box)) return;
    // The slideshow stops: its own button, so it names itself Play again.
    const play = box.querySelector('.cdk-lightbox-play');
    if (play?.getAttribute('aria-label') === 'Pause') play.click();
    box.classList.add('is-grid');
    const g = gridOf(box), i = at(box);
    g.hidden = false;
    fit(box);
    tiles(box).forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    const t = tiles(box)[i] || tiles(box)[0];
    t?.focus();
    t?.scrollIntoView({ block: 'nearest' });
  };
  const close = (box) => {
    if (!shown(box)) return;
    box.classList.remove('is-grid');
    gridOf(box).hidden = true;
    box.querySelector('.fe-lightbox-all')?.focus();
  };
  const pick = (box, k) => {
    const n = tiles(box).length;
    close(box);
    for (let s = (k - at(box) + n) % n; s > 0; s--) box.querySelector('.cdk-lightbox-next')?.click();
  };
  const build = (box) => {
    const list = pics();
    if (list.length < min || !box.querySelector('.cdk-lightbox-count') || gridOf(box)) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all'; b.setAttribute('aria-label', 'All pictures');
    b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON}"/></svg>`;
    box.querySelector('.sqs-lightbox-close').before(b);
    const g = d.createElement('div');
    g.className = 'fe-lightbox-grid'; g.hidden = true;
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      s.loading = 'lazy'; s.decoding = 'async'; s.alt = ''; s.draggable = false;
      if (img.srcset) { s.sizes = `${TILE}px`; s.srcset = img.srcset; }
      s.src = img.currentSrc || img.src;
      t.append(s); g.append(t);
    });
    box.append(g);
    b.addEventListener('click', (e) => { e.stopPropagation(); if (shown(box)) close(box); else open(box); });
    // Ours alone: lightbox.js would close on a press off the picture, step on a swipe and zoom on the wheel.
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target.closest('.fe-lightbox-tile');
      if (t) pick(box, tiles(box).indexOf(t));
    });
    for (const type of ['pointerdown', 'pointerup', 'wheel', 'dblclick']) g.addEventListener(type, (e) => e.stopPropagation(), { passive: true });
  };
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !gridOf(box) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!shown(box)) {
      if (e.key === 'g' || e.key === 'G') { e.preventDefault(); e.stopPropagation(); open(box); }
      return;
    }
    const all = tiles(box);
    if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') { e.preventDefault(); e.stopPropagation(); close(box); return; }
    // Tab keeps to what the grid shows: All pictures, Close and the tiles (lightbox.js would land on a hidden button).
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopPropagation();
      const bs = [...box.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0), k = bs.indexOf(d.activeElement);
      bs[k < 0 ? 0 : (k + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const i = all.indexOf(d.activeElement), from = i < 0 ? at(box) : i;
    const t = all[move(from, e.key, cols(gridOf(box).clientWidth, TILE), all.length)];
    t?.focus();
    t?.scrollIntoView({ block: 'nearest' });
  }, true);
  d.defaultView?.addEventListener('resize', () => { const box = d.querySelector('.cdk-image-lightbox'); if (box && shown(box)) fit(box); });
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(${bindLightboxGrid})(document, ${gridCols}, ${gridMove}, ${GRID_MIN});`;
