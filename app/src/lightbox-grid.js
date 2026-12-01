// The open image Lightbox's grid of every picture (ours, as photo galleries' grid view: not read on the oracle). With
// five or more Lightbox pictures drawn on the page, an All pictures button sits at the lightbox's top left (G from the
// keyboard) and turns it into a grid of every picture in page order, as many columns as fit at about 180px, each tile
// named by its alt, else 'Image 3', the shown one outlined and aria-current. A press, or Enter on a tile, shows that
// picture large again by pressing Next as often as it takes (as the strip does, lightbox-gallery.js), so the counter
// follows; Escape, G or the button goes back to the picture that was shown. The arrow keys move through the tiles by
// row and column, Home and End to the ends. Tiles load small as they scroll into the grid. Play stops while it shows.
// Bound once on the document; it runs as a string, so the grid's sums come in as arguments: bindLightboxGrid(document,
// gridCols, gridMove), as LIGHTBOX_GRID_SCRIPT writes it.
// How many columns of about `tile` px fit in `width`: at least one.
export function gridCols(width, tile) { return Math.max(1, Math.floor(width / tile)); }
// The tile a key moves to from tile i of n in rows of cols; a move with no tile there stays put.
export function gridMove(i, key, cols, n) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowLeft') return i > 0 ? i - 1 : i;
  if (key === 'ArrowRight') return i < n - 1 ? i + 1 : i;
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  return i;
}
export function bindLightboxGrid(d, cols, move) {
  const MIN = 5, TILE = 180;
  const w = d.defaultView;
  // The pictures lightbox.js steps through, in its order: only those drawn now.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const gridOf = (box) => box.querySelector('.cdk-lightbox-grid');
  const tiles = (g) => [...g.querySelectorAll('.cdk-lightbox-tile')];
  const fit = (g) => { const n = cols(g.clientWidth, TILE); g.dataset.cols = n; g.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`; };
  const focusTile = (g, k) => {
    tiles(g).forEach((t, j) => { t.tabIndex = j === k ? 0 : -1; });
    const t = tiles(g)[k];
    if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'nearest' }); }
  };
  const leave = (box) => {
    const g = gridOf(box);
    if (!g) return;
    g.feSeen?.disconnect();
    g.remove();
    box.classList.remove('is-grid');
    const b = box.querySelector('.cdk-lightbox-all');
    b?.setAttribute('aria-pressed', 'false');
    b?.focus();
  };
  const enter = (box) => {
    const list = pics(), b = box.querySelector('.cdk-lightbox-all');
    if (gridOf(box) || !b || list.length < MIN) return;
    // The slideshow rests while the grid shows (lightbox-gallery.js names its running Play 'Pause').
    const p = box.querySelector('.cdk-lightbox-play');
    if (p?.getAttribute('aria-label') === 'Pause') p.click();
    const g = d.createElement('div'), shown = Math.max(0, at(box));
    g.className = 'cdk-lightbox-grid'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'cdk-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      if (k === shown) t.setAttribute('aria-current', 'true');
      s.alt = ''; s.draggable = false; s.decoding = 'async';
      s.feSrc = img.currentSrc || img.src;
      if (img.srcset) { s.feSet = img.srcset; s.sizes = `${TILE}px`; }
      t.append(s); g.append(t);
    });
    box.classList.add('is-grid');
    b.setAttribute('aria-pressed', 'true');
    box.append(g);
    fit(g);
    // Small and late: a tile's picture is asked for as it scrolls near the grid's view, at the tile's own size.
    const load = (s) => { if (s.feSet) s.srcset = s.feSet; s.src = s.feSrc; };
    if (w.IntersectionObserver) {
      g.feSeen = new w.IntersectionObserver((es) => {
        for (const e of es) if (e.isIntersecting) { const s = e.target.querySelector('img'); g.feSeen.unobserve(e.target); load(s); }
      }, { root: g, rootMargin: '200px 0px' });
      tiles(g).forEach((t) => g.feSeen.observe(t));
    } else tiles(g).forEach((t) => load(t.querySelector('img')));
    focusTile(g, shown);
  };
  const pick = (box, t) => {
    const g = gridOf(box), list = tiles(g), n = list.length, k = list.indexOf(t);
    leave(box);
    for (let s = (k - at(box) + n) % n; s > 0; s--) box.querySelector('.cdk-lightbox-next')?.click();
  };
  const build = (box) => {
    const count = box.querySelector('.cdk-lightbox-count');
    if (!count || box.querySelector('.cdk-lightbox-all') || pics().length < MIN) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'cdk-lightbox-all';
    b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';
    box.querySelector('.sqs-lightbox-close').before(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      const a = e.target.closest('.cdk-lightbox-all'), t = e.target.closest('.cdk-lightbox-tile');
      if (a) { e.stopPropagation(); if (gridOf(box)) leave(box); else enter(box); return; }
      if (t) { e.stopPropagation(); pick(box, t); return; }
      if (e.target.closest('.cdk-lightbox-grid')) e.stopPropagation();
    });
  };
  // Before lightbox.js: while the grid shows, Escape leaves it rather than the lightbox, the arrows move through the
  // tiles rather than the pictures, and Tab goes round the buttons drawn now.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox'), b = box?.querySelector('.cdk-lightbox-all');
    if (!b || e.ctrlKey || e.metaKey || e.altKey) return;
    const g = gridOf(box), k = e.key;
    const own = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if ((k === 'g' || k === 'G') && !e.target.closest?.('input, textarea, select, [contenteditable]')) { own(); if (g) leave(box); else enter(box); return; }
    if (!g) return;
    if (k === 'Escape') { own(); leave(box); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Home' || k === 'End') {
      own();
      const list = tiles(g), i = list.indexOf(d.activeElement);
      const from = i >= 0 ? i : Math.max(0, list.findIndex((t) => t.getAttribute('aria-current') === 'true'));
      focusTile(g, move(from, k, parseInt(g.dataset.cols, 10) || 1, list.length));
      return;
    }
    if (k === 'Tab') {
      own();
      const bs = [...box.querySelectorAll('button')].filter((o) => o.tabIndex >= 0 && o.getClientRects().length > 0), i = bs.indexOf(d.activeElement);
      (i < 0 ? b : bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]).focus();
    }
  }, true);
  w?.addEventListener('resize', () => { const g = d.querySelector('.cdk-image-lightbox .cdk-lightbox-grid'); if (g) fit(g); });
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(${bindLightboxGrid})(document, ${gridCols}, ${gridMove});`;
