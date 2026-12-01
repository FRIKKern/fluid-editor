// A section's background picture: its focal point and a colour overlay (ours; the oracle's section
// picture focal point was not probed). The published picture is cropped around s.bgFocal, under 768 pixels
// around s.bgFocalMobile when the Mobile view set one (site.css reads --bg-pos-m), and s.bgOverlay { color, opacity 0..1 } lays a tint over it. Without them the section draws as before.
import { fixedStyle, wireBgFixed } from './section-bg-fixed.js';

const pct = (v) => +(v * 100).toFixed(1);
const attr = (v) => String(v).replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

const pos = (xy) => `${pct(xy[0])}% ${pct(xy[1])}%`;
// The img's style (empty without a focal point) and the overlay drawn after it (empty without one).
// A Fixed picture (section-bg-fixed.js) takes its fixed style, focal point in it, and data-fixed.
export function bgFocalStyle(s) {
  const fixed = fixedStyle(s);
  const rules = [fixed || (Array.isArray(s.bgFocal) && `object-position: ${pos(s.bgFocal)};`), Array.isArray(s.bgFocalMobile) && `--bg-pos-m: ${pos(s.bgFocalMobile)};`].filter(Boolean);
  return (rules.length ? ` style="${rules.join(' ')}"` : '') + (fixed ? ' data-fixed' : '');
}
export const bgOverlayHtml = (s) => (s.bgOverlay?.color ? `<div class="section-background-overlay" style="background: ${attr(s.bgOverlay.color)}; opacity: ${clamp01(Number(s.bgOverlay.opacity) || 0)};"></div>` : '');

// The point the pad shows and moves: on the phone its own, else the desktop one.
const focalOf = (s, phone) => (phone && s.bgFocalMobile) || s.bgFocal || [0.5, 0.5];
// Edit Section > Background: the thumbnail as a focal point pad, then Overlay (swatch) and Opacity. In the Mobile
// view a phone point dots the label, as the block panel marks a phone override, and Reset to Desktop drops it.
export function bgLookPadHtml(s, phone = false) {
  const [fx, fy] = focalOf(s, phone), own = phone && !!s.bgFocalMobile;
  const head = phone ? `<div class="sp-row sp-bg-focal-head"><span class="sp-label${own ? ' is-phone-set' : ''}">Focal Point</span>${own ? '<button type="button" class="sp-link" data-bg-focal-reset>Reset to Desktop</button>' : ''}</div>` : '';
  return `${head}<div class="bp-pic-stage"><div class="bp-pic-frame sp-bg-frame" data-bg-focal><img class="bp-pic-img" alt="" src="${attr(s.bgImage)}">`
    + `<div class="bp-focal" role="button" tabindex="0" aria-label="Focal point" style="left:${fx * 100}%;bottom:${(1 - fy) * 100}%"></div></div></div>`;
}
export function bgLookRowsHtml(s) {
  const o = Math.round((s.bgOverlay?.opacity ?? 0) * 100);
  return `<button type="button" class="sp-row sp-color-row" data-sp-color="overlay" aria-label="Overlay"><span class="sp-label">Overlay</span><i class="sp-dot" style="background:${attr(s.bgOverlay?.color || 'transparent')}"></i></button>`
    + `<div class="sp-row sp-slide"><span class="sp-label">Opacity</span><input type="range" data-act="bgOverlayOpacity" data-unit="" aria-label="Overlay opacity slider" min="0" max="100" step="1" value="${o}" style="--p:${o}%"><input type="text" data-act="bgOverlayOpacity" aria-label="Overlay opacity" value="${o}"></div>`;
}

// The swatch's colour, and what the popover writes: a colour keeps the opacity (half, the first time); reset drops the overlay.
export const overlayColorOf = (s) => s.bgOverlay?.color || '#000000';
export function writeOverlayColor(s, css) {
  if (css) s.bgOverlay = { color: css, opacity: s.bgOverlay?.opacity ?? 0.5 }; else delete s.bgOverlay;
}
// The Opacity slider, 0 to 100: with no colour yet the tint is black.
export function writeOverlayOpacity(s, v) {
  s.bgOverlay = { color: s.bgOverlay?.color || '#000000', opacity: Math.min(100, Math.max(0, v)) / 100 };
}

const showAt = (frame, img, xy, phone) => {
  const ring = frame.querySelector('.bp-focal');
  ring.style.left = `${xy[0] * 100}%`; ring.style.bottom = `${(1 - xy[1]) * 100}%`;
  if (img && phone) img.style.setProperty('--bg-pos-m', pos(xy)); else if (img) img.style.objectPosition = pos(xy);
};
// A press or a drag on the pad puts the point; arrow keys move it 1% (Shift 10%). One undo step each, a drag one.
// In the Mobile view it is the phone point. ctx: section() the edited section, phone() true in the Mobile view,
// canvasImg() its picture on the canvas, save(before, what) writes and commits, snap() the model.
export function wireBgFocal(host, ctx) {
  wireBgFixed(host, ctx); // Background > Image > Fixed (section-bg-fixed.js)
  const phone = () => !!ctx.phone?.();
  const write = (before, xy) => {
    const s = ctx.section();
    if (phone()) s.bgFocalMobile = xy;
    else if (xy[0] === 0.5 && xy[1] === 0.5) delete s.bgFocal; else s.bgFocal = xy;
    ctx.save(before, phone() ? 'phone focal point set' : 'focal point set');
  };
  // Reset to Desktop: the phone follows the desktop point again, one undo step.
  host.addEventListener('click', (e) => {
    if (!e.target.closest('[data-bg-focal-reset]') || !ctx.section()) return;
    e.preventDefault();
    const before = ctx.snap();
    delete ctx.section().bgFocalMobile;
    ctx.save(before, 'phone focal point reset');
  });
  host.addEventListener('pointerdown', (e) => {
    const fr = e.target.closest('[data-bg-focal]');
    if (!fr || e.button || !ctx.section()) return;
    e.preventDefault();
    const q = fr.getBoundingClientRect(), before = ctx.snap(), img = ctx.canvasImg();
    const at = (ev) => [clamp01((ev.clientX - q.left) / q.width), clamp01((ev.clientY - q.top) / q.height)].map((v) => Math.round(v * 1000) / 1000);
    const ph = phone();
    let xy = at(e);
    showAt(fr, img, xy, ph);
    const move = (ev) => { xy = at(ev); showAt(fr, img, xy, ph); };
    const up = (ev) => {
      fr.removeEventListener('pointermove', move); fr.removeEventListener('pointerup', up); fr.removeEventListener('pointercancel', up);
      removeEventListener('keydown', esc, true);
      if (fr.hasPointerCapture(e.pointerId)) fr.releasePointerCapture(e.pointerId);
      // A cancelled drag, or Escape mid-drag, puts the point back, with no undo step.
      if (ev.type !== 'pointerup') {
        showAt(fr, null, focalOf(ctx.section(), ph));
        const s = ctx.section();
        if (img && ph && s.bgFocalMobile) img.style.setProperty('--bg-pos-m', pos(s.bgFocalMobile));
        else if (img && ph) img.style.removeProperty('--bg-pos-m');
        else if (img) img.style.objectPosition = s.bgFocal ? pos(s.bgFocal) : '';
      } else write(before, xy);
      host.querySelector('[data-bg-focal] .bp-focal')?.focus();
    };
    const esc = (ev) => { if (ev.key !== 'Escape') return; ev.preventDefault(); ev.stopPropagation(); up(ev); };
    addEventListener('keydown', esc, true);
    fr.setPointerCapture(e.pointerId);
    fr.addEventListener('pointermove', move);
    fr.addEventListener('pointerup', up);
    fr.addEventListener('pointercancel', up);
  });
  host.addEventListener('keydown', (e) => {
    const ring = e.target.closest('[data-bg-focal] .bp-focal'), d = e.shiftKey ? 0.1 : 0.01;
    const step = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
    if (!ring || !step || !ctx.section()) return;
    e.preventDefault(); e.stopPropagation();
    const before = ctx.snap(), cur = focalOf(ctx.section(), phone());
    const xy = [0, 1].map((i) => Math.round(clamp01(cur[i] + step[i]) * 1000) / 1000);
    showAt(ring.parentElement, ctx.canvasImg(), xy, phone());
    write(before, xy);
    host.querySelector('[data-bg-focal] .bp-focal')?.focus();
  });
}
