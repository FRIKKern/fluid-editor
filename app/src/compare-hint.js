// Compare's first swing (ours, as before-and-after sliders hint). The first time at least half of a Compare picture
// (image-compare.js) is in view, its handle moves from the middle a short way toward After, back toward Before and home
// (SWING_MS, eased), with a two-way arrow on the handle (.is-hinting, site.css). Any pointer, touch or key on it stops the
// swing and hands it to the visitor. Once per page view; less motion asked for: no swing, only the arrow. Only --at moves,
// so the slider's value said to screen readers stays 50. Runs as text (IMAGE_COMPARE_SCRIPT) and on the canvas in Preview
// (editor.js), so it names nothing outside itself: swingAt and the time come in as arguments.
export const SWING_MS = 1200;

// Where the handle stands at t (0..1) of the swing, in parts of 100: 50, up to 66, down to 34, back to 50, eased.
export const swingAt = (t) => {
  const e = (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;
  return Math.round((50 + 16 * Math.sin(2 * Math.PI * e)) * 10) / 10;
};

export function bindCompareHint(doc, live, swingAt, ms) {
  const win = doc.defaultView;
  if (!win || win.__compareHint || !win.IntersectionObserver || !doc.body) return;
  win.__compareHint = true;
  const calm = !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches, done = new WeakSet();
  const play = (box) => {
    const h = box.querySelector('.fe-compare-handle');
    if (!h || h.getAttribute('aria-valuenow') !== '50') return;
    let raf = 0, timer = 0;
    const stop = () => {
      win.cancelAnimationFrame(raf);
      win.clearTimeout(timer);
      box.classList.remove('is-hinting');
      for (const ev of ['pointerdown', 'touchstart', 'keydown']) box.removeEventListener(ev, touched, true);
    };
    const touched = () => stop();
    for (const ev of ['pointerdown', 'touchstart', 'keydown']) box.addEventListener(ev, touched, true);
    box.classList.add('is-hinting');
    if (calm) { timer = win.setTimeout(stop, ms); return; }
    const start = win.performance.now();
    const step = (now) => {
      const t = (now - start) / ms;
      if (!live() || !box.isConnected) { box.style.setProperty('--at', '50%'); stop(); return; }
      box.style.setProperty('--at', `${t >= 1 ? 50 : swingAt(t)}%`);
      if (t >= 1) stop();
      else raf = win.requestAnimationFrame(step);
    };
    raf = win.requestAnimationFrame(step);
  };
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting || e.intersectionRatio < 0.5 || !live() || done.has(e.target)) continue;
      done.add(e.target);
      seen.unobserve(e.target);
      play(e.target);
    }
  }, { threshold: 0.5 });
  // Watched again when the boxes change or Preview comes on (the canvas draws them anew; a box seen while editing waits).
  let queued = 0;
  const watch = () => {
    queued = 0;
    seen.disconnect();
    if (live()) for (const box of doc.querySelectorAll('.fe-compare')) if (!done.has(box)) seen.observe(box);
  };
  const later = () => { if (!queued) queued = win.setTimeout(watch, 60); };
  watch();
  if (win.MutationObserver) {
    new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
    new win.MutationObserver(later).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  }
}
