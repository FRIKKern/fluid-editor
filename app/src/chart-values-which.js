// Show Values' Values choice (ours, not on the oracle): which marks get their value written (chart-values.js). Each pair is
// the name the Design tab lists and the key chartOf carries. All writes every mark; Last each series' last bar or point;
// Highest and lowest each series' largest and smallest; Highest its largest alone. A Pie Chart lists All and Highest only.
export const VALUE_PICKS = [['All', 'all'], ['Last', 'last'], ['Highest and lowest', 'extremes'], ['Highest', 'highest']];
export const PIE_PICKS = VALUE_PICKS.filter(([, k]) => k === 'all' || k === 'highest').map(([n]) => n);
// The stored name as a key; a name the chart type does not list is All.
export const valuePickOf = (name, type) => {
  const k = VALUE_PICKS.find(([n]) => n === name)?.[1] ?? 'all';
  return type === 'Pie Chart' && k !== 'highest' ? 'all' : k;
};
// The indexes of one series' values that get a label, in order. Ties all get theirs; no values, no labels.
export function pickedMarks(values, which = 'all') {
  const all = values.map((_, i) => i);
  if (which === 'last') return all.slice(-1);
  if (which !== 'extremes' && which !== 'highest') return all;
  const hi = Math.max(...values), lo = Math.min(...values);
  return all.filter((i) => values[i] === hi || (which === 'extremes' && values[i] === lo));
}
