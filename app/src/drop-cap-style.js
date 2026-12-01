// A Drop Cap's Style (ours, not read on the oracle): Plain (the text's colour, as before), Accent (the palette's Accent
// colour), Boxed (on a square of Accent, in the section's background colour, the Light of the palette) and Outlined (a
// hollow letter stroked in the text's colour). The Boxed letter reads at 4.5:1 or better on its box: below that it takes
// the palette's darkest or lightest colour, whichever reads more. The CSS joins the ::first-letter rule of drop-cap.js.
import { contrast, brightness } from './color-math.js';
import { resolveSiteStyles, VARS, BASE_VARS } from './site-style-packs.js';

export const DROP_STYLES = [['plain', 'Plain'], ['accent', 'Accent'], ['boxed', 'Boxed'], ['outlined', 'Outlined']];
export const dropStyleOf = (d) => (DROP_STYLES.some(([k]) => k === d?.dropStyle) ? d.dropStyle : 'plain');

// The site's palette as a map of role to 'h,s%,l%' (the site's own colours before any pick).
export const paletteOf = (styles) => {
  const v = resolveSiteStyles(styles).vars || BASE_VARS;
  return Object.fromEntries(VARS.map((k, i) => [k, v[i]]));
};

// The Boxed letter's colour: the section's background colour, else the darkest or lightest of the five that reads more.
export function boxInk(p) {
  const bg = p.white, box = p.accent;
  if (contrast(bg, box) >= 4.5) return bg;
  const five = [p.white, p.lightAccent, p.accent, p.darkAccent, p.black].filter(Boolean);
  const by = [...five].sort((a, b) => brightness(a) - brightness(b)), dark = by[0], light = by[by.length - 1];
  return contrast(dark, box) >= contrast(light, box) ? dark : light;
}

// The style's declarations, to follow the letter's own in its ::first-letter rule; '' for Plain.
export function dropStyleCss(style, p) {
  if (style === 'accent') return ` color: hsl(${p.accent});`;
  if (style === 'boxed') return ` color: hsl(${boxInk(p)}); background: hsl(${p.accent}); padding: .08em .16em; line-height: 1;`;
  if (style === 'outlined') return ' -webkit-text-fill-color: transparent; -webkit-text-stroke: .035em currentColor;';
  return '';
}
