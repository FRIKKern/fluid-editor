// Full screen for the open image Lightbox (ours, as photo viewers do). A Full screen button left of Zoom, and F,
// make the lightbox fill the screen: the picture's box loses its margins, so the picture fits the whole screen, and the
// fit is asked again through the box's feFit() (lightbox-zoom.js), so zoom and pan work at the larger size. While full,
// every control (Previous, Next, the counter, the strip, Play, the caption) hides after two seconds without a pointer
// move or a key and shows again on any; the button reads Exit full screen. Escape leaves full screen first and closes
// the lightbox on a second press; closing it always leaves full screen. Where the browser cannot make it full screen
// (an iPhone, Preview's frame) there is no button and F does nothing. It runs as a string after LIGHTBOX_ZOOM_SCRIPT,
// so its helpers are written into the script as arguments.
export const canFull = (doc) => !!doc?.fullscreenEnabled;
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does with the lightbox full and/or open.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : '');
// Hides a box's controls (its fe-full-idle) ms after the last poke.
export function idleHide(ms) {
  let t = 0;
  return {
    poke(box) { box.classList.remove('fe-full-idle'); clearTimeout(t); t = setTimeout(() => box.classList.add('fe-full-idle'), ms); },
    stop(box) { clearTimeout(t); box?.classList.remove('fe-full-idle'); },
  };
}
export function bindLightboxFull(d, can, label, esc, idle) {
  const w = d.defaultView, idler = idle(2000);
  const IN = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', OUT = 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5';
  const boxNow = () => d.querySelector('.cdk-image-lightbox');
  const isFull = (box) => !!box && d.fullscreenElement === box;
  const toggle = (box) => {
    if (isFull(box)) d.exitFullscreen?.().catch(() => {});
    else box.requestFullscreen?.().catch(() => {});
  };
  const build = (box) => {
    const zoom = box.querySelector('.cdk-lightbox-zoom');
    if (!box.isConnected || !zoom || box.querySelector('.fe-lightbox-full')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full'; b.setAttribute('aria-label', label(false));
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IN}"/></svg>`;
    // Left of Zoom: the buttons already there (Share, CC, Next, Previous) move one place left.
    const right = parseFloat(w.getComputedStyle(zoom).right) || 0;
    for (const o of box.querySelectorAll('button')) {
      const r = parseFloat(w.getComputedStyle(o).right);
      if (o.parentElement === box && r > right) o.style.right = (r + 40) + 'px';
    }
    b.style.right = (right + 40) + 'px';
    zoom.before(b);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => { e.stopPropagation(); toggle(box); });
  };
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) {
      // A frame later: the strip, Play, CC and Share have taken their places by then.
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) w.requestAnimationFrame(() => build(n));
      for (const n of r.removedNodes) {
        if (!n.classList?.contains('cdk-image-lightbox')) continue;
        idler.stop(n);
        if (d.fullscreenElement && (d.fullscreenElement === n || n.contains(d.fullscreenElement))) d.exitFullscreen?.().catch(() => {});
      }
    }
  }).observe(d.body, { childList: true });
  if (!can(d)) return;
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
  d.addEventListener('fullscreenchange', () => {
    const box = boxNow();
    if (!box) return;
    const on = isFull(box), b = box.querySelector('.fe-lightbox-full');
    box.classList.toggle('is-full', on);
    b?.setAttribute('aria-label', label(on));
    b?.querySelector('path')?.setAttribute('d', on ? OUT : IN);
    if (on) idler.poke(box); else idler.stop(box);
    box.feFit?.();
  });
  // Escape while full leaves full screen alone (where the browser hands the key on); F toggles it.
  w.addEventListener('keydown', (e) => {
    const box = boxNow();
    if (!box) return;
    if (isFull(box)) idler.poke(box);
    if (e.key === 'Escape' && esc(isFull(box), true) === 'leave-full') { e.preventDefault(); e.stopImmediatePropagation(); toggle(box); return; }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && box.querySelector('.fe-lightbox-full')) { e.preventDefault(); toggle(box); }
  }, true);
  for (const t of ['pointermove', 'pointerdown', 'wheel']) d.addEventListener(t, () => { const box = boxNow(); if (isFull(box)) idler.poke(box); }, { passive: true });
}
export const LIGHTBOX_FULL_SCRIPT = `(${bindLightboxFull})(document, ${canFull}, ${fullLabel}, ${escapeStep}, ${idleHide});`;
