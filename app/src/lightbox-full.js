// Full screen for the open image Lightbox (ours, as photo viewers do). A Full screen button in the top left corner,
// or F, makes the lightbox fill the screen; the picture fits the whole screen and Zoom and pan go on at that size (the
// box's feFit(), lightbox-zoom.js, is asked again on each change). Previous, Next, the counter, the strip, Play and
// the caption keep working; after two seconds with no pointer move and no key they fade out, and any move or key
// shows them again. The button is then named Exit full screen. Escape leaves full screen first (the browser's own exit,
// or ours when the key reaches the page) and closes the lightbox on a second press; closing it always leaves full
// screen. Where the browser cannot make the lightbox full screen (an iPhone, or Preview's frame) there is no button.
// It runs as a string beside its helpers (LIGHTBOX_FULL_SCRIPT, inside LIGHTBOX_ZOOM_SCRIPT), naming nothing else.

// True when the browser can make one element full screen.
export const canFull = (doc) => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does: leave full screen first, then close the open lightbox.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : 'none');
// The controls fade after this long without a pointer move or key.
export const idleHide = (ms) => ms >= 2000;

export function bindLightboxFull(doc) {
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  const shown = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  const boxOf = () => doc.querySelector('.cdk-image-lightbox');
  const isFull = (box) => !!box && shown() === box;
  let timer = 0, last = 0;
  const wake = (box) => {
    clearTimeout(timer);
    box.classList.remove('is-idle');
    if (!isFull(box)) return;
    last = Date.now();
    timer = setTimeout(function rest() {
      const waited = Date.now() - last;
      if (!isFull(box)) return;
      if (idleHide(waited)) box.classList.add('is-idle'); else timer = setTimeout(rest, 2000 - waited);
    }, 2000);
  };
  const mark = (box) => {
    const on = isFull(box), b = box.querySelector('.fe-lightbox-full');
    box.classList.toggle('is-full', on);
    if (b) { b.setAttribute('aria-label', fullLabel(on)); b.title = fullLabel(on); }
    wake(box);
  };
  const enter = (box) => {
    const ask = box.requestFullscreen || box.webkitRequestFullscreen;
    try { const p = ask?.call(box); if (p?.catch) p.catch(() => {}); } catch { /* refused: it stays in the window */ }
  };
  const leave = () => {
    if (!shown()) return;
    try { const p = (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc); if (p?.catch) p.catch(() => {}); } catch { /* gone already */ }
  };
  const toggle = (box) => (isFull(box) ? leave() : enter(box));
  const build = (box) => {
    if (!canFull(doc) || box.querySelector('.fe-lightbox-full')) return;
    const b = doc.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full'; b.innerHTML = ICON;
    box.querySelector('.sqs-lightbox-close')?.before(b);
    mark(box);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    box.addEventListener('click', (e) => {
      if (!e.target.closest('.fe-lightbox-full')) return;
      e.stopPropagation();
      toggle(box);
    });
  };
  // The new size: the picture is fitted again in its larger (or smaller) box.
  const changed = () => {
    const box = boxOf();
    if (!box) return;
    mark(box);
    box.feFit?.();
    doc.defaultView?.requestAnimationFrame?.(() => box.feFit?.());
  };
  doc.addEventListener('fullscreenchange', changed);
  doc.addEventListener('webkitfullscreenchange', changed);
  // Before lightbox.js: Escape in full screen only leaves it; F toggles it.
  doc.addEventListener('keydown', (e) => {
    const box = boxOf();
    if (!box) return;
    wake(box);
    if (e.key === 'Escape') {
      if (escapeStep(isFull(box), true) !== 'leave-full') return;
      e.preventDefault(); e.stopImmediatePropagation();
      leave();
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && canFull(doc)) { e.preventDefault(); toggle(box); }
  }, true);
  const moved = () => { const box = boxOf(); if (box) wake(box); };
  doc.addEventListener('pointermove', moved);
  doc.addEventListener('pointerdown', moved);
  const watch = () => new doc.defaultView.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { clearTimeout(timer); if (shown() === n || (shown() && !shown().isConnected)) leave(); }
    }
  }).observe(doc.body, { childList: true });
  if (doc.body) watch(); else doc.addEventListener('DOMContentLoaded', watch, { once: true });
}

// The helpers go in as text beside the binder, in a block of their own so the page's other scripts keep their names.
export const LIGHTBOX_FULL_SCRIPT = `{ const canFull = ${canFull}, fullLabel = ${fullLabel}, escapeStep = ${escapeStep}, idleHide = ${idleHide};\n(${bindLightboxFull})(document); }`;
