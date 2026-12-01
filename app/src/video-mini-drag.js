// The corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the window and snaps
// to the nearest one when let go, with a short slide (at once under reduced motion). Alt+arrow keys move it corner to
// corner and say where it went. The corner is kept in this browser for the site, so the next video docks there. It
// stays clear of the Mobile Information Bar, the Cookie Banner and the Announcement Bar, read from the page wherever
// they are. A drag never counts as a press. Ours, as video sites' mini players move. The page runs these from
// VIDEO_MINI_SCRIPT, so they name nothing outside this file.
export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest the point (x, y) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px in from the edges, more where keepOut
// ({ top, right, bottom, left } in px) asks for room.
export function cornerPlace(corner, size, view, keepOut) {
  const k = keepOut || {}, m = 16;
  const x = corner.endsWith('left') ? m + (k.left || 0) : view.w - size.w - m - (k.right || 0);
  const y = corner.startsWith('top') ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an arrow key moves to from corner: up and down keep the side, left and right keep the edge.
export function cornerStep(corner, key) {
  const [v, s] = corner.split('-');
  if (key === 'ArrowUp') return `top-${s}`;
  if (key === 'ArrowDown') return `bottom-${s}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// box: the corner player. store: a Storage (localStorage) or null; the corner is kept under fe-video-mini-corner.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  if (!doc.querySelector('style[data-fe-video-drag]')) {
    const css = doc.createElement('style'); css.dataset.feVideoDrag = '';
    css.textContent = `.fe-video-dock-slot,.fe-video-dock-grip{cursor:grab;touch-action:none}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing;user-select:none}
.fe-video-dock-grip{color:rgba(255,255,255,.7);padding:0 4px;font:16px/1 system-ui,sans-serif;user-select:none}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
    doc.head.append(css);
  }
  const grip = doc.createElement('span'); grip.className = 'fe-video-dock-grip'; grip.title = 'Drag to move'; grip.setAttribute('aria-hidden', 'true'); grip.textContent = '⠇';
  box.querySelector('.fe-video-dock-bar')?.prepend(grip);
  const say = doc.createElement('div'); say.className = 'fe-video-dock-say'; say.setAttribute('aria-live', 'polite');
  box.append(say);
  box.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  const read = (was) => { try { const c = store?.getItem(KEY); return CORNERS.includes(c) ? c : was; } catch { return was; } };
  let corner = read('bottom-right'), drag = null, moved = false, shown = false;
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // Room the bars take at the top and bottom of the window, as they sit now.
  const keepOut = (v) => {
    const k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement')) {
      if (box.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= v.h) continue;
      if (r.top + r.height / 2 < v.h / 2) k.top = Math.max(k.top, r.bottom); else k.bottom = Math.max(k.bottom, v.h - r.top);
    }
    return k;
  };
  const at = (x, y, slide) => {
    box.style.transition = slide && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'left .2s ease-out,top .2s ease-out' : 'none';
    box.style.right = box.style.bottom = 'auto'; box.style.left = `${x}px`; box.style.top = `${y}px`;
  };
  const place = (slide) => {
    if (box.hidden || drag) return;
    const v = view(), p = cornerPlace(corner, { w: box.offsetWidth, h: box.offsetHeight }, v, keepOut(v));
    if (box.style.left !== `${p.x}px` || box.style.top !== `${p.y}px`) at(p.x, p.y, slide);
  };
  const go = (c, slide) => {
    corner = c; try { store?.setItem(KEY, c); } catch {}
    place(slide); say.textContent = `Player moved to ${c.replace('-', ' ')}`;
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.target.closest?.('.fe-video-dock-slot, .fe-video-dock-grip')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, x: r.left, y: r.top, far: false };
    try { box.setPointerCapture(e.pointerId); } catch {}
  });
  box.addEventListener('pointermove', (e) => {
    const d = drag; if (!d || e.pointerId !== d.id) return;
    if (!d.far && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 5) return;
    d.far = true; e.preventDefault(); box.classList.add('is-dragging');
    const v = view();
    d.x = Math.min(Math.max(0, e.clientX - d.dx), Math.max(0, v.w - box.offsetWidth));
    d.y = Math.min(Math.max(0, e.clientY - d.dy), Math.max(0, v.h - box.offsetHeight));
    at(d.x, d.y, false);
  });
  const drop = (e) => {
    const d = drag; if (!d || e.pointerId !== d.id) return;
    drag = null; box.classList.remove('is-dragging');
    if (!d.far) return;
    // The click that follows this pointerup is the drag's own, not a press.
    moved = true; setTimeout(() => { moved = false; }, 0);
    const v = view();
    go(nearestCorner(d.x + box.offsetWidth / 2, d.y + box.offsetHeight / 2, v.w, v.h), true);
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  box.addEventListener('lostpointercapture', drop);
  box.addEventListener('click', (e) => { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const c = cornerStep(corner, e.key); if (c !== corner) go(c, true);
  });
  // Shown, resized, or a bar comes or goes: back to the corner. A new video re-reads the kept corner.
  const fit = () => { if (!box.hidden && !shown) corner = read(corner); shown = !box.hidden; place(false); };
  if (win.ResizeObserver) {
    const ro = new win.ResizeObserver(fit); ro.observe(box);
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement')) ro.observe(el);
  }
  new win.MutationObserver(fit).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  win.addEventListener('resize', () => place(false));
  win.addEventListener('scroll', () => place(false), { passive: true });
  fit();
}

// The source VIDEO_MINI_SCRIPT runs before watchVideoMini, which takes bindMiniDrag from it.
export const VIDEO_MINI_DRAG_SOURCE = `const CORNERS = ${JSON.stringify(CORNERS)};\n${nearestCorner}\n${cornerPlace}\n${cornerStep}\n${bindMiniDrag}\n`;
