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
// The indexes that get a label, in order, and the distinct low value to place below its mark. Ties all get a label.
export function markSelection(values, which) {
  const indices = values.map((_, i) => i);
  if (which === 'last') return { indices: indices.slice(-1) };
  if (which !== 'extremes' && which !== 'highest') return { indices };
  let hi = -Infinity, lo = Infinity;
  for (const v of values) { hi = Math.max(hi, v); lo = Math.min(lo, v); }
  const extremes = which === 'extremes';
  return {
    indices: indices.filter((i) => values[i] === hi || (extremes && values[i] === lo)),
    low: extremes && lo !== hi ? lo : undefined,
  };
}

export const pickedMarks = (values, which) => markSelection(values, which).indices;
