// The open lightbox's grid of every picture (ours, as photo galleries' grid view; not read on the oracle). With five
// or more Lightbox pictures on the page, an All pictures button (G from the keyboard) at the lightbox's top left turns
// it into a grid of every picture in page order, as many columns as fit at about 180 px, each tile named by its alt,
// else 'Image 3', the shown one outlined. A press or Enter on a tile shows that picture large again by pressing Next as
// often as it takes (as the strip does, lightbox-gallery.js); Escape, G or All pictures again go back to the picture
// that was shown. The arrow keys move through the tiles by row and column, Home and End to the ends. A tile loads its
// picture, at tile size, as it scrolls into the grid. Play stops while the grid shows. It names nothing outside
// itself and the two helpers it is handed (it runs as a string after LIGHTBOX_GALLERY_SCRIPT).
// How many tiles of about `tile` px fit across `width`: at least one.
export function gridCols(width, tile) { return Math.max(1, Math.floor(width / tile)); }
// The tile a key moves to from tile i of n laid out `cols` across; a move with no tile there stays.
export function gridMove(i, key, cols, n) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowRight') return Math.min(i + 1, n - 1);
  if (key === 'ArrowLeft') return Math.max(i - 1, 0);
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  return i;
}
export function bindLightboxGrid(d, cols = gridCols, move = gridMove) {
  const MIN = 5, TILE = 180, KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  const w = d.defaultView;
  // The same pictures lightbox.js steps through, in its order: only those drawn now.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1 || 0;
  const gridOf = (box) => box.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const across = (box) => { const g = gridOf(box); return g ? cols(g.clientWidth, TILE) : 1; };
  const focusTile = (box, k) => {
    tiles(box).forEach((t, j) => { t.tabIndex = j === k ? 0 : -1; });
    const t = tiles(box)[k];
    if (t) { t.focus(); t.scrollIntoView?.({ block: 'nearest' }); }
  };
  const shut = (box) => {
    const g = gridOf(box);
    if (!g) return;
    g.feSeen?.disconnect();
    g.remove();
    box.classList.remove('is-grid');
    const b = box.querySelector('.fe-lightbox-all');
    b?.setAttribute('aria-pressed', 'false');
    b?.focus();
  };
  const show = (box) => {
    const list = pics();
    if (list.length < MIN || gridOf(box)) return;
    // Play stops while the grid shows (lightbox-gallery.js names its button Pause while it runs).
    const p = box.querySelector('.cdk-lightbox-play');
    if (p?.getAttribute('aria-label') === 'Pause') p.click();
    const g = d.createElement('div'), was = Math.min(at(box), list.length - 1);
    g.className = 'fe-lightbox-grid'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    // A tile's picture loads, at tile size, as it scrolls into the grid.
    const seen = w.IntersectionObserver && new w.IntersectionObserver((es) => {
      for (const e of es) {
        if (!e.isIntersecting) continue;
        const s = e.target.querySelector('img'), src = e.target.feSrc;
        if (src.set) { s.sizes = TILE + 'px'; s.srcset = src.set; }
        s.src = src.one;
        seen.unobserve(e.target);
      }
    }, { root: g, rootMargin: '200px' });
    g.feSeen = seen;
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile'; t.tabIndex = -1;
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      if (k === was) t.setAttribute('aria-current', 'true');
      s.alt = ''; s.draggable = false; s.decoding = 'async';
      t.feSrc = { one: img.currentSrc || img.src, set: img.getAttribute('srcset') };
      if (!seen) s.src = t.feSrc.one;
      t.append(s); g.append(t);
    });
    box.append(g);
    box.classList.add('is-grid');
    box.querySelector('.fe-lightbox-all')?.setAttribute('aria-pressed', 'true');
    g.style.gridTemplateColumns = `repeat(${across(box)}, minmax(0, 1fr))`;
    if (seen) for (const t of g.children) seen.observe(t);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target.closest('.fe-lightbox-tile');
      if (!t) return;
      const k = tiles(box).indexOf(t), n = tiles(box).length, from = at(box);
      shut(box);
      for (let j = (k - from + n) % n; j > 0; j--) box.querySelector('.cdk-lightbox-next')?.click();
    });
    focusTile(box, was);
  };
  const build = (box) => {
    if (pics().length < MIN || box.querySelector('.fe-lightbox-all')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all';
    b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';
    box.querySelector('.sqs-lightbox-close')?.before(b);
    b.addEventListener('click', (e) => { e.stopPropagation(); if (gridOf(box)) shut(box); else show(box); });
  };
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !box.querySelector('.fe-lightbox-all') || e.ctrlKey || e.metaKey || e.altKey) return;
    const g = gridOf(box), mine = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'g' || e.key === 'G') { mine(); if (g) shut(box); else show(box); return; }
    if (!g) return;
    if (e.key === 'Escape') { mine(); shut(box); return; }
    const ts = tiles(box), i = ts.indexOf(d.activeElement);
    if (KEYS.includes(e.key)) { mine(); focusTile(box, i < 0 ? 0 : move(i, e.key, across(box), ts.length)); return; }
    // Tab goes round All pictures, Close and the tile last focused: the picture's own buttons sit under the grid.
    if (e.key === 'Tab') {
      mine();
      const ring = [box.querySelector('.fe-lightbox-all'), box.querySelector('.sqs-lightbox-close'), ts.find((t) => t.tabIndex === 0) || ts[0]].filter(Boolean);
      const k = ring.indexOf(d.activeElement);
      ring[(k + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus();
    }
  }, true);
  w.addEventListener('resize', () => {
    const box = d.querySelector('.cdk-image-lightbox'), g = box && gridOf(box);
    if (g) g.style.gridTemplateColumns = `repeat(${across(box)}, minmax(0, 1fr))`;
  });
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(${bindLightboxGrid})(document, ${gridCols}, ${gridMove});`;
