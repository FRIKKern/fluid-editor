// Zoom in the open image Lightbox (ours, inferred: not read on the oracle). A double-click (or a double-tap) on the
// picture zooms it to 2x about that point, and again back to fit; Ctrl or Cmd with the wheel (a trackpad pinch sends
// that too) and a two-finger pinch zoom between 1x and 4x about the pointer; + and - step it and 0 fits it again.
// While zoomed a drag or one finger moves the picture, never so far that its edge comes inside its fit box, and the
// arrow keys pan 40px. The Zoom button beside Close (lightbox.js) zooms to 2x about the centre or back, and is named
// Zoom in or Zoom out. lightbox.js asks the box's feZoomed() before an arrow steps or a swipe steps, and its feFit()
// when it shows another picture. Bound once on the document, it names nothing outside itself (it runs as a string).
//
// Full screen (lightbox-full.js) rides along: it changes the fit box's size and asks feFit() again.
//
//   picture point p stays put:  t' = t + (p - centre) * (1 - s' / s)     centre = the picture's shown middle
import { LIGHTBOX_FULL_SCRIPT } from './lightbox-full.js';
export function bindLightboxZoom(d, live = () => true) {
  const MAX = 4, KEY = Math.SQRT2;
  const picOf = (box) => box.querySelector('.cdk-image-lightbox-padder img');
  const st = (box) => {
    if (!box.feZoom) {
      box.feZoom = { s: 1, x: 0, y: 0, held: false };
      box.feZoomed = () => box.feZoom.s > 1 || box.feZoom.held;
      box.feFit = () => set(box, 1, 0, 0);
    }
    return box.feZoom;
  };
  const set = (box, s, x, y) => {
    const p = picOf(box), z = st(box);
    if (!p) return;
    z.s = Math.min(MAX, Math.max(1, s));
    const mx = p.offsetWidth * (z.s - 1) / 2, my = p.offsetHeight * (z.s - 1) / 2;
    z.x = Math.min(mx, Math.max(-mx, x)); z.y = Math.min(my, Math.max(-my, y));
    if (z.s === 1) { z.x = 0; z.y = 0; }
    p.style.transform = z.s === 1 ? '' : `translate(${z.x}px, ${z.y}px) scale(${z.s})`;
    box.classList.toggle('is-zoomed', z.s > 1);
    box.querySelector('.cdk-lightbox-zoom')?.setAttribute('aria-label', z.s > 1 ? 'Zoom out' : 'Zoom in');
  };
  // Zoom to s about the client point (x, y); no point: the picture's middle.
  const about = (box, s, x, y) => {
    const p = picOf(box), z = st(box);
    if (!p) return;
    const r = p.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const to = Math.min(MAX, Math.max(1, s)), k = 1 - to / z.s;
    set(box, to, z.x + ((x ?? cx) - cx) * k, z.y + ((y ?? cy) - cy) * k);
  };
  const boxOf = (e) => (live() ? e.target.closest?.('.cdk-image-lightbox') : null);
  d.addEventListener('dblclick', (e) => {
    const box = boxOf(e);
    if (!box || !e.target.closest('.cdk-image-lightbox-padder img')) return;
    e.preventDefault();
    if (st(box).s > 1) set(box, 1, 0, 0); else about(box, 2, e.clientX, e.clientY);
  });
  d.addEventListener('wheel', (e) => {
    const box = boxOf(e);
    if (!box || (!e.ctrlKey && !e.metaKey)) return;
    e.preventDefault(); // not the browser's page zoom
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1);
    about(box, st(box).s * 2 ** (-dy / 200), e.clientX, e.clientY);
  }, { passive: false });
  d.addEventListener('keydown', (e) => {
    const box = d.querySelector('.cdk-image-lightbox');
    if (!box || !live() || e.ctrlKey || e.metaKey || e.altKey) return;
    const z = st(box);
    if (e.key === '+' || e.key === '=') about(box, z.s * KEY);
    else if (e.key === '-' || e.key === '_') about(box, z.s / KEY);
    else if (e.key === '0') set(box, 1, 0, 0);
    else if (z.s > 1 && e.key.startsWith('Arrow')) {
      const dx = { ArrowLeft: 40, ArrowRight: -40 }[e.key] || 0, dy = { ArrowUp: 40, ArrowDown: -40 }[e.key] || 0;
      set(box, z.s, z.x + dx, z.y + dy);
    } else return;
    e.preventDefault();
  });
  // The Zoom button, and the click a drag ends with: neither reaches lightbox.js, which would close on it.
  let dragged = 0;
  d.addEventListener('click', (e) => {
    const box = boxOf(e);
    if (!box) return;
    const b = e.target.closest('.cdk-lightbox-zoom');
    if (!b && Date.now() - dragged > 400) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (b) { if (st(box).s > 1) set(box, 1, 0, 0); else about(box, 2); } else dragged = 0;
  }, true);
  // Pointers on the open box: a mouse drags the zoomed picture; one finger pans it, two pinch about their middle.
  const ptrs = new Map();
  let pinch = null, moved = 0;
  const two = () => { const [a, b] = [...ptrs.values()]; return { g: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  d.addEventListener('pointerdown', (e) => {
    const box = boxOf(e);
    if (!box || e.target.closest('button')) return;
    const z = st(box);
    if (!ptrs.size) { z.held = false; moved = 0; }
    if (e.pointerType === 'touch') {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, box });
      if (ptrs.size === 2) { pinch = two(); z.held = true; }
      return;
    }
    if (e.button !== 0 || z.s <= 1 || !e.target.closest('.cdk-image-lightbox-padder img')) return;
    e.preventDefault(); // no picture drag-and-drop, no selection
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, box });
    e.target.setPointerCapture?.(e.pointerId);
  });
  d.addEventListener('pointermove', (e) => {
    const was = ptrs.get(e.pointerId);
    if (!was) return;
    const box = was.box, z = st(box);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, box });
    if (ptrs.size === 2 && pinch) {
      const now = two();
      if (pinch.g) about(box, z.s * now.g / pinch.g, now.x, now.y);
      set(box, z.s, z.x + now.x - pinch.x, z.y + now.y - pinch.y);
      pinch = now;
      return;
    }
    if (ptrs.size !== 1 || z.s <= 1) return;
    const dx = e.clientX - was.x, dy = e.clientY - was.y;
    moved += Math.abs(dx) + Math.abs(dy);
    set(box, z.s, z.x + dx, z.y + dy);
  });
  const up = (e) => {
    if (!ptrs.delete(e.pointerId)) return;
    if (ptrs.size < 2) pinch = null;
    if (!ptrs.size && moved > 3) dragged = Date.now();
  };
  d.addEventListener('pointerup', up);
  d.addEventListener('pointercancel', up);
}
export const LIGHTBOX_ZOOM_SCRIPT = `(${bindLightboxZoom})(document);\n${LIGHTBOX_FULL_SCRIPT}`;
