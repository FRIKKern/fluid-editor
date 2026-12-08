// Animation sample (ours, not read on the oracle): Site Styles' Animations view shows a small card under its Style
// radios, a heading line and two text lines in the site's fonts and colors. Pointing at or focusing a style plays its
// entrance on the card at the speed now picked, from site-anim.js's own start poses and times; picking a style or a
// speed plays it once, and Play plays the current one again. None leaves the card still, and so does a visitor's ask
// for less motion. Like the form Effects tiles, it is a picture only: nothing plays on the canvas, nothing is written.
import { FROM, SPEED, EASE } from './site-anim.js';
import { resolveSiteStyles, VARS, BASE_VARS, fontFamilyCss } from './site-style-packs.js';
import { fontInRow } from './font-list.js';
import { staggerRowHtml } from './site-anim-stagger.js';

const RADIO = 'input[data-ss-set="anim.style"]';
const q = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// The card, for the view's html.
export function animSampleHtml(styles) {
  const v = Object.fromEntries(VARS.map((k, i) => [k, `hsl(${(resolveSiteStyles(styles).vars || BASE_VARS)[i]})`]));
  const h = q(fontFamilyCss(fontInRow(styles, 'h'), styles)), p = q(fontFamilyCss(fontInRow(styles, 'p'), styles));
  const none = !String(styles?.anim?.style || '') || styles.anim.style === 'None';
  return `${staggerRowHtml(styles)}<div class="ss-group ss-group-sample">Sample</div><div class="ss-anim-frame" style="background:${v.lightAccent}"><div class="ss-anim-card" style="color:${v.black}">`
    + `<div class="ss-anim-h" style="font-family:${h}">Heading</div><div class="ss-anim-p" style="font-family:${p}">Blocks come in like this</div><div class="ss-anim-p" style="font-family:${p}">as visitors scroll to them.</div></div></div>`
    + `<button type="button" class="ss-anim-play"${none ? ' disabled' : ''}>Play</button>`;
}

// One FROM rule ('transform: translateY(40px);') as the start and end keyframes.
const END = { opacity: '1', transform: 'none', clipPath: 'inset(0% 0% 0% 0%)' };
function frames(css) {
  const from = {}, to = {};
  for (const [, k, val] of String(css).matchAll(/([a-z-]+)\s*:\s*([^;]+);/g)) {
    const key = k.replace(/-([a-z])/g, (m, c) => c.toUpperCase());
    from[key] = val.trim(); to[key] = END[key];
  }
  return [from, to];
}

// Plays the style (a radio's name, e.g. 'Slide') on the panel's card at the speed's time, or stops it for None.
export function playAnimSample(panel, style, speed) {
  const card = panel.querySelector('.ss-anim-card');
  if (!card) return null;
  for (const a of card.getAnimations?.() || []) a.cancel();
  const css = FROM[String(style || '').toLowerCase()];
  if (!css || !card.animate || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return null;
  return card.animate(frames(css), { duration: (SPEED[speed] || SPEED.Medium) * 1000, easing: EASE });
}

const speedNow = (panel) => panel.querySelector('.ss-speed.is-on')?.dataset.v || 'Medium';
const styleNow = (panel) => panel.querySelector(`${RADIO}:checked`)?.dataset.v || 'None';

// panel: the Site Styles panel. It redraws its rows after a pick, so a pick plays on the card drawn after it.
export function bindAnimPreview(panel) {
  const afterRedraw = () => setTimeout(() => playAnimSample(panel, styleNow(panel), speedNow(panel)));
  panel.addEventListener('pointerover', (e) => {
    const row = e.target.closest?.('.ss-radio'), input = row?.querySelector(RADIO);
    if (input && !row.contains(e.relatedTarget)) playAnimSample(panel, input.dataset.v, speedNow(panel));
  });
  panel.addEventListener('focusin', (e) => { if (e.target.matches?.(RADIO)) playAnimSample(panel, e.target.dataset.v, speedNow(panel)); });
  panel.addEventListener('change', (e) => { if (e.target.matches?.(RADIO)) afterRedraw(); });
  panel.addEventListener('click', (e) => {
    if (e.target.closest?.('.ss-speed[data-ss-set="anim.speed"]')) afterRedraw();
    else if (e.target.closest?.('.ss-anim-play')) playAnimSample(panel, styleNow(panel), speedNow(panel));
  });
}
