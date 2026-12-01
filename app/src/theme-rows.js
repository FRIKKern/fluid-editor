// Edit Color Theme's rows (U12, parity/findings/CAP-THEMEROWS.json): 313 rows, each with a palette role
// and an opacity for each of the ten section themes. A row the user changes is kept in
// styles.themeRows[theme][index] as { role, a } or { rgb, a }. Rows whose block or part we draw reach the
// page; the others hold their color for the blocks we don't have yet.
import { ROW_GROUPS, ROLES, ALPHAS, ROLES_PICKED, ALPHAS_PICKED } from './theme-rows-data.js';
import { hslToRgb } from './color-math.js';
import { overlayRow } from './overlay-colors.js';
import { newsletterRow } from './newsletter-colors.js';
import { blockRow } from './block-colors.js';
import { surfaceRow } from './block-surface-colors.js';

export { ROW_GROUPS };
export const ROW_NAMES = ROW_GROUPS.flatMap(([, rows]) => rows);
export const THEME_KEYS = { 'Lightest 1': 'white', 'Lightest 2': 'white-bold', 'Light 1': 'light', 'Light 2': 'light-bold', 'Bright 1': 'bright-inverse', 'Bright 2': 'bright', 'Dark 1': 'dark', 'Dark 2': 'dark-bold', 'Darkest 1': 'black', 'Darkest 2': 'black-bold' };
const ROLE_VAR = { w: 'white', k: 'black', a: 'accent', l: 'lightAccent', d: 'darkAccent', L: 'safeLightAccent', D: 'safeDarkAccent', A: 'safeInverseAccent', I: 'safeInverseLightAccent' };
export const CIRCLE_ROLES = ['w', 'l', 'a', 'd', 'k'];

// A row's value: what the user set, else the table. Light 1 and the others change after a popover pick.
export function rowValue(styles, picked, theme, i) {
  const own = styles?.themeRows?.[theme]?.[i];
  if (own) return own;
  const roles = picked ? ROLES_PICKED : ROLES, alphas = picked ? ALPHAS_PICKED : ALPHAS;
  return { role: ROLE_VAR[roles[theme]?.[i]] || 'black', a: alphas[theme]?.[i] ?? 1 };
}
// Copy changes to... (ours): each row `from` changed, as stored, goes onto the same row of `to`; `to`'s other rows stay.
export function copyThemeRows(styles, from, to) {
  const src = styles?.themeRows?.[from];
  if (!src || from === to || !Object.keys(src).length) return styles;
  const copy = Object.fromEntries(Object.entries(src).map(([i, v]) => [i, JSON.parse(JSON.stringify(v))]));
  return { ...styles, themeRows: { ...styles.themeRows, [to]: { ...(styles.themeRows[to] || {}), ...copy } } };
}
// As a color for the page: a role stays tied to the palette.
export const rowCss = (v) => (v.rgb ? `rgba(${v.rgb.join(', ')}, ${v.a ?? 1})` : `hsla(var(--${v.role}-hsl), ${v.a ?? 1})`);
export const roleOfCircle = (c) => ROLE_VAR[c];

// Contrast (ours, the WCAG formula): text row a over row b, each blended by its opacity over what it sits on
// (b over the row `under`, else white). vars maps a role to its 'h,s%,l%'. Gives the ratio, 1 to 21.
const rgbOf = (v, vars) => (v.rgb ? v.rgb : hslToRgb(vars[v.role] || '0,0%,0%'));
const over = (v, vars, base) => { const c = rgbOf(v, vars), a = v.a ?? 1; return c.map((x, i) => x * a + base[i] * (1 - a)); };
const lum = (c) => c.map((x) => { const s = x / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
export function contrastOf(a, b, vars, under = null) {
  const back = over(b, vars, under ? over(under, vars, [255, 255, 255]) : [255, 255, 255]);
  const la = lum(over(a, vars, back)), lb = lum(back);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
// The text rows a contrast mark is shown on: [row, background row or the section's, the AA line]. Large text takes 3.
export const CONTRAST_ROWS = [['Site Title', 3], ['Navigation Links', 4.5], ['Heading 1', 3], ['Heading 2', 3], ['Heading 3', 3], ['Heading 4', 4.5], ['Paragraph 1', 4.5], ['Paragraph 2', 4.5], ['Paragraph 3', 4.5], ['Heading Links', 4.5], ['Text Links', 4.5], ['Primary Button Text', 4.5, 'Primary Button Background'], ['Secondary Button Text', 4.5, 'Secondary Button Background'], ['Tertiary Button Text', 4.5, 'Tertiary Button Background']]
  .map(([name, line, back]) => [ROW_NAMES.indexOf(name), back ? ROW_NAMES.indexOf(back) : null, line]);
export const SECTION_BG = ROW_NAMES.indexOf('Section Background');

// The rows we can draw. Each is the first row of that name: the later ones belong to named blocks.
const at = (name) => ROW_NAMES.indexOf(name);
// Secondary and Tertiary have their own pair; a type whose row is not set takes the Primary pair (site.css).
const VARS = { [at('Section Background')]: '--section-bg', [at('Primary Button Background')]: '--button-bg', [at('Primary Button Text')]: '--button-ink', [at('Secondary Button Background')]: '--button-bg-secondary', [at('Secondary Button Text')]: '--button-ink-secondary', [at('Tertiary Button Background')]: '--button-bg-tertiary', [at('Tertiary Button Text')]: '--button-ink-tertiary' };
const PARTS = { [at('Heading 1')]: 'h1', [at('Heading 2')]: 'h2', [at('Heading 3')]: 'h3', [at('Heading 4')]: 'h4', [at('Paragraph 1')]: '.sqsrte-large', [at('Paragraph 2')]: 'p:not(.sqsrte-large):not(.sqsrte-small)', [at('Paragraph 3')]: '.sqsrte-small', [at('Text Links')]: 'p a', [at('Heading Links')]: 'h1 a, h2 a, h3 a, h4 a' };
// The Text group's own rows: Background Color and Stroke Color are the theme's fill and stroke for a Text block with
// Background or Stroke on (site.css, render.js); the "on Background" rows colour its words. A block's own colour wins.
const ON_BG = '.sqs-block-html.sqs-background-enabled';
const TEXT = { [at('Background Color')]: '--text-bg', [at('Stroke Color')]: '--text-stroke', [at('Text Highlight')]: '.sqsrte-text-highlight', [at('Text Highlight on Background')]: `${ON_BG} .sqsrte-text-highlight`, [at('Text Links on Background')]: `${ON_BG} a`, [at('Paragraph 1 on Background')]: `${ON_BG} .sqsrte-large`, [at('Paragraph 2 on Background')]: `${ON_BG} p:not(.sqsrte-large):not(.sqsrte-small)`, [at('Paragraph 3 on Background')]: `${ON_BG} .sqsrte-small` };
for (const n of [1, 2, 3, 4]) TEXT[at(`Heading ${n} on Background`)] = `${ON_BG} h${n}`;
// The Accordion block's dividers and icon (site.css falls back to the text color); the "on Background" twins
// hold for a block whose Background is on.
const ACCORDION = { [at('Accordion Block Divider Color')]: ['--accordion-divider-color', ''], [at('Accordion Block Icon Color')]: ['--accordion-icon-color', ''], [at('Accordion Block Divider Color on Background')]: ['--accordion-divider-color', '.accordion-block.sqs-background-enabled'], [at('Accordion Block Icon Color on Background')]: ['--accordion-icon-color', '.accordion-block.sqs-background-enabled'] };
const STROKE = at('Section Divider Stroke'), INSET = at('Inset Border'), TITLE = at('Site Title'), NAV = at('Navigation Links');
export const sections = (key) => (key === 'light' ? ['.page-section:not([data-section-theme])', '.page-section[data-section-theme=""]', '.page-section[data-section-theme="light"]'] : [`.page-section[data-section-theme="${key}"]`]);

export function themeRowsCss(styles) {
  let css = '';
  for (const [theme, rows] of Object.entries(styles?.themeRows || {})) {
    const sel = sections(THEME_KEYS[theme]);
    const on = (part) => sel.flatMap((s) => part.split(', ').map((p) => `${s} ${p}`)).join(', ');
    const head = (part) => (THEME_KEYS[theme] === 'light' ? ['', 'light'] : [THEME_KEYS[theme]]).map((k) => `.site-header[data-section-theme="${k}"]${part}`).join(', ');
    let vars = '';
    for (const [k, v] of Object.entries(rows)) {
      const c = rowCss(v), i = Number(k);
      if (VARS[i]) vars += ` ${VARS[i]}: ${c};`;
      else if (PARTS[i]) css += `${on(PARTS[i])} { color: ${c}; }\n`;
      else if (TEXT[i]?.startsWith('--')) vars += ` ${TEXT[i]}: ${c};`;
      else if (TEXT[i]) css += `${on(TEXT[i])} { ${TEXT[i].endsWith('highlight') ? 'background-color' : 'color'}: ${c}; }\n`;
      else if (ACCORDION[i]) { const [name, part] = ACCORDION[i]; if (part) css += `${on(part)} { ${name}: ${c}; }\n`; else vars += ` ${name}: ${c};`; }
      else if (i === STROKE) css += `${on('.section-divider-stroke path')} { stroke: ${c}; }\n`;
      else if (i === INSET) css += `${sel.map((s) => `${s}.background-width--inset`).join(', ')} { background: ${c}; }\n`;
      // The header takes the first section's theme (CAP-HEADERTHEME.json), so its rows follow that theme.
      else if (i === TITLE) css += `${head(' .header-title')} { color: ${c}; }\n`;
      else if (i === NAV) css += `${head(' .header-nav-item')}, ${head(' .header-action')} { color: ${c}; }\n`;
      else { const [v, r] = overlayRow(i, c, head), [bv, br] = blockRow(i, c, on); vars += v + bv; css += r + newsletterRow(i, c, on) + br + surfaceRow(i, c, on); }
    }
    if (vars) css += `${sel.join(', ')} {${vars} }\n`;
  }
  return css;
}
