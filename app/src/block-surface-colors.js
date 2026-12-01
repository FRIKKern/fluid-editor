// Edit Color Theme's Background Color and Stroke Color rows for blocks drawn with Background or Stroke on (theme-rows.js
// asks surfaceRow for each changed row). Each sets --block-bg or --block-stroke on that kind of block in the theme's
// sections; render.js falls back to them before white and black, and a block's own colour still wins.
import { ROW_GROUPS } from './theme-rows-data.js';

const inGroup = (group, name) => {
  let i = 0;
  for (const [g, rows] of ROW_GROUPS) { if (g === group) return rows.includes(name) ? i + rows.indexOf(name) : -1; i += rows.length; }
  return -1;
};
// [row group, the block's class]. Text, Newsletter, Social Links and Shape have their own variables.
const BLOCKS = [
  ['Accordion Block', '.sqs-block-accordion'],
  ['Quote Block', '.sqs-block-quote'],
  ['Scrolling', '.sqs-block-scrolling'],
  ['Stack', '.stack-block'],
  ['Products: Styles', '.sqs-block-product'],
  ['Donation Block', '.sqs-block-donation'],
];
export const SURFACE_ROWS = {};
for (const [group, cls] of BLOCKS) {
  SURFACE_ROWS[inGroup(group, 'Background Color')] = [cls, '--block-bg'];
  SURFACE_ROWS[inGroup(group, 'Stroke Color')] = [cls, '--block-stroke'];
}
delete SURFACE_ROWS[-1];

// Row i at colour c: a rule for that block in the theme's sections, or ''. on(part) names the part in those sections.
export function surfaceRow(i, c, on) {
  const to = SURFACE_ROWS[i];
  return to ? `${on(to[0])} { ${to[1]}: ${c}; }\n` : '';
}
