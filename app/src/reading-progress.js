// Reading progress (ours): Site Styles > Miscellaneous > Back to Top also sets styles.readingProgress = { on, color, height }.
// On, the published page, Preview and the export draw a thin bar fixed at the top of the window, over the header, that fills
// from left to right as the page scrolls from top to bottom. CSS alone: a scroll-driven animation on the root scroller, so it
// needs no script; a browser without scroll timelines draws nothing (@supports). The bar is an empty pseudo-element on the
// root, so assistive tech has nothing to read and it takes no press; it is not printed. Off writes nothing.

export const PROGRESS_COLORS = { White: 'white', 'Light Accent': 'lightAccent', Accent: 'accent', 'Dark Accent': 'darkAccent', Black: 'black' };
const DEFAULTS = { color: 'Accent', height: 3 };
const optsOf = (styles) => {
  const p = styles?.readingProgress || {};
  const h = Number(p.height);
  return {
    on: p.on === true || p.on === 'On',
    color: Object.hasOwn(PROGRESS_COLORS, p.color) ? p.color : DEFAULTS.color,
    height: Number.isFinite(h) && p.height !== null && p.height !== '' ? Math.round(Math.min(6, Math.max(2, h))) : DEFAULTS.height,
  };
};

// The bar's rules; '' while it is off.
export function progressCss(styles) {
  const o = optsOf(styles);
  if (!o.on) return '';
  return `@supports (animation-timeline: scroll(root)) {
@keyframes fe-read-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
html::after { content: ''; position: fixed; top: 0; left: 0; right: 0; z-index: 9200; height: ${o.height}px; background: hsla(var(--${PROGRESS_COLORS[o.color]}-hsl), 1); transform-origin: 0 50%; transform: scaleX(0); pointer-events: none; animation: fe-read-fill linear both; animation-timeline: scroll(root); }
}
@media print { html::after { display: none !important; } }
`;
}

// The view's rows after Back to Top's own, with the panel's own list and slider rows (site-styles.js).
export function progressRowsHtml(styles, { select, slide }) {
  const o = optsOf(styles);
  // Under Back to Top's rows, not under a title: .ss-lead's -16 px top margin (made for under a title) laid it over Look's
  // line and the bottom of its button (scout 8, once Miscellaneous could open the view).
  return `<p class="ss-lead" style="margin-top:16px">Show a thin bar along the top of the page that fills as visitors read down.</p>
    ${select('readingProgress.on', 'Reading progress', o.on ? 'On' : 'Off', ['Off', 'On'])}${select('readingProgress.color', 'Colour', o.color, Object.keys(PROGRESS_COLORS))}${slide('readingProgress.height', 'Height', o.height, 2, 6, 1, 'px')}`;
}
