// The open image Lightbox's grid of every picture (ours, as photo galleries' grid view; not read on the oracle). With
// five or more Lightbox pictures on the page, an All pictures button (top left, G from the keyboard) turns the open
// lightbox into a grid of every picture in page order, as many columns as fit at about 180 px, each tile named by its
// alt, else 'Image 3', the shown one outlined and aria-current. A press, or Enter on a tile, shows that picture large by
// pressing Next as often as it takes (as the strip does, lightbox-gallery.js); Escape or the button again goes back to
// the picture that was shown. Arrow keys move through the tiles by row and column, Home and End to the ends. Tiles load
// lazily as they scroll into the grid. A running slideshow stops when the grid shows. Fewer than five: the strip only.
// It names nothing outside itself but gridCols and gridMove, written ahead of it (LIGHTBOX_GRID_SCRIPT).
export function gridCols(width, tile) {
  return Math.max(1, Math.floor(width / tile));
}
// The tile a key moves to from tile i of n in cols columns; a row above or below that holds no tile keeps i.
export function gridMove(i, key, cols, n) {
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  if (key === 'ArrowLeft') return Math.max(0, i - 1);
  if (key === 'ArrowRight') return Math.min(n - 1, i + 1);
  if (key === 'ArrowUp') return i - cols >= 0 ? i - cols : i;
  if (key === 'ArrowDown') return i + cols < n ? i + cols : i;
  return i;
}
export function bindLightboxGrid(d) {
  const MIN = 5, TILE = 180, ICON = 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z';
  // The same pictures lightbox.js steps through, in its order: only those drawn now.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const gridOf = (box) => box?.querySelector('.fe-lightbox-grid');
  const tiles = (box) => [...box.querySelectorAll('.fe-lightbox-tile')];
  const fit = (box) => {
    const g = gridOf(box);
    g.dataset.cols = gridCols(g.clientWidth, TILE);
    g.style.gridTemplateColumns = `repeat(${g.dataset.cols}, minmax(0, 1fr))`;
  };
  const cols = (box) => Number(gridOf(box).dataset.cols) || 1;
  const show = (box) => {
    const g = gridOf(box), b = box.querySelector('.fe-lightbox-all');
    const p = box.querySelector('.cdk-lightbox-play');
    if (p?.getAttribute('aria-label') === 'Pause') p.click(); // the slideshow stops while the grid shows
    box.classList.add('is-grid'); g.hidden = false; b.setAttribute('aria-pressed', 'true');
    fit(box);
    const i = at(box), ts = tiles(box);
    ts.forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    const t = ts[i] || ts[0];
    t?.focus(); t?.scrollIntoView({ block: 'nearest' });
  };
  const hide = (box, focus) => {
    box.classList.remove('is-grid'); gridOf(box).hidden = true;
    const b = box.querySelector('.fe-lightbox-all');
    b.setAttribute('aria-pressed', 'false');
    if (focus) b.focus();
  };
  const pick = (box, t) => {
    const ts = tiles(box), n = ts.length;
    hide(box, true);
    for (let k = (ts.indexOf(t) - at(box) + n) % n; k > 0; k--) box.querySelector('.cdk-lightbox-next')?.click();
  };
  const build = (box) => {
    const list = pics();
    if (list.length < MIN || !box.querySelector('.cdk-lightbox-count') || gridOf(box)) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-all';
    b.setAttribute('aria-label', 'All pictures'); b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-keyshortcuts', 'G');
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON}"/></svg>`;
    const g = d.createElement('div');
    g.className = 'fe-lightbox-grid'; g.hidden = true;
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'All pictures');
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'fe-lightbox-tile';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      s.loading = 'lazy'; s.decoding = 'async'; s.alt = ''; s.draggable = false;
      s.src = img.currentSrc || img.src;
      t.append(s); g.append(t);
    });
    box.querySelector('.sqs-lightbox-close').before(b);
    box.append(g);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => { e.stopPropagation(); if (g.hidden) show(box); else hide(box, true); });
    g.addEventListener('click', (e) => {
      e.stopPropagation();
      const t = e.target.closest('.fe-lightbox-tile');
      if (t) pick(box, t);
    });
  };
  d.defaultView.addEventListener('resize', () => { const box = d.querySelector('.cdk-image-lightbox'); if (gridOf(box) && !gridOf(box).hidden) fit(box); });
  // Ahead of lightbox.js: while the grid shows, Escape and the arrows are the grid's, and Tab stays on what is shown.
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox'), g = gridOf(box);
    if (!g || e.ctrlKey || e.metaKey || e.altKey) return;
    const own = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if ((e.key === 'g' || e.key === 'G') && !e.target.closest?.('input, textarea, [contenteditable]')) {
      own();
      if (g.hidden) show(box); else hide(box, true);
      return;
    }
    if (g.hidden) return;
    if (e.key === 'Escape') { own(); hide(box, true); return; }
    const ts = tiles(box);
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) {
      own();
      const from = ts.indexOf(d.activeElement), i = from < 0 ? Math.max(0, at(box)) : from;
      const t = ts[gridMove(i, e.key, cols(box), ts.length)];
      t.focus(); t.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Tab') {
      own();
      const cur = ts.find((t) => t.getAttribute('aria-current') === 'true') || ts[0];
      const ring = [box.querySelector('.fe-lightbox-all'), ts.includes(d.activeElement) ? d.activeElement : cur, box.querySelector('.sqs-lightbox-close')];
      const k = ring.indexOf(d.activeElement);
      ring[(k < 0 ? 0 : k + (e.shiftKey ? -1 : 1) + ring.length) % ring.length].focus();
    }
  }, true);
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GRID_SCRIPT = `(() => {
${gridCols}
${gridMove}
(${bindLightboxGrid})(document);
})();`;
