// Full screen for the open image Lightbox (ours, as photo viewers do: not read on the oracle). A Full screen button
// left of Zoom, or F, makes the lightbox fill the screen: the picture fits the whole screen, and Previous, Next, the
// counter, the strip, Play and the caption keep working but hide after two seconds without a pointer move or a key
// (any shows them again). The button then reads Exit full screen. Escape leaves full screen first and closes the
// lightbox on a second press; closing it always leaves full screen. Where the browser cannot make it full screen (an
// iPhone, a frame not allowed to) there is no button. Full screen resizes the picture's box, so it asks the box's
// feFit() (lightbox-zoom.js) again; zoom and pan then work at the larger size. Bound once on the document, it names
// nothing outside itself and its helpers, which LIGHTBOX_FULL_SCRIPT hands it (it runs as a string).
export const canFull = (doc) => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does: leave full screen first, else close the open lightbox.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : 'none');
// Hides an element's controls (its is-idle class) ms after the last poke; stop shows them for good.
export const idleHide = (ms) => {
  let t = 0, at = null;
  return {
    poke(el) { at = el; el.classList.remove('is-idle'); clearTimeout(t); t = setTimeout(() => at?.classList.add('is-idle'), ms); },
    stop() { clearTimeout(t); at?.classList.remove('is-idle'); at = null; },
  };
};
export function bindLightboxFull(d, live = () => true, h = { canFull, fullLabel, escapeStep, idleHide }) {
  const ON = 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', OFF = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';
  const idle = h.idleHide(2000);
  let left = 0;
  const boxNow = () => d.querySelector('.cdk-image-lightbox');
  const fsEl = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const exit = () => { if (fsEl()) (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {}); };
  const enter = (box) => (box.requestFullscreen || box.webkitRequestFullscreen)?.call(box)?.catch?.(() => {});
  const toggle = (box) => { if (fsEl() === box) exit(); else enter(box); };
  const mark = (box) => {
    const on = fsEl() === box, b = box.querySelector('.cdk-lightbox-full');
    box.classList.toggle('is-full', on);
    b?.setAttribute('aria-label', h.fullLabel(on));
    b?.querySelector('path')?.setAttribute('d', on ? ON : OFF);
    if (on) idle.poke(box); else idle.stop();
  };
  const build = (box) => {
    if (!h.canFull(d) || box.querySelector('.cdk-lightbox-full')) return;
    const zoom = box.querySelector('.cdk-lightbox-zoom'), w = d.defaultView;
    if (!zoom) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'cdk-lightbox-full';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
    // Left of Zoom: the buttons already there (Share, CC, Next, Previous) move one place left.
    const right = parseFloat(w.getComputedStyle(zoom).right) || 0;
    for (const o of box.querySelectorAll('button')) {
      const r = parseFloat(w.getComputedStyle(o).right);
      if (o.parentElement === box && r > right) o.style.right = (r + 40) + 'px';
    }
    b.style.right = (right + 40) + 'px';
    zoom.before(b);
    mark(box);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => { e.stopPropagation(); toggle(box); });
  };
  const changed = () => {
    const box = boxNow();
    if (fsEl() !== box) left = Date.now();
    if (!box) { idle.stop(); return; }
    mark(box);
    box.feFit?.(); // its box has a new size
  };
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
  // Before lightbox.js's own Escape: in full screen it only leaves full screen. A browser that leaves full screen on
  // Escape itself and then hands the page the same key does not close the lightbox with it.
  d.addEventListener('keydown', (e) => {
    const box = boxNow();
    if (!box || !live()) return;
    if (box.classList.contains('is-full')) idle.poke(box);
    if (e.key === 'Escape') {
      const step = h.escapeStep(fsEl() === box, true);
      if (step === 'leave-full' || Date.now() - left < 150) { e.preventDefault(); e.stopImmediatePropagation(); left = 0; exit(); }
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && box.querySelector('.cdk-lightbox-full')) {
      e.preventDefault(); toggle(box);
    }
  }, true);
  const wake = () => { const box = boxNow(); if (box?.classList.contains('is-full')) idle.poke(box); };
  d.addEventListener('pointermove', wake);
  d.addEventListener('pointerdown', wake);
  // Built after the other lightbox parts (Play, CC, Share) have taken their places, so it goes left of Zoom as they stand.
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) queueMicrotask(() => { if (n.isConnected) build(n); });
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { idle.stop(); if (fsEl() === n || (fsEl() && !fsEl().isConnected)) exit(); }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_FULL_SCRIPT = `(${bindLightboxFull})(document, () => true, { canFull: ${canFull}, fullLabel: ${fullLabel}, escapeStep: ${escapeStep}, idleHide: ${idleHide} });`;
