// A section's background picture can stay fixed while the page scrolls over it (ours, as site builders' Fixed
// background; not read on the oracle). Background > Image > Fixed keeps s.bgFixed = true; without it the picture scrolls
// with its section. The picture is fixed to the window and its section's background box clips it (FIXED_CSS, in
// site.css), so it never shows under another section; the focal point and the overlay hold. On phones and tablets (no
// hover, or under 768 px), for visitors who ask for less motion and in print it scrolls as before. Slow Zoom moves the
// picture too, so with it on Fixed is off.
const pct = (v) => +(Math.min(1, Math.max(0, +v || 0)) * 100).toFixed(1);

// On for an Image background with a picture and no Slow Zoom.
export const fixedOn = (s) => !!(s.bgFixed && s.bgImage && (s.bgKind || 'Image') === 'Image' && !s.bgZoom);
// The picture's style while fixed (its focal point with it), '' when not.
export function fixedStyle(s) {
  if (!fixedOn(s)) return '';
  const xy = Array.isArray(s.bgFocal) ? s.bgFocal : [0.5, 0.5];
  return `position: fixed; inset: 0; object-position: ${pct(xy[0])}% ${pct(xy[1])}%;`;
}
// The rules site.css carries: the box clips its fixed picture; where fixed stutters or moves too much it scrolls.
export const FIXED_CSS = '.section-background:has(> [data-fixed]) { clip-path: inset(0); }\n'
  + '@media print, (hover: none), (max-width: 767px), (prefers-reduced-motion: reduce) { .section-background-image[data-fixed] { position: static !important; } }';

// Edit Section > Background > Image: the Fixed switch under Overlay; Slow Zoom turns it off and says so.
export function fixedRowHtml(s) {
  const zoom = !!s.bgZoom, on = !zoom && !!s.bgFixed;
  return `<div class="sp-row"><span class="sp-label">Fixed</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-bg-fixed aria-label="Fixed"${on ? ' checked' : ''}${zoom ? ' disabled' : ''}><span aria-hidden="true"></span></label></span></div>`
    + (zoom ? '<p class="sp-help sp-fixed-note">Slow Zoom moves the picture, so Fixed is off.</p>' : '');
}

// The switch's press: one undo step through ctx.save (ctx as wireBgFocal's: section(), snap(), save(before, what)).
export function wireBgFixed(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bg-fixed]'), s = input && ctx.section();
    if (!s) return;
    const before = ctx.snap();
    if (input.checked) s.bgFixed = true; else delete s.bgFixed;
    ctx.save(before, input.checked ? 'fixed on' : 'fixed off');
  });
}
