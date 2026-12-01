// The parts the browser draws itself (ours): selected text, the page's scrollbars, the text caret, and form ticks
// (checkboxes, radios, range sliders, progress) take the Site Styles palette's accent, as the page's own colours do.
// Selected text takes the accent as background and the palette's lightest or darkest as ink, whichever reads 4.5:1.
// A section whose own background the accent barely stands out on takes the light or dark accent instead, so dark
// sections (and Dark Mode, which swaps their themes) keep a readable selection. Forced colours keep the system's.
// The video and audio players keep their own white accent (site.css). Pure: palette is { white, black, accent,
// lightAccent, darkAccent, safeInverseAccent? } as 'h,s%,l%' strings; ratio gives the WCAG contrast of two of them.
import { contrast, hexOf } from './color-math.js';

const hex = (c) => hexOf(c).toLowerCase();
// Each section theme's background, as a palette key (site.css's .page-section rows; Light 1 after a pick).
const SECTION_BG = { white: 'white', 'white-bold': 'white', light: 'lightAccent', 'light-bold': 'lightAccent', dark: 'darkAccent', 'dark-bold': 'darkAccent', black: 'black', 'black-bold': 'black', bright: 'accent', 'bright-inverse': 'safeInverseAccent' };

// The ink on a highlight: the lightest or darkest palette colour that reads 4.5:1 on it, else the one that reads better.
export function selectionInk(palette, bg, ratio = contrast) {
  const light = ratio(palette.white, bg), dark = ratio(palette.black, bg);
  if (light >= 4.5 && light >= dark) return palette.white;
  if (dark >= 4.5) return palette.black;
  return light >= dark ? palette.white : palette.black;
}
// The highlight on a background: the accent, unless it stands out under 1.5:1 there; then the light or dark accent that stands out more.
export function highlightOn(palette, bg, ratio = contrast) {
  if (ratio(palette.accent, bg) >= 1.5) return palette.accent;
  return ratio(palette.lightAccent, bg) >= ratio(palette.darkAccent, bg) ? palette.lightAccent : palette.darkAccent;
}

export function browserPartsCss(palette, ratio = contrast) {
  if (!palette?.accent || !palette.white || !palette.black) return '';
  const a = hex(palette.accent), ink = hex(selectionInk(palette, palette.accent, ratio));
  let css = `::selection { background: ${a}; color: ${ink}; }\n`
    + `html { accent-color: ${a}; caret-color: ${a}; scrollbar-color: ${a} transparent; }\n`;
  for (const [theme, key] of Object.entries(SECTION_BG)) {
    const bg = palette[key];
    if (!bg) continue;
    const hl = highlightOn(palette, bg, ratio);
    if (hl === palette.accent) continue;
    const at = `.page-section[data-section-theme="${theme}"]`, h = hex(hl);
    css += `${at} ::selection { background: ${h}; color: ${hex(selectionInk(palette, hl, ratio))}; }\n`
      + `${at} { accent-color: ${h}; caret-color: ${h}; }\n`;
  }
  return `@media (forced-colors: none) {\n${css}}\n`;
}
