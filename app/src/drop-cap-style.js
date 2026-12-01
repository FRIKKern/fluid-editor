// A Drop Cap's Style (ours, not read on the oracle): Plain (the letter in the text's colour, as drop-cap.js draws it),
// Accent (the letter in the palette's Accent colour), Boxed (the letter on a square of the Accent colour, in the section's
// background colour, the palette's White) and Outlined (the letter hollow, its outline in the text's colour). Boxed checks
// its letter against its box: below 4.5:1 the letter takes the palette's darkest or lightest colour, whichever reads more.
// palette: the site's ten colours as 'h,s%,l%' in VARS order (resolveSiteStyles(styles).vars), BASE_VARS when none.
import { VARS, BASE_VARS } from './site-style-packs.js';
import { contrast } from './color-math.js';

export const DROP_STYLES = [['plain', 'Plain'], ['accent', 'Accent'], ['boxed', 'Boxed'], ['outlined', 'Outlined']];
export const dropStyleOf = (v) => (DROP_STYLES.some(([k]) => k === v) ? v : 'plain');

const hsl = (v) => { const [h, s, l] = String(v).split(',').map(parseFloat); return `hsl(${h}, ${s}%, ${l}%)`; };

// The Boxed letter's colour on the accent: the section's background, else the palette's darkest or lightest that reads.
export function boxedInk(palette) {
  const p = palette || BASE_VARS, box = p[VARS.indexOf('accent')], bg = p[VARS.indexOf('white')];
  if (contrast(bg, box) >= 4.5) return bg;
  return p.reduce((best, c) => (contrast(c, box) > contrast(best, box) ? c : best), bg);
}

// The part of the ::first-letter rule the style adds: '' for Plain.
export function dropStyleCss(style, palette) {
  const p = palette || BASE_VARS, accent = hsl(p[VARS.indexOf('accent')]);
  switch (dropStyleOf(style)) {
    case 'accent': return ` color: ${accent};`;
    case 'boxed': return ` color: ${hsl(boxedInk(p))}; background: ${accent}; padding: .06em .14em; border-radius: .06em;`;
    case 'outlined': return ' -webkit-text-fill-color: transparent; -webkit-text-stroke: .03em currentColor;';
    default: return '';
  }
}
