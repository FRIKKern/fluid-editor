// scripts/cases/chart/t12-bar-axis-fit.mjs: the Bar Chart value axis rule in parity/findings/CAP-T12BARAXIS-PREDICTED.json,
// fitted on the 9 bar sets of CAP-T12YSCALE.json (upright and flipped, 18 charts). The candidate reproduces every one (start,
// end and step); its rivals are ours (render.js: 0 to one step past the top) and the frozen refit 2 rule, without and with its
// pull-down. The finding's predictions are what the candidate gives. Predictions only: nothing under app/ uses this yet.
import { readFileSync } from 'node:fs';

const NICE = [1, 2, 4, 5, 8], PX = 24.5, PULL = 1.065;
const fix = (v) => +v.toPrecision(12);
const nice = (s) => { const e = 10 ** Math.floor(Math.log10(s) + 1e-9); return NICE.includes(+(s / e).toFixed(6)); };
const on = (v, s) => Math.abs(v / s - Math.round(v / s)) < 1e-6;
// The most even split of from..to into at most maxN steps of 1, 2, 4, 5 or 8 times a power of 10 that both ends sit on.
const split = (from, to, maxN) => { for (let n = maxN; n >= 1; n--) { const s = fix((to - from) / n); if (nice(s) && on(from, s) && on(to, s)) return s; } return null; };
const unit = (lo, hi) => 10 ** Math.floor(Math.log10(hi > lo ? hi - lo : Math.abs(hi) || 1));
// Plot heights (CAP-T12YSCALE-REFIT2-PREDICTED.json): an upright Bar 184 with flat labels, 167 with tilted ones; flipped 183.
export const plotOf = (kind, tilted) => (kind === 'flippedBar' ? 183 : tilted ? 167 : 184);

// Candidate: refit 2's split, its pull-down kept only for an end that has no split. u is the power of 10 under the values'
// range; the axis runs from 0 (or the lowest value rounded down to u, when below 0) to the top value rounded up to u. No split
// there: one u lower, when the top value is at most 6.5% past it and that end splits (D: 170 over 160); else up by u until one does.
export function barAxis(vals, plot) {
  const lo = Math.min(...vals), hi = Math.max(...vals), maxN = Math.floor(plot / PX), u = unit(lo, hi);
  const from = Math.min(0, fix(Math.floor(lo / u + 1e-9) * u)), to = fix(Math.ceil(hi / u - 1e-9) * u);
  let s = split(from, to, maxN);
  if (s) return [from, to, s];
  const down = fix(to - u);
  if (down > 0 && hi <= down * PULL && (s = split(from, down, maxN))) return [from, down, s];
  for (let t = fix(to + u); ; t = fix(t + u)) if ((s = split(from, t, maxN))) return [from, t, s];
}

// Rival: ours (app/src/render.js chartHtml with no Axis Start or End): 0 to one step past the top, the step the power of 10
// under the top value, halved when flipped.
export function oursAxis(vals, flip) {
  const max = Math.max(1, ...vals), step = 10 ** Math.floor(Math.log10(max)) / (flip ? 2 : 1);
  return [0, fix((Math.floor(max / step) + 1) * step), step];
}

// Rival: refit 2 (frozen) with pull = false is its line part with the bar's start (misses D); with pull = true the axis always
// ends at the tick under the top value when the top is at most 6.5% past it (misses H and I).
export function refit2Axis(vals, plot, pull) {
  const lo = Math.min(...vals), hi = Math.max(...vals), maxN = Math.floor(plot / PX), u = unit(lo, hi);
  const from = Math.min(0, fix(Math.floor(lo / u + 1e-9) * u)), top = fix(Math.ceil(hi / u - 1e-9) * u);
  for (let to = top; ; to = fix(to + u)) {
    const s = split(from, to, maxN);
    if (!s) continue;
    const under = fix((Math.ceil(hi / s - 1e-9) - 1) * s);
    return pull && under > 0 && hi <= under * PULL ? [from, under, s] : [from, to, s];
  }
}

const read = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}`, import.meta.url), 'utf8'));
const j = (a) => JSON.stringify(a);

export default ({ is }) => {
  const { reads } = read('CAP-T12YSCALE.json'), score = { ours: 0, line: 0, refit2: 0 };
  let seen = 0;
  for (const [set, r] of Object.entries(reads)) for (const kind of ['bar', 'flippedBar']) {
    const want = [r[kind].from, r[kind].to, r[kind].step], plot = plotOf(kind, r.barLabels === 'tilted'), got = barAxis(r.values, plot);
    seen++;
    is(`T12 bar axis fit: ${set} ${kind} (${r.values.join(', ')}) reads ${want.join(' to ').replace(/ to (\S+)$/, ' by $1')}, the candidate gives ${got.join(', ')}`, j(got) === j(want));
    if (j(oursAxis(r.values, kind === 'flippedBar')) === j(want)) score.ours++;
    if (j(refit2Axis(r.values, plot, false)) === j(want)) score.line++;
    if (j(refit2Axis(r.values, plot, true)) === j(want)) score.refit2++;
  }
  is(`T12 bar axis fit: 18 bar charts seen (${seen})`, seen === 18);
  // The rivals score as the finding says: ours 2 of 18 (H and I upright), the line part 16 (misses D twice), refit 2 14 (H, I).
  is(`T12 bar axis fit: rivals score ours ${score.ours}, line ${score.line}, refit 2 ${score.refit2} of 18 (2, 16, 14)`, score.ours === 2 && score.line === 16 && score.refit2 === 14);
  const pred = read('CAP-T12BARAXIS-PREDICTED.json');
  for (const [set, p] of Object.entries(pred.predicted)) for (const kind of ['bar', 'flippedBar']) {
    const got = barAxis(p.values, plotOf(kind, p.tilted)), want = [p[kind].from, p[kind].to, p[kind].step];
    is(`T12 bar axis fit: the prediction for ${set} ${kind} (${p.values.join(', ')}) is the candidate's (${got.join(', ')})`, j(got) === j(want));
  }
};
