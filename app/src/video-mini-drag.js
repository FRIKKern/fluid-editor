// The published video's corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the
// window and snaps to the nearest one when let go (a short slide; at once under reduced motion). Alt+arrow keys move it
// corner to corner, said aloud. The corner is kept in this browser for the site, so the next video docks there. It
// keeps clear of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the
// page where they show. A drag is never a press. Ours, as video sites' mini players move: not read on the oracle.
// VIDEO_MINI_SCRIPT runs bindMiniDrag as text, so it names nothing outside itself; its helpers come in as arguments.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (x, y) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, plus keepOut.top or
// keepOut.bottom kept clear for bars along the window's top or foot.
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m : view.w - m - size.w;
  const y = v === 'top' ? m + (keepOut.top || 0) : view.h - m - (keepOut.bottom || 0) - size.h;
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from a corner; any other key leaves it.
export function cornerStep(corner, key) {
  const [v, s] = String(corner).split('-');
  return { ArrowUp: `top-${s}`, ArrowDown: `bottom-${s}`, ArrowLeft: `${v}-left`, ArrowRight: `${v}-right` }[key] || corner;
}

// box: the dock. store: localStorage or null. Returns place(), run when the dock shows.
export function bindMiniDrag(box, store, near, placeOf, step, corners) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none}.fe-video-dock.is-moving{transition:left .2s ease-out,top .2s ease-out}
.fe-video-dock.is-dragging{cursor:grabbing;user-select:none}.fe-video-dock video{cursor:grab}
.fe-video-dock-grip{color:rgba(255,255,255,.7);font:16px/1 system-ui,sans-serif;padding:0 4px;cursor:grab;letter-spacing:-2px}
.fe-video-dock-said{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  (doc.head || doc.documentElement).appendChild(css);
  let corner = 'bottom-right';
  try { const c = store && store.getItem(KEY); if (corners.includes(c)) corner = c; } catch {}
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.setAttribute('aria-hidden', 'true'); grip.title = 'Drag to move (Alt+arrow keys)'; grip.textContent = '⋮⋮';
  box.querySelector('.fe-video-dock-bar')?.prepend(grip);
  const said = doc.createElement('span');
  said.className = 'fe-video-dock-said'; said.setAttribute('aria-live', 'polite');
  box.append(said);
  box.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  const view = () => ({ w: doc.documentElement.clientWidth, h: doc.documentElement.clientHeight });
  // Bars showing along the window's top or foot.
  const keepOut = () => {
    const { h } = view(), out = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement, .fe-audio-dock')) {
      if (el.hidden || box.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.height || !r.width || r.bottom <= 0 || r.top >= h) continue;
      if (r.top <= 40) out.top = Math.max(out.top, r.bottom);
      else if (r.bottom >= h - 40) out.bottom = Math.max(out.bottom, h - r.top);
    }
    return out;
  };
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let dragging = false;
  const place = (slide) => {
    if (box.hidden || dragging) return;
    const r = box.getBoundingClientRect(), p = placeOf(corner, { w: r.width, h: r.height }, view(), keepOut());
    box.classList.toggle('is-moving', !!slide && !calm());
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const choose = (c) => {
    corner = c;
    try { store && store.setItem(KEY, c); } catch {}
    said.textContent = `Player moved to ${c.replace('-', ' ')}`;
    place(true);
  };
  let start = null, moved = false;
  box.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.button || box.hidden || e.target.closest('button, input, a, [data-dock]')) return;
    if (!e.target.closest('video, .fe-video-dock-slot, .fe-video-dock-grip')) return;
    const r = box.getBoundingClientRect();
    start = { x: e.clientX, y: e.clientY, left: r.left, top: r.top, w: r.width, h: r.height, id: e.pointerId };
    e.preventDefault();
  });
  box.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragging) {
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
      dragging = moved = true;
      try { box.setPointerCapture(e.pointerId); } catch {}
      box.classList.remove('is-moving'); box.classList.add('is-dragging');
    }
    const v = view();
    Object.assign(box.style, { left: `${Math.min(Math.max(0, start.left + dx), v.w - start.w)}px`, top: `${Math.min(Math.max(0, start.top + dy), v.h - start.h)}px`, right: 'auto', bottom: 'auto' });
  });
  const drop = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const was = dragging; start = null; dragging = false;
    box.classList.remove('is-dragging');
    if (!was) return;
    const r = box.getBoundingClientRect(), v = view();
    choose(near(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h));
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  // A drag that ends over a button is not a press.
  box.addEventListener('click', (e) => { if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow/.test(e.key)) return;
    e.preventDefault();
    const c = step(corner, e.key);
    if (c !== corner) choose(c);
  });
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; place(false); }); };
  win.addEventListener('resize', later);
  win.addEventListener('scroll', later, { passive: true });
  doc.addEventListener('click', later, true);
  return () => place(false);
}

export const MINI_DRAG_TEXT = `((box) => (${bindMiniDrag})(box, (() => { try { return window.localStorage; } catch { return null; } })(), ${nearestCorner}, ${cornerPlace}, ${cornerStep}, ${JSON.stringify(CORNERS)}))`;
