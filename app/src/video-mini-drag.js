// The corner player of a published video (video-mini.js) can be dragged by its picture or its grip to any corner of
// the window; let go, it slides to the nearest one (at once under reduced motion). Alt+arrow keys move it corner to
// corner, said aloud. The corner is kept in this browser for the site, so the next video docks there. It keeps clear
// of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the page. A drag
// never counts as a press. Ours, as video sites' mini players move: not read on the oracle. VIDEO_MINI_SCRIPT runs
// MINI_DRAG_SOURCE, so bindMiniDrag names nothing outside this module's four helpers, which come in as text.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (x, y) in a window w by h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, below keepOut.top and above
// keepOut.bottom (the bars at the window's top and foot).
export function cornerPlace(corner, size, view, keepOut = {}) {
  const m = 16, [v, s] = String(corner).split('-');
  const x = s === 'left' ? m : view.w - size.w - m;
  const y = v === 'top' ? (keepOut.top || 0) + m : view.h - size.h - m - (keepOut.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from a corner.
export function cornerStep(corner, key) {
  const [v, s] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${s}`;
  if (key === 'ArrowDown') return `bottom-${s}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// box: the corner player; store: localStorage or null.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-mini-corner';
  let corner = 'bottom-right';
  try { const c = store?.getItem(KEY); if (CORNERS.includes(c)) corner = c; } catch {}
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-slot,.fe-video-dock-grip{touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing}
.fe-video-dock-grip{color:#fff;opacity:.7;padding:0 4px;font:16px/1 system-ui,sans-serif}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.textContent = '⠇'; grip.title = 'Drag to move, or Alt+arrow keys'; grip.setAttribute('aria-hidden', 'true');
  box.querySelector('.fe-video-dock-bar')?.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('role', 'status'); say.setAttribute('aria-live', 'polite');
  box.append(say);
  box.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // The bars at the window's top or foot, wherever they are now.
  const keepOut = () => {
    const vh = view().h; let top = 0, bottom = 0;
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement, .fe-audio-dock')) {
      if (el.hidden || box.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh || r.height > vh / 2) continue;
      if (r.top + r.height / 2 < vh / 2) top = Math.max(top, r.bottom); else bottom = Math.max(bottom, vh - r.top);
    }
    return { top, bottom };
  };
  let drag = null, quiet = 0;
  const place = (slide) => {
    if (box.hidden || drag) return;
    const p = cornerPlace(corner, { w: box.offsetWidth, h: box.offsetHeight }, view(), keepOut());
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const choose = (c) => {
    corner = c; box.dataset.corner = c;
    try { store?.setItem(KEY, c); } catch {}
    say.textContent = `Player moved to ${c.replace('-', ' ')}`;
    place(true);
  };
  box.dataset.corner = corner;
  let frame = 0;
  const later = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; place(false); }); };
  new win.MutationObserver(() => place(false)).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(later).observe(box);
  win.addEventListener('resize', later);
  win.addEventListener('scroll', () => { if (!box.hidden) later(); }, { passive: true });
  doc.addEventListener('click', (e) => { if (!box.hidden && !box.contains(e.target)) win.setTimeout(later, 60); }, true);
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !e.target.closest?.('.fe-video-dock-slot, .fe-video-dock-grip')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
    try { box.setPointerCapture(e.pointerId); } catch {}
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved) { drag.moved = true; box.classList.add('is-dragging'); }
    const v = view();
    const x = Math.min(Math.max(0, drag.left + dx), Math.max(0, v.w - box.offsetWidth)), y = Math.min(Math.max(0, drag.top + dy), Math.max(0, v.h - box.offsetHeight));
    Object.assign(box.style, { transition: 'none', left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
    e.preventDefault();
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved; drag = null;
    box.classList.remove('is-dragging');
    if (!moved) return;
    quiet = Date.now() + 400;
    if (e.type === 'pointercancel') { place(false); return; }
    const r = box.getBoundingClientRect(), v = view();
    choose(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h));
  };
  // The click that ends a drag is not a press.
  box.addEventListener('click', (c) => { if (Date.now() < quiet) { quiet = 0; c.stopPropagation(); c.preventDefault(); } }, true);
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const next = cornerStep(corner, e.key);
    if (next !== corner) choose(next);
    else say.textContent = `Player is at ${corner.replace('-', ' ')}`;
  });
  place(false);
}

// The module as page text: bindMiniDrag with its helpers, for VIDEO_MINI_SCRIPT.
export const MINI_DRAG_SOURCE = `(() => { const CORNERS = ${JSON.stringify(CORNERS)}; const nearestCorner = ${nearestCorner}; const cornerPlace = ${cornerPlace}; const cornerStep = ${cornerStep}; return ${bindMiniDrag}; })()`;
