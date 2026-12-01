// The Compare slider's hint (ours, as before-and-after sliders hint): the first time at least half of a published Compare
// image scrolls into view, its handle swings from the middle toward After, back toward Before and home (SWING_MS, eased),
// with a two-way arrow on the handle (.is-hint, site.css). Any pointer, touch or key on it stops the swing at once. Once per
// page view; less motion shows the arrow only. Only --at moves: the slider's value said to screen readers stays.
// Runs as text on the page (IMAGE_COMPARE_SCRIPT), so bindCompareHint names nothing outside itself: swingAt and ms come in.
export const SWING_MS = 1200;

// Where the handle stands at t (0..1) of the swing, as a part of 100: 50, up toward 65, down toward 35, home to 50.
export const swingAt = (t) => {
  const c = Math.min(1, Math.max(0, t)), e = c * c * (3 - 2 * c);
  return Math.round((50 + 15 * Math.sin(2 * Math.PI * e)) * 1000) / 1000;
};

export function bindCompareHint(d, live, swing, ms) {
  const win = d.defaultView, IO = win && win.IntersectionObserver;
  if (!IO || !d.documentElement) return;
  const on = live || (() => true), seen = new WeakSet(), played = new WeakSet(), shown = new Set(), runs = new Map();
  const still = () => !!(win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const stop = (box) => {
    const r = runs.get(box);
    if (!r) return;
    runs.delete(box);
    if (r.frame) win.cancelAnimationFrame(r.frame);
    const h = box.querySelector('.fe-compare-handle');
    if (h) { h.classList.remove('is-hint'); if (r.frame) box.style.setProperty('--at', `${Number(h.getAttribute('aria-valuenow')) || 0}%`); }
  };
  const play = (box) => {
    const h = box.querySelector('.fe-compare-handle');
    if (!h || played.has(box)) return;
    played.add(box);
    h.classList.add('is-hint');
    const r = { frame: 0 };
    runs.set(box, r);
    if (still()) return; // less motion: the arrow stays until the visitor takes the handle
    const base = Number(h.getAttribute('aria-valuenow')), from = Number.isFinite(base) ? base : 50, t0 = win.performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      box.style.setProperty('--at', `${Math.min(100, Math.max(0, from + swing(t) - 50))}%`);
      if (t < 1) r.frame = win.requestAnimationFrame(step);
      else { r.frame = 0; stop(box); }
    };
    r.frame = win.requestAnimationFrame(step);
  };
  const io = new IO((entries) => {
    for (const en of entries) {
      if (en.isIntersecting && en.intersectionRatio >= 0.5) shown.add(en.target); else shown.delete(en.target);
      if (shown.has(en.target) && on()) play(en.target);
    }
  }, { threshold: [0, 0.5] });
  const watch = () => d.querySelectorAll('.fe-compare').forEach((box) => { if (!seen.has(box)) { seen.add(box); io.observe(box); } });
  watch();
  const again = () => { watch(); for (const box of shown) if (!box.isConnected) shown.delete(box); else if (on()) play(box); };
  new win.MutationObserver(again).observe(d.documentElement, { childList: true, subtree: true });
  if (d.body) new win.MutationObserver(again).observe(d.body, { attributes: true, attributeFilter: ['class'] }); // the canvas entering Preview
  const touch = (e) => { const box = e.target.closest && e.target.closest('.fe-compare'); if (box) stop(box); };
  for (const type of ['pointerdown', 'touchstart', 'keydown']) d.addEventListener(type, touch, { capture: true, passive: true });
}
