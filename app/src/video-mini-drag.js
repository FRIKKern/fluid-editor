// The published video's corner player (video-mini.js) can be dragged by its picture or its grip to any of the
// window's four corners; let go, it slides to the nearest one (at once under reduced motion). Alt+arrow keys move it
// corner to corner and say so aloud. The corner is kept in this browser for the site, so the next video docks there.
// It keeps clear of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from
// the page wherever they are. A drag never counts as a press. Ours, as video sites' mini players move: not read on the
// oracle. VIDEO_MINI_SCRIPT writes this module's functions into the page as text, so each names nothing outside it.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (x, y) in a w by h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// The player's top left in a corner: 16 px from the window's edges, and clear of keepOut.top / keepOut.bottom.
export function cornerPlace(corner, size, view, keepOut) {
  const m = 16, out = keepOut || {};
  const x = /left$/.test(corner) ? m : view.w - size.w - m;
  const y = /^top/.test(corner) ? m + (out.top || 0) : view.h - size.h - m - (out.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves the player to: up and down change the side, left and right the end.
export function cornerAfterKey(corner, key) {
  const [v, h] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${h}`;
  if (key === 'ArrowDown') return `bottom-${h}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Makes the corner player box draggable and places it; store is the browser's localStorage, or null.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fluid-editor:video-mini-corner:v1';
  let corner = 'bottom-right';
  try { const c = store && store.getItem(KEY); if (CORNERS.includes(c)) corner = c; } catch {}
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot{cursor:grab;touch-action:none}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging .fe-video-dock-slot{cursor:grabbing;user-select:none}
.fe-video-dock-bar .fe-video-dock-grip{cursor:grab;touch-action:none;letter-spacing:-2px;padding:5px 7px}
.fe-video-dock-said{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const bar = box.querySelector('.fe-video-dock-bar'), grip = doc.createElement('button');
  grip.type = 'button'; grip.className = 'fe-video-dock-grip'; grip.textContent = '⠇⠇';
  grip.setAttribute('aria-label', 'Move player (Alt+arrow keys)');
  (bar || box).prepend(grip);
  const said = doc.createElement('span');
  said.className = 'fe-video-dock-said'; said.setAttribute('aria-live', 'polite');
  box.append(said);
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // The bars along the window's top or foot that the player keeps clear of.
  const keepOut = () => {
    const vh = win.innerHeight, out = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement, .fe-audio-dock:not([hidden])')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh || r.height > vh / 2) continue;
      if (r.top + r.height / 2 > vh / 2) out.bottom = Math.max(out.bottom, vh - r.top);
      else out.top = Math.max(out.top, r.bottom);
    }
    return out;
  };
  let dragging = null, moved = false;
  const place = (slide) => {
    if (box.hidden || dragging) return;
    const r = box.getBoundingClientRect();
    const p = cornerPlace(corner, { w: r.width, h: r.height }, { w: win.innerWidth, h: win.innerHeight }, keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const keep = (c, slide) => {
    corner = c;
    try { store && store.setItem(KEY, c); } catch {}
    place(slide);
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || box.hidden || !(e.target.closest('.fe-video-dock-slot') || e.target === grip)) return;
    if (e.target !== grip && e.target.closest('a, input, button')) return;
    const r = box.getBoundingClientRect();
    dragging = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY };
    moved = false;
  });
  box.addEventListener('pointermove', (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    if (!moved) {
      if (Math.hypot(e.clientX - dragging.x0, e.clientY - dragging.y0) < 5) return;
      moved = true;
      try { box.setPointerCapture(e.pointerId); } catch {}
      box.classList.add('is-dragging');
      box.style.transition = 'none';
    }
    e.preventDefault();
    const r = box.getBoundingClientRect();
    const x = Math.min(Math.max(0, e.clientX - dragging.dx), win.innerWidth - r.width), y = Math.min(Math.max(0, e.clientY - dragging.dy), win.innerHeight - r.height);
    Object.assign(box.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
  });
  const drop = (e) => {
    if (!dragging || e.pointerId !== dragging.id) return;
    dragging = null;
    if (!moved) return;
    win.setTimeout(() => { moved = false; }, 0);
    box.classList.remove('is-dragging');
    const r = box.getBoundingClientRect();
    keep(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, win.innerWidth, win.innerHeight), e.type === 'pointerup');
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  // The click that ends a drag is not a press of what it ended on.
  box.addEventListener('click', (e) => {
    if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); }
  }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const c = cornerAfterKey(corner, e.key);
    if (c === corner) return;
    keep(c, true);
    said.textContent = `Player moved to ${c.replace('-', ' ')}`;
  });
  // Placed each time it shows, and again when the window, the player or a bar it keeps clear of changes.
  let frame = 0;
  const soon = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; place(false); }); };
  new win.MutationObserver(() => place(false)).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(soon).observe(box);
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', () => { if (!box.hidden) soon(); }, { passive: true });
  place(false);
}
