// A published Map pans (ours, not read on the oracle): a drag with a mouse or one finger moves the drawing with the pointer,
// and with the map focused (page.html gives it tabindex 0) an arrow key moves the view 40px: ArrowUp shows more of what is
// above, so the drawing moves down. The pan lives in pm.dataset as the map point at the view's centre (mapCx, mapCy; 200 200
// as drawn), so Zoom in and Zoom out (render.js bindMapZoom) scale about that centre and keep it. The pin marks the place
// drawn at 200 200 and moves with it. The saved block does not change; on the editor canvas a press still selects.
//
//   <g transform="translate(200 200) scale(s) translate(-cx -cy)">     s = 2 ** ((at - 12) / 2), at = the shown zoom step
//   a screen px is 400 / max(box width, box height) map units at s = 1 (the drawing is viewBox 0 0 400 400, slice)

import { MAP_ZOOM_SCRIPT } from './map-zoom.js';
import { MAP_PLACE_SCRIPT } from './map-place.js';

// The drawing and the pin from the pan and the shown zoom step; bindMapZoom calls it too. It names nothing outside itself.
export function placeMap(pm, last) {
  const saved = Number(JSON.parse(pm.dataset.context || '{}').location?.mapZoom ?? 12);
  const at = Math.max(0, Math.min(last, pm.dataset.mapAt !== undefined ? Number(pm.dataset.mapAt) : saved)), s = 2 ** ((at - 12) / 2);
  const cx = Number(pm.dataset.mapCx ?? 200), cy = Number(pm.dataset.mapCy ?? 200);
  pm.querySelector('.fe-map > g')?.setAttribute('transform', `translate(200 200) scale(${s}) translate(${-cx} ${-cy})`);
  const k = Math.max(pm.clientWidth, pm.clientHeight) / 400; // px per map unit at s = 1
  const shift = cx === 200 && cy === 200 ? '' : `translate(${(200 - cx) * s * k}px, ${(200 - cy) * s * k}px)`;
  for (const el of pm.querySelectorAll('.fe-map-pin, .fe-map-card')) el.style.transform = shift; // the place card (map-place.js) rides with the pin
  return s * k; // px per map unit as shown
}

export function bindMapPan(doc, last, place) {
  const win = doc.defaultView, editing = () => win.frameElement && !doc.body.classList.contains('is-preview'); // a press selects
  const move = (pm, dx, dy) => {
    const u = place(pm, last), cx = Number(pm.dataset.mapCx ?? 200), cy = Number(pm.dataset.mapCy ?? 200);
    pm.dataset.mapCx = String(cx - dx / u);
    pm.dataset.mapCy = String(cy - dy / u);
    place(pm, last);
  };
  let held = null;
  doc.addEventListener('pointerdown', (e) => {
    const pm = e.target.closest?.('.page-map');
    if (!pm || held || !e.isPrimary || e.button !== 0 || e.target.closest('.fe-map-controls, .fe-map-fs, .fe-map-card, button.fe-map-pin') || editing()) return;
    held = { pm, id: e.pointerId, x: e.clientX, y: e.clientY };
    pm.setPointerCapture?.(e.pointerId);
    e.preventDefault(); // no text selection or picture drag while panning; the press still focuses the map for the keys
    pm.focus?.({ preventScroll: true });
  });
  doc.addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    held.x = e.clientX; held.y = e.clientY;
    if ((dx || dy) && !held.pm.dataset.mapPinch) move(held.pm, dx, dy); // two fingers zoom (map-zoom.js), not pan
  });
  const end = (e) => { if (held && e.pointerId === held.id) held = null; };
  doc.addEventListener('pointerup', end);
  doc.addEventListener('pointercancel', end);
  doc.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key];
    const pm = e.target.classList?.contains('page-map') ? e.target : null;
    if (!d || !pm || e.altKey || e.ctrlKey || e.metaKey || editing()) return;
    e.preventDefault(); // the page does not scroll as well
    move(pm, d[0], d[1]);
  });
  win.addEventListener('resize', () => { for (const pm of doc.querySelectorAll('.page-map[data-map-cx]')) place(pm, last); }); // the pin's px follow the box
}
export const MAP_PAN_SCRIPT = (last) => `(${bindMapPan})(document, ${last}, ${placeMap});\n${MAP_ZOOM_SCRIPT(last)}\n${MAP_PLACE_SCRIPT}`;
