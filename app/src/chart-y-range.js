// A Bar or Line Chart's value axis (ours, not on the oracle beyond the Line Chart's own axis): the Design tab's Axis Start and
// Axis End. Empty is Auto, as before. A typed Start at or under the lowest value, or End at or over the highest, is used as is;
// one past the values (a Start of 98 over a lowest 95) is moved to the value, and the field says so under it. The step is the
// smallest nice step (1, 2, 2.5 or 5 times a power of ten) that draws at most 7 ticks; an Auto end with a typed one moves
// out to the next tick past its value. Pure: render.js chartHtml takes its axis from axisRange, dialogs.js its rows.

const NICE_STEPS = [1, 2, 4, 5, 8];
const fix = (v) => +v.toPrecision(12);
const boundsOf = (values) => {
  let lo = Infinity, hi = -Infinity;
  for (const v of values ?? []) {
    const n = Number(v);
    if (Number.isFinite(n)) { lo = Math.min(lo, n); hi = Math.max(hi, n); }
  }
  return lo === Infinity ? [0, 0] : [lo, hi];
};
const spanOf = (lo, hi) => {
  const d = hi - lo;
  return d > 0 && Number.isFinite(d) ? d : Math.max(Math.abs(lo), Math.abs(hi)) || 1;
};
const unitOf = (lo, hi) => 10 ** Math.floor(Math.log10(spanOf(lo, hi)));
// An overflowing span fits exactly two finite half-steps.
const fallbackStep = (lo, hi) => Number.isFinite(hi - lo) ? hi - lo : hi / 2 - lo / 2;
// A Line Chart's own axis with both fields empty (CAP-T12YSCALE.json, the rule in CAP-T12YSCALE-REFIT2-PREDICTED.json).
export function lineAxis(values) {
  return lineFit(...boundsOf(values));
}
function lineFit(lo, hi) {
  // Equal values: from 0 up past them, or, when they are below 0, from a step below them up to 0 (inferred).
  if (!(hi > lo)) {
    const t = hi < 0 ? -hi : Math.max(1, hi), s = 10 ** Math.floor(Math.log10(t)), past = fix((Math.floor(t / s) + 1) * s);
    if (Number.isFinite(past) && past > 0) return hi < 0 ? [-past, 0, s] : [0, past, s];
    const fb = Math.max(1, Math.abs(hi) || 1);
    return hi < 0 ? [-fb, 0, fb] : [0, fb, fb];
  }
  const u = unitOf(lo, hi), on = (v, s) => Math.abs(v / s - Math.round(v / s)) < 1e-6;
  const nice = (s) => s > 0 && Number.isFinite(s) && NICE_STEPS.includes(+(s / 10 ** Math.floor(Math.log10(s) + 1e-9)).toFixed(6));
  const from = Math.floor(lo / u) * u, top = Math.ceil(hi / u) * u;
  if (Number.isFinite(from) && Number.isFinite(top) && from <= lo) {
    let prev = -Infinity;
    for (let i = 0; i <= 20; i++) {
      const to = top + i * u;
      if (!Number.isFinite(to) || to <= prev) break;
      prev = to;
      if (to < hi) continue;
      for (let n = 7; n >= 1; n--) { const s = (to - from) / n; if (nice(s) && on(from, s) && on(to, s)) return [from, to, s]; }
    }
  }
  // No nice step sits on both ends (30 to 120, 3 to 12): the start moves down to a multiple of the smallest nice step that
  // spans the values in at most 7 steps.
  for (let e = Math.max(u / 10, 1e-300); Number.isFinite(e); e *= 10) for (const k of NICE_STEPS) {
    const s = fix(k * e);
    if (!(s > 0) || !Number.isFinite(s)) continue;
    const f = fix(Math.floor(lo / s + 1e-9) * s), t = fix(Math.ceil(hi / s - 1e-9) * s);
    if (Number.isFinite(f) && Number.isFinite(t) && t > f && f <= lo && t >= hi && Math.round((t - f) / s) <= 7) return [f, t, s];
  }
  return [lo, hi, fallbackStep(lo, hi)];
}

// Auto Bar axis, from CAP-T12YSCALE, CAP-T12BARAXIS and CAP-T12BARAXIS2.
// u is the power of 10 under the values' range; start at 0 (or lowest rounded down to u when below 0), end at highest
// rounded up to u. Split into at most floor(plot / 24.5) even steps of 1, 2, 4 or 5 times a power of 10, with 8 tried
// only when none of those fits that end. No split: try one u up; if still none, one u down when highest is at most
// 6.5% past it and it splits; otherwise step up by u. Upright Bars fit flat (184) first; when the widest value label
// exceeds 2.5 digits (1 and . count half), they refit on the tilted height (167). Flipped Bars always fit on 183.
const BAR_PX = 24.5, BAR_PULL = 1.065;
const niceIn = (set) => (s) => s > 0 && Number.isFinite(s) && set.includes(+(s / 10 ** Math.floor(Math.log10(s) + 1e-9)).toFixed(6));
const onStep = (v, s) => Math.abs(v / s - Math.round(v / s)) < 1e-6;
const splitBy = (nice) => (from, to, maxN) => {
  if (!(to > from) || !Number.isFinite(from) || !Number.isFinite(to)) return null;
  for (let n = maxN; n >= 1; n--) { const s = fix((to - from) / n); if (nice(s) && onStep(from, s) && onStep(to, s)) return s; }
  return null;
};
const barSplit = (from, to, maxN) => splitBy(niceIn([1, 2, 4, 5]))(from, to, maxN) ?? splitBy(niceIn([8]))(from, to, maxN);
export const axisTicks = ([from, to, by]) => {
  if (!(by > 0) || !Number.isFinite(by) || !Number.isFinite(from) || !Number.isFinite(to) || !(to > from)) return [0];
  const scale = Number.isFinite(to - from) ? 1 : 2;
  const start = from / scale, stop = to / scale, step = by / scale;
  const intervals = (stop - start) / step;
  const count = Math.min(99, Math.ceil(intervals - 1e-6) - 1);
  const ticks = [from];
  for (let i = 1; i <= count; i++) {
    const raw = (start + i * step) * scale, rounded = fix(raw);
    const tick = rounded > from && rounded < to && Math.abs(rounded - raw) <= by * 1e-6 ? rounded : raw;
    if (tick > ticks.at(-1) && tick < to) ticks.push(tick);
  }
  // A typed or floating-point bound can fall between steps.
  ticks.push(to);
  return ticks;
};
const barLabelWidth = (label) => [...label].reduce((t, c) => t + (c === '1' || c === '.' ? 0.5 : 1), 0);
export const barTiltsWith = (axis) => Math.max(...axisTicks(axis).map((tick) => barLabelWidth(String(tick)))) > 2.5;

function barFit(lo, hi, plot, mustHold = null) {
  const maxN = Math.max(1, Math.floor(plot / BAR_PX));
  const u = unitOf(lo, hi);
  const from = Math.min(0, fix(Math.floor(lo / u + 1e-9) * u)), to = Math.max(0, fix(Math.ceil(hi / u - 1e-9) * u));
  const covers = (f, t) => Number.isFinite(f) && Number.isFinite(t) && f <= Math.min(0, lo) && t >= Math.max(0, hi);
  const holdsGoal = (t) => mustHold == null || t >= mustHold;
  // For values tightly clustered above zero, even a 5u step cannot span the
  // zero-based plot. Continue the 2u, 4u, 8u doubling sequence (A, R and V).
  // V needs 16u upright and fits at 8u flipped. Keep the bounded fallback for
  // extreme ranges where a power or the rounded endpoint overflows.
  if (lo > 0 && hi > lo && hi > maxN * 5 * u) {
    for (const multiple of [8, 16]) {
      const step = fix(multiple * u), count = Math.ceil(hi / step - 1e-9), top = fix(count * step);
      if (count <= maxN && covers(0, top) && holdsGoal(top)) return [0, top, step];
    }
  }
  let s = covers(from, to) && holdsGoal(to) ? barSplit(from, to, maxN) : null;
  if (s) return [from, to, s];
  const up = fix(to + u);
  if (up > to && covers(from, up) && holdsGoal(up) && (s = barSplit(from, up, maxN))) return [from, up, s];
  const down = fix(to - u);
  if (down > 0 && from <= Math.min(0, lo) && holdsGoal(down) && hi <= down * BAR_PULL && (s = barSplit(from, down, maxN))) return [from, down, s];
  if (up > to) {
    let prev = up;
    for (let i = 2; i <= 101; i++) {
      const t = fix(to + i * u);
      if (!Number.isFinite(t) || t <= prev) break;
      prev = t;
      if (covers(from, t) && holdsGoal(t) && (s = barSplit(from, t, maxN))) return [from, t, s];
    }
  }
  // Uncovered negative start (e.g. -30 to 40 tilted) or sub-precision range (e.g. 1.234567890123..1.234567890124):
  // move bounds to multiples of the smallest nice step that spans the values in at most maxN steps.
  for (let e = Math.max(u / 10, 1e-300); Number.isFinite(e); e *= 10) for (const k of NICE_STEPS) {
    const step = fix(k * e);
    if (!(step > 0) || !Number.isFinite(step)) continue;
    const f = Math.min(0, fix(Math.floor(lo / step + 1e-9) * step)), t = Math.max(0, fix(Math.ceil(hi / step - 1e-9) * step));
    if (Number.isFinite(f) && Number.isFinite(t) && t > f && f <= lo && t >= hi && holdsGoal(t) && Math.round((t - f) / step) <= maxN) return [f, t, step];
  }
  const f = Math.min(0, lo), t = Math.max(0, hi, mustHold ?? 0);
  return t > f ? [f, t, fallbackStep(f, t)] : [0, 1, 1];
}

export function barAxis(values, flip = false, mustHold = null, series = 1) {
  const [lo, hi] = boundsOf(values), hold = Number.isFinite(mustHold) ? mustHold : null;
  if (flip) return barFit(lo, hi, 183, hold);
  const flat = barFit(lo, hi, 184, hold);
  // CAP-T12CHARTSERIES bar3 takes three 100s where flip3 fits six 50s.
  // Inferred for denser groups: allow one fewer interval on a tilted plot.
  const plot = series >= 3 ? 167 - BAR_PX : 167;
  return barTiltsWith(flat) ? barFit(lo, hi, plot, hold) : flat;
}

// A field's number, or null for Auto (empty, spaces or not a number).
export const axisNumber = (v) => (v == null || String(v).trim() === '' || !Number.isFinite(Number(v)) ? null : Number(v));
export const hasAxisRange = (c) => c.type !== 'Pie Chart' && (axisNumber(c.yStart) != null || axisNumber(c.yEnd) != null);

const RANGE_STEPS = [1, 2, 2.5, 5];
// [from, to, step] for the values with Start and End as typed ('' for Auto). The array's notes say why a typed end moved:
// { start: 'Lowest value is 95', end: '' }.
export function axisRange(values, start, end) {
  const [lo, hi] = boundsOf(values);
  let S = axisNumber(start), E = axisNumber(end);
  const notes = { start: S != null && S > lo ? `Lowest value is ${lo}` : '', end: E != null && E < hi ? `Highest value is ${hi}` : '' };
  if (S == null && E == null) return Object.assign(lineFit(lo, hi), { notes });
  if (S != null) S = Math.min(S, lo);
  if (E != null) E = Math.max(E, hi);
  // Every value on the typed end: the axis runs its size (at least 1) away from it, so it is never flat.
  let lo2 = lo, hi2 = hi;
  if (!((E ?? hi) > (S ?? lo))) {
    const limit = Number.MAX_VALUE, d = Math.max(1, Math.abs(S ?? E));
    if (S === limit) { E = S; S = null; lo2 = 0; }
    else if (S == null && E === -limit) { S = E; E = null; hi2 = 0; }
    else if (S == null) lo2 = Math.max(-limit, E - d);
    else {
      hi2 = Math.min(limit, S + d);
      if (E != null) E = hi2;
    }
  }
  const span = spanOf(S ?? lo2, E ?? hi2);
  for (let e = Math.max(10 ** (Math.floor(Math.log10(span)) - 1), 1e-300); Number.isFinite(e); e *= 10) for (const k of RANGE_STEPS) {
    const s = fix(k * e);
    if (!(s > 0) || !Number.isFinite(s)) continue;
    const f = S != null ? S : fix(Math.floor(lo2 / s + 1e-9) * s), t = E != null ? E : fix(f + Math.ceil((hi2 - f) / s - 1e-9) * s);
    if (Number.isFinite(f) && Number.isFinite(t) && t > f && f <= lo && t >= hi && Math.ceil((t - f) / s - 1e-6) + 1 <= 7) return Object.assign([f, t, s], { notes });
  }
  const f = S ?? lo2, t = E ?? hi2;
  return Object.assign(t > f ? [f, t, fallbackStep(f, t)] : [0, 1, 1], { notes });
}

// The Design tab's rows under the axis titles (dialogs.js expands { k: 'axisrange' } with these), at 628 on a Bar Chart and
// under the Line rows on a Line Chart. Each field is one undo step, as every dialog field. A moved end's note sits under its field.
// A Goal ({ value } from chart-goal.js goalOf, or null) is one more value the axis holds (render.js): past a typed end and the
// values, it is what moves that end, and the note says so ('Goal is 150').
export function axisRangeRows(c, goal = null) {
  const vals = c.data.slice(1).flatMap((r) => r.slice(1).map((v) => { const n = Number(v); return Number.isFinite(n) ? n : 0; }));
  const { notes } = axisRange(vals, c.yStart, c.yEnd), y = c.type === 'Line Chart' ? 804 : 628;
  const S = axisNumber(c.yStart), E = axisNumber(c.yEnd), g = goal?.value, [lo, hi] = boundsOf(vals);
  if (g != null && S != null && g < Math.min(S, lo)) notes.start = `Goal is ${g}`;
  if (g != null && E != null && g > Math.max(E, hi)) notes.end = `Goal is ${g}`;
  const one = (at, name, key, note) => [
    { k: 'label', y: at, text: name, axes: true },
    { k: 'field', y: at + 22, key, name, placeholder: 'Auto', axes: true },
    ...(note ? [{ k: 'help', y: at + 66, text: note, axes: true }] : []),
  ];
  return [...one(y, 'Axis Start', 'chartAxisStart', notes.start), ...one(y + 110, 'Axis End', 'chartAxisEnd', notes.end)];
}
