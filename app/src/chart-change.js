// A published Line Chart's column label with each series' change from the column before (ours, as finance charts read):
// 'Two: A 150 (+30, +25%), B 50 (-10, -17%)'. Up and down are written as plus and minus, never by colour alone. A change from
// 0 gives the number alone; a blank before, or no column before, gives nothing. fmt writes a number as the chart does
// (separators and the Value prefix and suffix); the sign stands before it. These run on the page as source (chart-hover.js),
// so each names only the others.
export const changeOf = (prev, now) => {
  if (prev === null || prev === undefined || prev === '' || now === null || now === undefined || now === '') return null;
  const a = +prev, b = +now;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const by = +(b - a).toPrecision(12);
  return { by, share: a === 0 ? null : Math.round((100 * by) / Math.abs(a)) };
};
// since names the column compared with when it is not the one drawn just before (a zoomed chart): '(+30, +25% since 2023)'.
export const changeWords = (name, prev, now, fmt, since) => {
  const said = `${name ? `${name} ` : ''}${fmt(now)}`, ch = changeOf(prev, now);
  if (!ch) return said;
  const sign = (n) => (n > 0 ? '+' : n < 0 ? '-' : '');
  const parts = [`${sign(ch.by)}${fmt(Math.abs(ch.by))}`];
  if (ch.share !== null) parts.push(`${sign(ch.share)}${Math.abs(ch.share)}%`);
  return `${said} (${parts.join(', ')}${since ? ` since ${since}` : ''})`;
};
// series: [{ name, prev, now, since }], in the legend's order, the hidden ones already left out.
export const labelWithChanges = (column, series, fmt) => `${column}: ${series.map((s) => changeWords(s.name, s.prev, s.now, fmt, s.since)).join(', ')}`;
// The three as page source, in an order where each is declared before it is called.
export const CHART_CHANGE_SOURCE = `const changeOf = ${changeOf};
const changeWords = ${changeWords};
const labelWithChanges = ${labelWithChanges};`;
