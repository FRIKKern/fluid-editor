// All pictures: the open image Lightbox as a grid (ours, as photo galleries' grid view). With five or more Lightbox
// pictures drawn on the page, an All pictures button in the top left corner, or G, turns the lightbox into a grid of
// every picture in page order, as many columns as fit at about 180 px, each tile a button named by its alt, else
// 'Image 3', the shown one outlined and aria-current. A press, or Enter on a tile, shows that picture large again by
// pressing Next as often as it takes (as the strip does, lightbox-gallery.js); Escape, or the button again, goes back to
// the picture that was shown. The arrow keys move through the tiles by row and column, Home and End to the ends.
// Tiles load small as they scroll into the grid. Play stops while the grid shows. Fewer pictures keep the strip only.
// It runs as a string (LIGHTBOX_GRID_SCRIPT, after LIGHTBOX_GALLERY_SCRIPT) with its two helpers passed in.

// How many tiles of about `tile` px fit across `width` px; never fewer than one.
export const gridCols = (width, tile) => Math.max(1, Math.floor(width / tile));
// The tile a key moves to from tile i, in a grid of n tiles, cols across; a move off the grid stays put.
export const gridMove = (i, key, cols, n) => {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowRight') return Math.min(i + 1, n - 1);
  if (key === 'ArrowLeft') return Math.max(i - 1, 0);
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  return i;
};

export function bindLightboxGrid(d, cols, move) {
  const MIN = 5, TILE = 180, KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';
  let seen = null;
  // The same pictures lightbox.js steps through: only those drawn now.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const boxOf = () => d.querySelector('.cdk-image-lightbox');
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const gridOf = (box) => box.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const fit = (box) => { const g = gridOf(box); if (g) g.style.setProperty('--grid-cols', cols(g.clientWidth, TILE)); };
  const hide = (box, focus) => {
    const g = gridOf(box), b = box.querySelector('.fe-lightbox-grid-btn');
    if (!g) return;
    seen?.disconnect(); seen = null;
    g.remove();
    box.classList.remove('is-grid');
    if (b) b.setAttribute('aria-pressed', 'false');
    if (focus) b?.focus();
  };
  const show = (box) => {
    if (gridOf(box)) return;
    const list = pics(), i = at(box), b = box.querySelector('.fe-lightbox-grid-btn');
    // Play stops while the grid shows: its own button pauses it.
    const p = box.querySelector('.cdk-lightbox-play');
    if (p?.getAttribute('aria-label') === 'Pause') p.click();
    const g = d.createElement('div');
    g.className = 'fe-lightbox-grid';
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      if (k === i) t.setAttribute('aria-current', 'true');
      s.alt = ''; s.draggable = false; s.decoding = 'async';
      s.dataset.src = img.currentSrc || img.src;
      t.append(s); g.append(t);
    });
    box.append(g);
    box.classList.add('is-grid');
    if (b) b.setAttribute('aria-pressed', 'true');
    fit(box);
    // Tiles load as they scroll into the grid.
    const load = (s) => { if (s.dataset.src) { s.src = s.dataset.src; delete s.dataset.src; } };
    const IO = d.defaultView?.IntersectionObserver;
    if (IO) {
      seen = new IO((es) => { for (const e of es) if (e.isIntersecting) { load(e.target); seen?.unobserve(e.target); } }, { root: g, rootMargin: '200px' });
      g.querySelectorAll('img').forEach((s) => seen.observe(s));
    } else g.querySelectorAll('img').forEach(load);
    const t = tiles(box)[i] || tiles(box)[0];
    t?.focus();
    t?.scrollIntoView?.({ block: 'nearest' });
  };
  // A tile shows its picture large, as the strip does: Next as often as it takes, so the counter follows.
  const pick = (box, k) => {
    hide(box, false);
    const n = pics().length;
    for (let s = (k - at(box) + n) % n; s > 0; s--) box.querySelector('.cdk-lightbox-next')?.click();
    box.querySelector('.fe-lightbox-grid-btn')?.focus();
  };
  const build = (box) => {
    if (pics().length < MIN || !box.querySelector('.cdk-lightbox-count') || box.querySelector('.fe-lightbox-grid-btn')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-grid-btn'; b.innerHTML = ICON;
    b.setAttribute('aria-label', 'All pictures'); b.title = 'All pictures (G)'; b.setAttribute('aria-pressed', 'false');
    box.querySelector('.sqs-lightbox-close')?.before(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      const g = e.target.closest('.fe-lightbox-grid-btn'), t = e.target.closest('.fe-lightbox-tile');
      if (g) { e.stopPropagation(); if (gridOf(box)) hide(box, true); else show(box); return; }
      if (t) { e.stopPropagation(); pick(box, tiles(box).indexOf(t)); return; }
      if (gridOf(box) && e.target.closest('.fe-lightbox-grid')) e.stopPropagation();
    });
  };
  // Before lightbox.js: in the grid Escape goes back to the picture, the arrows move through the tiles; G opens it.
  d.addEventListener('keydown', (e) => {
    const box = boxOf();
    if (!box || e.ctrlKey || e.metaKey || e.altKey) return;
    if (gridOf(box)) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hide(box, true); return; }
      if (KEYS.includes(e.key)) {
        e.preventDefault(); e.stopImmediatePropagation();
        const ts = tiles(box), g = gridOf(box), from = ts.indexOf(d.activeElement);
        const k = move(from < 0 ? Math.max(0, at(box)) : from, e.key, cols(g.clientWidth, TILE), ts.length);
        ts[k]?.focus(); ts[k]?.scrollIntoView?.({ block: 'nearest' });
        return;
      }
      // Tab keeps to the buttons the grid leaves drawn.
      if (e.key === 'Tab') {
        e.preventDefault(); e.stopImmediatePropagation();
        const bs = [...box.querySelectorAll('button')].filter((x) => x.getClientRects().length > 0), i = bs.indexOf(d.activeElement);
        bs[(i + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
        return;
      }
    }
    if ((e.key === 'g' || e.key === 'G') && box.querySelector('.fe-lightbox-grid-btn')) {
      e.preventDefault();
      if (gridOf(box)) hide(box, true); else show(box);
    }
  }, true);
  d.defaultView?.addEventListener('resize', () => { const box = boxOf(); if (box) fit(box); });
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { seen?.disconnect(); seen = null; }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}

// The helpers go in as arguments, so the script names nothing outside itself.
export const LIGHTBOX_GRID_SCRIPT = `(${bindLightboxGrid})(document, ${gridCols}, ${gridMove});`;
