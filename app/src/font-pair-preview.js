// Pairs with samples (ours, not read on the oracle): under each Pairs with font's name, a short heading in the Headings
// font over a paragraph line in the Paragraphs font, as the pair would read on the page. The row's own font takes its side
// ('h' list: the heading; 'p' list: the paragraph). Until both fonts load the sample draws in the fallback font, greyed.
import { fontFamilyCss, fontName, isFontStack } from './site-style-packs.js';

export const PAIR_HEADING = 'Fresh bread daily';
export const PAIR_PARAGRAPH = 'Baked each morning with flour from the mill down the road.';

export const pairSample = (key, font, other) => (key === 'h' ? { heading: font, paragraph: other } : { heading: other, paragraph: font });

const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export const pairSampleHtml = ({ heading, paragraph }) =>
  `<span class="ss-fl-pair is-wait" aria-hidden="true" data-pair-h="${attr(heading)}" data-pair-p="${attr(paragraph)}"><span class="ss-fl-pair-h" style="font-family:${attr(fontFamilyCss(heading))}">${PAIR_HEADING}</span><span class="ss-fl-pair-p" style="font-family:${attr(fontFamilyCss(paragraph))}">${PAIR_PARAGRAPH}</span></span>`;

// Each font once per page, whole (not a letters-only subset: a later subset rule would hide the sample's other letters).
const loading = new Map();
const loadFont = (f, text) => {
  if (isFontStack(f)) return Promise.resolve();
  if (!loading.has(f)) {
    loading.set(f, new Promise((done) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css?family=${fontName(f).replace(/ /g, '+')}&display=swap`;
      link.onload = link.onerror = () => document.fonts.load(`16px "${fontName(f)}"`, text).then(done, done);
      document.head.append(link);
    }));
  }
  return loading.get(f);
};
// The row's sample comes into view: load both fonts, then draw it in them, no longer greyed. Gives the fonts it asked for.
export function loadPairSample(el) {
  const h = el.dataset.pairH, p = el.dataset.pairP;
  Promise.all([loadFont(h, PAIR_HEADING), loadFont(p, PAIR_PARAGRAPH)]).then(() => el.classList.remove('is-wait'));
  return [h, p];
}
