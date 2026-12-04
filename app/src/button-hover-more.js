// Five more button Hover effects (ours), listed after Fill from left (button-hover.js). Each writes its own
// reduced-motion rule: visitors who ask for less motion get the colour change only.
import { pressSelectors, touchWrap } from './button-touch.js';

export const MORE_HOVERS = ['Underline slide', 'Shine', 'Outline fill', 'Glow', 'Nudge'];

const calm = (rules) => `@media (prefers-reduced-motion: no-preference) { ${rules} }\n`;
const still = (rules) => `@media (prefers-reduced-motion: reduce) { ${rules} }\n`;

// sels: the type's selectors; c: its fill (bg), its border colour (sweep) and the words' colour over that (over).
export function moreHoverCss(sels, hover, c) {
  return MORE_HOVERS.includes(hover) ? touchWrap(effectCss(sels, hover, c)) : '';
}

function effectCss(sels, hover, c) {
  const all = sels.join(', '), on = pressSelectors(sels);
  const part = (p) => sels.map((s) => `${s}${p}`).join(', ');
  if (hover === 'Underline slide') {
    const line = part('::after'), lineOn = pressSelectors(sels, '::after');
    return `${all} { position: relative; }\n${line} { content: ''; position: absolute; left: 15%; right: 15%; bottom: 22%; height: 1px; background: currentColor; transform: scaleX(0); transform-origin: left center; pointer-events: none; }\n${lineOn} { transform: scaleX(1); }\n${calm(`${line} { transition: transform .25s ease; }`)}`;
  }
  if (hover === 'Shine') {
    return calm(`${all} { background-image: linear-gradient(110deg, transparent 35%, rgba(255, 255, 255, .35) 50%, transparent 65%); background-repeat: no-repeat; background-size: 250% 100%; background-position: 130% 0; } ${on} { background-position: -30% 0; transition: background-position .6s ease; }`) + still(`${all} { background-image: none; }`);
  }
  if (hover === 'Outline fill') {
    return `${calm(`${all} { transition: background-color .2s ease, color .2s ease; }`)}${on} { background-color: ${c.sweep}; color: ${c.over}; }\n`;
  }
  if (hover === 'Glow') {
    const glow = c.bg === 'transparent' ? c.sweep : c.bg;
    return `${calm(`${all} { transition: box-shadow .25s ease; }`)}${on} { box-shadow: 0 0 14px 2px color-mix(in srgb, ${glow} 55%, transparent); }\n`;
  }
  const icon = part(' > .fe-btn-icon--after'), iconOn = pressSelectors(sels, ' > .fe-btn-icon--after');
  return calm(`${all}, ${icon} { transition: transform .2s ease; } ${on}, ${iconOn} { transform: translateX(3px); }`) + still(`${on}, ${iconOn} { transform: none; }`);
}
