// The corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the window; let go, it
// slides to the nearest one (at once under reduced motion). Alt+arrow keys move it corner to corner and say so aloud.
// The corner is kept in this browser for the site, so the next video docks there. It stays clear of the Mobile
// Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the page wherever they are.
// A drag never counts as a press. Ours, as video sites' mini players move. The page and Export HTML run it as text
// (MINI_DRAG_SCRIPT), so bindMiniDrag takes its helpers as an argument and names nothing outside itself.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest the point (x, y) in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px from the edges, clear of keepOut { top, bottom }.
export function cornerPlace(corner, size, view, keepOut) {
  const k = keepOut || {}, m = 16, c = String(corner || 'bottom-right');
  const x = c.endsWith('left') ? m : view.w - size.w - m;
  const y = c.startsWith('top') ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

// The corner an Alt+arrow key moves to from corner.
export function cornerStep(corner, key) {
  const [v, h] = String(corner || 'bottom-right').split('-');
  if (key === 'ArrowUp') return `top-${h}`;
  if (key === 'ArrowDown') return `bottom-${h}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return `${v}-${h}`;
}

// box: the dock; store: localStorage or null; f: { nearestCorner, cornerPlace, cornerStep }.
export function bindMiniDrag(box, store, f) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-corner';
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock.fe-dock-placed{right:auto!important;bottom:auto!important}.fe-video-dock video{touch-action:none;cursor:grab}
.fe-video-dock.fe-dock-dragging,.fe-video-dock.fe-dock-dragging video{cursor:grabbing;user-select:none}
.fe-video-dock-grip{flex:0 0 auto;padding:4px 6px;color:#fff;opacity:.7;cursor:grab;touch-action:none;font:14px/1 system-ui,sans-serif;user-select:none}
@media (prefers-reduced-motion:no-preference){.fe-video-dock.fe-dock-snap{transition:left .2s ease-out,top .2s ease-out}}`;
  doc.head.append(css);
  const names = { 'top-left': 'top left', 'top-right': 'top right', 'bottom-left': 'bottom left', 'bottom-right': 'bottom right' };
  let corner = 'bottom-right';
  try { const c = store && store.getItem(KEY); if (names[c]) corner = c; } catch {}
  const bar = box.querySelector('.fe-video-dock-bar');
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.setAttribute('aria-hidden', 'true'); grip.title = 'Drag to a corner (Alt+arrow keys)'; grip.textContent = '⠇⠇';
  if (bar) bar.prepend(grip);
  const said = doc.createElement('span');
  said.setAttribute('aria-live', 'polite');
  said.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  box.append(said);
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // The bars and banners on the page now: those in the window's upper half keep the top clear, the rest the bottom.
  const keepOut = () => {
    const vh = view().h, k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner, .fe-announcement, .fe-audio-dock')) {
      if (el.hidden || box.contains(el)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) continue;
      if (r.top + r.height / 2 < vh / 2) k.top = Math.max(k.top, r.bottom); else k.bottom = Math.max(k.bottom, vh - r.top);
    }
    return k;
  };
  let drag = null, swallow = -1e9;
  const place = (snap) => {
    if (box.hidden || drag) return;
    const r = box.getBoundingClientRect(); if (!r.width) return;
    const p = f.cornerPlace(corner, { w: r.width, h: r.height }, view(), keepOut());
    box.classList.toggle('fe-dock-snap', !!snap);
    box.classList.add('fe-dock-placed');
    box.style.left = `${p.x}px`; box.style.top = `${p.y}px`;
  };
  const choose = (c, snap, say) => {
    corner = c;
    try { if (store) store.setItem(KEY, c); } catch {}
    place(snap);
    if (say) { said.textContent = ''; said.textContent = `Player moved to ${names[c]}`; }
  };
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !(e.target === grip || (e.target.tagName === 'VIDEO' && box.contains(e.target)))) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY, moved: false };
    try { box.setPointerCapture(e.pointerId); } catch {}
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 5) return;
    if (!drag.moved) { drag.moved = true; box.classList.remove('fe-dock-snap'); box.classList.add('fe-dock-placed', 'fe-dock-dragging'); }
    e.preventDefault();
    const v = view(), r = box.getBoundingClientRect();
    box.style.left = `${Math.min(Math.max(0, e.clientX - drag.dx), v.w - r.width)}px`;
    box.style.top = `${Math.min(Math.max(0, e.clientY - drag.dy), v.h - r.height)}px`;
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    box.classList.remove('fe-dock-dragging');
    if (!d.moved) return;
    swallow = Date.now();
    const r = box.getBoundingClientRect(), v = view();
    choose(f.nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), e.type === 'pointerup', true);
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  // The click a drag ends with is no press.
  box.addEventListener('click', (e) => { if (Date.now() - swallow < 500) { swallow = -1e9; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const c = f.cornerStep(corner, e.key);
    if (c !== corner) choose(c, true, true);
  });
  // Shown, resized or scrolled (the bars come and go), it finds its corner again.
  new win.MutationObserver(() => { if (!box.hidden) place(false); }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  let t = 0;
  const later = () => { place(false); clearTimeout(t); t = setTimeout(() => place(true), 300); };
  win.addEventListener('resize', later);
  win.addEventListener('scroll', later, { passive: true });
  place(false);
}

export const MINI_DRAG_SCRIPT = `(box, store) => (${bindMiniDrag})(box, store, { nearestCorner: ${nearestCorner}, cornerPlace: ${cornerPlace}, cornerStep: ${cornerStep} })`;
