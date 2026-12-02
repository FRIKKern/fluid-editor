// A published Map goes full screen (ours, as web maps do): a Full screen button in its top right corner, or F with the map
// focused, fills the screen with the map, keeping its zoom, pan, pin and card; the button turns into Exit full screen.
// Escape, the button or the browser's own exit leave it and give the focus back to the map. Where the browser cannot make
// one element full screen (an iPhone), the map covers the window as a fixed layer and the page holds still. The view is
// placed again at the new size (map-pan.js placeMap); the pan is kept as the map point at the centre, so the centre stays put.
// On the editor canvas there is no button.

// 'native' when the browser can make an element full screen, else 'overlay'.
export const fsMode = (doc) => (doc.fullscreenEnabled || doc.webkitFullscreenEnabled ? 'native' : 'overlay');
export const fsLabel = (on) => (on ? 'Exit full screen' : 'Full screen');

// place(pm) draws the map at its box's size. Names fsMode and fsLabel, which MAP_FULLSCREEN_SCRIPT puts beside it.
export function bindMapFullscreen(doc, place) {
  const win = doc.defaultView, editing = () => win.frameElement && !doc.body.classList.contains('is-preview');
  const ICON = '<svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 6V1h5M12 1h5v5M17 12v5h-5M6 17H1v-5"/></svg>';
  const ensure = (pm) => {
    const btn = pm.querySelector(':scope > .fe-map-fs');
    if (editing()) { btn?.remove(); return; }
    if (btn) return;
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = 'fe-map-fs';
    b.innerHTML = ICON;
    mark(pm, b, false);
    pm.append(b);
  };
  const mark = (pm, b, on) => {
    pm.classList.toggle('is-fs', on);
    if (!b) return;
    b.setAttribute('aria-label', fsLabel(on));
    b.title = fsLabel(on);
  };
  const shown = () => doc.fullscreenElement || doc.webkitFullscreenElement || null;
  let overlay = null, keptOverflow = '';
  const redraw = (pm) => { place(pm); win.requestAnimationFrame?.(() => place(pm)); };
  const leave = (pm) => { mark(pm, pm.querySelector(':scope > .fe-map-fs'), false); redraw(pm); pm.focus?.({ preventScroll: true }); };
  const enter = (pm) => {
    if (fsMode(doc) === 'native') {
      const ask = pm.requestFullscreen || pm.webkitRequestFullscreen;
      try {
        const p = ask.call(pm);
        if (p?.catch) p.catch(() => cover(pm)); // refused: the window instead
        return;
      } catch { /* the window instead */ }
    }
    cover(pm);
  };
  const cover = (pm) => {
    if (overlay) return;
    overlay = pm;
    keptOverflow = doc.documentElement.style.overflow;
    doc.documentElement.style.overflow = 'hidden'; // the page holds still under the map
    pm.classList.add('is-fs-overlay');
    mark(pm, pm.querySelector(':scope > .fe-map-fs'), true);
    redraw(pm);
  };
  const exit = (pm) => {
    if (overlay === pm) {
      overlay = null;
      pm.classList.remove('is-fs-overlay');
      doc.documentElement.style.overflow = keptOverflow;
      leave(pm);
      return;
    }
    if (shown() === pm) (doc.exitFullscreen || doc.webkitExitFullscreen)?.call(doc); // fullscreenchange does the rest
  };
  const toggle = (pm) => (pm.classList.contains('is-fs') ? exit(pm) : enter(pm));
  const changed = () => {
    const now = shown();
    for (const pm of doc.querySelectorAll('.page-map.is-fs:not(.is-fs-overlay)')) if (pm !== now) leave(pm);
    if (now?.classList?.contains('page-map')) { mark(now, now.querySelector(':scope > .fe-map-fs'), true); redraw(now); }
  };
  doc.addEventListener('fullscreenchange', changed);
  doc.addEventListener('webkitfullscreenchange', changed);
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('.fe-map-fs');
    if (!b || editing()) return;
    toggle(b.closest('.page-map'));
  });
  doc.addEventListener('keydown', (e) => {
    if (editing() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape' && overlay && !overlay.querySelector('.fe-map-card:not([hidden])')) { e.preventDefault(); exit(overlay); return; } // an open card closes first (map-place.js)
    const pm = e.target.classList?.contains('page-map') ? e.target : null;
    if (pm && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); toggle(pm); }
  });
  // The button comes with a published map, and again after a map is drawn anew (Preview redraws the canvas).
  const near = (e) => { const pm = e.target.closest?.('.page-map'); if (pm) ensure(pm); };
  doc.addEventListener('pointerover', near);
  doc.addEventListener('focusin', near);
  for (const pm of doc.querySelectorAll('.page-map')) ensure(pm);
}

// Appended inside MAP_ZOOM_SCRIPT (map-zoom.js), where placeMap is in scope: the functions as text, so the page needs no module.
export const MAP_FULLSCREEN_SCRIPT = (last) => `{ const fsMode = ${fsMode}, fsLabel = ${fsLabel};\n(${bindMapFullscreen})(document, (pm) => placeMap(pm, ${last})); }`;
