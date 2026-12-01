// The published video corner player (video-mini.js) can be dragged by its picture or its grip to any corner of the
// window; let go, it slides to the nearest one (at once under reduced motion). Alt+arrow keys move it corner to corner
// and say where it went. The corner is kept in this browser for the site, so the next video docks there too. It keeps
// clear of the Mobile Information Bar, the Cookie Banner, the Announcement Bar and the audio bar, read from the page.
// A drag never counts as a press. Ours, as video sites' mini players move. VIDEO_MINI_SCRIPT runs bindMiniDrag as
// text, so it names nothing outside itself; the helpers come in as arguments.

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

// The corner nearest a point in a window w × h.
export function nearestCorner(x, y, w, h) {
  return `${y < h / 2 ? 'top' : 'bottom'}-${x < w / 2 ? 'left' : 'right'}`;
}

// Where a box of size { w, h } sits in a corner of a view { w, h }: 16 px from the edges, past the strips kept clear
// at the top and bottom ({ top, bottom } px), never off the window's top left.
export function cornerPlace(corner, size, view, keepOut) {
  const m = 16, k = keepOut || {}, c = String(corner || 'bottom-right');
  const x = c.endsWith('left') ? m : view.w - m - size.w;
  const y = c.startsWith('top') ? m + (k.top || 0) : view.h - m - (k.bottom || 0) - size.h;
  return { x: Math.round(Math.max(m, x)), y: Math.round(Math.max(m, y)) };
}

// The corner an arrow key moves to from a corner: up and down change the side, left and right the end.
export function cornerMove(corner, key) {
  const [v, h] = String(corner || 'bottom-right').split('-');
  if (key === 'ArrowUp') return `top-${h}`;
  if (key === 'ArrowDown') return `bottom-${h}`;
  if (key === 'ArrowLeft') return `${v}-left`;
  if (key === 'ArrowRight') return `${v}-right`;
  return `${v}-${h}`;
}

export function bindMiniDrag(box, store, near, place, step) {
  const doc = box.ownerDocument, win = doc.defaultView, KEY = 'fe-video-corner';
  const ok = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
  let corner = 'bottom-right';
  try { const s = store && store.getItem(KEY); if (ok.includes(s)) corner = s; } catch {}
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const css = doc.createElement('style');
  css.textContent = `.fe-video-dock video{touch-action:none;cursor:grab}
.fe-video-dock.is-dragging,.fe-video-dock.is-dragging video{cursor:grabbing;user-select:none}
.fe-video-dock-grip{flex:0 0 auto;width:22px;align-self:stretch;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.7);font:14px/1 system-ui,sans-serif;cursor:grab;touch-action:none;border-radius:4px}
.fe-video-dock-grip:focus-visible{outline:2px solid #fff;outline-offset:1px}
.fe-video-dock-say{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  doc.head.append(css);
  const bar = box.querySelector('.fe-video-dock-bar') || box;
  const grip = doc.createElement('span');
  grip.className = 'fe-video-dock-grip'; grip.tabIndex = 0; grip.setAttribute('role', 'button');
  grip.setAttribute('aria-label', 'Move player (Alt+arrow keys)'); grip.textContent = '⠇';
  bar.prepend(grip);
  const say = doc.createElement('span');
  say.className = 'fe-video-dock-say'; say.setAttribute('aria-live', 'polite');
  box.append(say);
  // The strips kept clear: anything fixed at the window's top or foot from the list below, when it shows.
  const keepOut = () => {
    const vh = doc.documentElement.clientHeight || win.innerHeight, k = { top: 0, bottom: 0 };
    for (const el of doc.querySelectorAll('.fe-info-bar, .fe-cookie-banner:not([hidden]), .fe-announcement:not([hidden]), .fe-audio-dock:not([hidden])')) {
      const r = el.getBoundingClientRect();
      if (!r.height || r.bottom <= 0 || r.top >= vh) continue;
      if (r.top <= 2 && r.bottom < vh / 2) k.top = Math.max(k.top, r.bottom);
      else if (r.bottom >= vh - 2 && r.top > vh / 2) k.bottom = Math.max(k.bottom, vh - r.top);
    }
    return k;
  };
  const view = () => ({ w: doc.documentElement.clientWidth || win.innerWidth, h: doc.documentElement.clientHeight || win.innerHeight });
  let dragging = false, slide = 0;
  const put = (glide) => {
    if (box.hidden || dragging) return;
    const p = place(corner, { w: box.offsetWidth, h: box.offsetHeight }, view(), keepOut());
    if (glide) { // a slide to a new corner; a quiet re-place (scroll, resize) leaves a running slide be
      win.clearTimeout(slide);
      box.style.transition = calm() ? '' : 'left .2s ease-out, top .2s ease-out';
      if (box.style.transition) slide = win.setTimeout(() => { box.style.transition = ''; }, 250);
    }
    box.style.right = box.style.bottom = 'auto'; // over the class rules (the audio bar lifts .fe-video-dock by bottom)
    box.style.left = `${p.x}px`; box.style.top = `${p.y}px`;
  };
  const keep = () => { try { store && store.setItem(KEY, corner); } catch {} };
  // Shown again (a new video docks) or resized: back in its corner.
  new win.MutationObserver(() => put(false)).observe(box, { attributes: true, attributeFilter: ['hidden'] });
  if (win.ResizeObserver) new win.ResizeObserver(() => put(false)).observe(box);
  let frame = 0;
  const soon = () => { if (!frame && !box.hidden) frame = win.requestAnimationFrame(() => { frame = 0; put(false); }); };
  win.addEventListener('resize', soon);
  win.addEventListener('scroll', soon, { passive: true }); // the info bar and the announcement come and go on scroll
  // Drag by the picture or the grip; past 4 px it is a drag, and the press that ends it is swallowed.
  let start = null, moved = false;
  box.addEventListener('pointerdown', (e) => {
    moved = false;
    if (e.button || !(e.target === grip || e.target.tagName === 'VIDEO') || e.target.closest('button, a, input')) return;
    const r = box.getBoundingClientRect();
    start = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top };
  });
  box.addEventListener('pointermove', (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 4) return;
    if (!moved) { moved = dragging = true; box.classList.add('is-dragging'); box.style.transition = ''; box.style.right = box.style.bottom = 'auto'; try { box.setPointerCapture(e.pointerId); } catch {} }
    const v = view();
    box.style.left = `${Math.min(Math.max(0, start.left + dx), v.w - box.offsetWidth)}px`;
    box.style.top = `${Math.min(Math.max(0, start.top + dy), v.h - box.offsetHeight)}px`;
    e.preventDefault();
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    start = null;
    if (!moved) return;
    dragging = false; box.classList.remove('is-dragging');
    const r = box.getBoundingClientRect(), v = view();
    corner = near(r.left + r.width / 2, r.top + r.height / 2, v.w, v.h);
    keep(); put(true);
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  box.addEventListener('click', (e) => { if (moved) { moved = false; e.preventDefault(); e.stopPropagation(); } }, true);
  box.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Up|Down|Left|Right)$/.test(e.key)) return;
    e.preventDefault();
    const to = step(corner, e.key);
    if (to === corner) return;
    corner = to; keep(); put(true);
    say.textContent = `Player moved to ${to.replace('-', ' ')}`;
  });
  return put;
}
