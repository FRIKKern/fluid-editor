// The corner video player (video-mini.js) can be moved. Dragged by its picture or its grip, it follows the pointer and,
// let go, snaps to the window's nearest corner with a short slide (at once under reduced motion); Alt+arrow keys, with
// focus in the player, move it corner to corner and say so ('Player moved to top left'). The corner is kept in this
// browser for the site, so the next video docks there. It keeps clear of the Mobile Information Bar, the Cookie Banner,
// the Announcement Bar and the audio bar at the window's top or foot, read from the page. A drag never counts as a
// press of Play/Pause, Back to video or Close. Ours, as video sites' mini players move: not read on the oracle. The
// page runs it from VIDEO_MINI_SCRIPT, so bindMiniDrag names nothing outside itself: its helpers are handed in.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a box whose centre is (x, y) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of a window of view { w, h }: 16 px in from the window's edges, and
// past the keepOut.top / keepOut.bottom px a bar holds at the window's top or foot.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (keepOut.top || 0) : view.h - size.h - m - (keepOut.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner Alt+key moves to from corner; null for a key that moves nothing.
export function cornerStep(corner, key) {
  const [v, s] = String(corner).split('-');
  const to = { ArrowUp: `top-${s}`, ArrowDown: `bottom-${s}`, ArrowLeft: `${v}-left`, ArrowRight: `${v}-right` }[key];
  return /^(top|bottom)-(left|right)$/.test(to || '') ? to : null;
}

// Makes box (the player, .fe-video-dock) movable and places it in its corner whenever it shows. store: localStorage,
// or null when shut. Returns place, which puts the box in its corner now.
export function bindMiniDrag(box, store, t = { nearestCorner, cornerPlace, cornerStep }) {
  const doc = box.ownerDocument, win = doc.defaultView, root = doc.documentElement, KEY = 'fe-video-corner';
  let corner = 'bottom-right';
  try { const k = store?.getItem(KEY) || ''; if (/^(top|bottom)-(left|right)$/.test(k)) corner = k; } catch {}
  if (!doc.getElementById('fe-video-drag-css')) {
    const css = doc.createElement('style');
    css.id = 'fe-video-drag-css';
    css.textContent = `.fe-video-dock{touch-action:none;user-select:none;-webkit-user-select:none}.fe-video-dock.is-dragging{cursor:grabbing}
.fe-video-dock-grip{flex:0 0 auto;align-self:stretch;display:flex;align-items:center;padding:0 4px;color:rgba(255,255,255,.7);font:16px/1 system-ui,sans-serif;cursor:grab}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
    doc.head.append(css);
  }
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.setAttribute('aria-hidden', 'true'); grip.title = 'Drag to move, or Alt+arrow keys'; grip.textContent = '⠿';
  box.querySelector('.fe-video-dock-bar')?.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('role', 'status');
  box.append(say);
  box.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  const view = () => ({ w: root.clientWidth, h: root.clientHeight });
  // The bars showing at the window's top or foot, wherever the page put them. The Cookie Banner is found as the region
  // inside its .fe-cookie-ui, not by its own class: this source is on every page, and a page without the banner must
  // not hold that class's name (check-render reads it so).
  const keepOut = () => {
    const vh = root.clientHeight, out = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-ui > [role="region"]:not([hidden]), .fe-announcement, .fe-audio-dock:not([hidden])')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) continue;
      if (r.bottom >= vh - 2) out.bottom = Math.max(out.bottom, vh - r.top);
      else if (r.top <= 2) out.top = Math.max(out.top, r.bottom);
    }
    return out;
  };
  let drag = null, slid = 0, swallow = false, frame = 0;
  const place = (slide) => {
    if (box.hidden || !box.isConnected || drag?.moved) return;
    const p = t.cornerPlace(corner, { w: box.offsetWidth, h: box.offsetHeight }, view(), keepOut());
    if (slide && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      box.style.transition = 'left .2s ease-out,top .2s ease-out';
      win.clearTimeout(slid); slid = win.setTimeout(() => { box.style.transition = ''; }, 250);
    }
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const go = (to, spoken) => {
    corner = to;
    try { store?.setItem(KEY, to); } catch {}
    place(true);
    if (spoken) say.textContent = `Player moved to ${to.replace('-', ' ')}`;
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || drag?.moved) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y, v = view();
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true; box.classList.add('is-dragging'); box.style.transition = '';
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    const x = Math.min(Math.max(0, drag.left + dx), v.w - box.offsetWidth), y = Math.min(Math.max(0, drag.top + dy), v.h - box.offsetHeight);
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    if (!moved) return;
    box.classList.remove('is-dragging');
    // The click that ends a drag is not a press of the button under it.
    swallow = true; win.setTimeout(() => { swallow = false; }, 400);
    const r = box.getBoundingClientRect(), v = view();
    go(t.nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h));
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = t.cornerStep(corner, e.key);
    if (!to) return;
    e.preventDefault();
    if (to !== corner) go(to, true);
  });
  const soon = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; place(); }); };
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true });
  // The player showing is placed before it is drawn; a bar coming or going moves it on the next frame.
  if (win.MutationObserver) new win.MutationObserver((all) => { if (all.some((m) => m.target === box)) place(); else soon(); }).observe(root, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  if (win.ResizeObserver) new win.ResizeObserver(soon).observe(box);
  place();
  return place;
}

// The page's source for the one line video-mini.js runs on its player: bindMiniDrag with this browser's storage.
export const MINI_DRAG_SOURCE = `(box) => { let store = null; try { store = box.ownerDocument.defaultView.localStorage; } catch {} return (${bindMiniDrag})(box, store, { nearestCorner: ${nearestCorner}, cornerPlace: ${cornerPlace}, cornerStep: ${cornerStep} }); }`;
