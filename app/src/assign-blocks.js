// Assign Styles' block rows on the parts ours draws (U12, CAP-U12ASSIGN.json): Menu, Newsletter, Quote and Product blocks.
// A guess, as Site Styles is read only: a row's Style gives its part that style's family, weight, case, line height and letter
// spacing, its Size the size. Only rows set are written, so the listed defaults keep the sizes site.css draws as read.
import { ASSIGN_GROUPS } from './assign-names.js';
import { fontSize } from './form-rows.js';
import { TYPE_DEFAULTS, fontFamilyCss } from './site-style-packs.js';

const PARTS = {
  'Menu Block': ['.menu-select-labels', '.menu-section-title', '.menu-item-title', '.menu-item-description', '.menu-item-price-bottom'],
  'Newsletter Block': ['.newsletter-form-header-title', '.newsletter-form-header-description', '.newsletter-form-field-element', '.newsletter-form-button', '.newsletter-form-footnote'],
  'Quote Block': ['.sqs-quote-block-contents blockquote', '.sqs-quote-block-contents .source'],
  'Product Block': ['.product-title', '.product-price', '.product-excerpt p'],
};
// Row index to its part's selector.
const ROW_PART = new Map();
ASSIGN_GROUPS.reduce((i, [group, rows]) => { rows.forEach((_, n) => PARTS[group] && ROW_PART.set(i + n, PARTS[group][n])); return i + rows.length; }, 0);
const TT = { Uppercase: 'uppercase', Lowercase: 'lowercase', Capitalize: 'capitalize', None: 'none' };
const HEADER_BUTTON = { style: 'Normal', weight: 500, lh: 1.2, ls: 0.02, tt: 'None' };

// A row's Style as declarations: that style's family, weight, style, case, line height and letter spacing. font: the font pack or theme's fonts, if any.
export function assignFontDecl(styles, font, i, style) {
  const type = styles?.type || {}, fam = (f, pack) => (f ? fontFamilyCss(f, styles) : pack ? `"${pack}", sans-serif` : 'Poppins, sans-serif');
  const p = fam(type.p?.family, font?.p);
  let t, family, lh, ls;
  if (style === 'Heading') {
    t = { ...TYPE_DEFAULTS.h, ...(font?.hw && { weight: font.hw }), ...type.h }; family = fam(type.h?.family, font?.h);
    lh = 'var(--heading-font-line-height)'; ls = 'var(--heading-font-letter-spacing)';
  } else if (style === 'Miscellaneous') {
    t = { ...TYPE_DEFAULTS.misc, ...type.misc }; family = type.misc?.family ? fontFamilyCss(type.misc.family, styles) : p;
    lh = 'var(--meta-font-line-height, 1em)'; ls = 'var(--meta-font-letter-spacing, .01em)';
  } else if (style === 'Custom') {
    t = { ...HEADER_BUTTON, ...type[`assign${i}`] }; family = t.family ? fontFamilyCss(t.family, styles) : p;
    lh = `${t.lh}em`; ls = `${t.ls}em`;
  } else {
    t = { ...TYPE_DEFAULTS.p, ...(font?.pw && { weight: font.pw }), ...type.p }; family = p;
    lh = 'var(--body-font-line-height)'; ls = 'var(--body-font-letter-spacing)';
  }
  return `font-family: ${family}; font-weight: ${t.weight}; font-style: ${String(t.style).toLowerCase()}; text-transform: ${TT[t.tt] || 'none'}; line-height: ${lh}; letter-spacing: ${ls};`;
}

// value(i): the row's { style, size, rem }.
export function assignBlocksCss(styles, font, value) {
  let css = '';
  for (const [i, sel] of ROW_PART) {
    if (!styles?.fontAssign?.[i]) continue;
    const { style, size, rem } = value(i);
    css += `${sel} { ${assignFontDecl(styles, font, i, style)} font-size: ${fontSize(size, rem)}; }\n`;
  }
  return css;
}
