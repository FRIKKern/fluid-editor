// Edit Color Theme's rows for the Quote, Line, Shape, Menu, Social Links and Scrolling blocks (theme-rows.js asks blockRow
// for each changed row): each colours its part of every such block in the theme's sections. An "on Background" twin holds
// for a block whose Background is on. Shape and Social take a variable: a block's own fill, stroke or background wins.
import { ROW_GROUPS } from './theme-rows-data.js';

const inGroup = (group, name) => {
  let i = 0;
  for (const [g, rows] of ROW_GROUPS) { if (g === group) return rows.includes(name) ? i + rows.indexOf(name) : -1; i += rows.length; }
  return -1;
};
const QUOTE = '.sqs-block-quote.sqs-background-enabled', SCROLL = '.sqs-block-scrolling.sqs-background-enabled';
// The Scrolling words are drawn in the svg (marquee.js); on a phone the hidden words show instead (site.css).
const words = (kind, on = '') => [[`${on}${on ? ' ' : ''}.marquee${kind} .marquee-svg-text`, 'fill'], [`${on}${on ? ' ' : ''}.marquee${kind} .marquee-text`, 'color']];
const HEADING = ':not(.is-paragraph)', PARAGRAPH = '.is-paragraph';
// [group, row] -> a variable name for the theme's sections, or a list of [part, property].
const TABLE = [
  ['Quote Block', 'Text', [['.sqs-quote-block-contents blockquote', 'color'], ['.sqs-quote-block-contents .fe-quote-share', 'color']]],
  ['Quote Block', 'Source', [['.sqs-quote-block-contents .source', 'color']]],
  ['Quote Block', 'Text Color on Background', [[`${QUOTE} .sqs-quote-block-contents blockquote`, 'color'], [`${QUOTE} .sqs-quote-block-contents .fe-quote-share`, 'color']]],
  ['Quote Block', 'Source Color on Background', [[`${QUOTE} .sqs-quote-block-contents .source`, 'color']]],
  ['Line Block', 'Line Color', [['.sqs-block-horizontalrule hr', 'background'], ['.sqs-block-horizontalrule .fe-line', 'color']]],
  ['Shape Block', 'Background Color', '--shape-theme-fill'],
  ['Shape Block', 'Stroke Color', '--shape-theme-stroke'],
  ['Menu Block', 'Menu Nav Color', [['.menu-select-labels', 'color']]],
  ['Menu Block', 'Menu Title', [['.menu-section-title', 'color']]],
  ['Menu Block', 'Menu Item Title', [['.menu-item-title', 'color']]],
  ['Menu Block', 'Menu Item Description', [['.menu-item-description', 'color']]],
  ['Menu Block', 'Menu Item Price', [['.menu-item-price-bottom', 'color']]],
  ['Social Links Block', 'Background Color', '--social-bg'],
  ['Social Links Block', 'Stroke Color', '--social-stroke'],
  ['Social Links Block', 'Main Color', [['.sqs-block-socialaccountlinks-v2 .sqs-svg-icon--wrapper', 'color']]],
  ['Social Links Block', 'Secondary Color (Solid Style Only)', [['.social-icons-style-solid .sqs-use--icon', 'fill']]],
  ['Scrolling', 'Heading Color', words(HEADING)],
  ['Scrolling', 'Paragraph Color', words(PARAGRAPH)],
  ['Scrolling', 'Heading Color on Background', words(HEADING, SCROLL)],
  ['Scrolling', 'Paragraph Color on Background', words(PARAGRAPH, SCROLL)],
];
const ROWS = Object.fromEntries(TABLE.map(([g, name, to]) => [inGroup(g, name), to]));

// Row i at colour c: [declarations for the theme's sections, rules of its own]. on(part) names the part in the theme's sections.
export function blockRow(i, c, on) {
  const to = ROWS[i];
  if (!to) return ['', ''];
  if (typeof to === 'string') return [` ${to}: ${c};`, ''];
  return ['', to.map(([part, prop]) => `${on(part)} { ${prop}: ${c}; }\n`).join('')];
}
