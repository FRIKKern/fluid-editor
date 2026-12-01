// A Text block's Drop Cap (ours, not read on the oracle): the first letter of the block's first paragraph set large, sunk
// into 2, 3 or 4 lines (3 to start), in the text's colour, in the Heading or the Paragraph font of Site Styles (Heading to
// start). A block that opens with a heading, a list or nothing draws none: the rule takes only a first child that is a <p>.
// A quote mark before the letter goes with it (::first-letter takes the punctuation), and the word stays whole in the
// text, so a screen reader reads it as one. Kept in the block's desktop design and drawn in every layout, the phone's too.
// Style (drop-cap-style.js): Plain, Accent, Boxed or Outlined, Plain to start.
import { resolveSiteStyles, fontFamilyCss, VARS, BASE_VARS } from './site-style-packs.js';
import { DROP_STYLES, dropStyleOf, dropStyleCss } from './drop-cap-style.js';

export const DROP_LINES = [2, 3, 4];
export const dropCapOf = (d) => {
  if (!d?.dropCap) return null;
  const n = Number(d.dropLines);
  return { lines: DROP_LINES.includes(n) ? n : 3, font: d.dropFont === 'paragraph' ? 'paragraph' : 'heading', style: dropStyleOf(d.dropStyle) };
};

// The heading font in force: Fonts > Headings, else the font pack's or theme's, else none (headings draw in the body's).
function headingFont(styles) {
  const h = styles?.type?.h, pack = resolveSiteStyles(styles).font;
  const fam = h?.family ? fontFamilyCss(h.family) : pack?.h ? `"${pack.h}", sans-serif` : '';
  const weight = h?.weight || pack?.hw || '';
  return (fam ? ` font-family: ${fam};` : '') + (weight ? ` font-weight: ${weight};` : '');
}

// The block's <style>. The size is the lines' height, so a browser without initial-letter floats a letter as tall.
export function dropCapCss(b, styles) {
  const c = b.type === 'text' ? dropCapOf(b.design) : null;
  if (!c) return '';
  const at = `.fe-block-${b.id} .sqs-html-content > p:first-child::first-letter`;
  const font = c.font === 'heading' ? headingFont(styles) : '';
  const vars = resolveSiteStyles(styles).vars || BASE_VARS, look = dropStyleCss(c.style, Object.fromEntries(VARS.map((k, i) => [k, vars[i]])));
  return `<style class="fe-drop-cap">${at} { color: inherit; font-size: calc(${c.lines} * var(--body-font-line-height, 1.5em));${font}${look} }`
    + ` @supports (initial-letter: 1) or (-webkit-initial-letter: 1) { ${at} { -webkit-initial-letter: ${c.lines}; initial-letter: ${c.lines}; margin-right: .1em; } }`
    + ` @supports not ((initial-letter: 1) or (-webkit-initial-letter: 1)) { ${at} { float: left; line-height: .8; margin: .08em .1em 0 0; } }</style>`;
}

// The Design tab's rows: the Drop Cap switch, and with it on, Lines, Font and Style, as Stroke's rows show only with a stroke.
export function dropCapRows(d) {
  const c = dropCapOf(d);
  const row = `<div class="sp-row"><span class="sp-label">Drop Cap</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-design="dropCap" aria-label="Drop Cap" ${c ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  if (!c) return row;
  const seg = (key, v, label, on, text) => `<button type="button" role="radio" class="sp-seg sp-txt${on ? ' is-on' : ''}" aria-checked="${on}" data-dset="${key}" data-v="${v}" aria-label="${label}">${text}</button>`;
  const lines = DROP_LINES.map((n) => seg('dropLines', n === 3 ? '' : n, `${n} lines`, c.lines === n, n)).join('');
  const fonts = seg('dropFont', '', 'Heading font', c.font === 'heading', 'Heading') + seg('dropFont', 'paragraph', 'Paragraph font', c.font === 'paragraph', 'Paragraph');
  const looks = DROP_STYLES.map(([k, n]) => seg('dropStyle', k === 'plain' ? '' : k, `${n} drop cap`, c.style === k, n)).join('');
  return row + `<div class="sp-row"><span class="sp-label">Lines</span><span class="sp-ctl" role="radiogroup" aria-label="Drop Cap lines">${lines}</span></div>`
    + `<div class="sp-row"><span class="sp-label">Font</span><span class="sp-ctl" role="radiogroup" aria-label="Drop Cap font">${fonts}</span></div>`
    + `<div class="sp-row"><span class="sp-label">Style</span><span class="sp-ctl" role="radiogroup" aria-label="Drop Cap style">${looks}</span></div>`;
}
