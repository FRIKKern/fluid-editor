import { hoverCss } from './button-hover.js';
import { shadowCss } from './button-shadow.js';

// A button type's own rows (U12, parity/findings/CAP-BUTTONROWS.json). Each type starts from the pack
// or theme in use and keeps only what was changed, in styles.buttons[type]. A stretched button takes
// its Left and Right; its Top and Bottom show only when it fits its text.
export const TIERS = ['primary', 'secondary', 'tertiary'];
export const TIER_NAMES = { primary: 'Primary', secondary: 'Secondary', tertiary: 'Tertiary' };
export const SHAPES = [['Square', '0px'], ['Rounded Rectangle', '6.4px'], ['Pill', '300px'], ['Oval', '100%'], ['Underline', '0px'], ['Petal', '16px 0px 16px 0px']];
export const PADS = { S: [1, 1.3], M: [1.5, 2.2], L: [2, 3] };
export const CUSTOM_RADIUS = 6.4;
const SIDES = { '24px 35.2px': 'M', '16px 20.8px': 'S', '32px 48px': 'L' };

// A CSS border-radius shorthand as its four corners: top left, top right, bottom right, bottom left.
function corners(radius) {
  const [a, b = a, c = a, d = b] = String(radius).trim().split(/\s+/).map(parseFloat);
  return [a, b, c, d];
}

function packBase(pack) {
  const v = { shape: 'Pill', fill: true, outline: 0, pad: 'custom', t: 1.3, r: 3.5, b: 1.3, l: 3.5, radii: [CUSTOM_RADIUS, CUSTOM_RADIUS, CUSTOM_RADIUS, CUSTOM_RADIUS], multi: false };
  if (!pack) return v;
  const named = SHAPES.find(([n, r]) => r === pack.radius && n !== 'Underline');
  // A theme's tile.bg is its tile's background; its button's own fill is tile.btn.bg.
  const noFill = !!pack.tile && !(pack.vars ? pack.tile.btn?.bg : pack.tile.bg);
  if (named) v.shape = named[0];
  else if (pack.radius) { v.shape = 'Custom'; v.radii = corners(pack.radius); v.multi = new Set(v.radii).size > 1; }
  if (noFill && !pack.border) v.shape = 'Underline';
  v.fill = !noFill;
  v.outline = pack.border || 0;
  v.pad = SIDES[pack.pad] || 'custom';
  return v;
}
export const tierValues = (styles, pack, tier) => ({ ...packBase(pack), ...styles?.buttons?.[tier] });
const key = (v) => JSON.stringify(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)));
export const sameTier = (a, b) => key(a) === key(b);

export function tierRadius(v) {
  if (v.shape === 'Custom') return v.multi ? v.radii.map((r) => `${r}px`).join(' ') : `${v.radii[0]}px`;
  return (SHAPES.find(([n]) => n === v.shape) || SHAPES[2])[1];
}
// Top, right, bottom and left, in the unit the row shows: S, M and L are rem, its own numbers em.
export function tierPadding(v) {
  if (v.pad === 'custom') return [v.t, v.r, v.b, v.l].map((n) => `${n}em`);
  const [y, x] = PADS[v.pad];
  return [`${y}rem`, `${x}rem`, `${y}rem`, `${x}rem`];
}
// Each type's own pair from its theme rows (site.css sets --tier-bg and --tier-ink on the button).
const BG = 'var(--tier-bg, var(--button-bg))', INK = 'var(--tier-ink, var(--button-ink))';
const tierColors = (v) => {
  if (v.shape === 'Underline') return { bg: v.fill ? INK : 'transparent', ink: BG, edge: BG };
  return v.fill ? { bg: BG, ink: INK, edge: INK } : { bg: 'transparent', ink: BG, edge: BG };
};

// Where each type draws: a Button block of that type, a form's Send and Open Form buttons at that Button Style, and,
// as Primary, the Newsletter's Sign Up. Site Styles' rows and Fonts > Buttons both take this list.
const formButtons = (tier) => [`.fe-form .form-submit.sqs-button-element--${tier}`, `.lightbox-handle.sqs-button-element--${tier}`, ...(tier === 'primary' ? ['.newsletter-form-button'] : [])];
export const tierSelector = (tier, scope = '') => [...formButtons(tier), `.sqs-button-element--${tier}.sqs-block-button-element`].map((s) => scope + s).join(', ');

// The rules for the types that were changed: after the pack's, and stronger. A form's buttons take their type's
// colours as a Button block does (site.css sets those only on the Button block), and always fit their text.
export function tierCss(styles, pack) {
  let css = '';
  for (const tier of TIERS) {
    if (!styles?.buttons?.[tier]) continue;
    const v = tierValues(styles, pack, tier), c = tierColors(v), [t, r, b, l] = tierPadding(v), el = `.sqs-button-element--${tier}.sqs-block-button-element`;
    const forms = formButtons(tier).map((s) => `.page-section ${s}`).join(', ');
    const border = v.shape === 'Underline' ? `border: none; border-bottom: ${v.outline}px solid ${c.edge};` : `border: ${v.outline}px solid ${c.edge};`;
    if (tier !== 'primary') css += `${forms} { --tier-bg: var(--button-bg-${tier}, var(--button-bg)); --tier-ink: var(--button-ink-${tier}, var(--button-ink)); }\n`;
    css += `${tierSelector(tier, '.page-section ')} { border-radius: ${tierRadius(v)}; ${border} background: ${c.bg}; color: ${c.ink}; padding: 0 ${r} 0 ${l}; }\n`;
    css += `.page-section .sqs-block-button-container:not(.sqs-stretched) > ${el}, ${forms} { padding: ${t} ${r} ${b} ${l}; }\n`;
    css += hoverCss(tierSelector(tier, '.page-section ').split(', '), v.hover, { bg: c.bg, sweep: c.edge, over: c.edge === INK ? BG : INK });
    css += shadowCss(tierSelector(tier, '.page-section ').split(', '), v.shadow, c.bg === 'transparent' ? c.edge : c.bg, v.hover === 'Lift'); // after the hover, so Lift grows it
  }
  return css;
}

// The panel's sample: 12px type, so 3/4 of the page's sizes, and any outline draws as 2px.
export function tierSample(v, bg = '#000', ink = '#fff') {
  const [, r, , l] = tierPadding(v).map((s) => parseFloat(s) * 12);
  const under = v.shape === 'Underline', filled = v.fill && !under, edge = filled ? ink : bg;
  const round = v.shape === 'Rounded Rectangle' ? '4.8px' : v.shape === 'Custom' ? (v.multi ? v.radii : [v.radii[0]]).map((n) => `${n * 0.75}px`).join(' ') : tierRadius(v);
  const line = v.outline ? `border:${under ? '0' : `2px solid ${edge}`};${under ? `border-bottom:2px solid ${edge};` : ''}` : 'border:0;';
  return `width:auto;height:${v.outline ? 46 : 42}px;padding:0 ${r}px 0 ${l}px;background:${filled ? bg : 'transparent'};color:${filled ? ink : bg};border-radius:${round};${line}`;
}
