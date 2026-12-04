// A section's background picture can stay fixed while the page scrolls over it (ours, as site builders' Fixed
// background; not read on the oracle). Background > Image > Fixed keeps s.bgFixed = true. The published picture holds
// still in the window, keeping its focal point and overlay, cut to the section's box (FIXED_CSS, one rule in site.css).
// Phones and tablets (no hover, or under 768 px), reduced motion and Print draw it scrolling as before. Slow Zoom on the
// same picture turns it off (both move the picture), and the row says so.
const pct = (v) => +(Math.min(1, Math.max(0, +v || 0)) * 100).toFixed(1);
const imageOn = (s) => !!(s.bgImage && (s.bgKind || 'Image') === 'Image');
export const fixedOn = (s) => !!(s.bgFixed && imageOn(s) && !s.bgZoom);

// The section's rules (render.js sectionCss): on a wide screen with a pointer that hovers, the marked picture fills the window.
export function fixedStyle(s) {
  if (!fixedOn(s)) return '';
  const sid = String(s.id).replace(/["\\]/g, ''), xy = Array.isArray(s.bgFocal) ? s.bgFocal : [0.5, 0.5];
  return `\n  @media screen and (hover: hover) and (min-width: 768px) and (prefers-reduced-motion: no-preference) { [data-section-id="${sid}"] > .section-background > .section-background-image[data-fixed] { position: fixed; inset: 0; width: 100vw; height: 100vh; object-position: ${pct(xy[0])}% ${pct(xy[1])}%; } }\n`;
}
// site.css: the box clips a fixed picture, so it never shows under other sections.
export const FIXED_CSS = '.section-background:has(> [data-fixed]) { clip-path: inset(0); }';

// Edit Section > Background > Image: the Fixed switch under Overlay; with Slow Zoom on it is off and says why.
export function fixedRowHtml(s) {
  const zoom = !!s.bgZoom, on = !zoom && !!s.bgFixed;
  return `<div class="sp-row"><span class="sp-label">Fixed</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-bg-fixed aria-label="Fixed"${on ? ' checked' : ''}${zoom ? ' disabled' : ''}><span aria-hidden="true"></span></label></span></div>`
    + (zoom ? '<p class="sp-help sp-fixed-help">Slow Zoom moves the picture, so Fixed is off.</p>' : '');
}

// The switch's press, one undo step. ctx as wireBgFocal's: section(), snap(), save(before, what).
export function wireBgFixed(host, ctx) {
  host.addEventListener('change', (e) => {
    const input = e.target.closest?.('input[data-bg-fixed]'), s = ctx.section();
    if (!input || !s || s.bgZoom) return;
    const before = ctx.snap();
    if (input.checked) s.bgFixed = true; else delete s.bgFixed;
    ctx.save(before, input.checked ? 'fixed on' : 'fixed off');
  });
}
