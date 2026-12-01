// A Drop Cap's Style (ours): Plain draws the letter as the text does; Accent in the palette's Accent colour; Boxed on a
// square of the Accent colour, in the section's background colour (the palette's Light), the box as tall as the lines it
// sinks into; Outlined hollow, drawn as an outline in the text's colour. A Boxed letter that reads under 4.5:1 on its box
// takes the palette's darkest or lightest colour, whichever reads more. Only the letter's look changes: the word stays whole.
import { contrast } from './color-math.js';
import { resolveSiteStyles, VARS, BASE_VARS } from './site-style-packs.js';

export const DROP_STYLES = [['plain', 'Plain'], ['accent', 'Accent'], ['boxed', 'Boxed'], ['outlined', 'Outlined']];
export const dropStyleOf = (d) => (DROP_STYLES.some(([k]) => k === d?.dropStyle) ? d.dropStyle : 'plain');

// The site's five colours by role ('h,s%,l%'), from its picks or the site's own.
export function dropPalette(styles) {
  const v = resolveSiteStyles(styles).vars || BASE_VARS;
  return Object.fromEntries(VARS.slice(0, 5).map((k, i) => [k, v[i]]));
}

// The Boxed letter's colour: the section's background on the Accent, else the palette's darkest or lightest that reads more.
export function boxInk(p) {
  if (contrast(p.white, p.accent) >= 4.5) return p.white;
  const five = ['white', 'lightAccent', 'accent', 'darkAccent', 'black'].map((k) => p[k]).filter(Boolean);
  const byLum = [...five].sort((a, b) => contrast(b, '0,0%,0%') - contrast(a, '0,0%,0%'));
  const [lightest, darkest] = [byLum[0], byLum[byLum.length - 1]];
  return contrast(lightest, p.accent) >= contrast(darkest, p.accent) ? lightest : darkest;
}

// The style's part of the ::first-letter rule; '' for Plain.
export function dropStyleCss(style, p) {
  if (style === 'accent') return ` color: hsl(${p.accent});`;
  if (style === 'boxed') return ` color: hsl(${boxInk(p)}); background: hsl(${p.accent}); padding: .06em .14em; line-height: 1;`;
  if (style === 'outlined') return ' -webkit-text-fill-color: transparent; -webkit-text-stroke: .03em currentColor;';
  return '';
}
