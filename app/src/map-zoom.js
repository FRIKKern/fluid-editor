// A published Map zooms the way maps do (ours, not read on the oracle), one step along MAP_ZOOMS at a time, each about a point
// that stays put: a double-click zooms in about the pointer, Shift+double-click out; Ctrl or Cmd with the wheel (a trackpad
// pinch sends that too) and a two-finger pinch step about the pointer or the fingers' middle; with the map focused, + (or =)
// and - step about the view's centre and 0 goes back to the saved zoom and centre. A plain wheel still scrolls the page and
// shows a note over the map for a moment. The saved block never changes; on the editor canvas nothing here acts.
//
//   map point under p = centre + (p - view centre) / u        u = px per map unit as shown (placeMap)
//   after the step:     centre' = that point - (p - view centre) / u'
import { placeMap } from './map-pan.js';
import { MAP_FULLSCREEN_SCRIPT } from './map-fullscreen.js';

// Shows zoom step `at` (clamped to 0..last) keeping the map point under `point` ({ x, y } client px; null = the view's centre)
// where it was, and greys a zoom button at its end of the ladder as bindMapZoom (render.js) does.
export function zoomAt(pm, at, point, last) {
  const svg = pm.querySelector('.fe-map');
  if (!svg) return;
  const r = svg.getBoundingClientRect(), u0 = placeMap(pm, last);
  const dx = point ? point.x - (r.left + r.width / 2) : 0, dy = point ? point.y - (r.top + r.height / 2) : 0;
  const mx = Number(pm.dataset.mapCx ?? 200) + dx / u0, my = Number(pm.dataset.mapCy ?? 200) + dy / u0;
  at = Math.max(0, Math.min(last, at));
  pm.dataset.mapAt = String(at);
  const u1 = placeMap(pm, last);
  pm.dataset.mapCx = String(mx - dx / u1);
  pm.dataset.mapCy = String(my - dy / u1);
  placeMap(pm, last);
  for (const b of pm.querySelectorAll('[data-map-step]')) {
    const end = Number(b.dataset.mapStep) > 0 ? at >= last : at <= 0;
    if (end) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
  }
}

function bindMapZoomGestures(doc, last) {
  const win = doc.defaultView, editing = () => win.frameElement && !doc.body.classList.contains('is-preview');
  const saved = (pm) => Number(JSON.parse(pm.dataset.context || '{}').location?.mapZoom ?? 12);
  const shown = (pm) => Math.max(0, Math.min(last, pm.dataset.mapAt !== undefined ? Number(pm.dataset.mapAt) : saved(pm)));
  const mapOf = (e) => { const pm = e.target.closest?.('.page-map'); return pm && !e.target.closest('.fe-map-controls, .fe-map-fs') && !editing() ? pm : null; };
  doc.addEventListener('dblclick', (e) => {
    const pm = mapOf(e);
    if (!pm) return;
    e.preventDefault();
    zoomAt(pm, shown(pm) + (e.shiftKey ? -1 : 1), { x: e.clientX, y: e.clientY }, last);
  });
  // Ctrl/Cmd + wheel: every 100px of deltaY is a step (a mouse notch, or a run of a trackpad pinch's small ones).
  let acc = 0, accT = -Infinity;
  doc.addEventListener('wheel', (e) => {
    const pm = mapOf(e);
    if (!pm) return;
    if (!e.ctrlKey && !e.metaKey) {
      let note = pm.querySelector('.fe-map-note');
      if (!note) { note = doc.createElement('div'); note.className = 'fe-map-note'; note.setAttribute('aria-hidden', 'true'); note.textContent = 'Use Ctrl + scroll to zoom the map'; pm.append(note); }
      note.classList.add('is-shown');
      clearTimeout(note.hideAt);
      note.hideAt = setTimeout(() => note.classList.remove('is-shown'), 1500);
      return; // the page scrolls
    }
    e.preventDefault(); // not the browser's page zoom
    if (e.timeStamp - accT > 400) acc = 0;
    accT = e.timeStamp;
    acc += e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1);
    const n = Math.trunc(acc / 100);
    if (!n) return;
    acc -= n * 100;
    zoomAt(pm, shown(pm) - n, { x: e.clientX, y: e.clientY }, last);
  }, { passive: false });
  // Two fingers: each √2 the gap between them grows (or shrinks) is a step, about their middle. One finger alone pans
  // (map-pan.js), and holds still while mapPinch is set.
  const touches = new Map();
  let pinch = null;
  const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  doc.addEventListener('pointerdown', (e) => {
    const pm = e.pointerType === 'touch' && mapOf(e);
    if (!pm || (pinch && pinch.pm !== pm)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (touches.size === 2) { pinch = { pm, d: gap() }; pm.dataset.mapPinch = '1'; }
  });
  doc.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!pinch || touches.size !== 2 || !pinch.d) return;
    const d = gap(), n = Math.trunc(2 * Math.log2(d / pinch.d));
    if (!n) return;
    pinch.d *= Math.SQRT2 ** n;
    const [a, b] = [...touches.values()];
    zoomAt(pinch.pm, shown(pinch.pm) + n, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, last);
  });
  const lift = (e) => {
    if (!touches.delete(e.pointerId) || touches.size >= 2 || !pinch) return;
    delete pinch.pm.dataset.mapPinch;
    pinch = null;
  };
  doc.addEventListener('pointerup', lift);
  doc.addEventListener('pointercancel', lift);
  doc.addEventListener('keydown', (e) => {
    const pm = e.target.classList?.contains('page-map') ? e.target : null;
    const step = { '+': 1, '=': 1, '-': -1, 0: 0 }[e.key];
    if (step === undefined || !pm || e.altKey || e.ctrlKey || e.metaKey || editing()) return;
    e.preventDefault();
    if (step) { zoomAt(pm, shown(pm) + step, null, last); return; }
    delete pm.dataset.mapCx; // 0: the saved zoom about the saved centre
    delete pm.dataset.mapCy;
    zoomAt(pm, saved(pm), null, last);
  });
}

// Appended to MAP_PAN_SCRIPT (map-pan.js): the functions as text, so the published page needs no module. Full screen
// (map-fullscreen.js) rides along.
export const MAP_ZOOM_SCRIPT = (last) => `{ const placeMap = ${placeMap};\n${zoomAt}\n(${bindMapZoomGestures})(document, ${last});
${MAP_FULLSCREEN_SCRIPT(last)} }`;
