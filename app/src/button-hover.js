// A button type's Hover effect (ours): Site Styles > Buttons > a type ends with these tiles, kept in styles.buttons[type].hover.
// Every button of that type takes it while hovered or focused (pressed, on a touch screen: button-touch.js); visitors who ask for less motion get the colour change only.
import { MORE_HOVERS, moreHoverCss } from './button-hover-more.js';
import { pressSelectors, touchWrap } from './button-touch.js';

export const HOVERS = ['None', 'Darken', 'Lift', 'Grow', 'Fill from left', ...MORE_HOVERS];
const slug = (n) => n.toLowerCase().replace(/ /g, '-');

// sels: the type's selectors; c: its fill (bg), the colour that sweeps in (sweep) and the words' colour over it (over).
export function hoverCss(sels, hover, c) {
  if (!HOVERS.includes(hover) || hover === 'None') return '';
  if (MORE_HOVERS.includes(hover)) return moreHoverCss(sels, hover, c);
  return touchWrap(effectCss(sels, hover, c));
}

function effectCss(sels, hover, c) {
  const all = sels.join(', '), on = pressSelectors(sels);
  const ease = `@media (prefers-reduced-motion: no-preference) { ${all} { transition: background-color .2s ease, background-size .3s ease, color .2s ease, transform .2s ease, box-shadow .2s ease; } }\n`;
  if (hover === 'Darken') return `${ease}${on} { background-color: color-mix(in srgb, ${c.bg} 88%, #000); }\n`;
  if (hover === 'Lift') return `${ease}@media (prefers-reduced-motion: no-preference) { ${on} { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0, 0, 0, .18); } }\n`;
  if (hover === 'Grow') return `${ease}@media (prefers-reduced-motion: no-preference) { ${on} { transform: scale(1.04); } }\n`;
  return `${ease}${all} { background-image: linear-gradient(${c.sweep}, ${c.sweep}); background-repeat: no-repeat; background-position: left center; background-size: 0% 100%; }\n${on} { background-size: 100% 100%; color: ${c.over}; }\n`;
}

// The tiles, as the form Effects tiles: each plays its effect on a small button while pointed at or focused (editor-shell.css).
export const hoverTilesHtml = (tier, now = 'None') => `<div class="ss-fx-h ss-bh-h">Hover effect</div><div class="ss-fx-grid ss-bh-grid" role="group" aria-label="Hover effect">${HOVERS.map((n) => `<button type="button" class="ss-fx ss-bh ss-bhp-${slug(n)}${n === now ? ' is-on' : ''}" aria-label="${n}" aria-pressed="${n === now}" data-ss-set="buttons.${tier}.hover" data-v="${n}"><span class="ss-bh-btn">Button</span><span class="ss-fx-n">${n}</span></button>`).join('')}</div>`;
