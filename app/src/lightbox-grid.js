// The open lightbox's grid of every picture (ours, as photo galleries' grid view; not read on the oracle). With five or
// more Lightbox pictures on the page, an All pictures button at the top left (G from the keyboard) lays every picture
// out in page order, as many columns as fit at about 180 px, each tile a button named by its alt, else 'Image 3', the
// shown one outlined and aria-current. A press, or Enter on a tile, shows that picture large by pressing Next as often
// as it takes (as the strip does, lightbox-gallery.js), so the counter follows; Escape goes back to the picture that
// was shown. The arrow keys move through the tiles by row and column, Home and End to the ends. A tile loads its
// picture only as it scrolls into the grid. The slideshow's Play stops while the grid shows. It names nothing outside
// itself and its two helpers, passed in (it runs as a string after LIGHTBOX_GALLERY_SCRIPT).
export const gridCols = (width, tile) => Math.max(1, Math.floor(width / tile));
export const gridMove = (i, key, cols, n) => {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowLeft') return Math.max(0, i - 1);
  if (key === 'ArrowRight') return Math.min(n - 1, i + 1);
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  return i;
};
function bindGrid(d, colsOf, move) {
  const FEW = 5, TILE = 180, ICON = 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z';
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const gridOf = (box) => box.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  let cols = 1, ro = null, io = null;
  const fit = (g) => { cols = colsOf(g.clientWidth - 64, TILE); g.style.gridTemplateColumns = `repeat(${cols}, 1fr)`; };
  const hide = (box, focus) => {
    const g = gridOf(box);
    ro?.disconnect(); io?.disconnect(); ro = io = null;
    g?.remove();
    box.classList.remove('is-grid');
    const b = box.querySelector('.fe-lightbox-all');
    b?.setAttribute('aria-pressed', 'false');
    if (focus) b?.focus();
  };
  const show = (box) => {
    const list = pics();
    if (list.length < FEW || gridOf(box)) return;
    box.querySelector('.cdk-lightbox-play[aria-label="Pause"]')?.click(); // the slideshow stops
    const w = d.defaultView, g = d.createElement('div'), i = at(box);
    g.className = 'fe-lightbox-grid';
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    io = w.IntersectionObserver ? new w.IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      const s = e.target.querySelector('img');
      if (s.dataset.src) { s.src = s.dataset.src; delete s.dataset.src; }
      io.unobserve(e.target);
    }), { root: g, rootMargin: '200px 0px' }) : null;
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      if (k === i) t.setAttribute('aria-current', 'true');
      s.alt = ''; s.draggable = false; s.decoding = 'async';
      if (io) s.dataset.src = img.currentSrc || img.src; else s.src = img.currentSrc || img.src;
      t.append(s); g.append(t); io?.observe(t);
    });
    box.append(g);
    box.classList.add('is-grid');
    box.querySelector('.fe-lightbox-all').setAttribute('aria-pressed', 'true');
    fit(g);
    if (w.ResizeObserver) { ro = new w.ResizeObserver(() => fit(g)); ro.observe(g); }
    const t = tiles(box)[i] || tiles(box)[0];
    t.focus(); t.scrollIntoView?.({ block: 'nearest' });
  };
  const pick = (box, t) => {
    const all = tiles(box), n = all.length, k0 = all.indexOf(t);
    hide(box, true);
    for (let k = (k0 - at(box) + n) % n; k > 0; k--) box.querySelector('.cdk-lightbox-next')?.click();
  };
  const build = (box) => {
    if (pics().length < FEW || !box.querySelector('.cdk-lightbox-count') || box.querySelector('.fe-lightbox-all')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all';
    b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON}"/></svg>`;
    box.querySelector('.sqs-lightbox-close').before(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      const a = e.target.closest('.fe-lightbox-all'), t = e.target.closest('.fe-lightbox-tile');
      if (!a && !e.target.closest('.fe-lightbox-grid')) return;
      e.stopPropagation();
      if (a) { if (gridOf(box)) hide(box, true); else show(box); } else if (t) pick(box, t);
    });
  };
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !box.querySelector('.fe-lightbox-all') || e.ctrlKey || e.metaKey || e.altKey) return;
    const g = gridOf(box);
    if ((e.key === 'g' || e.key === 'G') && !e.target.closest?.('input, textarea, select, [contenteditable]')) {
      e.preventDefault(); e.stopPropagation();
      if (g) hide(box, true); else show(box);
      return;
    }
    if (!g) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(box, true); return; }
    if (e.key === 'Tab') {
      // Only what the grid leaves on screen: All pictures, Close and the tiles.
      e.preventDefault(); e.stopPropagation();
      const bs = [box.querySelector('.fe-lightbox-all'), box.querySelector('.sqs-lightbox-close'), ...tiles(box)].filter(Boolean), k = bs.indexOf(d.activeElement);
      bs[k < 0 ? 0 : (k + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
      return;
    }
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation(); // not lightbox.js's step nor a zoomed picture's pan
    const all = tiles(box), k = all.indexOf(d.activeElement), from = k < 0 ? Math.max(0, all.findIndex((t) => t.hasAttribute('aria-current'))) : k;
    const t = all[move(from, e.key, cols, all.length)];
    t?.focus(); t?.scrollIntoView?.({ block: 'nearest' });
  }, true);
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { ro?.disconnect(); io?.disconnect(); ro = io = null; }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export function bindLightboxGrid(d) { bindGrid(d, gridCols, gridMove); }
export const LIGHTBOX_GRID_SCRIPT = `(${bindGrid})(document, ${gridCols}, ${gridMove});`;
