// The published video's corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the
// window; let go, it slides to the nearest one (at once under reduced motion). Alt+arrow keys move it corner to corner,
// said aloud. The corner is kept in this browser for the site, so the next video docks there. It keeps clear of the
// Mobile Information Bar, the Cookie Banner and the Announcement Bar, read from the page wherever they are. A drag is
// never a press. Ours, as video sites' mini players move. The page runs it from VIDEO_MINI_SCRIPT as text, so each
// function names nothing outside itself but these four and cornerStep.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest the point (x, y) in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in its corner of view { w, h }: 16 px in, past keepOut { top, bottom } px.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (keepOut.top || 0) : view.h - size.h - m - (keepOut.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from corner.
export function cornerStep(corner, key) {
  const [v, s] = String(corner).split('-');
  const to = { ArrowUp: ['top', s], ArrowDown: ['bottom', s], ArrowLeft: [v, 'left'], ArrowRight: [v, 'right'] }[key];
  return to ? to.join('-') : corner;
}

// Hands the dock box its dragging and placing; store is the browser's localStorage, or null.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fluid-editor:video-mini-corner:v1';
  let corner = 'bottom-right';
  try { const c = store?.getItem(KEY); if (CORNERS.includes(c)) corner = c; } catch {}
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot{cursor:grab;touch-action:none}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging .fe-video-dock-slot{cursor:grabbing;user-select:none}
.fe-video-dock-bar .fe-video-dock-grip{cursor:grab;touch-action:none;padding:5px 7px;letter-spacing:-2px}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@media (prefers-reduced-motion:no-preference){.fe-video-dock.is-sliding{transition:left .25s ease-out,top .25s ease-out}}`;
  doc.head.append(css);
  const grip = doc.createElement('button');
  grip.type = 'button'; grip.className = 'fe-video-dock-grip'; grip.textContent = '∷';
  grip.setAttribute('aria-label', 'Move player'); grip.title = 'Drag, or Alt+arrow keys, to move the player';
  box.querySelector('.fe-video-dock-bar')?.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('aria-live', 'polite');
  box.append(say);
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: win.innerHeight });
  // The bars on the page now: one in the lower half keeps the bottom clear, one in the upper half the top.
  const keepOut = () => {
    const { h } = view(), out = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement')) {
      const r = el.getBoundingClientRect();
      if (!r.height || r.bottom <= 0 || r.top >= h) continue;
      if (r.top + r.height / 2 > h / 2) out.bottom = Math.max(out.bottom, h - r.top);
      else out.top = Math.max(out.top, r.bottom);
    }
    return out;
  };
  let drag = null, dragEnd = 0, slideTimer = 0;
  const place = (slide) => {
    if (box.hidden || drag) return;
    const r = box.getBoundingClientRect(); if (!r.width) return;
    const p = cornerPlace(corner, { w: r.width, h: r.height }, view(), keepOut());
    if (slide) { box.classList.add('is-sliding'); win.clearTimeout(slideTimer); slideTimer = win.setTimeout(() => box.classList.remove('is-sliding'), 300); }
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const choose = (next, aloud) => {
    corner = next;
    try { store?.setItem(KEY, next); } catch {}
    place(true);
    if (aloud) say.textContent = `Player moved to ${next.replace('-', ' ')}`;
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('[data-dock]') || !e.target.closest('.fe-video-dock-slot, .fe-video-dock-grip')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, moved: false };
    try { box.setPointerCapture(e.pointerId); } catch {}
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved) { drag.moved = true; box.classList.remove('is-sliding'); box.classList.add('is-dragging'); }
    const v = view();
    Object.assign(box.style, { left: `${Math.min(Math.max(0, drag.left + dx), v.w - drag.w)}px`, top: `${Math.min(Math.max(0, drag.top + dy), v.h - drag.h)}px`, right: 'auto', bottom: 'auto' });
    e.preventDefault();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; box.classList.remove('is-dragging');
    try { box.releasePointerCapture(e.pointerId); } catch {}
    if (!d.moved) return;
    dragEnd = Date.now();
    const r = box.getBoundingClientRect(), v = view();
    choose(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), false);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // A drag is never a press: the click that ends it reaches no button.
  box.addEventListener('click', (e) => { if (Date.now() - dragEnd < 400) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const next = cornerStep(corner, e.key);
    if (next !== corner) choose(next, true);
  });
  // Shown, resized, a bar come or gone: back to its corner.
  let frame = 0;
  const soon = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; place(false); }); };
  if (win.ResizeObserver) new win.ResizeObserver(soon).observe(box);
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true });
  return { place };
}

// The page's text of this module, for VIDEO_MINI_SCRIPT.
export const VIDEO_MINI_DRAG_SOURCE = `const CORNERS = ${JSON.stringify(CORNERS)};
const nearestCorner = ${nearestCorner};
const cornerPlace = ${cornerPlace};
const cornerStep = ${cornerStep};
const bindMiniDrag = ${bindMiniDrag};`;
