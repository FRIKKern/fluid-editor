// Site Styles > Miscellaneous > Animations (siteStyles.anim): with a style picked, each block on the published page,
// the export and Preview comes in once as it first scrolls into view. Ours, not read on the oracle: what each style
// draws and the timings. Fade starts at opacity 0, Scale at 0.9, Slide 40px lower, Clip hidden and then uncovered
// from the bottom up, Flex scaled and slid. A block with its own animation rows (data-site-anim-skip)
// and blocks already in view at load stay still, and so does the page for a visitor who asks for less motion. The rules
// hang on body[data-site-anim], which only the page, the export and Preview set: the editor canvas never plays it.
// Blocks of one section that come into view together can come in one after another (site-anim-stagger.js).
import { staggerDelays, staggerAttr, staggerStep } from './site-anim-stagger.js';
export const FROM = { fade: 'opacity: 0;', scale: 'transform: scale(0.9);', slide: 'transform: translateY(40px);', clip: 'clip-path: inset(100% 0 0 0);', flex: 'transform: translateY(40px) scale(0.9);' };
export const SPEED = { Slow: 1.2, Medium: 0.8, Fast: 0.5 };
export const EASE = 'cubic-bezier(0.2, 0.6, 0.2, 1)';

// The picked style as the body's data-site-anim value, or '' for None or no pick.
export const siteAnimStyle = (styles) => { const s = String(styles?.anim?.style || '').toLowerCase(); return FROM[s] ? s : ''; };
export const siteAnimAttr = (styles) => (siteAnimStyle(styles) ? ` data-site-anim="${siteAnimStyle(styles)}"${staggerAttr(styles)}` : '');

// The rules, after the other Site Styles rules. The block's content moves, not the .fe-block, so a block's own
// transforms (designCss on .fe-block) stay as they are.
export function siteAnimCss(styles) {
  const s = siteAnimStyle(styles);
  if (!s) return '';
  const t = `${SPEED[styles.anim.speed] || SPEED.Medium}s ${EASE}`;
  return `@media (prefers-reduced-motion: no-preference) { body[data-site-anim] .fe-block.site-anim-wait > :not(style) { ${FROM[s]} } }\n`
    + `body[data-site-anim] .fe-block.site-anim-in > :not(style) { transition: opacity ${t}, transform ${t}, clip-path ${t}; }\n`;
}

// Marks each block below the fold as waiting and lets it in when a tenth of it shows. Run as text on the page and in
// the export, so it uses nothing from outside. Running it again first lets go of the last run (win.__siteAnimOff).
export function bindSiteAnim(doc) {
  const win = doc.defaultView;
  win.__siteAnimOff?.();
  if (!doc.body.dataset.siteAnim || !win.IntersectionObserver || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const marked = [];
  const step = Number(doc.body.dataset.siteAnimStagger) || 0;
  const seen = new win.IntersectionObserver((entries) => {
    const ins = entries.filter((e) => e.isIntersecting), delay = new Map();
    // Stagger: the blocks of one section in this batch wait in reading order.
    for (const sec of new Set(ins.map((e) => e.target.closest('section')))) {
      const els = ins.map((e) => e.target).filter((el) => el.closest('section') === sec);
      staggerDelays(els.map((el) => el.getBoundingClientRect()), step).forEach((d, i) => delay.set(els[i], d));
    }
    for (const e of ins) {
      const el = e.target, kid = el.querySelector(':scope > :not(style)'), d = delay.get(el) || 0;
      seen.unobserve(el);
      if (kid) {
        win.getComputedStyle(kid).opacity; // the waiting state is styled before the move starts
        if (d) kid.style.transitionDelay = `${d}s`;
        // Once in, the transition goes, so nothing else on the block moves slowly after.
        kid.addEventListener('transitionend', function done(t) { if (t.target !== kid) return; kid.removeEventListener('transitionend', done); el.classList.remove('site-anim-in'); if (d) kid.style.transitionDelay = ''; });
      }
      el.classList.replace('site-anim-wait', 'site-anim-in');
    }
  }, { threshold: 0.1 });
  for (const el of doc.querySelectorAll('.fe-block')) {
    if (el.hasAttribute('data-site-anim-skip') || el.querySelector(':scope > [data-has-block-animations]')) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < win.innerHeight) continue; // in view at load: it stays still
    el.classList.add('site-anim-wait');
    marked.push(el);
    seen.observe(el);
  }
  win.__siteAnimOff = () => { seen.disconnect(); for (const el of marked) el.classList.remove('site-anim-wait', 'site-anim-in'); win.__siteAnimOff = null; };
}
// The page script carries staggerDelays as text beside it, in a block of its own.
export const SITE_ANIM_SCRIPT = `{ const staggerDelays = ${staggerDelays};\n(${bindSiteAnim})(document); }`;

// The page and Preview: set or clear the body's data-site-anim for these styles and play it (on), or let it go.
export function playSiteAnim(doc, styles, on = true) {
  doc.defaultView.__siteAnimOff?.();
  const s = on && siteAnimStyle(styles);
  if (s) doc.body.dataset.siteAnim = s; else delete doc.body.dataset.siteAnim;
  if (s && staggerStep(styles)) doc.body.dataset.siteAnimStagger = staggerStep(styles); else delete doc.body.dataset.siteAnimStagger;
  if (s) bindSiteAnim(doc);
}
