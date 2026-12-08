// Pairs with (ours, not read on the oracle): under Recently Used, the fonts the Site Styles font packs put with the font the
// other row uses now: paragraph fonts for the Paragraphs list, heading fonts for the Headings list. Every pack counts, the
// Fonts card's and the three tabs', in that order, each name once; fonts In Use and custom fonts are left out.
import { ALL_FONT_PACKS, FONT_PACKS, customFontNames, siteFontFamily } from './site-style-packs.js';
import { fontInRow, inUse } from './font-list.js';
import { fontName } from './font-names.js';
import { pairSample, pairSampleHtml } from './font-pair-preview.js';

const primary = (font) => fontName(font).toLowerCase();
export function pairsFor(styles, key) {
  const mine = key === 'h' ? 'h' : 'p', other = mine === 'h' ? 'p' : 'h', with_ = fontInRow(styles, other);
  const skip = new Set([...inUse(styles), ...customFontNames(styles)].map(primary)), match = primary(with_);
  const fonts = [...FONT_PACKS, ...Object.values(ALL_FONT_PACKS).flat()].filter((f) => primary(f[other]) === match).map((f) => f[mine]);
  return { with: with_, fonts: [...new Set(fonts)].filter((f) => f && !skip.has(primary(f))) };
}

// The group's head and rows, drawn by the list's own group(); empty when no pack holds the other row's font.
// Each row shows the pair as it would read (font-pair-preview.js).
export function pairsHtml(styles, key, group, now) {
  const { with: family, fonts } = pairsFor(styles, key), { name, css, local } = siteFontFamily(family, styles);
  const head = name.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return group(`Pairs with ${head}`, fonts, now, (f) => pairSampleHtml(pairSample(key, f, local ? css : name)));
}
