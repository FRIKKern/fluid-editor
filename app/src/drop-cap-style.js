// A Drop Cap's Style (ours): Plain draws the letter in the text's colour; Accent in the palette's Accent; Boxed on a square
// of the Accent in the Light colour (the section's background), the box as tall as the lines the letter sinks into;
// Outlined as a hollow outline in the text's colour. A Boxed letter under 4.5:1 against its box takes the palette's Light
// or Dark, whichever reads better. Only the ::first-letter's look changes; the word stays whole in the text.
import { resolveSiteStyles, VARS, BASE_VARS } from './site-style-packs.js';
import { contrast } from './color-math.js';

export const DROP_STYLES = [['plain', 'Plain'], ['accent', 'Accent'], ['boxed', 'Boxed'], ['outlined', 'Outlined']];
export const dropStyleOf = (v) => (DROP_STYLES.some(([k]) => k === v) ? v : 'plain');

// The site's palette in force, by name: { white, black, accent, ... } as "h,s%,l%".
export function dropPalette(styles) {
  const vars = resolveSiteStyles(styles).vars || BASE_VARS;
  return Object.fromEntries(VARS.map((k, i) => [k, vars[i]]));
}

// The declarations a style adds to the ::first-letter rule ('' for Plain).
export function dropStyleCss(style, p) {
  const s = dropStyleOf(style);
  if (s === 'accent') return ` color: hsl(${p.accent});`;
  if (s === 'outlined') return ' -webkit-text-fill-color: transparent; -webkit-text-stroke: .03em currentColor; paint-order: stroke fill;';
  if (s !== 'boxed') return '';
  const ink = contrast(p.white, p.accent) >= 4.5 ? p.white
    : contrast(p.white, p.accent) >= contrast(p.black, p.accent) ? p.white : p.black;
  return ` color: hsl(${ink}); background: hsl(${p.accent}); padding: .08em .14em;`;
}
