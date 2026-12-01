// The open lightbox's All pictures grid (ours, as photo galleries' grid view; not read on the oracle). With five or more
// Lightbox pictures drawn on the page, an All pictures button at the top left (G from the keyboard) lays every picture
// out as tiles in page order, as many columns as fit at about 180 px, each named by its alt, else 'Image 3', the shown
// one outlined and aria-current. A press, or Enter on a tile, shows that picture large again by pressing Next as often
// as it takes (as the strip does, lightbox-gallery.js); Escape goes back to the picture that was shown. The arrow keys
// move through the tiles by row and column, Home and End to the ends. A tile loads its picture as it scrolls into the
// grid. The slideshow's Play stops while the grid shows. Fewer than five pictures keep the strip alone.
// Bound once on the document, it names nothing outside itself (it runs as a string after LIGHTBOX_GALLERY_SCRIPT).
// How many tiles of about `tile` px fit across `width` px: never fewer than one.
export function gridCols(width, tile) {
  return Math.max(1, Math.floor((Number(width) || 0) / (tile || 1)));
}
// The tile a key moves to from tile i of n laid out `cols` across; a move with no tile there stays put.
export function gridMove(i, key, cols, n) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowLeft') return Math.max(0, i - 1);
  if (key === 'ArrowRight') return Math.min(n - 1, i + 1);
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  return i;
}
// The two helpers come in as arguments: the script string passes them in beside this function.
export function bindLightboxGrid(d, gridColsOf = gridCols, gridMoveOf = gridMove) {
  const w = d.defaultView, MIN = 5, TILE = 180, KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';
  const cols = (width) => gridColsOf(width, TILE);
  // The same pictures lightbox.js steps through, in its order: only those drawn now.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const grid = (box) => box.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const lay = (box) => { const g = grid(box); if (g) g.style.setProperty('--fe-grid-cols', cols(g.clientWidth)); };
  const show = (box, k) => {
    const g = grid(box);
    if (!g) return;
    box.classList.remove('is-grid');
    g.feSeen?.disconnect(); g.remove();
    const n = pics().length, i = at(box);
    if (k >= 0 && n) for (let s = (k - i + n) % n; s > 0; s--) box.querySelector('.cdk-lightbox-next')?.click();
    box.querySelector('.fe-lightbox-all')?.focus();
  };
  const open = (box) => {
    if (grid(box)) return;
    const play = box.querySelector('.cdk-lightbox-play');
    if (play?.getAttribute('aria-label') === 'Pause') play.click(); // the slideshow rests while the grid shows
    const list = pics(), i = at(box), g = d.createElement('div');
    g.className = 'fe-lightbox-grid'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      if (k === i) t.setAttribute('aria-current', 'true');
      s.alt = ''; s.draggable = false; s.decoding = 'async'; s.dataset.src = img.currentSrc || img.src;
      t.append(s); g.append(t);
    });
    box.classList.add('is-grid');
    box.append(g);
    lay(box);
    const load = (s) => { if (s.dataset.src) { s.src = s.dataset.src; delete s.dataset.src; } };
    if (w.IntersectionObserver) {
      g.feSeen = new w.IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(e.target); g.feSeen.unobserve(e.target); } }), { root: g, rootMargin: '200px 0px' });
      g.querySelectorAll('img').forEach((s) => g.feSeen.observe(s));
    } else g.querySelectorAll('img').forEach(load);
    const here = tiles(box)[i] || tiles(box)[0];
    here?.focus(); here?.scrollIntoView?.({ block: 'nearest' });
  };
  const build = (box) => {
    if (pics().length < MIN || !box.querySelector('.cdk-lightbox-count') || box.querySelector('.fe-lightbox-all')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all'; b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = ICON;
    box.append(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      if (e.target.closest('.fe-lightbox-all')) { e.stopPropagation(); if (grid(box)) show(box, -1); else open(box); return; }
      if (!e.target.closest('.fe-lightbox-grid')) return;
      e.stopPropagation();
      const t = e.target.closest('.fe-lightbox-tile');
      if (t) show(box, tiles(box).indexOf(t));
    });
    // A swipe across the grid scrolls it; it does not step the picture behind it.
    box.addEventListener('pointerdown', (e) => { if (e.target.closest('.fe-lightbox-grid')) e.stopPropagation(); });
  };
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !box.querySelector('.fe-lightbox-all') || e.altKey || e.ctrlKey || e.metaKey) return;
    const g = grid(box);
    if (!g) {
      if ((e.key === 'g' || e.key === 'G') && !box.feZoomed?.()) { e.preventDefault(); open(box); }
      return;
    }
    const ts = tiles(box), here = ts.indexOf(d.activeElement);
    if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') { e.preventDefault(); e.stopPropagation(); show(box, -1); return; }
    if (KEYS.includes(e.key)) {
      e.preventDefault(); e.stopPropagation();
      const k = here < 0 ? Math.max(0, at(box)) : gridMoveOf(here, e.key, cols(g.clientWidth), ts.length);
      ts[k]?.focus(); ts[k]?.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    if (e.key === 'Tab') {
      // lightbox.js cycles every button; the hidden ones cannot take the focus.
      e.preventDefault(); e.stopPropagation();
      const bs = [...box.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0), i = bs.indexOf(d.activeElement);
      bs[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
      return;
    }
    if (['+', '=', '-', '_', '0'].includes(e.key)) e.stopPropagation(); // no zoom on the picture behind the grid
  }, true);
  w?.addEventListener('resize', () => { const box = d.querySelector('.cdk-image-lightbox'); if (box) lay(box); });
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(${bindLightboxGrid})(document, ${gridCols}, ${gridMove});`;
