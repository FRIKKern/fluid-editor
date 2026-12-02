// Site Styles > Miscellaneous > Focus Ring (ours): how keyboard focus looks on the published page, in Preview and in the
// export. Color Auto takes each section theme's Text Links colour, or one of the palette's five roles; Thickness 1 to 6px,
// Offset 0 to 8px, Style Solid, Dashed or Double. Stored as styles.focus = { color, w, offset, style }; nothing is written
// until a row is set, so a site that never opened the view keeps each part's own ring. One :focus-visible rule over the
// page's links, buttons, fields, accordion titles and player controls: a mouse press draws none. With Auto, fields keep
// their form ring.
import { ROW_NAMES, THEME_KEYS, rowValue, rowCss, sections } from './theme-rows.js';

export const FOCUS_DEFAULTS = { color: 'Auto', w: 2, offset: 2, style: 'Solid' };
export const FOCUS_COLORS = { Auto: null, White: 'white', 'Light Accent': 'lightAccent', Accent: 'accent', 'Dark Accent': 'darkAccent', Black: 'black' };
export const FOCUS_STYLES = ['Solid', 'Dashed', 'Double'];
const TEXT_LINKS = ROW_NAMES.indexOf('Text Links');
const SCOPE = ':is(.site-header, .page-section, footer)';
const PARTS = 'a, button, summary, [role="button"], [role="slider"], .audio-player';
// A form field's own ring is set on :focus with three classes; :not(#fe-focus-none) outweighs it without naming a part.
const FIELDS = 'input, select, textarea';

export function focusRingCss(styles, picked) {
  const f = styles?.focus;
  if (!f) return '';
  // A styles file can bring any value: numbers are clamped and names taken from the lists.
  const n = (x, lo, hi, d) => (Number.isFinite(Number(x)) ? Math.min(hi, Math.max(lo, Number(x))) : d);
  const role = Object.hasOwn(FOCUS_COLORS, f.color) ? FOCUS_COLORS[f.color] : null, style = FOCUS_STYLES.includes(f.style) ? f.style : FOCUS_DEFAULTS.style;
  const ring = `outline: ${n(f.w, 1, 6, FOCUS_DEFAULTS.w)}px ${style.toLowerCase()} var(--fe-focus); outline-offset: ${n(f.offset, 0, 8, FOCUS_DEFAULTS.offset)}px;`;
  let css = `:root { --fe-focus: ${role ? `hsla(var(--${role}-hsl), 1)` : 'currentColor'}; }\n`;
  if (!role) css += Object.entries(THEME_KEYS).map(([theme, key]) => `${sections(key).join(', ')} { --fe-focus: ${rowCss(rowValue(styles, picked, theme, TEXT_LINKS))}; }\n`).join('');
  css += `${SCOPE} :is(${PARTS}):focus-visible, .skip-link:focus-visible { ${ring} }\n`;
  if (role) css += `${SCOPE} :is(${FIELDS}):focus-visible:not(#fe-focus-none) { ${ring} }\n`;
  return css;
}

// The view's rows, with the panel's own list and slider rows (site-styles.js).
export function focusRingHtml(styles, { slide, select }) {
  const v = (n) => styles?.focus?.[n] ?? FOCUS_DEFAULTS[n];
  return `<p class="ss-lead">Set how keyboard focus looks on links, buttons and fields sitewide.</p>
    ${select('focus.color', 'Color', v('color'), Object.keys(FOCUS_COLORS))}${slide('focus.w', 'Thickness', v('w'), 1, 6, 1, 'px')}${slide('focus.offset', 'Offset', v('offset'), 0, 8, 1, 'px')}
    ${select('focus.style', 'Style', v('style'), FOCUS_STYLES)}`;
}
