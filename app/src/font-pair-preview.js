// Pairs with samples (ours, not read on the oracle): under each Pairs with font's name, a short heading in the Headings font
// over a paragraph line in the Paragraphs font, as the pair reads on the page. Drawing only: the row's press, keys and search
// are the list's own. A face not loaded yet draws in the fallback, greyed, until its row comes into view and it loads.
import { fontFamilyCss, isFontStack } from './site-style-packs.js';

export const PAIR_HEADING = 'Fresh bread daily';
export const PAIR_PARAGRAPH = 'Baked each morning with flour from the mill down the road.';

// key is the list the font is offered in: 'h' puts it on the heading, anything else on the paragraph.
export const pairSample = (key, font, other) => (key === 'h' ? { heading: font, paragraph: other } : { heading: other, paragraph: font });

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const line = (cls, font, text) => `<span class="${cls}${isFontStack(font) ? '' : ' is-wait'}" data-ss-pair-font="${attr(font)}" style="font-family:${attr(fontFamilyCss(font))}">${text}</span>`;
export const pairSampleHtml = ({ heading, paragraph }) => `<span class="ss-fl-pair" aria-hidden="true">${line('ss-fl-pair-h', heading, PAIR_HEADING)}${line('ss-fl-pair-p', paragraph, PAIR_PARAGRAPH)}</span>`;
