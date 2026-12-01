// A section's background picture can stay fixed while the page scrolls over it (ours, as site builders' Fixed
// background; not read on the oracle). Background > Image > Fixed keeps s.bgFixed = true. The picture then holds still
// in the window, focal point and overlay kept, and site.css clips it to the section's box so it never shows under other
// sections. On phones and tablets (no hover, or under 768 px), for visitors who ask for less motion, and in print it
// scrolls as before (site.css). Slow Zoom on the same picture turns it off, as both move the picture.
const pct = (v) => +(Math.min(1, Math.max(0, +v || 0)) * 100).toFixed(1);

// On for an Image background with a picture and no Slow Zoom.
export const fixedOn = (s) => !!(s.bgFixed && s.bgImage && (s.bgKind || 'Image') === 'Image' && !s.bgZoom);

// The picture's style while fixed (empty when off): it fills the window, cropped around its focal point.
export function fixedStyle(s) {
  if (!fixedOn(s)) return '';
  return `position: fixed; inset: 0;${Array.isArray(s.bgFocal) ? ` object-position: ${pct(s.bgFocal[0])}% ${pct(s.bgFocal[1])}%;` : ''}`;
}

// Edit Section > Background > Image: the Fixed switch under Overlay. While Slow Zoom is on it is off, and says why.
export function fixedRowHtml(s) {
  const zoom = !!s.bgZoom, on = !!s.bgFixed && !zoom;
  return `<div class="sp-row"><span class="sp-label">Fixed</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-bg-fixed aria-label="Fixed"${on ? ' checked' : ''}${zoom ? ' disabled' : ''}><span aria-hidden="true"></span></label></span></div>`
    + (zoom ? '<p class="sp-help sp-fixed-help">Off while Slow Zoom is on, as both move the picture.</p>' : '');
}

// The switch's press, one undo step. ctx as wireBgFocal's: section(), snap(), save(before, what) redraws and commits.
export function wireBgFixed(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bg-fixed]'), s = ctx.section();
    if (!input || !s || s.bgZoom) return;
    const before = ctx.snap();
    if (input.checked) s.bgFixed = true; else delete s.bgFixed;
    ctx.save(before, `fixed ${input.checked ? 'on' : 'off'}`);
  });
}
