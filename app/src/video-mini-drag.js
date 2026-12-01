// The published video corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the
// window; let go, it slides to the nearest one (at once under reduced motion). Alt+arrow keys move it corner to corner
// and say so aloud. The corner is kept in this browser for the site, so the next video docks there. It keeps clear of
// the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the page wherever
// they are. A drag never counts as a press. Ours, as video sites' mini players move: not read on the oracle.
// VIDEO_MINI_SCRIPT writes these functions in as text, so they name nothing outside this file's own four.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (x, y) in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// The player's top left for a corner: 16 px from the window's edges, and clear of what keepOut holds at the top or
// bottom ({ top, bottom } in px).
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, hz] = String(corner).split('-');
  const x = hz === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (keepOut.top || 0) : view.h - size.h - m - (keepOut.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from a corner.
export function cornerKey(corner, key) {
  const [v, hz] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${hz}`;
  if (key === 'ArrowDown') return `bottom-${hz}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Makes the dock box draggable and places it in its corner whenever it shows. store: localStorage, or null.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-dock-corner';
  let corner = 'bottom-right';
  try { const c = store && store.getItem(KEY); if (CORNERS.includes(c)) corner = c; } catch {}
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none;cursor:grab}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing;user-select:none}
.fe-video-dock-grip{color:#fff;opacity:.7;padding:0 4px;font:16px/1 system-ui,sans-serif}
.fe-video-dock-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.setAttribute('aria-hidden', 'true'); grip.title = 'Drag to move'; grip.textContent = '⠇';
  const bar = box.querySelector('.fe-video-dock-bar');
  if (bar) bar.prepend(grip);
  const live = doc.createElement('span');
  live.className = 'fe-video-dock-live'; live.setAttribute('aria-live', 'polite');
  box.append(live);
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // The bars at the window's top or foot the player keeps clear of.
  const keepOut = () => {
    const vh = win.innerHeight, k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement, .fe-audio-dock:not([hidden])')) {
      const r = el.getBoundingClientRect();
      if (!r.height || r.bottom <= 0 || r.top >= vh) continue;
      if (r.bottom >= vh - 2) k.bottom = Math.max(k.bottom, vh - r.top);
      else if (r.top <= 2) k.top = Math.max(k.top, r.bottom);
    }
    return k;
  };
  let drag = null, moved = false;
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const place = (slide) => {
    if (box.hidden || drag) return;
    const r = box.getBoundingClientRect(), p = cornerPlace(corner, { w: r.width, h: r.height }, view(), keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : '';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const choose = (c, say) => {
    corner = c;
    try { store && store.setItem(KEY, c); } catch {}
    place(true);
    if (say) live.textContent = `Player moved to ${c.replace('-', ' ')}`;
  };
  new win.MutationObserver(() => { if (!box.hidden) place(false); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(() => place(false)).observe(box);
  win.addEventListener('resize', () => place(false));
  win.addEventListener('scroll', () => place(false), { passive: true });
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, on: false };
    moved = false;
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 4) return;
      drag.on = true; moved = true;
      try { box.setPointerCapture(e.pointerId); } catch {}
      box.classList.add('is-dragging'); box.style.transition = '';
    }
    e.preventDefault();
    Object.assign(box.style, { left: `${drag.left + dx}px`, top: `${drag.top + dy}px`, right: 'auto', bottom: 'auto' });
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag.on; drag = null;
    box.classList.remove('is-dragging');
    if (!was) return;
    win.setTimeout(() => { moved = false; }, 0);
    const r = box.getBoundingClientRect(), v = view();
    choose(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), true);
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  // The click that ends a drag is not a press of what is under it.
  win.addEventListener('click', (e) => {
    if (!moved || !box.contains(e.target)) return;
    moved = false; e.preventDefault(); e.stopPropagation();
  }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow/.test(e.key)) return;
    const c = cornerKey(corner, e.key);
    e.preventDefault();
    if (c !== corner) choose(c, true);
  });
  return place;
}
