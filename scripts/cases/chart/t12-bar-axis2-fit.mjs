// scripts/cases/chart/t12-bar-axis2-fit.mjs: the frozen Bar Chart value axis rule in parity/findings/CAP-T12BARAXIS2-PREDICTED.json,
// fitted on every seen bar set: the 9 of CAP-T12YSCALE.json (A to I) and the 8 of CAP-T12BARAXIS.json (J to Q), upright and
// flipped (34 charts). The refit reproduces each start, end and step, and the upright labels' tilt of all 17 sets; its rivals
// are the first candidate (t12-bar-axis-fit.mjs) and the line rule. Predictions only: nothing under app/ uses this yet.
import { readFileSync } from 'node:fs';
import { barAxis, refit2Axis, oursAxis, plotOf } from './t12-bar-axis-fit.mjs';

const PX = 24.5, PULL = 1.065;
const fix = (v) => +v.toPrecision(12);
const niceIn = (set) => (s) => set.includes(+(s / 10 ** Math.floor(Math.log10(s) + 1e-9)).toFixed(6));
const on = (v, s) => Math.abs(v / s - Math.round(v / s)) < 1e-6;
const splitBy = (nice) => (from, to, maxN) => {
  for (let n = maxN; n >= 1; n--) { const s = fix((to - from) / n); if (nice(s) && on(from, s) && on(to, s)) return s; }
  return null;
};
// The most even split in steps of 1, 2, 4 or 5 times a power of 10; a step of 8 only when none of those fits that end (A: 480 by 80).
const split = (from, to, maxN) => splitBy(niceIn([1, 2, 4, 5]))(from, to, maxN) ?? splitBy(niceIn([8]))(from, to, maxN);
const unit = (lo, hi) => 10 ** Math.floor(Math.log10(hi > lo ? hi - lo : Math.abs(hi) || 1));

// The refit: u is the power of 10 under the values' range; the axis runs from 0 (or the lowest value rounded down to u, when
// below 0) to the top value rounded up to u. No split there: one u up. No split there either: one u under the rounded end when
// the top value is at most 6.5% past it and that end splits (D: 170, 180 do not split, 160 does); else up by u until one splits.
export function barAxis2(vals, plot) {
  const lo = Math.min(...vals), hi = Math.max(...vals), maxN = Math.floor(plot / PX), u = unit(lo, hi);
  const from = Math.min(0, fix(Math.floor(lo / u + 1e-9) * u)), to = fix(Math.ceil(hi / u - 1e-9) * u);
  let s = split(from, to, maxN);
  if (s) return [from, to, s];
  const up = fix(to + u);
  if ((s = split(from, up, maxN))) return [from, up, s];
  const down = fix(to - u);
  if (down > 0 && hi <= down * PULL && (s = split(from, down, maxN))) return [from, down, s];
  for (let t = fix(up + u); t <= up + 100 * u; t = fix(t + u)) if ((s = split(from, t, maxN))) return [from, t, s];
  return null;
}

// Tilt: the upright Bar's category labels tilt when its widest value label is wider than 2.5 digits, a 1 or a point counting
// half (100, 140, 160 and 0.8 lie flat; 480, -20 and 1000 tilt). The axis is first fitted flat (184); tilted, it is fitted
// again on 167. Flipped, the value axis is the same on 183 whatever the labels do.
const labelsOf = ([from, to, step]) => { const out = []; for (let v = from; v <= to + step / 2; v = fix(v + step)) out.push(String(fix(v))); return out; };
const widthOf = (label) => [...label].reduce((t, c) => t + (c === '1' || c === '.' ? 0.5 : 1), 0);
export const tiltsWith = (axis) => Math.max(...labelsOf(axis).map(widthOf)) > 2.5;
export function uprightBar(vals) {
  const flat = barAxis2(vals, plotOf('bar', false));
  return tiltsWith(flat) ? { tilted: true, axis: barAxis2(vals, plotOf('bar', true)) } : { tilted: false, axis: flat };
}

const read = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}`, import.meta.url), 'utf8'));
const j = (a) => JSON.stringify(a);
const abc = (r) => [r.from, r.to, r.step];

// Every seen bar set: values, the seen tilt and the read upright and flipped axes.
export function seenSets() {
  const sets = {};
  for (const [k, r] of Object.entries(read('CAP-T12YSCALE.json').reads)) sets[k] = { values: r.values, tilted: r.barLabels === 'tilted', bar: abc(r.bar), flip: abc(r.flippedBar) };
  const { readByEye } = read('CAP-T12BARAXIS.json');
  for (const [k, p] of Object.entries(read('CAP-T12BARAXIS-PREDICTED.json').predicted)) {
    const bar = readByEye[`A ${k} bar`], flip = readByEye[`A ${k} flip`];
    sets[k] = { values: p.values, tilted: /^yes/.test(bar.tilted), bar: abc(bar), flip: abc(flip), runsAgree: j(abc(bar)) === j(abc(readByEye[`B ${k} bar`])) && j(abc(flip)) === j(abc(readByEye[`B ${k} flip`])) };
  }
  return sets;
}

export default ({ is }) => {
  const sets = seenSets(), score = { first: 0, line: 0, ours: 0 };
  let charts = 0;
  for (const [k, r] of Object.entries(sets)) {
    if (r.runsAgree === false) is(`T12 bar axis refit: ${k}'s runs A and B agree`, false);
    for (const [kind, want] of [['bar', r.bar], ['flippedBar', r.flip]]) {
      const plot = plotOf(kind, r.tilted), got = barAxis2(r.values, plot);
      charts++;
      is(`T12 bar axis refit: ${k} ${kind} (${r.values.join(', ')}) reads ${j(want)}, the refit gives ${j(got)}`, j(got) === j(want));
      if (j(barAxis(r.values, plot)) === j(want)) score.first++;
      if (j(refit2Axis(r.values, plot, false)) === j(want)) score.line++;
      if (j(oursAxis(r.values, kind === 'flippedBar')) === j(want)) score.ours++;
    }
    const up = uprightBar(r.values);
    is(`T12 bar axis refit: ${k}'s labels ${r.tilted ? 'tilt' : 'lie flat'}, the refit says ${up.tilted ? 'tilt' : 'flat'} and ${j(up.axis)}`, up.tilted === r.tilted && j(up.axis) === j(r.bar));
  }
  is(`T12 bar axis refit: 34 bar charts seen (${charts})`, charts === 34);
  // On the seen tilt: the first candidate 28 of 34 (misses J, M and L), the line rule 30 (D, L), ours 4.
  is(`T12 bar axis refit: rivals score first candidate ${score.first}, line ${score.line}, ours ${score.ours} of 34 (28, 30, 4)`, score.first === 28 && score.line === 30 && score.ours === 4);
  const pred = read('CAP-T12BARAXIS2-PREDICTED.json');
  const entries = Object.entries(pred.predicted);
  is(`T12 bar axis refit: 8 unseen sets predicted (${entries.length})`, entries.length === 8);
  for (const [k, p] of entries) {
    const up = uprightBar(p.values), flip = barAxis2(p.values, plotOf('flippedBar'));
    is(`T12 bar axis refit: ${k} (${p.values.join(', ')}) is unseen`, !Object.values(sets).some((s) => j(s.values) === j(p.values)));
    is(`T12 bar axis refit: the prediction for ${k} is the refit's (${up.tilted ? 'tilted' : 'flat'} ${j(up.axis)}, flipped ${j(flip)})`,
      p.tilted === up.tilted && j(abc(p.bar)) === j(up.axis) && j(abc(p.flippedBar)) === j(flip));
    is(`T12 bar axis refit: ${k} names its reads`, j(pred.cases[`${k} bar`]) === j([`A ${k} bar`, `B ${k} bar`]) && j(pred.cases[`${k} flip`]) === j([`A ${k} flip`, `B ${k} flip`]));
  }
};
