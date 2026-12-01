// The corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the window; let go, it
// slides to the nearest one (at once under reduced motion). Alt+arrow keys move it corner to corner and say so aloud.
// The corner is kept in this browser for the site, so the next video docks there. It keeps clear of the Mobile
// Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the page wherever they are.
// A drag never counts as a press. Ours, as video sites' mini players move: not read on the oracle. VIDEO_MINI_SCRIPT
// carries these functions as text, so each names nothing outside this module and the browser.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (the player's middle) in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a player of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, plus what keepOut
// ({ top, right, bottom, left }, px) holds clear.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, k = keepOut || {}, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m + (k.left || 0) : view.w - size.w - m - (k.right || 0);
  const y = v === 'top' ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from a corner; any other key leaves it.
export function cornerStep(corner, key) {
  const [v, s] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${s}`;
  if (key === 'ArrowDown') return `bottom-${s}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Makes the dock box draggable and placed; store is the browser's localStorage, or null where there is none.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  const read = () => { try { const c = store?.getItem(KEY); return CORNERS.includes(c) ? c : 'bottom-right'; } catch { return 'bottom-right'; } };
  const keep = (c) => { try { store?.setItem(KEY, c); } catch {} };
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock video,.fe-video-dock-grip{touch-action:none;cursor:grab}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing;user-select:none}
.fe-video-dock-grip{color:rgba(255,255,255,.7);font:16px/1 system-ui,sans-serif;padding:4px 2px;letter-spacing:-2px}
.fe-video-dock-said{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.title = 'Drag to move'; grip.setAttribute('aria-hidden', 'true'); grip.textContent = '⋮⋮';
  box.querySelector('.fe-video-dock-bar')?.prepend(grip);
  const said = doc.createElement('span');
  said.className = 'fe-video-dock-said'; said.setAttribute('role', 'status'); said.setAttribute('aria-live', 'polite');
  box.append(said);
  box.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // What lies along the window's top and foot now: the bars this page shows, wherever they are.
  const keepOut = () => {
    const k = { top: 0, bottom: 0 }, vw = view();
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement, .fe-audio-dock')) {
      if (el.hidden || box.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vw.h) continue;
      if (r.top <= 2 && r.bottom < vw.h / 2) k.top = Math.max(k.top, r.bottom);
      else if (r.bottom >= vw.h - 2 && r.top > vw.h / 2) k.bottom = Math.max(k.bottom, vw.h - r.top);
    }
    return k;
  };
  let corner = read(), drag = null, swallow = false;
  const place = (slide) => {
    if (box.hidden || drag?.on) return;
    const p = cornerPlace(corner, { w: box.offsetWidth, h: box.offsetHeight }, view(), keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out,top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const go = (c, slide) => { corner = c; keep(c); place(slide); };
  let queued = false;
  const soon = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; place(false); }); };
  // Shown: the stored corner (another tab may have moved it), placed before the first paint.
  new win.MutationObserver(() => { if (!box.hidden) { corner = read(); place(false); soon(); } }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(soon).observe(box);
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true });
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary || e.target.closest('button, a, input, select, textarea, [data-dock]')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, on: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
      drag.on = true; box.classList.add('is-dragging'); box.style.transition = 'none';
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    e.preventDefault();
    const v = view(), x = Math.min(Math.max(0, e.clientX - drag.dx), v.w - box.offsetWidth), y = Math.min(Math.max(0, e.clientY - drag.dy), v.h - box.offsetHeight);
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag.on; drag = null;
    if (!was) return;
    box.classList.remove('is-dragging');
    try { box.releasePointerCapture(e.pointerId); } catch {}
    // The click that follows a drag is not a press.
    swallow = true; win.setTimeout(() => { swallow = false; }, 0);
    const r = box.getBoundingClientRect(), v = view();
    go(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), true);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('click', (e) => { if (swallow) { swallow = false; e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !e.key.startsWith('Arrow')) return;
    const c = cornerStep(corner, e.key);
    e.preventDefault();
    if (c === corner) return;
    go(c, true);
    said.textContent = `Player moved to ${c.replace('-', ' ')}`;
  });
  return { place };
}
