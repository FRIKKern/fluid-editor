// scripts/cases/chrome/scout7-fit.mjs: scout 7 on main 8488a534, slices 5, 7, 9 and 10 (ours). Read from editor-shell.css:
// - slice 10: the Block Editor's picture and video size lines read 4.5:1 or more on their #f2f2f2 (was #6f6f6f, 4.49:1;
//   WCAG 1.4.3);
// - slice 9: Layers' Previous and Next section buttons are 24 by 24 or more (was 20 by 20; WCAG 2.5.8);
// - slice 5: under 768 px Layers stops above the stage's foot, 500 tall at most (was 500 tall from under the section's
//   Layers button, 62 px past a 390 by 844 window), and the section's card is hidden while Layers is open;
// - slice 7: under 768 px the Site Styles cards are as wide as the sheet, and Miscellaneous, Links and Custom CSS are
//   44 px tall (were 16 px, in cards 72 px short of the sheet's right).
// The browser half, as drawn at 390 and 1440: chrome-check fit-scout7.mjs.
import { readFileSync } from 'node:fs';
import { placeholderRatio } from '../../lib/placeholder-contrast.mjs';

const css = readFileSync(new URL('../../../app/src/editor-shell.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rgb = (v) => {
  const m = /^#([0-9a-f]{6})$/i.exec(String(v || '').trim());
  return m ? `rgb(${[0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).join(', ')})` : null;
};
// The rules at the top level, and those inside each '@media (max-width: 767.98px)' block.
const phoneText = (() => {
  let out = '';
  for (let at = css.indexOf('@media (max-width: 767.98px)'); at >= 0; at = css.indexOf('@media (max-width: 767.98px)', at + 1)) {
    let i = css.indexOf('{', at) + 1;
    for (let depth = 1, j = i; j < css.length; j++) {
      if (css[j] === '{') depth++;
      if (css[j] === '}' && --depth === 0) { out += css.slice(i, j) + '\n'; break; }
    }
  }
  return out;
})();
const topText = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
const rulesOf = (text) => [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
const prop = (rules, sel, name) => rules.filter((r) => r.sel.split(',').some((s) => s.trim() === sel))
  .map((r) => new RegExp(`(?:^|;|\\s)${name}\\s*:\\s*([^;]+)`).exec(r.body)?.[1]?.trim()).filter(Boolean).at(-1);

export default ({ errors }) => {
  const top = rulesOf(topText), phone = rulesOf(phoneText);
  const say = (what) => errors.push(`scout 7: ${what}`);

  for (const [what, sel, ground] of [['the picture size line', '.bp-pic-kind', '.bp-pic'], ['the video length line', '.bp-vid-meta', '.bp-vid']]) {
    const a = rgb(prop(top, sel, 'color')), b = rgb(prop(top, ground, 'background'));
    if (!a || !b) { say(`${what}: colours not read`); continue; }
    const q = placeholderRatio(a, b);
    if (q < 4.5) say(`${what} is ${q}:1 (${a} on ${b}), under 4.5:1 (WCAG 1.4.3)`);
  }

  for (const name of ['width', 'height']) {
    const v = parseFloat(prop(top, '.lp-walk-btn', name));
    if (!(v >= 24)) say(`Layers' Previous and Next section buttons are ${v} px in ${name}, under 24 (WCAG 2.5.8)`);
  }

  const lp = (name) => prop(phone, '.lp-panel', name);
  if (lp('height') !== 'auto' || lp('max-height') !== '500px' || !/^\d+px$/.test(lp('bottom') || '')) {
    say(`under 768 px Layers is not held above the stage's foot (height ${lp('height')}, max-height ${lp('max-height')}, bottom ${lp('bottom')})`);
  }
  const card = phone.find((r) => /#layers-panel:not\(\[hidden\]\)\)/.test(r.sel) && /\.sc-card$/.test(r.sel));
  if (!card || !/visibility\s*:\s*hidden|display\s*:\s*none/.test(card.body)) say('under 768 px the section card is still drawn while Layers is open');

  if (prop(phone, '.ss-misc', 'min-height') !== '44px' || prop(phone, '.ss-misc', 'width') !== '100%') {
    say(`under 768 px Miscellaneous, Links and Custom CSS are not 44 px rows across the sheet (min-height ${prop(phone, '.ss-misc', 'min-height')}, width ${prop(phone, '.ss-misc', 'width')})`);
  }
  if (prop(phone, '.site-styles > .ss-card', 'width') !== '100%' || prop(phone, '.ss-row > .ss-card', 'flex') !== '1') {
    say('under 768 px the Site Styles cards are not as wide as the sheet');
  }
};
