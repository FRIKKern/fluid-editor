// Text Highlight (E4): the words wrapped in <span class="sqsrte-text-highlight"> (text-format.js addHighlight) draw a band
// in the Text group's Text Highlight row for the section's theme, and Text Highlight on Background inside a Text block
// with Background on. Each theme starts from Edit Color Theme's table (theme-rows-data.js); a changed row wins.
// The band's shape is ours, inferred: the lower part of the line, carried across line breaks, the words' colour kept.
//
// Readable over its band (ours; WCAG 1.4.3, and 1.4.12, where a reader's spacing or 200 % text moves the words): the
// band lies on the lower 45 % of each letter, so a text row whose colour is too close to its theme's band colour loses
// the lower half of its letters. The table's own pairs do that: About's hero heading is black on a black band (1:1). For
// each theme and each text row (Heading 1 to 4, Paragraph 1 to 3, and their "on Background" rows) the words are held to
// 4.5:1 over the band, headings too: their size follows the window, so one can be under WCAG's large text. A pair under it gets
// a tint: the band's colour mixed towards white or black, the least that reaches the line. A pair no tint can bring
// there (words too see-through) gets a line under the words instead, which skips their ink. A pair already readable
// keeps the band exactly as before: its rule is not touched. Checked against the theme's rows, so a colour set on the
// words themselves (Text Color) is outside it.
import { ROW_NAMES, THEME_KEYS, rowValue, rowCss, sections, contrastOf } from './theme-rows.js';
import { VARS, BASE_VARS, resolveSiteStyles } from './site-style-packs.js';
import { hslToRgb } from './color-math.js';

const at = (name) => ROW_NAMES.indexOf(name);
const HIGHLIGHT = at('Text Highlight'), ON_BACKGROUND = at('Text Highlight on Background');
const SECTION_BG = at('Section Background'), TEXT_BG = at('Background Color');
const band = (c) => `background-image: linear-gradient(transparent 55%, ${c} 55%); -webkit-box-decoration-break: clone; box-decoration-break: clone;`;
const ON_BG = '.sqs-block-html.sqs-background-enabled';
// The words a band can sit in: [row, its part of the section (as theme-rows.js colours it)], each held to LINE.
export const LINE = 4.5;
const WORDS = [['Heading 1', 'h1'], ['Heading 2', 'h2'], ['Heading 3', 'h3'], ['Heading 4', 'h4'],
  ['Paragraph 1', '.sqsrte-large'], ['Paragraph 2', 'p:not(.sqsrte-large):not(.sqsrte-small)'], ['Paragraph 3', '.sqsrte-small']];
// Under the words, a line in the band's colour that skips their ink (the fallback).
const under = (c) => `background-image: none; text-decoration-line: underline; text-decoration-color: ${c}; text-decoration-thickness: 0.12em; text-underline-offset: 0.08em; text-decoration-skip-ink: auto;`;

const rgbOf = (val, v) => (val.rgb ? val.rgb : hslToRgb(v[val.role] || '0,0%,0%'));
const blend = (val, v, base) => { const c = rgbOf(val, v), a = val.a ?? 1; return c.map((x, i) => x * a + base[i] * (1 - a)); };

// The band for one pair: null when the words already reach their line over it; else { tint, ratio } or { under }.
export function readableBand(words, bandVal, back, v, line = LINE) {
  if (contrastOf(words, bandVal, v, back) >= line) return null;
  const drawn = blend(bandVal, v, blend(back, v, [255, 255, 255]));
  for (let t = 0.02; t <= 1.0001; t += 0.02) {
    for (const end of [[255, 255, 255], [0, 0, 0]]) {
      const tint = drawn.map((x, i) => Math.round(x * (1 - t) + end[i] * t));
      const ratio = contrastOf(words, { rgb: tint, a: 1 }, v, back);
      if (ratio >= line + 0.05) return { tint, ratio }; // a little over, so a browser's rounding of the colours stays over
    }
  }
  return { under: rowCss(bandVal) };
}

// Every theme's pairs under their line, as [theme, row name, on Background, readableBand's answer]: for the CSS and checks.
export function highlightPairs(styles, picked = false) {
  const { vars } = resolveSiteStyles(styles);
  const v = Object.fromEntries(VARS.map((k, i) => [k, (vars || BASE_VARS)[i]]));
  const out = [];
  for (const theme of Object.keys(THEME_KEYS)) {
    const val = (i) => rowValue(styles, picked, theme, i);
    for (const onBg of [false, true]) {
      // On Background, the band and words sit on the Text block's fill (Background Color), over the section's.
      const bandVal = val(onBg ? ON_BACKGROUND : HIGHLIGHT);
      const back = onBg ? { rgb: blend(val(TEXT_BG), v, blend(val(SECTION_BG), v, [255, 255, 255])), a: 1 } : val(SECTION_BG);
      for (const [name, part] of WORDS) {
        const fix = readableBand(val(at(onBg ? `${name} on Background` : name)), bandVal, back, v);
        if (fix) out.push([theme, name, onBg, fix, part]);
      }
    }
  }
  return out;
}

export function textHighlightCss(styles, picked = false) {
  let css = '';
  for (const [theme, key] of Object.entries(THEME_KEYS)) {
    const on = (part) => sections(key).map((s) => `${s} ${part}`).join(', ');
    css += `${on('.sqsrte-text-highlight')} { ${band(rowCss(rowValue(styles, picked, theme, HIGHLIGHT)))} }\n`;
    css += `${on('.sqs-block-html.sqs-background-enabled .sqsrte-text-highlight')} { ${band(rowCss(rowValue(styles, picked, theme, ON_BACKGROUND)))} }\n`;
  }
  // After the bands, at the same weight (:where adds none), so a fix wins only for its own words.
  for (const [theme, , onBg, fix, part] of highlightPairs(styles, picked)) {
    const rule = fix.under ? under(fix.under) : band(`rgba(${fix.tint.join(', ')}, 1)`);
    css += `${sections(THEME_KEYS[theme]).map((s) => `${s}${onBg ? ` ${ON_BG}` : ''} :where(${part}) .sqsrte-text-highlight`).join(', ')} { ${rule} }\n`;
  }
  return css;
}
