// Text Highlight (E4): the words wrapped in <span class="sqsrte-text-highlight"> (text-format.js addHighlight) draw a band
// in the Text group's Text Highlight row for the section's theme, and Text Highlight on Background inside a Text block
// with Background on. Each theme starts from Edit Color Theme's table (theme-rows-data.js); a changed row wins.
// The band's shape is ours, inferred: the lower part of the line, carried across line breaks, the words' colour kept.
import { ROW_NAMES, THEME_KEYS, rowValue, rowCss, sections } from './theme-rows.js';

const HIGHLIGHT = ROW_NAMES.indexOf('Text Highlight'), ON_BACKGROUND = ROW_NAMES.indexOf('Text Highlight on Background');
const band = (c) => `background-image: linear-gradient(transparent 55%, ${c} 55%); -webkit-box-decoration-break: clone; box-decoration-break: clone;`;

export function textHighlightCss(styles, picked = false) {
  let css = '';
  for (const [theme, key] of Object.entries(THEME_KEYS)) {
    const on = (part) => sections(key).map((s) => `${s} ${part}`).join(', ');
    css += `${on('.sqsrte-text-highlight')} { ${band(rowCss(rowValue(styles, picked, theme, HIGHLIGHT)))} }\n`;
    css += `${on('.sqs-block-html.sqs-background-enabled .sqsrte-text-highlight')} { ${band(rowCss(rowValue(styles, picked, theme, ON_BACKGROUND)))} }\n`;
  }
  return css;
}
