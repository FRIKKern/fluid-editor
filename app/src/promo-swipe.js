// A phone visitor drags a published Promotional Pop-up off (ours, as phone sheets close; promo-popup.js binds it). The Bar
// follows a finger down, the Side panel sideways toward its side; let go past a third of its size, or flung, it slides off
// and closes as its Close button does, else it springs back. Card and Full screen keep only their buttons. Touch only: a
// mouse drag does nothing. A drag that starts on a field, a button or a link stays theirs; a drag the other way scrolls as
// before. Less motion: no slide, no spring. Runs on the page as written (PROMO_SCRIPT writes both ahead of bindPromoPopup),
// so it names nothing outside itself but swipeClose.

// The drag in px (dx, dy), the pop-up's size along it (the Bar's height, the Side panel's width) and the speed toward its
// edge in px per ms at let go: true closes, false springs back; null while still moving (speed null). Card, Full: false.
export function swipeClose(layout, dx, dy, size, speed) {
  const along = layout === 'bar' ? dy : layout === 'side-right' ? dx : layout === 'side-left' ? -dx : null;
  if (along === null) return false;
  if (speed == null) return null;
  return along > 0 && (along >= size / 3 || speed >= 0.5);
}

// box: the .fe-promo element, open; close: its own close, as the Close button's.
export function bindPromoSwipe(box, close) {
  const w = box.ownerDocument.defaultView, c = box.classList;
  const layout = c.contains('fe-promo-bar') ? 'bar' : c.contains('fe-promo-side') ? 'side-right' : '';
  if (!layout) return;
  const bar = layout === 'bar', words = box.querySelector('.fe-promo-box') || box;
  const calm = () => !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const put = (d, ease) => {
    box.style.transition = ease ? 'transform .2s ease-out' : '';
    box.style.transform = d ? (bar ? `translateY(${d}px)` : `translateX(${d}px)`) : '';
  };
  let s = null;
  box.addEventListener('touchstart', (e) => {
    s = null;
    if (box.hidden || e.touches.length !== 1 || e.target.closest?.('input, textarea, select, button, a, label')) return;
    const t = e.touches[0];
    s = { x: t.clientX, y: t.clientY, mine: false, d: 0, at: e.timeStamp, v: 0 };
    put(0);
  }, { passive: true });
  box.addEventListener('touchmove', (e) => {
    if (!s || e.touches.length !== 1) return;
    const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
    if (!s.mine) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // the Bar: down, with its words at their top; the Side panel: toward its side. Any other way is a scroll.
      s.mine = bar ? dy > Math.abs(dx) && words.scrollTop <= 0 : dx > Math.abs(dy);
      if (!s.mine) { s = null; return; }
    }
    e.preventDefault();
    const d = Math.max(0, bar ? dy : dx), dt = e.timeStamp - s.at;
    if (dt >= 16) { s.v = (d - s.d) / dt; s.d = d; s.at = e.timeStamp; }
    put(d);
  }, { passive: false });
  const end = (e) => {
    const g = s, t = e.changedTouches?.[0];
    s = null;
    if (!g?.mine) return;
    const size = bar ? box.offsetHeight : box.offsetWidth, still = e.timeStamp - g.at > 100;
    const shut = e.type === 'touchend' && t && swipeClose(layout, t.clientX - g.x, t.clientY - g.y, size, still ? 0 : g.v);
    if (!shut) { put(0, !calm()); return; }
    if (calm()) { put(0); close(); return; }
    put(size, true);
    setTimeout(() => { close(); put(0); }, 200);
  };
  box.addEventListener('touchend', end);
  box.addEventListener('touchcancel', end);
}
