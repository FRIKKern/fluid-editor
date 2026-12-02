// A swipe across a turning Announcement Bar (ours, as stores' promo bars on phones): a sideways touch of more than 40 px
// shows the next message (to the left) or the previous one (to the right), the words following the finger (none with less
// motion). The turns hold while the bar is touched; a swipe that starts on the link or Close does not press them; a mostly
// vertical move scrolls the page (touch-action pan-y on the bar). Both are stringified into the page script with the
// rotation (announcement-rotate.js), so bindBarSwipe gets swipeStep passed in. It imports nothing.

// A move of dx, dy: 1 (left, the next message), -1 (right, the previous) or 0 (too short, or more down than across).
export function swipeStep(dx, dy) { return Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : 0; }

// go(step) shows the next or previous message; hold(on) stops and restarts the turns; on carries the bar's abort signal.
export function bindBarSwipe(bar, go, hold, step, on) {
  const track = bar.querySelector('.fe-announcement-track'), win = bar.ownerDocument.defaultView || globalThis;
  if (!track) return;
  let from = null, moved = false;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const shown = () => track.querySelector('.fe-announcement-words:not([hidden])');
  const end = (e, done) => {
    if (!from || e.pointerId !== from.id) return;
    const w = shown(); if (w) w.style.translate = '';
    const s = done ? step(e.clientX - from.x, e.clientY - from.y) : 0;
    from = null; hold(false);
    if (s) go(s);
  };
  bar.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    from = { x: e.clientX, y: e.clientY, id: e.pointerId }; hold(true);
  }, on);
  bar.addEventListener('pointermove', (e) => {
    if (!from || e.pointerId !== from.id) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) moved = true;
    const w = shown();
    if (w && moved && !still()) w.style.translate = `${dx}px 0`;
  }, on);
  bar.addEventListener('pointerup', (e) => end(e, true), on);
  bar.addEventListener('pointercancel', (e) => end(e, false), on);
  bar.addEventListener('click', (e) => { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, { signal: on?.signal, capture: true });
}
