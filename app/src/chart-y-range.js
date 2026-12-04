// A Bar or Line Chart's value axis (ours, not on the oracle beyond the Line Chart's own axis): the Design tab's Axis Start and
// Axis End. Empty is Auto, as before. A typed Start at or under the lowest value, or End at or over the highest, is used as is;
// one past the values (a Start of 98 over a lowest 95) is moved to the value, and the field says so under it. The step is the
// smallest nice step (1, 2, 2.5 or 5 times a power of ten) that draws at most 7 ticks; an Auto end with a typed one moves
// out to the next tick past its value. Pure: render.js chartHtml takes its axis from axisRange, dialogs.js its rows.

const NICE_STEPS = [1, 2, 4, 5, 8];
// A Line Chart's own axis with both fields empty (CAP-T12YSCALE.json, the rule in CAP-T12YSCALE-REFIT2-PREDICTED.json).
export function lineAxis(vals) {
  const lo = Math.min(...vals), hi = Math.max(...vals);
  // Equal values: from 0 up past them, or, when they are below 0, from a step below them up to 0 (inferred).
  if (!(hi > lo)) {
    const t = hi < 0 ? -hi : Math.max(1, hi), s = 10 ** Math.floor(Math.log10(t)), past = +((Math.floor(t / s) + 1) * s).toPrecision(12);
    return hi < 0 ? [-past, 0, s] : [0, past, s];
  }
  const u = 10 ** Math.floor(Math.log10(hi - lo)), on = (v, s) => Math.abs(v / s - Math.round(v / s)) < 1e-6;
  const nice = (s) => { const e = 10 ** Math.floor(Math.log10(s) + 1e-9); return NICE_STEPS.includes(+(s / e).toFixed(6)); };
  const from = Math.floor(lo / u) * u;
  const top = Math.ceil(hi / u) * u;
  for (let to = top; to <= top + 20 * u + u / 2; to += u) for (let n = 7; n >= 1; n--) { const s = (to - from) / n; if (nice(s) && on(from, s) && on(to, s)) return [from, to, s]; }
  // No nice step sits on both ends (30 to 120, 3 to 12): the start moves down to a multiple of the smallest nice step that
  // spans the values in at most 7 steps.
  for (let e = u / 10; ; e *= 10) for (const k of NICE_STEPS) {
    const s = k * e, f = Math.floor(lo / s + 1e-9) * s, t = Math.ceil(hi / s - 1e-9) * s;
    if (Math.round((t - f) / s) <= 7) return [+f.toPrecision(12), +t.toPrecision(12), +s.toPrecision(12)];
  }
}

// A field's number, or null for Auto (empty, spaces or not a number).
export const axisNumber = (v) => (v == null || String(v).trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));
export const hasAxisRange = (c) => c.type !== 'Pie Chart' && (axisNumber(c.yStart) != null || axisNumber(c.yEnd) != null);

const RANGE_STEPS = [1, 2, 2.5, 5];
const fix = (v) => +v.toPrecision(12);
// [from, to, step] for the values with Start and End as typed ('' for Auto). The array's notes say why a typed end moved:
// { start: 'Lowest value is 95', end: '' }.
export function axisRange(values, start, end) {
  const vals = values.length ? values : [0], lo = Math.min(...vals), hi = Math.max(...vals);
  let S = axisNumber(start), E = axisNumber(end);
  const notes = { start: S != null && S > lo ? `Lowest value is ${lo}` : '', end: E != null && E < hi ? `Highest value is ${hi}` : '' };
  if (S == null && E == null) return Object.assign(lineAxis(vals), { notes });
  if (S != null) S = Math.min(S, lo);
  if (E != null) E = Math.max(E, hi);
  // Every value on the typed end: the axis runs its size (at least 1) away from it, so it is never flat.
  let lo2 = lo, hi2 = hi;
  if (!((E ?? hi) > (S ?? lo))) { const d = Math.max(1, Math.abs(S ?? E)); if (E == null) hi2 = S + d; else if (S == null) lo2 = E - d; else E = S + d; }
  const span = (E ?? hi2) - (S ?? lo2);
  for (let e = 10 ** (Math.floor(Math.log10(span)) - 1); ; e *= 10) for (const k of RANGE_STEPS) {
    const s = fix(k * e), f = fix(S ?? Math.floor(lo2 / s + 1e-9) * s), t = fix(E ?? f + Math.ceil((hi2 - f) / s - 1e-9) * s);
    if (Math.floor((t - f) / s + 1e-6) + 1 <= 7) return Object.assign([f, t, s], { notes });
  }
}

// The Design tab's rows under the axis titles (dialogs.js expands { k: 'axisrange' } with these), at 628 on a Bar Chart and
// under the Line rows on a Line Chart. Each field is one undo step, as every dialog field. A moved end's note sits under its field.
// A Goal ({ value } from chart-goal.js goalOf, or null) is one more value the axis holds (render.js): past a typed end and the
// values, it is what moves that end, and the note says so ('Goal is 150').
export function axisRangeRows(c, goal = null) {
  const vals = c.data.slice(1).flatMap((r) => r.slice(1).map((v) => Number(v) || 0));
  const { notes } = axisRange(vals, c.yStart, c.yEnd), y = c.type === 'Line Chart' ? 804 : 628;
  const S = axisNumber(c.yStart), E = axisNumber(c.yEnd), g = goal?.value, has = vals.length ? vals : [0];
  if (g != null && S != null && g < Math.min(S, ...has)) notes.start = `Goal is ${g}`;
  if (g != null && E != null && g > Math.max(E, ...has)) notes.end = `Goal is ${g}`;
  const one = (at, name, key, note) => [
    { k: 'label', y: at, text: name, axes: true },
    { k: 'field', y: at + 22, key, name, placeholder: 'Auto', axes: true },
    ...(note ? [{ k: 'help', y: at + 66, text: note, axes: true }] : []),
  ];
  return [...one(y, 'Axis Start', 'chartAxisStart', notes.start), ...one(y + 110, 'Axis End', 'chartAxisEnd', notes.end)];
}
