// The published video's corner player (video-mini.js) can be moved to any of the window's four corners: dragged by its
// picture or its grip, it snaps to the nearest corner when let go (a short slide, at once under reduced motion); with
// the focus in it, Alt+arrow keys move it corner to corner and say so aloud. The corner is kept in this browser for
// the site, so the next video docks there. It keeps clear of the Mobile Information Bar, the Cookie Banner and the
// Announcement Bar, read from the page wherever they are. A drag never counts as a press. Ours, as video sites' mini
// players move. The page runs these as text (VIDEO_MINI_DRAG_SOURCE), so they name nothing outside this file.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest the point (x, y) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, and keepOut.top or
// keepOut.bottom px further in where a bar covers that edge.
export function cornerPlace(corner, size, view, keepOut) {
  const k = keepOut || {}, m = 16, [v, h] = String(corner).split('-');
  const x = h === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to: Up and Down change the side, Left and Right the end.
export function stepCorner(corner, key) {
  let [v, h] = String(corner).split('-');
  if (key === 'ArrowUp') v = 'top';
  else if (key === 'ArrowDown') v = 'bottom';
  else if (key === 'ArrowLeft') h = 'left';
  else if (key === 'ArrowRight') h = 'right';
  return `${v}-${h}`;
}

// Makes the dock box movable; store is the browser's localStorage, or null where the page may not keep anything.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  const read = (or) => { try { const c = store && store.getItem(KEY); return CORNERS.includes(c) ? c : or; } catch { return or; } };
  const keep = (c) => { try { if (store) store.setItem(KEY, c); } catch {} };
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let corner = read('bottom-right'), drag = null, swallow = false, frame = 0;
  const bar = box.querySelector('.fe-video-dock-bar');
  bar?.insertAdjacentHTML('afterbegin', '<style>.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none;cursor:grab}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing}.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}</style><button type="button" class="fe-video-dock-grip" aria-label="Move player (Alt and arrow keys)">⠇</button>');
  box.insertAdjacentHTML('beforeend', '<span class="fe-video-dock-say" aria-live="polite"></span>');
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // The bars on the page that cover the window's top or bottom edge across the player's width.
  const keepOut = (x, w, vh) => {
    const k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.right <= x || r.left >= x + w || r.bottom <= 0 || r.top >= vh) continue;
      if (r.top + r.bottom > vh) k.bottom = Math.max(k.bottom, vh - r.top); else k.top = Math.max(k.top, r.bottom);
    }
    return k;
  };
  const place = (slide) => {
    if (box.hidden || drag?.on) return;
    const size = { w: box.offsetWidth, h: box.offsetHeight }, vw = view(), x0 = cornerPlace(corner, size, vw).x;
    const p = cornerPlace(corner, size, vw, keepOut(x0, size.w, vw.h));
    box.style.transition = slide && !calm() ? 'left .2s ease-out,top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const go = (c) => { corner = c; keep(c); place(true); };
  box.addEventListener('pointerdown', (e) => {
    swallow = false;
    if (e.button !== 0 || !e.target.closest('.fe-video-dock-slot, .fe-video-dock-grip')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, on: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!e.buttons) { drag = null; box.classList.remove('is-dragging'); place(true); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.on = true; box.classList.add('is-dragging'); box.style.transition = 'none';
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    const vw = view();
    box.style.left = `${Math.min(Math.max(0, drag.left + dx), vw.w - box.offsetWidth)}px`;
    box.style.top = `${Math.min(Math.max(0, drag.top + dy), vw.h - box.offsetHeight)}px`;
    box.style.right = box.style.bottom = 'auto';
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag.on; drag = null;
    if (!was) return;
    box.classList.remove('is-dragging');
    swallow = e.type === 'pointerup';
    if (!swallow) { place(true); return; }
    win.setTimeout(() => { swallow = false; }, 0); // a touch drag may end with no click at all
    const r = box.getBoundingClientRect(), vw = view();
    go(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, vw.w, vw.h));
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // The click that ends a drag is not a press on whatever lay under the pointer.
  box.addEventListener('click', (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const next = stepCorner(corner, e.key);
    if (next === corner) return;
    go(next);
    const say = box.querySelector('.fe-video-dock-say');
    if (say) say.textContent = `Player moved to ${next.replace('-', ' ')}`;
  });
  // Shown again: the corner kept last, at once. The window or a bar moving: a slide to the new place.
  new win.MutationObserver(() => { if (!box.hidden) { corner = read(corner); place(false); } }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  const later = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; place(true); }); };
  win.addEventListener('resize', later);
  win.addEventListener('scroll', later, { passive: true });
  place(false);
}

// The page's copy: CORNERS and the four functions, for VIDEO_MINI_SCRIPT to run inside its own scope.
export const VIDEO_MINI_DRAG_SOURCE = `const CORNERS = ${JSON.stringify(CORNERS)};\n${nearestCorner}\n${cornerPlace}\n${stepCorner}\n${bindMiniDrag}`;
