// Full screen in the open image Lightbox (ours, as photo viewers do). A Full screen button left of Zoom, or F, fills the
// screen with the lightbox: the picture fits the whole screen and the buttons, counter, strip and caption keep working;
// they hide after two seconds without a pointer move or a key, and come back on either. The button reads Exit full
// screen while it is on. Escape leaves full screen first (lightbox.js would close on it); a second Escape closes the
// lightbox, and closing it any way leaves full screen. Where the browser cannot make an element full screen (an iPhone)
// there is no button. The new size fits the picture again through the box's feFit() (lightbox-zoom.js), so zoom and
// pan run at the larger size. Bound once on the document, it names only the helpers LIGHTBOX_FULL_SCRIPT puts beside it.
export const canFull = (doc) => !!(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does in the lightbox: 'leave-full', 'close', or 'none' when no lightbox is open.
export const escapeStep = (full, open) => (!open ? 'none' : full ? 'leave-full' : 'close');
// poke(box, on): the box shows its controls now and, while on, takes is-idle after ms without another poke.
export const idleHide = (ms) => {
  let t = 0;
  return (box, on) => {
    clearTimeout(t);
    box.classList.remove('is-idle');
    if (on) t = setTimeout(() => { if (box.isConnected) box.classList.add('is-idle'); }, ms);
  };
};
export function bindLightboxFull(d) {
  const w = d.defaultView;
  if (!w || w.__feLightboxFull) return;
  w.__feLightboxFull = true;
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  const poke = idleHide(2000);
  let left = 0;
  const boxOf = () => d.querySelector('.cdk-image-lightbox');
  const shown = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const isFull = (box) => !!box && shown() === box;
  const enter = (box) => {
    const ask = box.requestFullscreen || box.webkitRequestFullscreen;
    try { const p = ask?.call(box); if (p?.catch) p.catch(() => {}); } catch { /* stays as it is */ }
  };
  const leave = () => { if (shown()) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); };
  const toggle = (box) => (isFull(box) ? leave() : enter(box));
  const changed = () => {
    const box = boxOf();
    if (!box) return;
    const on = isFull(box);
    if (!on && box.classList.contains('is-full')) left = Date.now();
    box.classList.toggle('is-full', on);
    box.querySelector('.fe-lightbox-full')?.setAttribute('aria-label', fullLabel(on));
    poke(box, on);
    box.feFit?.();
  };
  const build = (box) => {
    const zoom = box.querySelector('.cdk-lightbox-zoom');
    if (!zoom || !canFull(d) || box.querySelector('.fe-lightbox-full')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full'; b.setAttribute('aria-label', fullLabel(false));
    b.innerHTML = ICON;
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
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
  // Before lightbox.js: Escape leaves full screen first. The browser may leave on Escape itself and still send the key,
  // so an Escape just after leaving does not close the lightbox too.
  d.addEventListener('keydown', (e) => {
    const box = boxOf();
    if (!box) return;
    const full = isFull(box);
    if (full) poke(box, true);
    if (e.key === 'Escape') {
      if (escapeStep(full, true) === 'leave-full') leave();
      else if (Date.now() - left > 300) return;
      e.preventDefault(); e.stopImmediatePropagation();
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && box.querySelector('.fe-lightbox-full')) {
      e.preventDefault(); toggle(box);
    }
  }, true);
  for (const type of ['pointermove', 'pointerdown', 'wheel']) d.addEventListener(type, () => { const box = boxOf(); if (isFull(box)) poke(box, true); }, { passive: true });
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) {
      // After the other add-ons' observers: Share, CC and the strip's Play are in place, so the places add up.
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) queueMicrotask(() => { if (n.isConnected) build(n); });
      // Closing the lightbox leaves full screen (the browser does too when the full screen element goes).
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox') && shown() && !shown().isConnected) leave();
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
// Appended to LIGHTBOX_ZOOM_SCRIPT: the helpers as text beside the binding, so the page needs no module.
export const LIGHTBOX_FULL_SCRIPT = `{ const canFull = ${canFull}, fullLabel = ${fullLabel}, escapeStep = ${escapeStep}, idleHide = ${idleHide};\n(${bindLightboxFull})(document); }`;
