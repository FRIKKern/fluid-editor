// Zoom Lens on an Image block (ours, inferred: not read on the oracle). With it on (b.lens; Strength 2x, 3x or 4x;
// Lens size S, M or L) the published page, Preview and the export show a round lens over the picture that follows the
// pointer, the part under it enlarged from the picture's own file; as the lightbox zoom (lightbox-zoom.js), the point
// under the pointer stays under it. On touch a press held still shows it under the finger and a drag then moves it;
// lifting or leaving hides it. A linked or Lightbox picture keeps its press and has no lens. Less motion: no fade.
// Bound once on the document, it names nothing outside itself (it runs as a string, with LIGHTBOX_SCRIPT).
export const LENS_STRENGTHS = [2, 3, 4];
export const LENS_SIZES = { S: 120, M: 180, L: 240 };

// The enlarged picture's size and where its top left sits from the lens's middle, for the client point (x, y) over
// the picture drawn at rect.
export function lensAt(rect, x, y, strength) {
  const s = Number(strength) || 2;
  return { width: rect.width * s, height: rect.height * s, x: -(x - rect.left) * s, y: -(y - rect.top) * s };
}

// The picture's container attributes (render.js); none with a link or the Lightbox.
export function lensAttrs(b, linked) {
  if (!b.lens || b.lightbox || linked) return '';
  const s = LENS_STRENGTHS.includes(Number(b.lensStrength)) ? Number(b.lensStrength) : 2;
  return ` data-lens="${s}" data-lens-size="${LENS_SIZES[b.lensSize] ? b.lensSize : 'M'}"`;
}

// Strength and Lens size under the Zoom Lens switch (block-panel.js); a press is one undo step (editor.js).
export function lensRowsHtml(image) {
  const seg = (key, v, label, on) => `<button type="button" role="radio" class="bp-mode${on ? ' is-on' : ''}" aria-checked="${on}" data-lens-set="${key}:${v}">${label}</button>`;
  const group = (label, html) => `<div class="sp-row"><span class="sp-label">${label}</span><span class="sp-ctl"><span class="bp-modes" role="radiogroup" aria-label="${label}" style="margin:0;width:150px">${html}</span></span></div>`;
  return group('Strength', LENS_STRENGTHS.map((s) => seg('strength', s, `${s}x`, (image.lensStrength || 2) === s)).join(''))
    + group('Lens size', Object.keys(LENS_SIZES).map((k) => seg('size', k, k, (image.lensSize || 'M') === k)).join(''));
}

export function bindImageMagnify(d, live = () => true, at = lensAt) {
  const win = d.defaultView, SIZES = { S: 120, M: 180, L: 240 };
  let lens = null, hold = 0, held = null, start = null;
  const css = '.fe-lens{position:fixed;box-sizing:border-box;z-index:2147483000;border-radius:50%;pointer-events:none;background-repeat:no-repeat;background-color:#fff;border:2px solid #fff;box-shadow:0 4px 18px rgba(0,0,0,.35);opacity:0;transition:opacity .15s}.fe-lens.is-on{opacity:1}@media (prefers-reduced-motion:reduce){.fe-lens{transition:none}}[data-lens] img{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}';
  const lensEl = () => {
    if (!d.getElementById('fe-lens-css')) { const s = d.createElement('style'); s.id = 'fe-lens-css'; s.textContent = css; d.head.append(s); }
    if (!lens || !lens.isConnected) { lens = d.createElement('div'); lens.className = 'fe-lens'; lens.setAttribute('aria-hidden', 'true'); d.body.append(lens); }
    return lens;
  };
  const hide = () => lens?.classList.remove('is-on');
  // Where the picture draws inside its box: Fill covers it, Fit holds it, at the focal point.
  const drawn = (img) => {
    const r = img.getBoundingClientRect(), cs = win.getComputedStyle(img), nw = img.naturalWidth, nh = img.naturalHeight;
    const k = !nw || !nh ? 0 : cs.objectFit === 'cover' ? Math.max(r.width / nw, r.height / nh) : cs.objectFit === 'contain' ? Math.min(r.width / nw, r.height / nh) : 0;
    if (!k) return { left: r.left, top: r.top, width: r.width, height: r.height };
    const [fx, fy] = cs.objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
    const w = nw * k, h = nh * k;
    return { left: r.left + (r.width - w) * fx, top: r.top + (r.height - h) * (fy ?? 0.5), width: w, height: h };
  };
  const boxAt = (t) => (live() && t?.closest ? t.closest('.fluid-image-container[data-lens]') : null);
  const show = (box, x, y) => {
    const img = box.querySelector('img'), r = img && drawn(img);
    if (!r || !r.width || x < r.left || y < r.top || x > r.left + r.width || y > r.top + r.height) { hide(); return; }
    const el = lensEl(), D = SIZES[box.dataset.lensSize] || 180, p = at(r, x, y, box.dataset.lens);
    el.style.width = el.style.height = `${D}px`;
    el.style.left = `${x - D / 2}px`; el.style.top = `${y - D / 2}px`;
    el.style.backgroundImage = `url("${(img.currentSrc || img.src).replace(/"/g, '%22')}")`;
    el.style.backgroundSize = `${p.width}px ${p.height}px`;
    el.style.backgroundPosition = `${D / 2 - 2 + p.x}px ${D / 2 - 2 + p.y}px`; // inside the 2px ring
    el.classList.add('is-on');
  };
  const stop = () => { clearTimeout(hold); held = null; start = null; hide(); };
  d.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') {
      if (held) show(held, e.clientX, e.clientY);
      else if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) { clearTimeout(hold); start = null; } // a scroll
      return;
    }
    const box = boxAt(e.target);
    if (box) show(box, e.clientX, e.clientY); else hide();
  }, true);
  d.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    const box = boxAt(e.target);
    if (!box) return;
    start = [e.clientX, e.clientY];
    hold = setTimeout(() => { if (start) { held = box; show(box, start[0], start[1]); } }, 350);
  }, true);
  d.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') stop(); }, true);
  d.addEventListener('pointercancel', stop, true);
  d.addEventListener('mouseout', (e) => { if (!e.relatedTarget) hide(); }); // the pointer left the page
  d.addEventListener('touchmove', (e) => { if (held) e.preventDefault(); }, { passive: false, capture: true }); // the held lens moves, not the page
  d.addEventListener('contextmenu', (e) => { if (held || boxAt(e.target) && start) e.preventDefault(); }, true);
  win.addEventListener('scroll', () => { if (!held) hide(); }, { passive: true, capture: true });
  win.addEventListener('blur', stop);
}
export const IMAGE_MAGNIFY_SCRIPT = `(${bindImageMagnify})(document, undefined, ${lensAt});`;
