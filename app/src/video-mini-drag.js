// The corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the window; let go, it
// snaps to the nearest corner (a short slide, at once under reduced motion). Alt+arrow keys move it corner to corner and
// say where. The corner is kept in this browser for the site, so the next video docks there. It keeps clear of the
// Announcement Bar, the Cookie Banner, the Mobile Information Bar and the audio bar, read from the page wherever they
// are. A drag never counts as a press of Play/Pause, Back to video or Close. Ours, as video sites' mini players move.
// VIDEO_MINI_SCRIPT carries these functions as text, so each names nothing outside this list.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (the player's middle) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a player of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, plus keepOut's
// { top, right, bottom, left } kept clear for bars along those edges.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, k = keepOut || {};
  const x = String(corner).endsWith('left') ? m + (k.left || 0) : view.w - size.w - m - (k.right || 0);
  const y = String(corner).startsWith('top') ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to; any other key leaves it.
export function cornerStep(corner, key) {
  const [v, h] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${h}`;
  if (key === 'ArrowDown') return `bottom-${h}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Places box (the fixed corner player) and lets the visitor move it. store: localStorage or null.
export function bindMiniDrag(box, store, near = nearestCorner, place = cornerPlace, step = cornerStep, all = CORNERS) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  const read = () => { try { const c = store && store.getItem(KEY); return all.includes(c) ? c : 'bottom-right'; } catch { return 'bottom-right'; } };
  let corner = read(), drag = null, swallow = false, later = 0;
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock{touch-action:none}.fe-video-dock-slot{cursor:grab}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing;user-select:none}
.fe-video-dock-grip{flex:0 0 auto;color:#fff;opacity:.7;font:16px/1 system-ui,sans-serif;padding:4px 2px;cursor:grab;user-select:none}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  (doc.head || doc.documentElement).appendChild(css);
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.setAttribute('aria-hidden', 'true'); grip.title = 'Drag to move, or Alt+arrow keys'; grip.textContent = '⠇⠇';
  const bar = box.querySelector('.fe-video-dock-bar'); if (bar) bar.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('aria-live', 'polite'); box.appendChild(say);
  // Bars fixed along the window's top or foot, read where they are now.
  const vw = () => doc.documentElement.clientWidth || win.innerWidth, vh = () => doc.documentElement.clientHeight || win.innerHeight;
  const keepOut = () => {
    const k = { top: 0, bottom: 0 }, h = vh();
    for (const el of doc.querySelectorAll('.fe-announcement, .fe-cookie-banner, .fe-info-bar, .fe-audio-dock')) {
      if (el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.height || !r.width || r.height > h / 2) continue;
      if (r.top <= 2 && r.bottom > 0) k.top = Math.max(k.top, r.bottom);
      else if (r.bottom >= h - 2 && r.top < h) k.bottom = Math.max(k.bottom, h - r.top);
    }
    return k;
  };
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const put = (slide) => {
    if (box.hidden || drag?.on) return;
    const r = box.getBoundingClientRect(), p = place(corner, { w: r.width, h: r.height }, { w: vw(), h: vh() }, keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    box.style.right = 'auto'; box.style.bottom = 'auto';
    box.style.left = `${p.x}px`; box.style.top = `${p.y}px`;
  };
  const choose = (c, slide, tell) => {
    corner = c;
    try { store && store.setItem(KEY, c); } catch {}
    put(slide);
    if (tell) { say.textContent = ''; win.setTimeout(() => { say.textContent = `Player moved to ${c.replace('-', ' ')}`; }, 30); }
  };
  // Shown again (the next video): the corner kept for the site.
  new win.MutationObserver(() => { if (!box.hidden) { corner = read(); put(false); } }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  const again = () => { put(false); win.clearTimeout(later); later = win.setTimeout(() => put(false), 300); };
  win.addEventListener('resize', again);
  win.addEventListener('scroll', again, { passive: true });
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, w: r.width, h: r.height, on: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.on) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.on = true; box.classList.add('is-dragging'); box.style.transition = 'none';
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    e.preventDefault();
    box.style.right = 'auto'; box.style.bottom = 'auto';
    box.style.left = `${Math.min(Math.max(0, drag.ox + dx), vw() - drag.w)}px`;
    box.style.top = `${Math.min(Math.max(0, drag.oy + dy), vh() - drag.h)}px`;
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag.on; drag = null;
    if (!was) return;
    box.classList.remove('is-dragging');
    // The click that ends a drag is not a press.
    swallow = true; win.setTimeout(() => { swallow = false; }, 0);
    const r = box.getBoundingClientRect();
    choose(near(r.left + r.width / 2, r.top + r.height / 2, vw(), vh()), true, false);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('click', (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow/.test(e.key)) return;
    e.preventDefault();
    const c = step(corner, e.key);
    if (c !== corner) choose(c, true, true);
  });
  put(false);
}
