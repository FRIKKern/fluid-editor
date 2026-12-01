// A Pairs with row's sample (ours, not read on the oracle): under the font's name, a short heading in the Headings font over a
// paragraph line in the Paragraphs font, as the pair would read on the page. The row's font takes its own side; the other
// row's font the other. Drawing only: the row's press, keys and search are the list's own. A line whose font has not loaded
// yet draws in the fallback font, greyed (is-wait); font-list.js's watchFontRows loads both as the row comes into view.
import { fontFamilyCss, fontName, isFontStack } from './site-style-packs.js';

export const PAIR_HEADING = 'Fresh bread daily';
export const PAIR_PARAGRAPH = 'Baked each morning with flour from the mill down the road.';
export const PAIR_TEXT = PAIR_HEADING + PAIR_PARAGRAPH;

export const pairSample = (key, font, other) => (key === 'h' ? { heading: font, paragraph: other } : { heading: other, paragraph: font });

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const line = (cls, f, text) => `<span class="${cls}${isFontStack(f) ? '' : ' is-wait'}" style="font-family:${attr(fontFamilyCss(f))}"${isFontStack(f) ? '' : ` data-ss-pair-font="${attr(fontName(f))}"`}>${text}</span>`;
export const pairSampleHtml = ({ heading, paragraph }) => `<span class="ss-fl-pair" aria-hidden="true">${line('ss-fl-pair-h', heading, PAIR_HEADING)}${line('ss-fl-pair-p', paragraph, PAIR_PARAGRAPH)}</span>`;
