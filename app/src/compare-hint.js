// Compare's first-view hint (ours, as before-and-after sliders hint). The first time at least half of a Compare picture
// is in view, its handle swings from where it sits a short way toward After, back past it toward Before and home again
// (SWING_MS, eased), with a two-way arrow on the handle while it moves. A pointer, touch or key on it stops the swing at
// once. Once per picture per page view; with less motion asked for, no swing, only the arrow until the visitor touches it.
// Only --at moves: the handle's aria-valuenow stays as it was. Runs as text on the page (IMAGE_COMPARE_SCRIPT), so the
// bind function names nothing outside itself; the editor runs it on the canvas, where live() is Preview.

export const SWING_MS = 1200;

// Where the handle sits at t (0..1) of the swing, from 50: up to about 64 at t 0.25, down to about 36 at t 0.75,
// 50 again at 0 and 1; the envelope starts and ends it at rest.
export const swingAt = (t) => { const u = Math.min(1, Math.max(0, t)); return 50 + 15 * Math.sin(2 * Math.PI * u) * (1 - (2 * u - 1) ** 4); };

export function bindCompareHint(d, live, swing, ms) {
  const w = d.defaultView;
  if (!w || !w.IntersectionObserver || !w.MutationObserver) return;
  const still = !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const watched = new WeakSet(), played = new WeakSet(), inView = new Set(), running = new Map();
  const base = (box) => Number(box.querySelector('.fe-compare-handle')?.getAttribute('aria-valuenow')) || 0;
  const stop = (box) => {
    const r = running.get(box);
    if (r) { w.cancelAnimationFrame(r.raf); running.delete(box); box.style.setProperty('--at', `${base(box)}%`); }
    box.classList.remove('is-hinting');
  };
  const play = (box) => {
    if (played.has(box) || !box.isConnected || !live()) return;
    played.add(box);
    box.classList.add('is-hinting');
    if (still) return;
    const from = base(box), r = { raf: 0, t0: 0 };
    const step = (now) => {
      if (!r.t0) r.t0 = now;
      const t = (now - r.t0) / ms;
      if (t >= 1) { stop(box); return; }
      box.style.setProperty('--at', `${Math.min(100, Math.max(0, from + swing(t) - 50)).toFixed(2)}%`);
      r.raf = w.requestAnimationFrame(step);
    };
    running.set(box, r);
    r.raf = w.requestAnimationFrame(step);
  };
  const io = new w.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting && e.intersectionRatio >= 0.5) { inView.add(e.target); play(e.target); } else inView.delete(e.target);
    }
  }, { threshold: [0, 0.5] });
  const scan = () => {
    for (const box of d.querySelectorAll('.fe-compare')) if (!watched.has(box)) { watched.add(box); io.observe(box); }
    for (const box of inView) if (!box.isConnected) inView.delete(box);
  };
  scan();
  new w.MutationObserver(scan).observe(d.documentElement, { childList: true, subtree: true });
  // On the canvas a picture already in view swings when Preview starts (the body's class changes).
  if (d.body) new w.MutationObserver(() => { if (live()) for (const box of inView) play(box); }).observe(d.body, { attributes: true, attributeFilter: ['class'] });
  const touch = (e) => {
    const box = e.target.closest?.('.fe-compare');
    if (!box || !live()) return;
    played.add(box);
    stop(box);
  };
  for (const type of ['pointerdown', 'touchstart', 'keydown']) d.addEventListener(type, touch, true);
}
