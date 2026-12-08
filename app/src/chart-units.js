// A Chart's value unit (ours, not on the oracle): the Design tab's Value prefix and Value suffix, up to 6 characters each
// ($, EUR , %, kg). Every number a visitor reads takes them: the value axis ticks ($1.5K, 40%), Show Values, the marks' words
// (hover, the arrow keys, the plot's name) and the Show data table's value cells. A Pie's share keeps its own % and the unit
// goes on the value ('New York: $150 (27%)'). Download CSV, Copy table and the editor's Chart Data grid keep the bare numbers.
// Empty boxes draw the chart as before. withUnit gives plain text; unitHtml escapes it for markup.
export const UNIT_MAX = 6;
export const unitOf = (v) => String(v ?? '').slice(0, UNIT_MAX).replace(/[\uD800-\uDBFF]$/, '');
export const withUnit = (text, c) => `${c?.prefix || ''}${text}${c?.suffix || ''}`;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const unitHtml = (text, c) => esc(withUnit(text, c));
// Published overlays read the configured units directly, since the number itself may contain an exponent.
export const unitAttributes = ({ prefix, suffix }) => [
  ['data-unit-prefix', prefix], ['data-unit-suffix', suffix],
].map(([attr, unit]) => unit ? ` ${attr}="${esc(unit)}"` : '').join('');
// The two Design rows, under the rows each type shows: a Pie's Donut (and its Hole), or a Bar's or Line's Axis End.
export function unitRows(c, donut) {
  const y = c.type === 'Pie Chart' ? (donut ? 540 : 496) : c.type === 'Line Chart' ? 1024 : 848;
  const one = (at, name, key) => [{ k: 'label', y: at, text: name }, { k: 'field', y: at + 22, key, name, max: UNIT_MAX }];
  return [...one(y, 'Value prefix', 'chartPrefix'), ...one(y + 88, 'Value suffix', 'chartSuffix')];
}
