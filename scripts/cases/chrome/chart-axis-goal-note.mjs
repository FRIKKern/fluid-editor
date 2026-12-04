// scripts/cases/chrome/chart-axis-goal-note.mjs: a Goal widens a chart's value axis (render.js axisWithGoal), so when it moves
// a typed Axis Start or Axis End past the values, the note under that field names the Goal (chart-y-range.js axisRangeRows).
import { axisRangeRows } from '../../../app/src/chart-y-range.js';

export default function ({ errors }) {
  const helps = (rows) => rows.filter((r) => r.k === 'help');
  const under = (rows, name) => { const at = rows.find((r) => r.k === 'label' && r.text === name).y; return helps(rows).filter((r) => r.y === at + 66); };
  const bar = { type: 'Bar Chart', data: [['', ''], ['a', '100']], yEnd: '120' };
  const withGoal = axisRangeRows(bar, { value: 150 });
  const end = under(withGoal, 'Axis End');
  if (end.length !== 1 || !/150/.test(end[0].text)) errors.push(`chart-axis-goal-note: Goal 150 past Axis End 120 gives the help rows ${JSON.stringify(helps(withGoal))}, wanted one under Axis End naming 150`);
  const none = helps(axisRangeRows(bar));
  if (none.length) errors.push(`chart-axis-goal-note: without a goal, Axis End 120 over values up to 100 gives help rows ${JSON.stringify(none)}`);
  const under120 = helps(axisRangeRows(bar, { value: 110 }));
  if (under120.length) errors.push(`chart-axis-goal-note: Goal 110 inside Axis End 120 gives help rows ${JSON.stringify(under120)}`);
  const low = axisRangeRows({ type: 'Bar Chart', data: [['', ''], ['a', '50'], ['b', '100']], yStart: '40' }, { value: 20 });
  const start = under(low, 'Axis Start');
  if (start.length !== 1 || !/20/.test(start[0].text)) errors.push(`chart-axis-goal-note: Goal 20 under Axis Start 40 gives the help rows ${JSON.stringify(helps(low))}, wanted one under Axis Start naming 20`);
}
