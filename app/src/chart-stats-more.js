// Two more values on Chart Data's totals line (chart-stats.js): each series' Median and its Change from the first row to the
// last, in per cent. Pure, and nothing stored: they follow the typed cells as the line's other values do.

// The middle value, or the mean of the two middle ones; null with no numbers.
export function medianOf(values) {
  const nums = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b), mid = nums.length >> 1;
  if (!nums.length) return null;
  if (nums.length % 2) return nums[mid];
  const a = nums[mid - 1], b = nums[mid], sum = a + b;
  return Number.isFinite(sum) ? sum / 2 : a / 2 + b / 2;
}

// The last value against the first, as { pct, dir } (pct a whole per cent, dir 'up', 'down' or 'flat'); null when there
// are fewer than two values, the first is 0, either end is not a number or the percentage is out of range.
export function changeOf(values) {
  const first = values[0], last = values.at(-1);
  if (values.length < 2 || !Number.isFinite(first) || !Number.isFinite(last) || first === 0) return null;
  const delta = last - first, base = Math.abs(first);
  const pct = Math.round(100 * (Number.isFinite(delta) ? delta / base : last / base - first / base)) || 0;
  if (!Number.isFinite(pct)) return null;
  return { pct, dir: pct > 0 ? 'up' : pct < 0 ? 'down' : 'flat' };
}

// more: { median, change } of one series, median already written ('60' or '–'). Two rows, so a narrow column never squeezes
// them onto one; the arrow is not read, the label and the signed per cent are.
export const moreStatsHtml = (more) => {
  const c = more.change, arrow = c?.dir === 'up' ? '▲' : c?.dir === 'down' ? '▼' : '';
  const pct = !c ? '–' : `${c.pct > 0 ? '+' : c.pct < 0 ? '−' : ''}${Math.abs(c.pct)}%`;
  return `<span>Median ${more.median}</span><span>Change ${arrow ? `<span aria-hidden="true">${arrow}</span> ` : ''}${pct}</span>`;
};
