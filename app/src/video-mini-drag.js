// The published video corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the
// window; let go, it snaps to the nearest one with a short slide (at once under reduced motion). Alt+arrow keys move it
// corner to corner and say so aloud. The corner is kept in this browser for the site, so the next video docks there.
// It keeps clear of whatever bar sits at the window's top or foot: the Announcement Bar, the Mobile Information Bar,
// the Cookie Banner and the audio bar, read from the page. A drag never counts as a press. Ours: as video sites' mini
// players move; not read on the oracle. VIDEO_MINI_SCRIPT carries this module as text, so it names nothing outside it.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (the player's middle) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a player of size { w, h } sits in a corner of a view { w, h }: 16 px from the edges, clear of keepOut { top, bottom }.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (keepOut.top || 0) : view.h - size.h - m - (keepOut.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to: up and down change the side, left and right the end.
export function cornerStep(corner, key) {
  const [v, s] = String(corner).split('-');
  const to = `${key === 'ArrowUp' ? 'top' : key === 'ArrowDown' ? 'bottom' : v}-${key === 'ArrowLeft' ? 'left' : key === 'ArrowRight' ? 'right' : s}`;
  return CORNERS.includes(to) ? to : corner;
}

// store: { get() → corner or null, set(corner) }. The box keeps its place while shown and as the window changes.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, root = doc.documentElement;
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none;cursor:grab}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing;user-select:none}
.fe-video-dock-grip{flex:0 0 auto;width:14px;height:22px;margin-right:2px;background:radial-gradient(circle,rgba(255,255,255,.7) 1.5px,transparent 2px) 0 0/7px 7px}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const bar = box.querySelector('.fe-video-dock-bar');
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.title = 'Drag to move, or Alt+arrow keys'; grip.setAttribute('aria-hidden', 'true');
  bar?.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('aria-live', 'polite');
  box.append(say);
  let corner = (() => { try { const c = store.get(); return CORNERS.includes(c) ? c : 'bottom-right'; } catch { return 'bottom-right'; } })();
  let drag = null, eat = false, frame = 0;
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // Bars touching the window's top or foot, read from the page each time.
  const keepOut = () => {
    const h = root.clientHeight, out = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-announcement, .fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-audio-dock:not([hidden])')) {
      const r = el.getBoundingClientRect();
      if (!r.height || r.bottom <= 0 || r.top >= h) continue;
      if (r.top <= 2) out.top = Math.max(out.top, r.bottom);
      else if (r.bottom >= h - 2) out.bottom = Math.max(out.bottom, h - r.top);
    }
    return out;
  };
  const place = (slide) => {
    if (box.hidden || drag?.moved) return;
    const r = box.getBoundingClientRect();
    const p = cornerPlace(corner, { w: r.width, h: r.height }, { w: root.clientWidth, h: root.clientHeight }, keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const soon = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => place(false)); };
  const keep = (c, slide) => {
    corner = c;
    try { store.set(c); } catch {}
    place(slide);
  };
  new win.MutationObserver(() => place(false)).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true });
  box.addEventListener('pointerdown', (e) => {
    if (e.button || !e.target.closest('.fe-video-dock-slot, .fe-video-dock-grip') || e.target.closest('button, a, input')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.moved = true; box.classList.add('is-dragging');
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    e.preventDefault();
    Object.assign(box.style, { transition: 'none', left: `${drag.left + dx}px`, top: `${drag.top + dy}px`, right: 'auto', bottom: 'auto' });
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.moved) return;
    box.classList.remove('is-dragging');
    // The click a drag ends with is no press.
    eat = true; setTimeout(() => { eat = false; }, 0);
    const r = box.getBoundingClientRect();
    keep(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, root.clientWidth, root.clientHeight), true);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const to = cornerStep(corner, e.key);
    if (to === corner) return;
    keep(to, true);
    say.textContent = `Player moved to ${to.replace('-', ' ')}`;
  });
  place(false);
}

// The module as text, for VIDEO_MINI_SCRIPT: each name it declares, inside the script's own scope.
export const VIDEO_MINI_DRAG_SOURCE = `const CORNERS = ${JSON.stringify(CORNERS)};\n${nearestCorner}\n${cornerPlace}\n${cornerStep}\n${bindMiniDrag}`;
