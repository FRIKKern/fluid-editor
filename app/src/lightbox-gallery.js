// The open image Lightbox's strip and slideshow (ours, inferred: not read on the oracle). With two or more Lightbox
// pictures on the page (lightbox.js made Previous, Next and the '2 of 5' counter), a row of small thumbnails sits along
// the bottom, one button per picture named by its alt, else 'Image 3'; the shown one is outlined and aria-current.
// A press, or Enter on a focused thumbnail, shows that picture by pressing Next as often as it takes, so the
// counter follows. A Play button beside Close steps on every 4 seconds through Next, wrapping round, and is named
// Pause while it runs. Hovering the picture, focusing another control, an arrow key, a swipe or any step not its
// own pauses it; closing the lightbox stops it. Nothing starts by itself, so a visitor who asks for less motion
// sees no motion until they press Play. Bound once on the document, it names nothing outside itself (it runs as a string).
import { LIGHTBOX_CAPTION_SCRIPT } from './lightbox-caption.js'; // the caption and CC ride along
import { LIGHTBOX_LINK_SCRIPT } from './lightbox-link.js'; // and the picture's own address and Share
import { LIGHTBOX_GRID_SCRIPT } from './lightbox-grid.js'; // and All pictures, the grid
export function bindLightboxGallery(d) {
  const EVERY = 4000, PLAY = 'M8 5l11 7-11 7z', PAUSE = 'M9 5v14M15 5v14';
  let timer = 0, want = -1;
  // The same pictures lightbox.js steps through: only those drawn now, so the strip matches the '2 of 5' counter.
  const pics = () => [...d.querySelectorAll('.image-lightbox .fluid-image-container')].filter((c) => c.getClientRects().length > 0).map((c) => c.querySelector('img')).filter(Boolean);
  const at = (box) => parseInt(box.querySelector('.cdk-lightbox-count')?.textContent, 10) - 1;
  const play = (box) => box.querySelector('.cdk-lightbox-play');
  const mark = (box, on) => {
    const b = play(box);
    if (!b) return;
    b.setAttribute('aria-label', on ? 'Pause' : 'Play');
    b.querySelector('path').setAttribute('d', on ? PAUSE : PLAY);
  };
  const stop = (box) => { clearInterval(timer); timer = 0; if (box) mark(box, false); };
  const next = (box) => {
    const n = box.querySelectorAll('.cdk-lightbox-thumb').length;
    if (!box.isConnected || !n) { stop(); return; }
    want = (at(box) + 1) % n;
    box.querySelector('.cdk-lightbox-next')?.click();
  };
  const start = (box) => { stop(box); want = at(box); timer = setInterval(() => next(box), EVERY); mark(box, true); };
  const current = (box) => {
    const i = at(box);
    box.querySelectorAll('.cdk-lightbox-thumb').forEach((t, k) => { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    if (timer && i !== want) stop(box);
  };
  const build = (box) => {
    const list = pics(), count = box.querySelector('.cdk-lightbox-count');
    if (list.length < 2 || !count || box.querySelector('.cdk-lightbox-strip')) return;
    box.classList.add('has-gallery');
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'cdk-lightbox-play';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
    box.querySelector('.sqs-lightbox-close').before(b);
    mark(box, false);
    const strip = d.createElement('div');
    strip.className = 'cdk-lightbox-strip';
    list.forEach((img, k) => {
      const t = d.createElement('button'), s = d.createElement('img');
      t.type = 'button'; t.className = 'cdk-lightbox-thumb';
      t.setAttribute('aria-label', img.alt.trim() || `Image ${k + 1}`);
      s.src = img.currentSrc || img.src; s.alt = ''; s.draggable = false;
      t.append(s); strip.append(t);
    });
    box.append(strip);
    current(box);
    new d.defaultView.MutationObserver(() => current(box)).observe(count, { childList: true, characterData: true, subtree: true });
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      const p = e.target.closest('.cdk-lightbox-play'), t = e.target.closest('.cdk-lightbox-thumb');
      if (!p && !t) return;
      e.stopPropagation();
      if (p) { if (timer) stop(box); else start(box); return; }
      stop(box);
      const thumbs = [...box.querySelectorAll('.cdk-lightbox-thumb')], n = thumbs.length;
      for (let k = (thumbs.indexOf(t) - at(box) + n) % n; k > 0; k--) box.querySelector('.cdk-lightbox-next')?.click();
    });
    box.addEventListener('mouseover', (e) => { if (timer && e.target.closest('.cdk-image-lightbox-padder img')) stop(box); });
    box.addEventListener('focusin', (e) => { if (timer && e.target.closest('button') && !e.target.closest('.cdk-lightbox-play')) stop(box); });
    box.addEventListener('pointerdown', (e) => { if (timer && e.pointerType === 'touch' && !e.target.closest('button')) stop(box); });
  };
  d.addEventListener('keydown', (e) => {
    const box = timer && d.querySelector('.cdk-image-lightbox');
    if (box && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Home' || e.key === 'End')) stop(box);
  }, true);
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) stop();
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_GALLERY_SCRIPT = `(${bindLightboxGallery})(document);\n${LIGHTBOX_CAPTION_SCRIPT}\n${LIGHTBOX_LINK_SCRIPT}\n${LIGHTBOX_GRID_SCRIPT}`;
