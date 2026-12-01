// The open image Lightbox's grid of all pictures (ours, as photo galleries' grid view; not read on the oracle). With five
// or more Lightbox pictures on the page, an All pictures button (G from the keyboard) turns the open lightbox into a grid
// of every picture in page order, as many columns as fit at about 180 px, each tile named by its alt, else 'Image 3', the
// shown one outlined and aria-current. A press, or Enter on a tile, shows that picture large again by pressing Next as
// often as it takes (lightbox-gallery.js does the same); Escape goes back to the picture that was shown. The arrow keys
// move through the tiles by row and column, Home and End to the ends. Tiles load small as they scroll into the grid.
// A running Play is stopped. Fewer than five pictures keep the strip only. Bound once on the document, it names nothing
// outside itself but gridCols and gridMove, which LIGHTBOX_GRID_SCRIPT writes ahead of it.

// Columns of about `tile` px that fit in `width`, at least one.
export function gridCols(width, tile) {
  return Math.max(1, Math.floor(width / tile));
}

// The tile a key moves to from tile i, in n tiles laid out cols to a row; a key with nowhere to go stays on i.
export function gridMove(i, key, cols, n) {
  if (key === 'ArrowRight') return Math.min(i + 1, n - 1);
  if (key === 'ArrowLeft') return Math.max(i - 1, 0);
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return i;
}

export function bindLightboxGrid(d) {
  const MIN = 5, TILE = 180, KEYS = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'];
  const w = d.defaultView;
  // The same pictures lightbox.js steps through: only those drawn now, in page order.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const gridOf = (box) => box.querySelector('.fe-lightbox-grid');
  const shown = (box) => !!gridOf(box) && !gridOf(box).hidden;
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const cols = (g) => gridCols(g.clientWidth, TILE);
  const fit = (g) => { g.style.gridTemplateColumns = `repeat(${cols(g)}, minmax(0, 1fr))`; };
  // A tile's picture is asked for once it scrolls into the grid, at the tile's size from the picture's srcset.
  const load = (t) => {
    const s = t.querySelector('img');
    if (!s || s.src) return;
    if (t.feSrcset) { s.sizes = TILE + 'px'; s.srcset = t.feSrcset; }
    s.src = t.feSrc;
  };
  const make = (box) => {
    const g = d.createElement('div');
    g.className = 'fe-lightbox-grid'; g.hidden = true;
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    pics().forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile'; t.tabIndex = -1;
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      t.feSrc = img.currentSrc || img.src; t.feSrcset = img.getAttribute('srcset') || '';
      s.alt = ''; s.draggable = false; s.decoding = 'async';
      t.append(s); g.append(t);
    });
    box.append(g);
    if (w.IntersectionObserver) {
      const io = new w.IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } }), { root: g, rootMargin: '200px 0px' });
      tiles(box).forEach((t) => io.observe(t));
    } else tiles(box).forEach(load);
    if (w.ResizeObserver) new w.ResizeObserver(() => fit(g)).observe(g);
    return g;
  };
  const focusTile = (box, i) => tiles(box).forEach((t, k) => { t.tabIndex = k === i ? 0 : -1; if (k === i) t.focus(); });
  const open = (box) => {
    const g = gridOf(box) || make(box), i = at(box), btn = box.querySelector('.fe-lightbox-all');
    // The slideshow stops while the grid shows (lightbox-gallery.js names its Play 'Pause' while it runs).
    const play = box.querySelector('.cdk-lightbox-play');
    if (play?.getAttribute('aria-label') === 'Pause') play.click();
    tiles(box).forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    g.hidden = false; box.classList.add('has-grid');
    btn?.setAttribute('aria-pressed', 'true');
    fit(g);
    focusTile(box, i);
    tiles(box)[i]?.scrollIntoView?.({ block: 'nearest' });
  };
  const close = (box) => {
    const g = gridOf(box);
    if (!g) return;
    g.hidden = true; box.classList.remove('has-grid');
    const btn = box.querySelector('.fe-lightbox-all');
    btn?.setAttribute('aria-pressed', 'false');
    btn?.focus();
  };
  const pick = (box, t) => {
    const all = tiles(box), n = all.length;
    close(box);
    for (let k = (all.indexOf(t) - at(box) + n) % n; k > 0; k--) box.querySelector('.cdk-lightbox-next')?.click();
  };
  const build = (box) => {
    if (pics().length < MIN || !box.querySelector('.cdk-lightbox-count') || box.querySelector('.fe-lightbox-all')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all';
    b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>';
    box.querySelector('.sqs-lightbox-close').before(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      const a = e.target.closest('.fe-lightbox-all'), t = e.target.closest('.fe-lightbox-tile');
      if (!a && !t && !(shown(box) && e.target.closest('.fe-lightbox-grid'))) return;
      e.stopPropagation();
      if (a) { if (shown(box)) close(box); else open(box); return; }
      if (t) pick(box, t);
    });
  };
  // Before lightbox.js: its arrows step the picture and its Escape closes the lightbox, neither wanted while the grid shows.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !box.querySelector('.fe-lightbox-all') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!shown(box)) {
      if ((e.key === 'g' || e.key === 'G') && !box.feZoomed?.()) { e.preventDefault(); e.stopImmediatePropagation(); open(box); }
      return;
    }
    const all = tiles(box), i = Math.max(0, all.findIndex((t) => t.tabIndex === 0));
    if (e.key === 'Escape' || e.key === 'g' || e.key === 'G') { e.preventDefault(); e.stopImmediatePropagation(); close(box); return; }
    if (KEYS.includes(e.key)) {
      e.preventDefault(); e.stopImmediatePropagation();
      focusTile(box, gridMove(i, e.key, cols(gridOf(box)), all.length));
      d.activeElement?.scrollIntoView?.({ block: 'nearest' });
      return;
    }
    // Tab goes round the buttons that show: All pictures, Close and the focused tile.
    if (e.key === 'Tab') {
      e.preventDefault(); e.stopImmediatePropagation();
      const bs = [...box.querySelectorAll('button')].filter((o) => o.getClientRects().length > 0 && (!o.classList.contains('fe-lightbox-tile') || o.tabIndex === 0));
      const k = bs.indexOf(d.activeElement);
      bs[(k < 0 ? 0 : k + (e.shiftKey ? -1 : 1) + bs.length) % bs.length]?.focus();
    }
  }, true);
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}

// Its own scope, so the helpers it writes ahead of the binding meet nothing else on the page.
export const LIGHTBOX_GRID_SCRIPT = `(() => {\n${gridCols}\n${gridMove}\n(${bindLightboxGrid})(document);\n})();`;
