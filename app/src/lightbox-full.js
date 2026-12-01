// The open image Lightbox goes full screen (ours, as photo viewers do). A Full screen button in its top left corner, or F,
// fills the screen with the lightbox: the picture fits the whole screen, and Previous, Next, the counter, the strip, Play
// and the caption keep working but fade after two seconds without a pointer move or a key (shown again on any). The button
// then reads Exit full screen. Escape leaves full screen first and closes the lightbox on a second press (lightbox.js);
// closing the lightbox always leaves full screen. Where the browser cannot make the lightbox full screen (an iPhone, or
// Preview's frame) there is no button. The zoom's fit box changes size, so its fit is asked again (the box's feFit(),
// lightbox-zoom.js). Bound once on the document, it names nothing outside itself and the helpers LIGHTBOX_FULL_SCRIPT
// puts beside it (it runs as a string, inside LIGHTBOX_ZOOM_SCRIPT).

// True when the browser can make an element full screen.
export const canFull = (doc) => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does on the lightbox: 'leave-full' while full screen, 'close' otherwise, null with no lightbox open.
export const escapeStep = (full, open) => (!open ? null : full ? 'leave-full' : 'close');
// Puts is-idle on a box after ms without poke(box); poke shows it again and starts over, stop() ends it.
export const idleHide = (ms) => {
  let t = 0, box = null;
  const stop = () => { clearTimeout(t); t = 0; box?.classList.remove('is-idle'); box = null; };
  const poke = (b) => {
    if (b) box = b;
    if (!box) return;
    box.classList.remove('is-idle');
    clearTimeout(t);
    const k = box;
    t = setTimeout(() => k.classList.add('is-idle'), ms);
  };
  return { poke, stop };
};

export function bindLightboxFull(d) {
  const IN = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', OUT = 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5';
  const idle = idleHide(2000);
  let left = 0;
  const shown = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const boxOf = () => d.querySelector('.cdk-image-lightbox');
  const mark = (box, on) => {
    box.classList.toggle('is-full', on);
    const b = box.querySelector('.fe-lightbox-full');
    if (b) { b.setAttribute('aria-label', fullLabel(on)); b.title = fullLabel(on); b.querySelector('path').setAttribute('d', on ? OUT : IN); }
    if (on) idle.poke(box); else idle.stop();
    box.feFit?.();
  };
  const enter = (box) => {
    const ask = box.requestFullscreen || box.webkitRequestFullscreen;
    try { ask?.call(box)?.catch?.(() => {}); } catch { /* refused: it stays as it was */ }
  };
  const leave = () => {
    if (!shown()) return;
    try { (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {}); } catch { /* already left */ }
  };
  const toggle = (box) => (shown() === box ? leave() : enter(box));
  const build = (box) => {
    if (!canFull(d) || box.querySelector('.fe-lightbox-full')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => { e.stopPropagation(); toggle(box); });
    (box.querySelector('.cdk-lightbox-zoom') || box.querySelector('.sqs-lightbox-close'))?.before(b);
    mark(box, false);
  };
  const changed = () => {
    const box = boxOf(), on = !!box && shown() === box;
    if (box) mark(box, on); else idle.stop();
    if (!on) left = Date.now();
  };
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
  // Before lightbox.js: Escape while full screen leaves it and keeps the lightbox; F toggles. A browser that leaves full
  // screen on Escape itself may still send that key: one within 300ms of leaving does not close the lightbox too.
  d.addEventListener('keydown', (e) => {
    const box = boxOf();
    if (!box) return;
    if (box.classList.contains('is-full')) idle.poke(box);
    if (e.key === 'Escape') {
      if (escapeStep(shown() === box || Date.now() - left < 300, true) !== 'leave-full') return;
      e.preventDefault(); e.stopImmediatePropagation();
      leave();
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && box.querySelector('.fe-lightbox-full')) {
      e.preventDefault(); e.stopImmediatePropagation();
      toggle(box);
    }
  }, true);
  const wake = () => { const box = boxOf(); if (box?.classList.contains('is-full')) idle.poke(box); };
  d.addEventListener('pointermove', wake, true);
  d.addEventListener('pointerdown', wake, true);
  const watch = () => new d.defaultView.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { idle.stop(); if (shown() === n || (shown() && !shown().isConnected)) leave(); }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}

// Appended to LIGHTBOX_ZOOM_SCRIPT (lightbox-zoom.js): the functions as text, so the page needs no module.
export const LIGHTBOX_FULL_SCRIPT = `{ const canFull = ${canFull}, fullLabel = ${fullLabel}, escapeStep = ${escapeStep}, idleHide = ${idleHide};\n(${bindLightboxFull})(document); }`;
