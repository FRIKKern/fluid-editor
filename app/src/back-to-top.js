// Back to Top (ours): Site Styles > Miscellaneous > Back to Top sets styles.backToTop = { on, position, look }; Off until
// set. With it on, the published page, Preview and the export show a round 'Back to top' button once the visitor has
// scrolled past one and a half window heights, fading in; a press glides to the top (at once when the visitor asks for
// less motion) and moves focus to the Skip to content link's target, so the next Tab starts at the top. It sits above a
// showing Cookie Banner or Mobile Information Bar, hides while a lightbox, pop-up or the phone menu is open, and is not
// printed.
import { progressRowsHtml } from './reading-progress.js';

const ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
const CSS = `.fe-top{position:fixed;right:24px;bottom:calc(24px + var(--fe-top-lift,0px));z-index:9100;display:flex;align-items:center;justify-content:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;cursor:pointer;opacity:0;visibility:hidden;transform:translateY(8px);transition:opacity .25s,transform .25s,visibility .25s}
.fe-top-left{right:auto;left:24px}.fe-top.is-shown{opacity:1;visibility:visible;transform:none}
.fe-top-button{background:#111;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.25)}.fe-top-plain{background:none;color:#111;filter:drop-shadow(0 0 2px #fff)}
@media (prefers-reduced-motion:reduce){.fe-top{transition:none;transform:none}}
body:has(.is-menu-open) .fe-top,html[style*="overflow: hidden"] .fe-top,body:has(.fe-promo:not([hidden])) .fe-top{display:none}
@media print{.fe-top-ui{display:none!important}}`;

const ROWS = { on: ['Off', 'On'], position: ['Bottom right', 'Bottom left'], look: ['Button style', 'Plain arrow'] };
const optsOf = (styles) => {
  const t = styles?.backToTop || {};
  return { on: t.on === true || t.on === 'On', left: t.position === 'left' || t.position === 'Bottom left', plain: t.look === 'plain' || t.look === 'Plain arrow' };
};

// Shown once the page has scrolled past one and a half window heights.
export function backToTopShown(scrollY, viewH) {
  return scrollY > viewH * 1.5;
}
// How long the glide to the top runs: none with less motion, else 300 to 800 ms by the distance.
export function scrollTopMs(distance, calm) {
  return calm ? 0 : Math.round(Math.min(800, Math.max(300, 300 + Math.abs(distance) / 10)));
}

// The button and its style; '' while it is off.
export function backToTopHtml(styles) {
  const o = optsOf(styles);
  if (!o.on) return '';
  return `<div class="fe-top-ui"><style>${CSS}</style><button type="button" class="fe-top fe-top-${o.left ? 'left' : 'right'} fe-top-${o.plain ? 'plain' : 'button'}" aria-label="Back to top">${ARROW}</button></div>`;
}

// The view's rows, with the panel's own list rows (site-styles.js).
export function backToTopRowsHtml(styles, parts) {
  const { select } = parts;
  const o = optsOf(styles);
  return `<p class="ss-lead">Offer a button that takes visitors back to the top once they have scrolled down.</p>
    ${select('backToTop.on', 'Back to Top', o.on ? 'On' : 'Off', ROWS.on)}${select('backToTop.position', 'Position', ROWS.position[o.left ? 1 : 0], ROWS.position)}${select('backToTop.look', 'Look', ROWS.look[o.plain ? 1 : 0], ROWS.look)}${progressRowsHtml(styles, parts)}`;
}

// The page's script: self-contained, it finds the button on each scroll, so a page drawn again keeps it working.
export const BACK_TO_TOP_SCRIPT = `(() => {
${backToTopShown}
${scrollTopMs}
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const lift = () => {
  let h = 0;
  for (const el of document.querySelectorAll('.fe-cookie-banner:not([hidden]), .fe-info-bar')) {
    const r = el.getBoundingClientRect();
    if (r.height && r.bottom >= innerHeight - 2) h = Math.max(h, innerHeight - r.top);
  }
  return h;
};
const update = () => {
  const b = document.querySelector('.fe-top');
  if (!b) return;
  const on = backToTopShown(scrollY, innerHeight);
  b.classList.toggle('is-shown', on);
  b.style.setProperty('--fe-top-lift', on ? lift() + 'px' : '0px');
};
let glide = 0;
const toTop = () => {
  const from = scrollY, ms = scrollTopMs(from, calm.matches), t0 = performance.now();
  cancelAnimationFrame(glide);
  if (!ms) { scrollTo({ top: 0, behavior: 'instant' }); return; }
  const step = (now) => {
    const p = Math.min(1, (now - t0) / ms);
    scrollTo({ top: Math.round(from * Math.pow(1 - p, 3)), behavior: 'instant' });
    if (p < 1) glide = requestAnimationFrame(step);
  };
  glide = requestAnimationFrame(step);
};
addEventListener('scroll', update, { passive: true });
addEventListener('resize', update);
document.addEventListener('click', (e) => {
  if (!e.target.closest || !e.target.closest('.fe-top')) return;
  toTop();
  const skip = document.querySelector('.skip-link'), id = skip && (skip.getAttribute('href') || '').slice(1);
  const to = id && document.getElementById(id);
  if (to) { if (!to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1'); to.focus({ preventScroll: true }); }
});
update();
})();`;
