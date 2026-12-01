// A section's background picture can stay fixed while the page scrolls over it (ours, as site builders' Fixed
// background; not read on the oracle). Background > Image > Fixed keeps s.bgFixed = true. On a desktop screen the
// picture holds still in the window, cropped around its focal point, under the overlay and the blocks; site.css clips
// the section's background box so it never shows under other sections. Phones and tablets (no hover, or under 768
// pixels), visitors who ask for less motion and Print draw it as a plain background. Slow Zoom on the same picture
// turns it off (both move the picture); the switch says so.
const pct = (v) => +(Math.min(1, Math.max(0, +v || 0)) * 100).toFixed(1);

// On for an Image background with a picture and no Slow Zoom.
export const fixedOn = (s) => !!(s.bgFixed && s.bgImage && (s.bgKind || 'Image') === 'Image' && !s.bgZoom);

// The section's rules (render.js sectionCss): only on a screen with hover, 768 pixels or wider, without reduced motion.
export function fixedStyle(s) {
  if (!fixedOn(s)) return '';
  const sid = String(s.id).replace(/["\\]/g, ''), xy = Array.isArray(s.bgFocal) ? s.bgFocal : [0.5, 0.5];
  return `\n  @media screen and (hover: hover) and (min-width: 768px) and (prefers-reduced-motion: no-preference) { [data-section-id="${sid}"] > .section-background > .section-background-image[data-fixed] { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; object-position: ${pct(xy[0])}% ${pct(xy[1])}%; } }\n`;
}

// Edit Section > Background > Image: the Fixed switch under Overlay; off and greyed while Slow Zoom is on.
export function fixedRowHtml(s) {
  const zoom = !!s.bgZoom, on = !zoom && !!s.bgFixed;
  return `<div class="sp-row"><span class="sp-label">Fixed</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-bg-fixed aria-label="Fixed"${on ? ' checked' : ''}${zoom ? ' disabled' : ''}><span aria-hidden="true"></span></label></span></div>`
    + (zoom ? '<p class="sp-help" data-bg-fixed-note>Off while Slow Zoom is on, as both move the picture.</p>' : '');
}

// The panel's side, one undo step a press. ctx as wireBgFocal's: section(), snap(), save(before, what).
export function wireBgFixed(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bg-fixed]');
    const s = input && ctx.section();
    if (!s) return;
    const before = ctx.snap();
    if (input.checked) s.bgFixed = true; else delete s.bgFixed;
    ctx.save(before, input.checked ? 'fixed on' : 'fixed off');
  });
}
