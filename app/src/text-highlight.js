// Text Highlight (E4): the words wrapped in <span class="sqsrte-text-highlight"> (text-format.js addHighlight) draw a band
// in the Text group's Text Highlight row for the section's theme, and Text Highlight on Background inside a Text block
// with Background on. Each theme starts from Edit Color Theme's table (theme-rows-data.js); a changed row wins.
// The band's shape is ours, inferred: a thick line just under the words' baseline in the highlight colour, the words' colour
// kept, broken where a letter dips into it (skip-ink), so it never covers a letter. The band was once a gradient over the lower 45 % of
// the words' box. Where the theme's highlight matched the words' colour (About's black heading on its black accent), it hid
// the lower half of each letter at every size and with a reader's text spacing (WCAG 1.4.12). A decoration is laid out
// with the words, so it follows them through wrapping, a reader's spacing and 200 % text.
import { ROW_NAMES, THEME_KEYS, rowValue, rowCss, sections } from './theme-rows.js';

const HIGHLIGHT = ROW_NAMES.indexOf('Text Highlight'), ON_BACKGROUND = ROW_NAMES.indexOf('Text Highlight on Background');
const band = (c) => `text-decoration-line: underline; text-decoration-color: ${c}; text-decoration-thickness: 0.12em; text-underline-offset: 0.08em; text-decoration-skip-ink: auto;`;

export function textHighlightCss(styles, picked = false) {
  let css = '';
  for (const [theme, key] of Object.entries(THEME_KEYS)) {
    const on = (part) => sections(key).map((s) => `${s} ${part}`).join(', ');
    css += `${on('.sqsrte-text-highlight')} { ${band(rowCss(rowValue(styles, picked, theme, HIGHLIGHT)))} }\n`;
    css += `${on('.sqs-block-html.sqs-background-enabled .sqsrte-text-highlight')} { ${band(rowCss(rowValue(styles, picked, theme, ON_BACKGROUND)))} }\n`;
  }
  return css;
}
