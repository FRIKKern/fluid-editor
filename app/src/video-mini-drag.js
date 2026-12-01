// The published video's corner player (video-mini.js) can be dragged by its picture or its grip to any of the
// window's four corners: let go, it snaps to the nearest one with a short slide (at once under reduced motion).
// Alt+arrow keys move it corner to corner, said aloud. The corner is kept in this browser for the site, so the next
// video docks there. It keeps clear of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the
// audio bar wherever they show, read from the page. A drag is never a press. Ours, as video sites' mini players move.
// VIDEO_MINI_SCRIPT runs bindMiniDrag as text, so it names nothing outside itself: its helpers come in as arguments.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (the player's middle) in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// The player's top-left in a corner: 16 px from the window's edges, plus what keepOut ({ top, bottom }) holds clear.
export function cornerPlace(corner, size, view, keepOut) {
  const m = 16, k = keepOut || {}, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// Where an Alt+arrow key moves the player from a corner; other keys leave it.
export function cornerStep(corner, key) {
  let [v, s] = String(corner).split('-');
  if (key === 'ArrowUp') v = 'top'; else if (key === 'ArrowDown') v = 'bottom';
  else if (key === 'ArrowLeft') s = 'left'; else if (key === 'ArrowRight') s = 'right';
  return `${v}-${s}`;
}

// Binds dragging and the keys to the dock box; returns place(), which the dock calls each time it shows.
export function bindMiniDrag(box, store, near, place, step) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  const ok = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  let corner = 'bottom-right';
  try { const c = store && store.getItem(KEY); if (ok.includes(c)) corner = c; } catch {}
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // The bars in the window's top or bottom half, read from the page each time (a pop-up over half the window is not a bar).
  const keepOut = () => {
    const k = { top: 0, bottom: 0 }, h = view().h;
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement, .fe-audio-dock')) {
      if (el.hidden || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.height || !r.width || r.bottom <= 0 || r.top >= h || r.height > h / 2) continue;
      if (r.top + r.bottom < h) k.top = Math.max(k.top, r.bottom);
      else k.bottom = Math.max(k.bottom, h - r.top);
    }
    return k;
  };
  const said = doc.createElement('span');
  said.setAttribute('aria-live', 'polite');
  said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  box.append(said);
  let dragging = false;
  const put = (glide) => {
    if (box.hidden || dragging) return;
    const r = box.getBoundingClientRect(), at = place(corner, { w: r.width, h: r.height }, view(), keepOut());
    box.style.transition = glide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    box.style.right = 'auto'; box.style.bottom = 'auto';
    box.style.left = `${at.x}px`; box.style.top = `${at.y}px`;
  };
  const choose = (c, say) => {
    corner = c;
    try { store && store.setItem(KEY, c); } catch {}
    put(true);
    if (say) said.textContent = `Player moved to ${c.replace('-', ' ')}`;
  };
  // A drag starts on the picture or the grip, never on a button or link, and counts once it moves 4 px.
  let start = null, moved = false, eat = false;
  box.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('button, a, input, select, textarea')) return;
    const r = box.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, id: e.pointerId };
    moved = false;
  });
  box.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    if (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 4) return;
    if (!moved) { moved = dragging = true; try { box.setPointerCapture(e.pointerId); } catch {} box.style.transition = 'none'; box.style.right = 'auto'; box.style.bottom = 'auto'; }
    box.style.left = `${e.clientX - start.dx}px`; box.style.top = `${e.clientY - start.dy}px`;
    e.preventDefault();
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    start = null;
    if (!moved) return;
    moved = dragging = false; eat = true; win.setTimeout(() => { eat = false; }, 60);
    const r = box.getBoundingClientRect(), v = view();
    choose(near(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), false);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // The click that ends a drag is not a press.
  box.addEventListener('click', (e) => { if (eat) { eat = false; e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow/.test(e.key)) return;
    e.preventDefault();
    const c = step(corner, e.key);
    if (c !== corner) choose(c, true);
  });
  // Bars slide in and out on scroll and the window resizes: the player keeps its corner clear of them.
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; put(false); }); };
  win.addEventListener('resize', later);
  win.addEventListener('scroll', later, { passive: true });
  doc.addEventListener('transitionend', (e) => { if (e.target !== box) later(); });
  if (win.ResizeObserver) new win.ResizeObserver(later).observe(box);
  return () => put(false);
}
