// An Image Effect that moves on its own (driven by the clock, not by the pointer or the scroll) gets a Pause button on
// the published page (page.html, exportPage), as a section's background video does (bg-video.js), so looping motion can
// be stopped (WCAG 2.2.2). Ours, inferred: not read on the oracle. The button goes after the picture in the Tab order,
// in the block's corner. Pressed, the effect holds its frame and the button becomes Play (aria-pressed true); pressed
// again, it runs on. Reduced motion starts it held, on its first frame, showing Play. The flag is data-paused on the
// effect's box, which image-effects.js reads. Pointer- and scroll-driven effects move only when the visitor does: no button.
export function bindEffectPause(doc) {
  const win = doc.defaultView;
  if (win.__effectPause) return;
  win.__effectPause = true;
  // The clock moves Liquid always, Film grain with Animation on, Circles unless its Interaction is None (image-effects.js FRAG).
  const selfMoving = (box) => {
    try { const e = JSON.parse(box.dataset.effect); return e.k === 0 || (e.k === 1 && e.a[2] > 0.5) || (e.k === 3 && e.a[11] > 0.5); } catch { return false; }
  };
  const show = (btn, paused) => {
    btn.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    btn.setAttribute('aria-pressed', String(paused));
  };
  const upgrade = () => {
    for (const box of doc.querySelectorAll('.imageEffectContainer')) {
      const wrap = box.closest('.fluid-image-animation-wrapper');
      if (!wrap || (box.__pauseButton && wrap.contains(box.__pauseButton)) || !selfMoving(box)) continue;
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'image-effect-toggle';
      btn.innerHTML = '<span aria-hidden="true"></span>';
      box.__pauseButton = btn;
      if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) box.dataset.paused = 'true';
      show(btn, box.dataset.paused === 'true');
      btn.addEventListener('click', () => {
        const paused = btn.getAttribute('aria-pressed') !== 'true';
        box.dataset.paused = String(paused);
        show(btn, paused);
      });
      wrap.append(btn);
    }
  };
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const IMAGE_EFFECT_PAUSE_SCRIPT = `(${bindEffectPause})(document);`;
