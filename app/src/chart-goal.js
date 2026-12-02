// A Bar or Line Chart's Goal line (ours, not on the oracle): the Design tab's Goal, a number (empty draws none), and Goal Label
// ('Goal'). With a value the chart draws a dashed line across its plot at it, in the palette's darkest colour, its label and
// value at the right end ('Goal $250', with the Value prefix and suffix). The value axis grows to hold it. A flipped Bar Chart
// keeps its value axis upright, so the line runs across it the same way. A Pie has no value axis: its Goal rows are greyed.
// Pure, no imports from dialogs.js: dialogs.js reads GOAL_DEFAULTS and goalRows, render.js chartHtml the rest.
import { fullNumber } from './chart-numbers.js';
import { withUnit, unitHtml } from './chart-units.js';

export const GOAL_DEFAULTS = { chartGoal: '', chartGoalLabel: 'Goal' };
const numberOf = (v) => (v == null || String(v).trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));

// { value, label } for a block with a Goal, or null.
export function goalOf(b) {
  const value = numberOf(b?.chartGoal ?? GOAL_DEFAULTS.chartGoal);
  return value == null ? null : { value, label: String(b?.chartGoalLabel ?? GOAL_DEFAULTS.chartGoalLabel) };
}

// The values the value axis must hold: the chart's, and the goal's when there is one.
export const axisWithGoal = (values, goal) => (goal ? [...values, goal.value] : values);

// The palette's darkest colour, by luminance of its rgb() swatches.
export function darkestOf(pal) {
  const lum = (s) => { const [r, g, b] = (String(s).match(/\d+(\.\d+)?/g) || [0, 0, 0]).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  return pal.reduce((a, s) => (lum(s) < lum(a) ? s : a), pal[0]);
}

const textOf = (goal, unit) => `${goal.label ? `${goal.label} ` : ''}${withUnit(fullNumber(goal.value), unit)}`;
// What the plot's name adds: '; Goal $250'.
export const goalDescription = (goal, unit) => (goal ? `; ${textOf(goal, unit)}` : '');

// The line from L to R at y, and its words right-aligned just above it at R; under it when above would leave the picture.
export function goalLineSvg(y, L, R, goal, unit, colour = '#000') {
  const words = `${goal.label ? `${unitHtml(goal.label)} ` : ''}${unitHtml(fullNumber(goal.value), unit)}`;
  return `<path d="M${L} ${y}H${R}" fill="none" stroke="${colour}" stroke-width="1.5" stroke-dasharray="6 4" class="fe-chart-goal"/>`
    + `<text x="${R}" y="${y - 5 < 16 ? y + 17 : y - 5}" text-anchor="end" style="fill:${colour};fill-opacity:1" class="fe-chart-text fe-chart-goal-text">${words}</text>`;
}

// The Design tab's two rows under Value suffix; on a Pie they are greyed (out).
export function goalRows(c, donut) {
  const y = c.type === 'Pie Chart' ? (donut ? 716 : 672) : c.type === 'Line Chart' ? 1200 : 1024, out = c.type === 'Pie Chart';
  return [
    { k: 'label', y, text: 'Goal', out },
    { k: 'field', y: y + 22, key: 'chartGoal', name: 'Goal', placeholder: 'None', out },
    { k: 'label', y: y + 88, text: 'Goal Label', out },
    { k: 'field', y: y + 110, key: 'chartGoalLabel', name: 'Goal Label', out },
  ];
}
