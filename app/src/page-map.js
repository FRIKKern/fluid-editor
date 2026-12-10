// The page map (ours, not read on the oracle): a narrow strip at the canvas's right edge draws the page's sections top
// to bottom as bands sized by their height, with a box over the part of the page in view. Pointing at a band names its
// section (section-outline.js); a press scrolls the canvas to that section's top, and dragging
// the box scrolls with it. The selected block's section has a coloured band, a hidden one (section-hide.js) is faded.
// It is aria-hidden and takes no keys (the Sections list is the keyboard way); Preview and narrow canvases hide it.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Pure: each band's top and height, and the view box, as parts (0..1) of the sections' summed height. viewTop is measured
// from the first section's top; the box is kept inside the strip.
export function bands(heights, viewTop, viewHeight) {
  const total = heights.reduce((a, h) => a + Math.max(0, h), 0);
  if (!total) return { bands: heights.map(() => ({ top: 0, height: 0 })), view: { top: 0, height: 0 }, total: 0 };
  let at = 0;
  const out = heights.map((h) => { const b = { top: at / total, height: Math.max(0, h) / total }; at += Math.max(0, h); return b; });
  const height = Math.min(1, Math.max(0, viewHeight) / total);
  const top = Math.min(1 - height, Math.max(0, viewTop / total));
  return { bands: out, view: { top, height }, total };
}

const INSET = 18; // clear of the canvas's scrollbar
const GAP = 8; // from the frame's right edge when the strip sits beside it
const WIDTH = 10;
const TITLE_WIDTH = 260; // keep the native hover title compact, using typical browser tooltip text size
export function bindPageMap(stage, frame, { sections, selectedSid, name, sectionEl }) {
  const strip = document.createElement('div');
  strip.className = 'page-map'; strip.id = 'page-map'; strip.setAttribute('aria-hidden', 'true'); strip.hidden = true;
  strip.innerHTML = '<div class="pm-bands"></div><div class="pm-view"></div>';
  stage.append(strip);
  const list = strip.querySelector('.pm-bands'), box = strip.querySelector('.pm-view');
  const ink = document.createElement('canvas').getContext('2d');
  ink.font = '13px system-ui';
  const shortTitle = (whole) => {
    // Measured on every scroll frame: only the first 200 characters, more than the width ever holds, are read.
    const text = whole.length > 200 ? whole.slice(0, 200).replace(/[\uD800-\uDBFF]$/, '') : whole;
    if (text === whole && ink.measureText(text).width <= TITLE_WIDTH) return text;
    let end = 0;
    for (const word of text.matchAll(/\S+/g)) {
      const next = word.index + word[0].length;
      if (ink.measureText(text.slice(0, next) + '…').width > TITLE_WIDTH) break;
      end = next;
    }
    // Keep part of a long unbroken word if even that first word will not fit.
    if (!end) for (const char of text) {
      if (ink.measureText(text.slice(0, end) + char + '…').width > TITLE_WIDTH) break;
      end += char.length;
    }
    return text.slice(0, end) + '…';
  };
  let total = 0, drag = null;
  const win = () => frame.contentWindow;
  // Each drawn section's top in the canvas page, and its height.
  const measure = (secs) => secs.map((s) => { const el = sectionEl(s.id), r = el?.getBoundingClientRect(); return r ? { top: r.top + win().scrollY, height: r.height } : { top: 0, height: 0 }; });
  function draw() {
    const fr = frame.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    const beside = sr.right - fr.right >= WIDTH + 2 * GAP;
    if (!beside && fr.width <= 767) { strip.hidden = true; return; }
    const w = win(), all = sections(), m = w && w.document?.body ? measure(all) : [];
    if (!m.length) { strip.hidden = true; return; }
    strip.hidden = false;
    // Beside the frame when the canvas has room there (the phone view), so the strip never lies over a block at the
    // frame's right edge and its handles; else inside the frame's edge, clear of its scrollbar.
    strip.style.left = `${fr.right - sr.left + (beside ? GAP : -INSET - WIDTH)}px`;
    strip.style.top = `${fr.top - sr.top + 24}px`;
    strip.style.height = `${Math.max(0, fr.height - 48)}px`;
    const b = bands(m.map((x) => x.height), w.scrollY - m[0].top, w.innerHeight);
    total = b.total;
    const sel = selectedSid();
    list.innerHTML = all.map((s, i) => `<div class="pm-band${s.id === sel ? ' is-selected' : ''}${s.hidden ? ' is-hidden' : ''}" data-sid="${esc(s.id)}" title="${esc(shortTitle(name(s)))}" style="top:${b.bands[i].top * 100}%;height:${b.bands[i].height * 100}%"></div>`).join('');
    box.style.top = `${b.view.top * 100}%`;
    box.style.height = `${b.view.height * 100}%`;
  }
  // A press on a band: that section's top at the canvas's top.
  const goTo = (band) => { const el = band && sectionEl(band.dataset.sid); if (el) win().scrollTo({ top: el.getBoundingClientRect().top + win().scrollY, behavior: 'instant' }); };
  list.addEventListener('click', (e) => goTo(e.target.closest('.pm-band')));
  // Dragging the box: the canvas scrolls by the same part of the page as the box moves along the strip.
  box.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || !total) return;
    e.preventDefault(); box.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, y: e.clientY, from: win().scrollY };
  });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const h = strip.getBoundingClientRect().height;
    if (h) win().scrollTo({ top: drag.from + ((e.clientY - drag.y) / h) * total, behavior: 'instant' });
  });
  // A press on the box that does not drag is a press on the band under it.
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const still = e.type === 'pointerup' && Math.abs(e.clientY - drag.y) < 3;
    drag = null;
    if (still) goTo([...list.children].find((b) => { const r = b.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; }));
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  window.addEventListener('resize', draw);
  return { draw };
}
