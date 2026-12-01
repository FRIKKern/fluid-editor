// Full screen in the open image Lightbox (ours, as photo viewers do). A Full screen button beside Zoom, or F, fills the
// screen with the lightbox: the picture fits the whole screen and the buttons, the counter, the strip and the caption
// keep working, hidden after two seconds without a pointer move or a key and shown again on either; the button reads
// Exit full screen. Escape leaves full screen first and closes the lightbox on a second press; closing the lightbox
// always leaves it. Where the browser cannot make one element full screen (an iPhone) there is no button. The picture's
// fit is asked again at the new size through the box's feFit() (lightbox-zoom.js), so zoom and pan work there too.
// Bound once on the document, it names nothing outside itself but the helpers LIGHTBOX_FULL_SCRIPT puts beside it.
export const canFull = (doc) => !!(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
export const fullLabel = (on) => (on ? 'Exit full screen' : 'Full screen');
// What Escape does: leave full screen while in it, else close the open lightbox.
export const escapeStep = (full, open) => (full ? 'leave-full' : open ? 'close' : 'none');
// set(true) after ms without a wake(); a wake() calls set(false) at once. stop() ends it shown.
export const idleHide = (ms, set) => {
  let t = 0;
  return {
    wake() { set(false); clearTimeout(t); t = setTimeout(() => set(true), ms); },
    stop() { clearTimeout(t); set(false); },
  };
};
export function bindLightboxFull(d) {
  const w = d.defaultView;
  if (!w || w.__feLightboxFull) return;
  w.__feLightboxFull = true;
  const ON = 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', OFF = 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5';
  const shown = () => d.fullscreenElement || d.webkitFullscreenElement || null;
  const boxNow = () => d.querySelector('.cdk-image-lightbox');
  let full = null, woke = 0;
  const idle = idleHide(2000, (on) => full?.classList.toggle('is-idle', on));
  const enter = (box) => {
    const ask = box.requestFullscreen || box.webkitRequestFullscreen;
    try { const p = ask?.call(box); if (p?.catch) p.catch(() => {}); } catch { /* the browser said no: the lightbox stays as it was */ }
  };
  const leave = () => { if (shown()) { try { const p = (d.exitFullscreen || d.webkitExitFullscreen)?.call(d); if (p?.catch) p.catch(() => {}); } catch { /* already out */ } } };
  const toggle = (box) => (shown() === box ? leave() : enter(box));
  const changed = () => {
    const box = boxNow(), on = !!box && shown() === box;
    if (full && full !== box) { idle.stop(); full.classList.remove('is-full'); }
    if (!box) { full = null; return; }
    if (on) { full = box; box.classList.add('is-full'); idle.wake(); } else { idle.stop(); box.classList.remove('is-full'); full = null; }
    const b = box.querySelector('.fe-lightbox-full');
    if (b) { b.setAttribute('aria-label', fullLabel(on)); b.title = fullLabel(on); b.querySelector('path')?.setAttribute('d', on ? OFF : ON); }
    box.feFit?.();
  };
  // Left of Zoom, once the strip, CC and Share have taken their places: the buttons beyond Zoom move one place left.
  const build = (box) => {
    const zoom = box.querySelector('.cdk-lightbox-zoom');
    if (!box.isConnected || !zoom || box.querySelector('.fe-lightbox-full') || !canFull(d)) return;
    const b = d.createElement('button');
    b.type = 'button'; b.className = 'fe-lightbox-full';
    b.setAttribute('aria-label', fullLabel(false)); b.title = fullLabel(false);
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ON}"/></svg>`;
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
  // Before lightbox.js's own Escape: in full screen the first press only leaves it. F does the button's work.
  d.addEventListener('keydown', (e) => {
    const box = boxNow();
    if (!box) return;
    if (full === box) idle.wake();
    if (e.key === 'Escape') {
      if (escapeStep(shown() === box, true) !== 'leave-full') return;
      e.preventDefault(); e.stopImmediatePropagation(); leave();
    } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey && canFull(d)) {
      e.preventDefault(); toggle(box);
    }
  }, true);
  d.addEventListener('pointermove', () => { if (full) idle.wake(); }, true);
  // A tap on the hidden controls only shows them: it is not a press beside the picture, which would close the lightbox.
  d.addEventListener('pointerdown', (e) => {
    if (!full) return;
    if (full.classList.contains('is-idle') && e.pointerType === 'touch') woke = Date.now();
    idle.wake();
  }, true);
  d.addEventListener('click', (e) => {
    if (!full || Date.now() - woke > 600) return;
    woke = 0; e.stopImmediatePropagation(); e.preventDefault();
  }, true);
  const watch = () => new w.MutationObserver((recs) => {
    for (const r of recs) {
      for (const n of r.addedNodes) if (n.classList?.contains('cdk-image-lightbox')) { const go = () => build(n); if (w.requestAnimationFrame) w.requestAnimationFrame(go); else setTimeout(go); }
      for (const n of r.removedNodes) if (n.classList?.contains('cdk-image-lightbox') && n === full) { idle.stop(); n.classList.remove('is-full'); full = null; leave(); }
    }
  }).observe(d.body, { childList: true });
  if (d.body) watch(); else d.addEventListener('DOMContentLoaded', watch, { once: true });
}
export const LIGHTBOX_FULL_SCRIPT = `(() => { const canFull = ${canFull}; const fullLabel = ${fullLabel}; const escapeStep = ${escapeStep}; const idleHide = ${idleHide}; (${bindLightboxFull})(document); })();`;
