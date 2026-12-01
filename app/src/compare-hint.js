// The Compare slider's hint (ours, as before-and-after sliders hint). A published Image with Compare on, the first time at
// least half of it is in view, swings its handle from the middle toward After, back past it toward Before and home again
// in SWING_MS, eased, with a two-way arrow on the handle (.is-hinting, site.css) while it moves. A pointer, touch or key
// on it stops the swing at once and leaves the handle to the visitor. Once per picture per page view; a visitor who asks
// for less motion sees only the arrow. aria-valuenow stays where it was. Runs as text on the page (IMAGE_COMPARE_SCRIPT)
// and on the canvas, where live() is Preview (editor.js); it names nothing outside itself.
export const SWING_MS = 1200;

// The handle's place at t (0 to 1) of the swing, as a part of 100: eased in and out, out to 65, back to 35, home to 50.
export const swingAt = (t) => { const u = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t))); return 50 + 15 * Math.sin(2 * Math.PI * u); };

export function bindCompareHint(doc, live = () => true, ms = SWING_MS, at = swingAt) {
  const win = doc.defaultView;
  if (!win || win.__compareHint || !win.IntersectionObserver) return;
  win.__compareHint = true;
  const played = new WeakSet(), calm = win.matchMedia?.('(prefers-reduced-motion: reduce)');
  const play = (box) => {
    played.add(box);
    const h = box.querySelector('.fe-compare-handle');
    if (!h) return;
    let frame = 0, timer = 0;
    const home = () => box.style.setProperty('--at', `${Number(h.getAttribute('aria-valuenow')) || 0}%`);
    const stop = () => {
      win.cancelAnimationFrame(frame); win.clearTimeout(timer);
      box.classList.remove('is-hinting');
      for (const t of ['pointerdown', 'touchstart', 'keydown']) box.removeEventListener(t, cut, true);
    };
    const cut = () => { stop(); home(); }; // before the slider's own press or key, which then moves it
    for (const t of ['pointerdown', 'touchstart', 'keydown']) box.addEventListener(t, cut, true);
    box.classList.add('is-hinting');
    if (calm?.matches) { timer = win.setTimeout(stop, ms); return; }
    const from = Number(h.getAttribute('aria-valuenow')) || 50, t0 = win.performance.now();
    const step = (now) => {
      const t = (now - t0) / ms;
      if (t >= 1 || !box.isConnected) { stop(); home(); return; }
      box.style.setProperty('--at', `${(from + at(t) - 50).toFixed(2)}%`);
      frame = win.requestAnimationFrame(step);
    };
    frame = win.requestAnimationFrame(step);
  };
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting || e.intersectionRatio < 0.5 || played.has(e.target) || !live()) continue;
      seen.unobserve(e.target);
      play(e.target);
    }
  }, { threshold: 0.5 });
  // Each Compare not yet played, watched afresh, so one drawn later or already in view as Preview opens gets its turn.
  let queued = false;
  const scan = () => {
    queued = false;
    if (!live()) return;
    for (const box of doc.querySelectorAll('.fe-compare')) if (!played.has(box)) { seen.unobserve(box); seen.observe(box); }
  };
  const later = () => { if (!queued) { queued = true; win.requestAnimationFrame(scan); } };
  const root = doc.body || doc.documentElement;
  new win.MutationObserver(later).observe(root, { childList: true, subtree: true });
  new win.MutationObserver(later).observe(root, { attributes: true, attributeFilter: ['class'] }); // Preview opening
  scan();
}
