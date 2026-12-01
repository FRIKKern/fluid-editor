// The open image Lightbox goes full screen (ours, as photo viewers do). A Full screen button left of Zoom, or F, fills the
// screen with the lightbox: the picture fits the whole screen, and Previous, Next, the counter, the strip, Play and the
// caption keep working over it; they hide after two seconds without a pointer move or a key, and any shows them again.
// The button then reads Exit full screen. Escape leaves full screen first and closes the lightbox on a second press;
// closing the lightbox always leaves full screen. Where the browser cannot make one element full screen (an iPhone) there
// is no button. The picture is fitted again at the new size through the box's feFit() (lightbox-zoom.js), so zoom and
// pan work there too. Bound once on the document, it names canFull, fullLabel, escapeStep and idleHide, which
// LIGHTBOX_FULL_SCRIPT puts beside it (it runs as a string, inside LIGHTBOX_ZOOM_SCRIPT).

// True when the browser can make one element full screen.
export const canFull = (doc) => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does: leave full screen first, else close the open lightbox.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : 'none');
// A timer that calls fn after ms of quiet; arm() again starts the wait over.
export const idleHide = (ms) => {
  let t = 0;
  return { arm(fn) { clearTimeout(t); t = setTimeout(fn, ms); }, stop() { clearTimeout(t); t = 0; } };
};

export function bindLightboxFull(d) {
  const w = d.defaultView, idle = idleHide(2000);
  const GROW = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', SHRINK = 'M9 4v5H4M15 4v5h5M15 20v-5h5M9 20v-5H4';
  let left = 0;
  const boxNow = () => d.querySelector('.cdk-image-lightbox');
  const shown = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const mark = (box, on) => {
    box.classList.toggle('is-full', on);
    const b = box.querySelector('.fe-lightbox-full');
    if (!b) return;
    b.setAttribute('aria-label', fullLabel(on)); b.title = fullLabel(on);
    b.querySelector('path').setAttribute('d', on ? SHRINK : GROW);
  };
  const wake = (box) => { box.classList.remove('is-idle'); idle.arm(() => { if (box.classList.contains('is-full')) box.classList.add('is-idle'); }); };
  const enter = (box) => {
    const ask = box.requestFullscreen || box.webkitRequestFullscreen;
    try { ask?.call(box)?.catch?.(() => {}); } catch { /* refused: the lightbox stays as it is */ }
  };
  const exit = () => {
    if (!shown()) return;
    try { (d.exitFullscreen || d.webkitExitFullscreen)?.call(d)?.catch?.(() => {}); } catch { /* already left */ }
  };
  const toggle = (box) => (shown() === box ? exit() : enter(box));
  const build = (box) => {
    const zoom = box.querySelector('.cdk-lightbox-zoom');
    if (!box.isConnected || !zoom || !canFull(d) || box.querySelector('.fe-lightbox-full')) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path/></svg>';
    // Left of Zoom: the buttons already there (CC, Share, Next, Previous) move one place left.
    const right = parseFloat(w.getComputedStyle(zoom).right) || 0;
    for (const o of box.querySelectorAll('button')) {
      const r = parseFloat(w.getComputedStyle(o).right);
      if (o.parentElement === box && r > right) o.style.right = (r + 40) + 'px';
    }
    b.style.right = (right + 40) + 'px';
    zoom.before(b);
    mark(box, shown() === box);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => { e.stopPropagation(); toggle(box); });
  };
  const changed = () => {
    const box = boxNow();
    if (!box) { idle.stop(); return; }
    const on = shown() === box;
    if (!on && box.classList.contains('is-full')) left = Date.now();
    mark(box, on);
    if (on) wake(box); else { idle.stop(); box.classList.remove('is-idle'); }
    box.feFit?.();
    w.requestAnimationFrame?.(() => box.feFit?.());
  };
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
  // Before lightbox.js's own Escape: the first press only leaves full screen (or is the press the browser left it on).
  w.addEventListener('keydown', (e) => {
    const box = boxNow();
    if (!box) return;
    const full = shown() === box;
    if (full) wake(box);
    if (e.key === 'Escape') {
      if (escapeStep(full || Date.now() - left < 200, true) !== 'leave-full') return;
      e.preventDefault(); e.stopImmediatePropagation();
      exit();
      return;
    }
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && box.querySelector('.fe-lightbox-full')) { e.preventDefault(); toggle(box); }
  }, true);
  const stir = () => { const box = boxNow(); if (box?.classList.contains('is-full')) wake(box); };
  for (const t of ['pointermove', 'pointerdown', 'wheel']) d.addEventListener(t, stir, { passive: true });
  // Built after the other lightbox parts have added theirs (Play, CC, Share), so the row is final when it moves it.
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) queueMicrotask(() => build(n));
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { idle.stop(); if (shown() === n) exit(); }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}

// Appended to LIGHTBOX_ZOOM_SCRIPT: the functions as text, so the page needs no module.
export const LIGHTBOX_FULL_SCRIPT = `{ const canFull = ${canFull}, fullLabel = ${fullLabel}, escapeStep = ${escapeStep}, idleHide = ${idleHide};\n(${bindLightboxFull})(document); }`;
