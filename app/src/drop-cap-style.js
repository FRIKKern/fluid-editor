// A Drop Cap's Style (ours, not read on the oracle): Plain draws the letter in the text's colour; Accent in the palette's
// Accent; Boxed on a square of the Accent in the section's background colour, and when that reads under 4.5:1 on the
// Accent, in the palette's darkest or lightest colour, whichever reads more; Outlined hollow, drawn as an outline in the
// text's colour. Only the ::first-letter's paint changes, so the word stays whole for screen readers.
import { contrast, brightness } from './color-math.js';

export const DROP_STYLES = [['plain', 'Plain'], ['accent', 'Accent'], ['boxed', 'Boxed'], ['outlined', 'Outlined']];
export const dropStyleOf = (v) => (DROP_STYLES.some(([k]) => k === v) ? v : 'plain');

// The letter on the box: the section's background (the palette's Light) when it reads 4.5:1 on the Accent, else the
// darkest or lightest of the five, whichever reads more.
export function boxedInk(p) {
  if (contrast(p.white, p.accent) >= 4.5) return `var(--section-bg, hsl(${p.white}))`;
  const five = [p.white, p.lightAccent, p.accent, p.darkAccent, p.black].filter(Boolean).sort((a, b) => brightness(a) - brightness(b));
  const [dark, light] = [five[0], five.at(-1)];
  return `hsl(${contrast(dark, p.accent) >= contrast(light, p.accent) ? dark : light})`;
}

// The declarations a style adds to the ::first-letter rule. p maps the palette's roles to 'h,s%,l%'.
export function dropStyleCss(style, p) {
  switch (dropStyleOf(style)) {
    case 'accent': return ` color: hsl(${p.accent});`;
    case 'boxed': return ` color: ${boxedInk(p)}; background: hsl(${p.accent}); padding: .06em .14em;`;
    case 'outlined': return ' -webkit-text-fill-color: transparent; -webkit-text-stroke: .03em currentColor;';
    default: return '';
  }
}
