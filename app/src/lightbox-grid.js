// The open lightbox's grid of every picture (ours, as photo galleries' grid view; not read on the oracle). With five or
// more Lightbox pictures on the page, an All pictures button at the top left (G from the keyboard) lays every picture
// out in page order, as many columns as fit at about 180 px, each tile named by its alt, else 'Image 3', the shown one
// outlined and aria-current. A press, or Enter on a tile, shows that picture large by pressing Next as often as it
// takes (as the strip does, lightbox-gallery.js); Escape goes back to the picture that was shown. The arrow keys move
// by row and column, Home and End to the ends. Tiles load as they scroll into the grid, and the slideshow's Play stops
// while it shows. Fewer than five pictures keep the strip only. It runs as a string (LIGHTBOX_GRID_SCRIPT, with its two
// helpers beside it), so it names nothing outside this module.
export function gridCols(width, tile) {
  return Math.max(1, Math.floor(width / tile));
}
// The tile a key moves to from tile i of n, cols to a row; a move with no tile there stays put.
export function gridMove(i, key, cols, n) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  const to = i + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[key] ?? 0);
  return to >= 0 && to < n ? to : i;
}
export function bindLightboxGrid(d) {
  const MIN = 5, TILE = 180, ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const gridOf = (box) => box.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const fit = (g) => { g.style.gridTemplateColumns = `repeat(${gridCols(g.clientWidth, TILE)}, minmax(0, 1fr))`; };
  const current = (box) => {
    const i = at(box);
    tiles(box).forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
  };
  const close = (box, focus) => {
    const g = gridOf(box);
    if (!g) return;
    g.feSeen?.disconnect();
    g.remove();
    box.classList.remove('is-grid');
    const b = box.querySelector('.fe-lightbox-all');
    b.setAttribute('aria-pressed', 'false');
    if (focus) b.focus();
  };
  const open = (box) => {
    if (gridOf(box)) return;
    const play = box.querySelector('.cdk-lightbox-play');
    if (play?.getAttribute('aria-label') === 'Pause') play.click(); // the slideshow stops while the grid shows
    const g = d.createElement('div');
    g.className = 'fe-lightbox-grid';
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    const W = d.defaultView;
    const seen = W.IntersectionObserver && new W.IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { const s = e.target; if (s.dataset.srcset) s.srcset = s.dataset.srcset; s.src = s.dataset.src; seen.unobserve(s); }
    }, { root: g, rootMargin: '200px' });
    g.feSeen = seen;
    pics().forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      t.title = t.getAttribute('aria-label');
      s.alt = ''; s.draggable = false; s.decoding = 'async'; s.sizes = `${TILE}px`;
      s.dataset.src = img.currentSrc || img.src;
      if (img.srcset) s.dataset.srcset = img.srcset;
      t.append(s); g.append(t);
      if (seen) seen.observe(s); else { s.loading = 'lazy'; s.src = s.dataset.src; }
    });
    box.append(g);
    box.classList.add('is-grid');
    box.querySelector('.fe-lightbox-all').setAttribute('aria-pressed', 'true');
    fit(g);
    current(box);
    const t = tiles(box)[Math.max(0, at(box))];
    t?.focus();
    t?.scrollIntoView({ block: 'nearest' });
  };
  const show = (box, t) => {
    const list = tiles(box), n = list.length, k = list.indexOf(t);
    close(box, false);
    for (let s = (k - at(box) + n) % n; s > 0; s--) box.querySelector('.cdk-lightbox-next')?.click();
    box.querySelector('.fe-lightbox-all')?.focus();
  };
  const build = (box) => {
    const count = box.querySelector('.cdk-lightbox-count');
    if (pics().length < MIN || !count || box.querySelector('.fe-lightbox-all')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all';
    b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-pressed', 'false'); b.title = 'All pictures (G)';
    b.innerHTML = ICON;
    box.querySelector('.sqs-lightbox-close').before(b);
    new d.defaultView.MutationObserver(() => current(box)).observe(count, { childList: true, characterData: true, subtree: true });
    // Ours alone: lightbox.js would close on a press that is not on the picture. Play waits while the grid shows.
    box.addEventListener('click', (e) => {
      if (gridOf(box) && e.target.closest('.cdk-lightbox-play')) { e.stopPropagation(); return; }
      const a = e.target.closest('.fe-lightbox-all'), t = e.target.closest('.fe-lightbox-tile');
      if (!a && !t && !(gridOf(box) && e.target === gridOf(box))) return;
      e.stopPropagation();
      if (a) { if (gridOf(box)) close(box, true); else open(box); return; }
      if (t) show(box, t);
    }, true);
  };
  // Before lightbox.js's own keys: Escape leaves the grid, not the lightbox, and the arrows move between tiles.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !box.querySelector('.fe-lightbox-all') || e.ctrlKey || e.metaKey || e.altKey) return;
    const g = gridOf(box);
    if ((e.key === 'g' || e.key === 'G') && !e.target.closest?.('input, textarea, select, [contenteditable]')) {
      e.preventDefault(); e.stopPropagation();
      if (g) close(box, true); else open(box);
      return;
    }
    if (!g) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(box, true); return; }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const list = tiles(box), i = list.indexOf(d.activeElement);
    const to = list[gridMove(i < 0 ? Math.max(0, at(box)) : i, e.key, gridCols(g.clientWidth, TILE), list.length)];
    to?.focus();
    to?.scrollIntoView({ block: 'nearest' });
  }, true);
  d.defaultView.addEventListener('resize', () => { const g = d.querySelector('.cdk-image-lightbox .fe-lightbox-grid'); if (g) fit(g); });
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(() => {\n${gridCols}\n${gridMove}\n(${bindLightboxGrid})(document);\n})();`;
