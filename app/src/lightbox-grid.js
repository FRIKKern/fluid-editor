// The open image Lightbox's grid of every picture (ours, as photo galleries' grid view; not read on the oracle). With
// five or more Lightbox pictures drawn on the page, an All pictures button (G from the keyboard) sits at the top left
// and turns the lightbox into a grid of them all in page order, as many columns as fit at about 180 px, each tile
// named by its alt, else 'Image 3', and the shown one outlined and aria-current. A press, or Enter on a tile, shows
// that picture large again by pressing Next as often as it takes (as the strip does, lightbox-gallery.js), so the
// counter follows; Escape, or G again, goes back to the picture that was shown. The arrow keys move through the tiles
// by row and column, Home and End to the ends. Tiles take their picture as they scroll into the grid. The slideshow's
// Play stops while the grid shows. Fewer than five pictures keep the strip only. Bound once on the document, it names
// nothing outside itself; gridCols and gridMove go into its string as arguments (it runs after the strip's).
// Columns of about `tile` px in `width` px: at least one.
export function gridCols(width, tile) { return Math.max(1, Math.floor(width / tile)); }
// The tile a key moves to from tile i of n in `cols` columns; a move with no tile there stays put.
export function gridMove(i, key, cols, n) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowLeft') return Math.max(0, i - 1);
  if (key === 'ArrowRight') return Math.min(n - 1, i + 1);
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  return i;
}
export function bindLightboxGrid(d) { bindGrid(d, gridCols, gridMove); }
// The page's own: cols and move are gridCols and gridMove, passed in so the string names nothing outside it.
function bindGrid(d, cols, move) {
  const TILE = 180, LEAST = 5;
  const ICON = 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z', KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const tiles = (box) => [...box.querySelectorAll('.cdk-lightbox-tile')];
  const on = (box) => box.classList.contains('is-grid');
  const fit = (box) => { const g = box.querySelector('.cdk-lightbox-grid'); g.dataset.cols = cols(g.clientWidth, TILE); g.style.gridTemplateColumns = `repeat(${g.dataset.cols}, 1fr)`; };
  const colsOf = (box) => Number(box.querySelector('.cdk-lightbox-grid').dataset.cols) || 1;
  const focusTile = (box, i) => tiles(box).forEach((t, k) => { t.tabIndex = k === i ? 0 : -1; if (k === i) t.focus(); });
  const show = (box) => {
    const p = box.querySelector('.cdk-lightbox-play');
    if (p && p.getAttribute('aria-label') === 'Pause') p.click(); // the slideshow stops
    const i = at(box);
    tiles(box).forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    box.classList.add('is-grid');
    box.querySelector('.cdk-lightbox-all').setAttribute('aria-expanded', 'true');
    fit(box);
    focusTile(box, Math.max(0, i));
    tiles(box)[Math.max(0, i)]?.scrollIntoView({ block: 'nearest' });
  };
  const hide = (box) => {
    box.classList.remove('is-grid');
    const a = box.querySelector('.cdk-lightbox-all');
    a.setAttribute('aria-expanded', 'false');
    a.focus();
  };
  const pick = (box, t) => {
    const list = tiles(box), n = list.length;
    hide(box);
    for (let k = (list.indexOf(t) - at(box) + n) % n; k > 0; k--) box.querySelector('.cdk-lightbox-next')?.click();
  };
  const build = (box) => {
    const list = pics();
    if (list.length < LEAST || !box.querySelector('.cdk-lightbox-count') || box.querySelector('.cdk-lightbox-all')) return;
    const a = d.createElement('button');
    a.type = 'button'; a.className = 'cdk-lightbox-all';
    a.setAttribute('aria-label', 'All pictures'); a.setAttribute('aria-keyshortcuts', 'G'); a.setAttribute('aria-expanded', 'false');
    a.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON}"/></svg>`;
    const g = d.createElement('div');
    g.className = 'cdk-lightbox-grid'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    const IO = d.defaultView.IntersectionObserver;
    const io = IO && new IO((es, o) => es.forEach((e) => { if (e.isIntersecting) { e.target.src = e.target.dataset.src; o.unobserve(e.target); } }), { root: g, rootMargin: '200px' });
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'cdk-lightbox-tile'; t.tabIndex = -1;
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      s.alt = ''; s.draggable = false; s.decoding = 'async'; s.dataset.src = img.currentSrc || img.src;
      if (io) io.observe(s); else s.src = s.dataset.src;
      t.append(s); g.append(t);
    });
    box.querySelector('.sqs-lightbox-close').after(a);
    box.append(g);
    // Ours alone: lightbox.js would close on a press that is not on the picture, and step on a swipe.
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.cdk-lightbox-all'), t = e.target.closest('.cdk-lightbox-tile');
      if (!b && !e.target.closest('.cdk-lightbox-grid')) return;
      e.stopPropagation();
      if (b) { if (on(box)) hide(box); else show(box); } else if (t) pick(box, t);
    });
    g.addEventListener('pointerdown', (e) => e.stopPropagation());
  };
  // Before lightbox.js: in the grid, Escape and the arrows are the grid's; Tab goes round the buttons drawn only.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !box.querySelector('.cdk-lightbox-all') || e.ctrlKey || e.metaKey || e.altKey) return;
    const mine = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'g' || e.key === 'G') { mine(); if (on(box)) hide(box); else show(box); return; }
    if (e.key === 'Tab') {
      mine();
      const bs = [...box.querySelectorAll('button')].filter((b) => b.tabIndex >= 0 && b.getClientRects().length > 0), i = bs.indexOf(d.activeElement);
      bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
      return;
    }
    if (!on(box)) return;
    if (e.key === 'Escape') { mine(); hide(box); return; }
    if (KEYS.includes(e.key)) {
      mine();
      const list = tiles(box), i = list.indexOf(d.activeElement);
      focusTile(box, move(i < 0 ? Math.max(0, at(box)) : i, e.key, colsOf(box), list.length));
    }
  }, true);
  d.defaultView.addEventListener('resize', () => { const box = d.querySelector('.cdk-image-lightbox.is-grid'); if (box) fit(box); });
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(${bindGrid})(document, ${gridCols}, ${gridMove});`;
