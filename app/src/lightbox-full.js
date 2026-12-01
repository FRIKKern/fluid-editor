// Full screen in the open image Lightbox (ours, as photo viewers do; not read on the oracle, 0005). A Full screen button
// left of Zoom (the buttons beyond it move one place left, as Share does, lightbox-link.js), or F, makes the lightbox fill
// the screen: the picture fits the whole screen (site.css), and Previous, Next, the counter, the strip, Play and the
// caption keep working but hide after two seconds without a pointer move or a key, and show again on one. The button then
// reads Exit full screen. Escape leaves full screen first and closes the lightbox on a second press; closing it always
// leaves full screen. Where the browser cannot make the lightbox full screen (an iPhone, Preview's frame) there is no
// button and F does nothing. The new size asks the zoom to fit again (the box's feFit(), lightbox-zoom.js).
// It runs as a string beside LIGHTBOX_ZOOM_SCRIPT, so the helpers come in as arguments and it names nothing outside.

export const canFull = (doc) => !!(doc && (doc.fullscreenEnabled || doc.webkitFullscreenEnabled));
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does: leave full screen, close the open lightbox, or nothing.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : 'none');
// poke(el) shows the controls and hides them again after ms; stop(el) shows them for good.
export const idleHide = (ms) => {
  let t = 0;
  return {
    poke(el) { el.classList.remove('is-idle'); clearTimeout(t); t = setTimeout(() => el.classList.add('is-idle'), ms); },
    stop(el) { clearTimeout(t); el?.classList.remove('is-idle'); },
  };
};

export function bindLightboxFull(d, can, label, step, idle) {
  const w = d.defaultView;
  if (!w || w.__feLightboxFull) return;
  w.__feLightboxFull = true;
  const timer = idle(2000);
  const icon = (on) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${on ? 'M9 4v5H4M15 4v5h5M20 15h-5v5M4 15h5v5' : 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'}"/></svg>`;
  const shown = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const boxNow = () => d.querySelector('.cdk-image-lightbox');
  const isFull = (box) => !!box && shown() === box;
  const quiet = (p) => { if (p?.catch) p.catch(() => {}); };
  const enter = (box) => { const ask = box.requestFullscreen || box.webkitRequestFullscreen; try { quiet(ask?.call(box)); } catch {} };
  const leave = () => { const out = d.exitFullscreen || d.webkitExitFullscreen; if (shown()) try { quiet(out?.call(d)); } catch {} };
  const toggle = (box) => (isFull(box) ? leave() : enter(box));
  const mark = (box) => {
    const on = isFull(box);
    box.classList.toggle('is-full', on);
    const b = box.querySelector('.fe-lightbox-full');
    if (b) { b.setAttribute('aria-label', label(on)); b.title = label(on); b.innerHTML = icon(on); }
    if (on) timer.poke(box); else timer.stop(box);
    box.feFit?.(); // the box has a new size: the picture fits it again
  };
  // After the other builders (caption, strip, Share) have placed their buttons, so it can move them.
  const build = (box) => {
    if (!box.isConnected || box.querySelector('.fe-lightbox-full') || !can(d)) return;
    const zoom = box.querySelector('.cdk-lightbox-zoom');
    if (!zoom) return;
    const right = parseFloat(w.getComputedStyle(zoom).right) || 0;
    for (const o of box.querySelectorAll('button')) {
      const r = parseFloat(w.getComputedStyle(o).right);
      if (o.parentElement === box && r > right) o.style.right = (r + 40) + 'px';
    }
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full';
    b.style.right = (right + 40) + 'px';
    zoom.before(b);
    mark(box);
    // Ours alone: lightbox.js would close on a press that is not on the picture.
    b.addEventListener('click', (e) => { e.stopPropagation(); toggle(box); });
  };
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) setTimeout(() => build(n), 0);
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox')) { timer.stop(n); n.classList.remove('is-full'); if (shown() === n || (shown() && !shown().isConnected)) leave(); }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
  const changed = () => { const box = boxNow(); if (box) mark(box); };
  d.addEventListener('fullscreenchange', changed);
  d.addEventListener('webkitfullscreenchange', changed);
  // Before lightbox.js's own Escape, which would close it.
  d.addEventListener('keydown', (e) => {
    const box = boxNow();
    if (!box) return;
    if (box.classList.contains('is-full')) timer.poke(box);
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && step(isFull(box), true) === 'leave-full') { e.preventDefault(); e.stopImmediatePropagation(); leave(); return; }
    if ((e.key === 'f' || e.key === 'F') && box.querySelector('.fe-lightbox-full')) { e.preventDefault(); toggle(box); }
  }, true);
  const moved = () => { const box = boxNow(); if (box?.classList.contains('is-full')) timer.poke(box); };
  d.addEventListener('pointermove', moved);
  d.addEventListener('pointerdown', moved);
}
export const LIGHTBOX_FULL_SCRIPT = `(${bindLightboxFull})(document, ${canFull}, ${fullLabel}, ${escapeStep}, ${idleHide});`;
