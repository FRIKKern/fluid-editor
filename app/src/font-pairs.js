// Pairs with (ours, not read on the oracle): under Recently Used, the fonts the Site Styles font packs put with the font the
// other row uses now: paragraph fonts for the Paragraphs list, heading fonts for the Headings list. Every pack counts, the
// Fonts card's and the three tabs', in that order, each name once; fonts In Use and custom fonts are left out.
import { ALL_FONT_PACKS, FONT_PACKS, customFontNames } from './site-style-packs.js';
import { fontInRow, inUse } from './font-list.js';
import { pairSample, pairSampleHtml } from './font-pair-preview.js';

export function pairsFor(styles, key) {
  const mine = key === 'h' ? 'h' : 'p', other = mine === 'h' ? 'p' : 'h', with_ = fontInRow(styles, other);
  const skip = new Set([...inUse(styles), ...customFontNames(styles)]);
  const fonts = [...FONT_PACKS, ...Object.values(ALL_FONT_PACKS).flat()].filter((f) => f[other] === with_).map((f) => f[mine]);
  return { with: with_, fonts: [...new Set(fonts)].filter((f) => f && !skip.has(f)) };
}

// The group's head and rows, drawn by the list's own group(); empty when no pack holds the other row's font.
// Each row shows the pair as it would read (font-pair-preview.js).
export const pairsHtml = (styles, key, group, now) => { const { with: w, fonts } = pairsFor(styles, key); return group(`Pairs with ${w.replace(/&/g, '&amp;').replace(/</g, '&lt;')}`, fonts, now, (f) => pairSampleHtml(pairSample(key, f, w))); };
