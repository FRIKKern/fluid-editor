// Site Styles > Miscellaneous > Image Hover (ours): one hover effect for every Image block's picture, kept in
// styles.imageHover { effect, speed }. A block with a link or a lightbox takes it while hovered or focused; a block's own
// Image Effect wins, so such a block is left out. Visitors who ask for less motion get no movement and no easing.
export const IMAGE_HOVERS = ['None', 'Zoom', 'Lift', 'Colour from grey', 'Brighten'];
export const IMAGE_HOVER_SPEEDS = { Slow: 0.6, Medium: 0.35, Fast: 0.2 };
const slug = (n) => n.toLowerCase().replace(/ /g, '-');

// The linked picture (its link takes the pointer and the focus) and the lightbox one (its frame does).
const B = '.sqs-block-image:not(:has(.imageEffectContainer))', LINK = `${B} a.sqs-block-image-link`, BOX = `${B}.image-lightbox .fluid-image-container[role="button"]`;
const ON = ':is(:hover, :focus-visible)';
const FRAME = `${LINK} .fluid-image-container, ${BOX}`, FRAME_ON = `${LINK}${ON} .fluid-image-container, ${BOX}${ON}`;
const IMG = `${LINK} .fluid-image-container > img, ${BOX} > img`, IMG_ON = `${LINK}${ON} .fluid-image-container > img, ${BOX}${ON} > img`;

export function imageHoverCss(styles) {
  const h = styles?.imageHover || {}, fx = h.effect;
  if (!IMAGE_HOVERS.includes(fx) || fx === 'None') return '';
  const s = IMAGE_HOVER_SPEEDS[h.speed] ?? IMAGE_HOVER_SPEEDS.Medium;
  const moving = (css) => `@media (prefers-reduced-motion: no-preference) { ${css} }\n`;
  const ease = moving(`${FRAME}, ${IMG} { transition: transform ${s}s ease, box-shadow ${s}s ease, filter ${s}s ease; }`);
  if (fx === 'Zoom') return ease + moving(`${IMG_ON} { transform: scale(1.06); }`);
  if (fx === 'Lift') return ease + moving(`${FRAME_ON} { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(0, 0, 0, .18); }`);
  if (fx === 'Colour from grey') return `${ease}${IMG} { filter: grayscale(1); }\n${IMG_ON} { filter: grayscale(0); }\n`;
  return `${ease}${IMG_ON} { filter: brightness(1.15); }\n`;
}

// The view: five tiles, each playing its effect on a sample picture while pointed at or focused, as the form Effects
// tiles do (editor-shell.css), and the Speed once an effect is picked.
export function imageHoverHtml(styles) {
  const h = styles?.imageHover || {}, now = IMAGE_HOVERS.includes(h.effect) ? h.effect : 'None', speed = h.speed || 'Medium';
  const tile = (n) => `<button type="button" class="ss-fx ss-ih ss-ihp-${slug(n)}${n === now ? ' is-on' : ''}" aria-label="${n}" aria-pressed="${n === now}" data-ss-set="imageHover.effect" data-v="${n}"><span class="ss-ih-pic"><i></i></span><span class="ss-fx-n">${n}</span></button>`;
  const speeds = now === 'None' ? '' : `<div class="ss-group ss-group-speed">Speed</div><div class="ss-speeds">${Object.keys(IMAGE_HOVER_SPEEDS).map((n) => `<button type="button" class="ss-speed${n === speed ? ' is-on' : ''}" aria-pressed="${n === speed}" data-ss-set="imageHover.speed" data-v="${n}">${n}</button>`).join('')}</div>`;
  return `<p class="ss-lead">Pick how every linked or lightbox Image block's picture answers a hover or focus.</p><div class="ss-fx-grid ss-ih-grid" role="group" aria-label="Image Hover">${IMAGE_HOVERS.map(tile).join('')}</div>${speeds}`;
}
