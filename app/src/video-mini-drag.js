// The published video corner player (video-mini.js) can be moved to any of the window's four corners: dragged by its
// picture or its grip it follows the pointer and, let go, snaps to the corner nearest its middle with a short slide (at
// once under reduced motion); Alt+arrow keys move it corner to corner and say so aloud. The corner is kept in this
// browser (the store video-mini.js hands in), so the next video docks there. It keeps 16 px from the window's edges and
// stays clear of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the
// page wherever they show. A drag never counts as a press. Ours, as video sites' mini players move: not on the oracle.
// The page runs it from VIDEO_MINI_SCRIPT as text (MINI_DRAG_SRC), so these functions name nothing outside this file.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point (the box's middle) in a w × h window.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of view { w, h }: 16 px in from the edges, past keepOut's
// { top, bottom, left, right } px held by bars; never off the window.
export function cornerPlace(corner, size, view, keepOut) {
  const k = keepOut || {}, m = 16, top = String(corner).startsWith('top'), left = String(corner).endsWith('left');
  const x = left ? m + (k.left || 0) : view.w - size.w - m - (k.right || 0);
  const y = top ? m + (k.top || 0) : view.h - size.h - m - (k.bottom || 0);
  return { x: Math.round(Math.max(0, Math.min(x, view.w - size.w))), y: Math.round(Math.max(0, Math.min(y, view.h - size.h))) };
}

// The corner an Alt+arrow key moves to from a corner; any other key stays.
export function cornerStep(corner, key) {
  const [v, h] = String(corner).split('-');
  if (key === 'ArrowUp') return `top-${h}`;
  if (key === 'ArrowDown') return `bottom-${h}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return corner;
}

// Makes the dock box movable. store: { get() → corner or null, set(corner) }.
export function bindMiniDrag(box, store) {
  const doc = box.ownerDocument, win = doc.defaultView;
  if (!win || box.dataset.feDrag) return;
  box.dataset.feDrag = '1';
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock-grip{flex:0 0 auto;padding:0 4px;color:rgba(255,255,255,.7);font:16px/1 system-ui,sans-serif;cursor:grab;touch-action:none;user-select:none}
.fe-video-dock-slot{cursor:grab;touch-action:none}.fe-video-dock.is-dragging,.fe-video-dock.is-dragging *{cursor:grabbing}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const bar = box.querySelector('.fe-video-dock-bar');
  bar?.insertAdjacentHTML('afterbegin', '<span class="fe-video-dock-grip" title="Drag to move" aria-hidden="true">⁙</span>');
  box.insertAdjacentHTML('beforeend', '<span class="fe-video-dock-say" aria-live="polite"></span>');
  box.setAttribute('aria-keyshortcuts', 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  const saved = (() => { try { return store?.get(); } catch { return null; } })();
  let corner = CORNERS.includes(saved) ? saved : 'bottom-right', drag = null, swallow = false, frame = 0;
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  // Bars at the window's top or foot, as the page shows them now.
  const keepOut = () => {
    const vh = view().h, k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement, .fe-audio-dock:not([hidden])')) {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) continue;
      if (r.bottom >= vh - 2) k.bottom = Math.max(k.bottom, vh - r.top);
      else if (r.top <= 2) k.top = Math.max(k.top, r.bottom);
    }
    return k;
  };
  const place = (slide) => {
    if (box.hidden || drag?.moved) return;
    const p = cornerPlace(corner, { w: box.offsetWidth, h: box.offsetHeight }, view(), keepOut());
    if (!slide && box.style.left === `${p.x}px` && box.style.top === `${p.y}px`) return;
    box.style.transition = slide && !calm() ? 'left .2s ease-out, top .2s ease-out' : 'none';
    Object.assign(box.style, { left: `${p.x}px`, top: `${p.y}px`, right: 'auto', bottom: 'auto' });
  };
  const soon = () => { if (!frame) frame = win.requestAnimationFrame(() => { frame = 0; place(false); }); };
  const choose = (next, slide) => {
    const moved = next !== corner;
    corner = next;
    try { store?.set(next); } catch {}
    place(slide);
    if (moved) box.querySelector('.fe-video-dock-say').textContent = `Player moved to ${next.replace('-', ' ')}`;
  };
  new win.MutationObserver(() => place(false)).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(soon).observe(box);
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true });
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, a, input, select, textarea, [data-dock]')) return;
    if (!e.target.closest('.fe-video-dock-slot, .fe-video-dock-grip')) return;
    const r = box.getBoundingClientRect();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top, moved: false };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 5) return;
      drag.moved = true; box.classList.add('is-dragging'); box.style.transition = 'none';
      try { box.setPointerCapture(e.pointerId); } catch {}
    }
    e.preventDefault();
    const v = view(), w = box.offsetWidth, h = box.offsetHeight;
    Object.assign(box.style, { left: `${Math.max(0, Math.min(drag.left + dx, v.w - w))}px`, top: `${Math.max(0, Math.min(drag.top + dy, v.h - h))}px`, right: 'auto', bottom: 'auto' });
  });
  const drop = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const was = drag; drag = null;
    if (!was.moved) return;
    box.classList.remove('is-dragging');
    // The click that ends a drag is not a press on what lies under it.
    swallow = true; win.setTimeout(() => { swallow = false; }, 0);
    const r = box.getBoundingClientRect(), v = view();
    choose(nearestCorner(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h), e.type === 'pointerup');
  };
  box.addEventListener('pointerup', drop);
  box.addEventListener('pointercancel', drop);
  box.addEventListener('click', (e) => { if (swallow) { swallow = false; e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^Arrow/.test(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    choose(cornerStep(corner, e.key), true);
  });
  place(false);
}

// bindMiniDrag as text with its helpers, for VIDEO_MINI_SCRIPT.
export const MINI_DRAG_SRC = `(() => { const CORNERS = ${JSON.stringify(CORNERS)}; const nearestCorner = ${nearestCorner}; const cornerPlace = ${cornerPlace}; const cornerStep = ${cornerStep}; return ${bindMiniDrag}; })()`;
