// Full screen in the open image Lightbox (ours, as photo viewers do; not read on the oracle, 0005). A Full screen
// button joins the lightbox's row of buttons (left of the last one there, after the strip, CC and Share have placed
// theirs), and F does the same from the keyboard: the lightbox fills the screen and the picture fits the whole of it.
// Previous, Next, the counter, the strip, Play and the caption keep working over it and hide after two seconds without
// a pointer move or a key, shown again on any. The button then reads Exit full screen. Escape leaves full screen first
// and closes the lightbox on a second press (lightbox.js); closing the lightbox always leaves full screen. Where the
// browser cannot make the lightbox full screen (an iPhone, a frame not allowed to) there is no button. The new size
// asks lightbox-zoom.js to fit the picture again (the box's feFit()), so zoom and pan work at the larger size.
// Bound once on the document, it names only the helpers below, which LIGHTBOX_FULL_SCRIPT writes beside it.

// True when the browser can make one element full screen.
export const canFull = (doc) => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does: leave full screen first, then close the open lightbox.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : null);
// idleHide(ms)(el, on): el shows its controls now and, while on, takes is-idle after ms without another call.
export function idleHide(ms) {
  let t = 0;
  return (el, on) => {
    clearTimeout(t);
    el.classList.remove('is-idle');
    if (on) t = setTimeout(() => el.classList.add('is-idle'), ms);
  };
}

export function bindLightboxFull(d) {
  const w = d.defaultView;
  if (!w || w.__feLightboxFull) return;
  w.__feLightboxFull = true;
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>';
  const idle = idleHide(2000);
  const boxNow = () => d.querySelector('.cdk-image-lightbox');
  const shown = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const leave = () => { try { const p = (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); p?.catch?.(() => {}); } catch {} };
  const enter = (box) => {
    const ask = box.requestFullscreen || box.webkitRequestFullscreen;
    try { const p = ask?.call(box); p?.catch?.(() => {}); } catch {}
  };
  const toggle = (box) => (shown() === box ? leave() : enter(box));
  const mark = (box) => {
    const on = shown() === box;
    box.classList.toggle('is-full', on);
    const b = box.querySelector('.fe-lightbox-full');
    if (b) { b.setAttribute('aria-label', fullLabel(on)); b.title = fullLabel(on); }
    idle(box, on);
    // The box took a new size: the picture fits it again once it is laid out.
    w.requestAnimationFrame(() => box.feFit?.());
  };
  // Placed after every other script has built its buttons, so it sits at the row's left end.
  const build = (box) => {
    if (!canFull(d) || box.querySelector('.fe-lightbox-full')) return;
    setTimeout(() => {
      const close = box.querySelector('.sqs-lightbox-close');
      if (!box.isConnected || !close || box.querySelector('.fe-lightbox-full')) return;
      const top = close.getBoundingClientRect().top;
      let right = 0;
      for (const o of box.children) {
        if (o.tagName !== 'BUTTON' || Math.abs(o.getBoundingClientRect().top - top) > 1) continue;
        right = Math.max(right, parseFloat(w.getComputedStyle(o).right) || 0);
      }
      const b = d.createElement('button');
      b.type = 'button'; b.className = 'fe-lightbox-full';
      b.innerHTML = ICON;
      b.style.right = (right + 40) + 'px';
      (box.querySelector('.cdk-lightbox-zoom') || close).before(b);
      mark(box);
      // Ours alone: lightbox.js would close on a press that is not on the picture.
      b.addEventListener('click', (e) => { e.stopPropagation(); toggle(box); });
    }, 0);
  };
  new w.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) build(n);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { idle(n, false); if (shown() === n || (shown() && !shown().isConnected)) leave(); }
    }
  }).observe(d.body || d.documentElement, { childList: true });
  const changed = () => { const box = boxNow(); if (box) mark(box); };
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
  // Ahead of lightbox.js's Escape: the first press only leaves full screen. F toggles it.
  d.addEventListener('keydown', (e) => {
    const box = boxNow();
    if (!box) return;
    if (shown() === box) idle(box, true);
    if (e.key === 'Escape' && escapeStep(shown() === box, true) === 'leave-full') { e.preventDefault(); e.stopImmediatePropagation(); leave(); return; }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && canFull(d)) { e.preventDefault(); toggle(box); }
  }, true);
  const poke = () => { const box = boxNow(); if (box && shown() === box) idle(box, true); };
  for (const t of ['pointermove', 'pointerdown', 'wheel']) d.addEventListener(t, poke, { passive: true });
}
// Appended to LIGHTBOX_ZOOM_SCRIPT (lightbox-zoom.js): the helpers as text, so the page needs no module.
export const LIGHTBOX_FULL_SCRIPT = `(() => { const canFull = ${canFull}, fullLabel = ${fullLabel}, escapeStep = ${escapeStep};\n${idleHide}\n(${bindLightboxFull})(document); })();`;
