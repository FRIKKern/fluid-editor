// The published video corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the
// window; let go, it snaps to the nearest one with a short slide (at once under reduced motion). Alt+arrow keys move it
// corner to corner and say so aloud. The corner is kept in this browser for the site, so the next video docks there.
// It keeps clear of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from
// the page. Play/Pause, Back to video and Close work as before: a drag never counts as a press. Ours, as video sites'
// mini players move. VIDEO_MINI_SCRIPT writes these functions into the page as text, so they name only each other.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (the player's middle) in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// The player's top left { x, y } in a corner: 16 px from the window's edges, plus the room kept clear at each edge.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, k = keepOut || {};
  const x = /left$/.test(corner) ? m + (k.left || 0) : view.w - size.w - m - (k.right || 0);
  const y = /^top/.test(corner) ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to; a key that points nowhere new leaves it.
export function cornerStep(corner, key) {
  const [v, h] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${h}`;
  if (key === 'ArrowDown') return `bottom-${h}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Makes the dock box draggable and places it in the kept corner whenever it shows. store: localStorage or alike.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fluid-editor:video-corner:v1';
  let corner = 'bottom-right';
  try { const c = store?.getItem(KEY); if (CORNERS.includes(c)) corner = c; } catch {}
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none;cursor:grab}
.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing;user-select:none}
.fe-video-dock-grip{align-self:stretch;display:flex;align-items:center;padding:0 4px;color:rgba(255,255,255,.7);font:14px/1 system-ui,sans-serif}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:no-preference){.fe-video-dock.is-sliding{transition:left .2s ease-out,top .2s ease-out}}`;
  doc.head.append(css);
  const bar = box.querySelector('.fe-video-dock-bar');
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.textContent = '⠇⠇';
  grip.title = 'Drag to another corner, or press Alt and an arrow key';
  bar?.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
  box.append(say);
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // Bars fixed at the window's top or foot, as they sit now (an Announcement Bar scrolled away keeps nothing clear).
  const keepOut = () => {
    const vh = view().h, k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement:not([hidden]), .fe-audio-dock:not([hidden])')) {
      if (box.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.height > vh / 2 || r.bottom <= 0 || r.top >= vh) continue;
      if (r.top + r.height / 2 < vh / 2) k.top = Math.max(k.top, r.bottom); else k.bottom = Math.max(k.bottom, vh - r.top);
    }
    return k;
  };
  let drag = null, dragged = false;
  const place = (slide) => {
    if (box.hidden || drag) return;
    const p = cornerPlace(corner, { w: box.offsetWidth, h: box.offsetHeight }, view(), keepOut());
    box.classList.toggle('is-sliding', !!slide);
    box.style.right = box.style.bottom = 'auto';
    box.style.left = `${p.x}px`; box.style.top = `${p.y}px`;
  };
  const choose = (c, aloud) => {
    corner = c;
    try { store?.setItem(KEY, c); } catch {}
    place(true);
    if (aloud) say.textContent = `Player moved to ${c.replace('-', ' ')}`;
  };
  box.addEventListener('pointerdown', (e) => {
    dragged = false;
    if (e.button !== 0 || e.target.closest('button, a, input')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      drag.moved = true;
      try { box.setPointerCapture(e.pointerId); } catch {}
      box.classList.remove('is-sliding'); box.classList.add('is-dragging');
    }
    e.preventDefault();
    const v = view();
    box.style.left = `${Math.min(Math.max(0, e.clientX - drag.dx), v.w - box.offsetWidth)}px`;
    box.style.top = `${Math.min(Math.max(0, e.clientY - drag.dy), v.h - box.offsetHeight)}px`;
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag; drag = null;
    if (!was.moved) return;
    dragged = true;
    box.classList.remove('is-dragging');
    const r = box.getBoundingClientRect(), v = view();
    choose(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), true);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // A drag that ends over a button is no press. Bound before the dock's own click handler, so it stops that too.
  box.addEventListener('click', (e) => { if (dragged) { dragged = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow/.test(e.key)) return;
    const c = cornerStep(corner, e.key);
    e.preventDefault();
    if (c !== corner) choose(c, true);
  });
  let frame = 0;
  const soon = () => { if (!frame && !box.hidden) frame = win.requestAnimationFrame(() => { frame = 0; place(false); }); };
  new win.MutationObserver(() => place(false)).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(soon).observe(box);
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true });
  place(false);
}
