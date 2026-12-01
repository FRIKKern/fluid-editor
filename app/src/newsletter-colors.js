// Edit Color Theme's Newsletter Block rows (theme-rows.js asks newsletterRow for each changed row): each colours its part of
// every Newsletter in the theme's sections. The "on Background" twins hold for a Newsletter whose Background is on, as the
// Accordion's do. Rows are found inside their group, as names like Background Color come back in other groups.
import { ROW_GROUPS } from './theme-rows-data.js';

const inGroup = (group, name) => {
  let i = 0;
  for (const [g, rows] of ROW_GROUPS) { if (g === group) return rows.includes(name) ? i + rows.indexOf(name) : -1; i += rows.length; }
  return -1;
};
const ON = '.newsletter-block.sqs-background-enabled';
// [row name, part of the Newsletter, property]; each part's row and its "on Background" twin.
const PARTS = [['Title Color', '.newsletter-form-header-title', 'color'], ['Description Color', '.newsletter-form-header-description', 'color'],
  ['Button Background Color', '.newsletter-form-button', 'background'], ['Button Text Color', '.newsletter-form-button', 'color'],
  ['Footnote Color', '.newsletter-form-footnote', 'color']];
const ROWS = Object.fromEntries([
  ...PARTS.map(([name, part, prop]) => [inGroup('Newsletter Block', name), [part, prop]]),
  ...PARTS.map(([name, part, prop]) => [inGroup('Newsletter Block', `${name} on Background`), [`${ON} ${part}`, prop]]),
  [inGroup('Newsletter Block', 'Background Color'), [ON, 'background-color']],
  [inGroup('Newsletter Block', 'Stroke Color'), [ON, 'border-color']],
]);

// Row i at colour c: its rule, or '' for a row that is not the Newsletter's. on(part) names the part in the theme's sections.
export function newsletterRow(i, c, on) {
  const row = ROWS[i];
  return row ? `${on(row[0])} { ${row[1]}: ${c}; }\n` : '';
}
