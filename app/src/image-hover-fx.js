// Site Styles > Miscellaneous > Image Hover (ours): one hover effect for every Image block's picture that leads somewhere
// (a link or a lightbox), kept in styles.imageHover = { style, speed }. Zoom grows the picture 6 per cent inside its frame,
// Lift raises the block 3px with a soft shadow, Colour from grey shows it grey until pointed at, Brighten lights it. It plays
// on hover and on keyboard focus, on the canvas, in Preview, on the published page and in the export. A block with its own
// Image Effect keeps that instead. Visitors who ask for less motion get no Zoom or Lift.
export const IMAGE_HOVERS = ['None', 'Zoom', 'Lift', 'Colour from grey', 'Brighten'];
export const IMAGE_HOVER_SPEEDS = { Slow: 0.6, Medium: 0.35, Fast: 0.2 };
const slug = (n) => n.toLowerCase().replace(/ /g, '-');

const BLOCK = '.image-block:is(:has(a.sqs-block-image-link), .image-lightbox):not(:has(.imageEffectContainer))';
const BOX = `${BLOCK} .fluid-image-container.has-picture`;
const ON = `${BLOCK}:is(:hover, :has(:focus-visible)) .fluid-image-container.has-picture`;

export function imageHoverCss(styles) {
  const h = styles?.imageHover, style = h?.style;
  if (!IMAGE_HOVERS.includes(style) || style === 'None') return '';
  const t = `${IMAGE_HOVER_SPEEDS[h.speed] || IMAGE_HOVER_SPEEDS.Medium}s ease`;
  const still = (rule) => `@media (prefers-reduced-motion: no-preference) { ${rule} }\n`;
  if (style === 'Zoom') return `${BOX} { overflow: hidden; }\n${still(`${BOX} > img { transition: transform ${t}; } ${ON} > img { transform: scale(1.06); }`)}`;
  if (style === 'Lift') return still(`${BOX} { transition: transform ${t}, box-shadow ${t}; } ${ON} { transform: translateY(-3px); box-shadow: 0 8px 20px rgba(0, 0, 0, .18); }`);
  const rest = style === 'Colour from grey' ? `${BOX} > img { filter: grayscale(1); }\n` : '';
  return `${rest}${BOX} > img { transition: filter ${t}; }\n${ON} > img { filter: ${style === 'Brighten' ? 'brightness(1.12)' : 'grayscale(0)'}; }\n`;
}

// The view: five tiles that each play their effect on a sample picture while pointed at or focused (editor-shell.css, as
// the form Effects tiles), then Speed once an effect is picked. Each press is one undo step (setSsValue in editor.js).
export function imageHoverHtml(styles) {
  const h = styles?.imageHover || {}, now = IMAGE_HOVERS.includes(h.style) ? h.style : 'None', speed = h.speed in IMAGE_HOVER_SPEEDS ? h.speed : 'Medium';
  const tile = (n) => `<button type="button" class="ss-fx ss-ih ss-ihp-${slug(n)}${n === now ? ' is-on' : ''}" aria-label="${n}" aria-pressed="${n === now}" data-ss-set="imageHover.style" data-v="${n}"><span class="ss-ih-box"><i class="ss-ih-pic"></i></span><span class="ss-fx-n">${n}</span></button>`;
  const speeds = now === 'None' ? '' : `<div class="ss-group ss-group-speed">Speed</div><div class="ss-speeds">${Object.keys(IMAGE_HOVER_SPEEDS).map((n) => `<button type="button" class="ss-speed${n === speed ? ' is-on' : ''}" aria-pressed="${n === speed}" data-ss-set="imageHover.speed" data-v="${n}">${n}</button>`).join('')}</div>`;
  return `<p class="ss-lead">Pick how a linked image answers the pointer and keyboard focus. An Image Effect on a block wins over it.</p><div class="ss-fx-grid ss-ih-grid" role="group" aria-label="Image Hover">${IMAGE_HOVERS.map(tile).join('')}</div>${speeds}`;
}
