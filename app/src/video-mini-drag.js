// The published video's corner player (video-mini.js) can be dragged by its picture or its grip to any of the four
// corners of the window; let go, it snaps to the nearest one with a short slide (at once under reduced motion).
// Alt+arrow keys move it corner to corner from the keyboard, said aloud. The corner is kept in this browser for the
// site, so the next video docks there. It keeps clear of the Mobile Information Bar, the Cookie Banner and the
// Announcement Bar, read from the page wherever they are. A drag never counts as a press. Ours, as video sites' mini
// players move. The page runs it as text inside VIDEO_MINI_SCRIPT, so it names nothing outside this file.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest the point (x, y) in a window w by h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, and past keepOut's
// { top, bottom } px a bar holds there.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, s] = (CORNERS.includes(corner) ? corner : 'bottom-right').split('-');
  const x = s === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (keepOut.top || 0) : view.h - size.h - m - (keepOut.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from corner: up and down change the side of the window, left and right the end.
export function cornerStep(corner, key) {
  const [v, s] = (CORNERS.includes(corner) ? corner : 'bottom-right').split('-');
  if (key === 'ArrowUp') return `top-${s}`;
  if (key === 'ArrowDown') return `bottom-${s}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Makes box draggable and places it in the kept corner; returns { place } for the dock to call when it shows.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  let corner = 'bottom-right';
  try { const c = store?.getItem(KEY); if (CORNERS.includes(c)) corner = c; } catch {}
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: win.innerHeight });
  // The bars fixed or stuck to the window's top or foot now, as shown.
  const keepOut = () => {
    const out = { top: 0, bottom: 0 }, h = win.innerHeight;
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement')) {
      if (el.closest('[hidden]') || box.contains(el)) continue;
      const cs = win.getComputedStyle(el);
      if (!/fixed|sticky/.test(cs.position) || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const r = el.getBoundingClientRect();
      if (r.height <= 0 || r.bottom <= 0 || r.top >= h) continue;
      if ((r.top + r.bottom) / 2 > h / 2) out.bottom = Math.max(out.bottom, h - r.top);
      else out.top = Math.max(out.top, r.bottom);
    }
    return out;
  };
  const place = (slide) => {
    if (box.hidden) return;
    const r = box.getBoundingClientRect(), p = cornerPlace(corner, { w: r.width, h: r.height }, view(), keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const live = doc.createElement('p');
  live.setAttribute('aria-live', 'polite');
  live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);margin:0';
  box.append(live);
  const go = (c) => {
    corner = c;
    try { store?.setItem(KEY, c); } catch {}
    place(true);
    live.textContent = `Player moved to ${c.replace('-', ' ')}`;
  };
  const bar = box.querySelector('.fe-video-dock-bar'), grip = doc.createElement('button');
  grip.type = 'button'; grip.className = 'fe-video-dock-grip'; grip.textContent = '⠇⠇';
  grip.setAttribute('aria-label', 'Move player (Alt+arrow keys)');
  grip.style.cssText = 'cursor:grab;touch-action:none';
  bar?.prepend(grip);
  const slot = box.querySelector('.fe-video-dock-slot');
  if (slot) slot.style.touchAction = 'none';
  let drag = null, dragged = false;
  box.addEventListener('pointerdown', (e) => {
    if (e.button || !(e.target.closest('.fe-video-dock-grip') || slot?.contains(e.target))) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, on: false };
    dragged = false;
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.on = dragged = true;
      try { box.setPointerCapture(e.pointerId); } catch {}
      box.style.transition = 'none';
    }
    const v = view();
    box.style.left = `${Math.min(Math.max(0, drag.left + dx), v.w - drag.w)}px`;
    box.style.top = `${Math.min(Math.max(0, drag.top + dy), v.h - drag.h)}px`;
    box.style.right = box.style.bottom = 'auto';
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    const r = box.getBoundingClientRect(), v = view();
    go(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h));
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // The click a drag ends with is not a press of Play/Pause, Back to video or Close.
  box.addEventListener('click', (e) => { if (dragged) { dragged = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const c = cornerStep(corner, e.key);
    if (c !== corner) go(c);
  });
  let frame = 0;
  const later = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; if (!drag?.on) place(false); }); };
  win.addEventListener('resize', later);
  win.addEventListener('scroll', later, { passive: true }); // the Mobile Information Bar slides away and back on scroll
  doc.addEventListener('click', () => win.setTimeout(later, 0)); // a closed Cookie Banner or Announcement Bar
  if (win.ResizeObserver) new win.ResizeObserver(later).observe(box);
  return { place };
}

// The text the page runs: the helpers, then bindMiniDrag, as one expression.
export const VIDEO_MINI_DRAG_SCRIPT = `(() => { const CORNERS = ${JSON.stringify(CORNERS)}; const nearestCorner = ${nearestCorner}; const cornerPlace = ${cornerPlace}; const cornerStep = ${cornerStep}; return ${bindMiniDrag}; })()`;
