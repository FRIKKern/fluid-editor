// scripts/cases/chart/t12-tilt-width-fit.mjs: the Bar Chart label tilt rule in parity/findings/CAP-T12TILT4-PREDICTED.json,
// fitted on the 8 label sets read in CAP-T12TILT.json, CAP-T12TILT2.json and CAP-T12TILT3.json (angles and bands in
// CAP-T12TILT-SCORE.json). Each label's width in the chart's font is held against the band it gets when flat; the overflow
// past that, summed over the labels, sets one angle for all. The candidate gives every seen flat-or-tilted call and every
// seen angle within 3 degrees; the original flat renderer is the rival. This preserves the historical prediction, not the current layout.
import { readFileSync } from 'node:fs';

// Letter widths in thousandths of an em for a Helvetica-like sans (the public standard metrics), and the px per em that fits
// the 11 label widths measured along their line in the shots (CAP-T12TILT-PREDICTED.json round 3): within 7px of each.
const EM = { a: 556, b: 556, c: 500, d: 556, e: 556, f: 278, g: 556, h: 556, i: 222, j: 222, k: 500, l: 222, m: 833, n: 556, o: 556, p: 556, q: 556, r: 333, s: 500, t: 278, u: 556, v: 500, w: 722, x: 500, y: 500, z: 500, ' ': 278, A: 667, B: 667, C: 722, D: 722, E: 667, F: 611, G: 778, H: 722, I: 278, J: 500, K: 667, L: 556, M: 833, N: 722, O: 778, P: 667, Q: 778, R: 722, S: 667, T: 611, U: 722, V: 667, W: 944, X: 667, Y: 667, Z: 611 };
export const PX_PER_EM = 17.59;
export const widthOf = (label) => [...label].reduce((t, c) => t + (EM[c] ?? 556), 0) / 1000 * PX_PER_EM;

// The seen widths (px along each label's line), used for the fit in place of the estimate.
export const SEEN_WIDTHS = { 'New York': 80, 'Las Vegas': 79, 'San Francisco': 109, Kristiansand: 97, Haugesundsby: 119, Lillehammers: 104, Stavangerfjord: 117, Bergenhalvoya: 118, Tromsoyabrua: 115, Oslo: 37, Rome: 40 };

// Candidate: the flat band is 130px at this block size (the short read); a label overflows by its width past band - 38
// (92px). No overflow: flat and centred. Otherwise one angle for all, atan(summed overflow / 127), at most 45 degrees,
// each label ending at its band's centre (the axis and baseline then move to make room; not part of the angle).
export const FLAT_BAND = 130, ROOM = FLAT_BAND - 38, K = 127, CAP = 45;
export function tilt(widths) {
  const over = widths.reduce((t, w) => t + Math.max(0, w - ROOM), 0);
  return over ? Math.min(CAP, (Math.atan(over / K) * 180) / Math.PI) : 0;
}
export const tiltOf = (labels) => tilt(labels.map((l) => SEEN_WIDTHS[l] ?? widthOf(l)));
// Rival: ours (app/src/render.js chartHtml) writes every category label flat, centred on its band.
export const oursTilt = () => 0;

// The seen sets, keyed as in CAP-T12TILT-SCORE.json reads (the key's start), with their labels in order.
export const SEEN_SETS = {
  default: ['New York', 'Las Vegas', 'San Francisco'],
  short: ['Oslo', 'Rome', 'Lima'],
  long: ['Kristiansandsfjorden', 'Hardangervidaplatou', 'Sognefjordenvalleys'],
  mid14: ['Stavangerfjord', 'Bergenhalvoya', 'Tromsoyabrua'],
  mid12: ['Kristiansand', 'Haugesundsby', 'Lillehammers'],
  X: ['Haugesundsby', 'Oslo', 'Rome'],
  Z: ['San Francisco', 'Kristiansand', 'Lillehammers'],
  Y: ['Stavangerfjord', 'Bergenhalvoya', 'Haugesundsby'],
};
export const TOLERANCE = 3, FLAT_UNDER = 3;

const read = (name) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${name}`, import.meta.url), 'utf8'));

export default ({ is }) => {
  const { reads } = read('CAP-T12TILT-SCORE.json');
  let seen = 0, ours = 0;
  for (const [set, labels] of Object.entries(SEEN_SETS)) {
    const key = Object.keys(reads).find((k) => k === set || k.startsWith(`${set} (`));
    const angle = key ? parseFloat(String(reads[key].angle)) : NaN, got = tiltOf(labels);
    seen++;
    // Flat seen (letter shape gives up to 2.5) must be flat predicted; tilted must be tilted, within 3 degrees.
    const ok = angle < FLAT_UNDER ? got === 0 : got > 0 && Math.abs(got - angle) <= TOLERANCE;
    is(`T12 tilt width fit: ${set} (${labels.join(', ')}) reads ${angle}, the candidate gives ${got.toFixed(1)}`, Number.isFinite(angle) && ok);
    if (angle < FLAT_UNDER ? oursTilt() === 0 : Math.abs(oursTilt() - angle) <= TOLERANCE) ours++;
  }
  is(`T12 tilt width fit: 8 seen sets (${seen})`, seen === 8);
  // Ours is right only on the short set: 1 of 8.
  is(`T12 tilt width fit: ours scores ${ours} of 8 (1)`, ours === 1);
  const pred = read('CAP-T12TILT4-PREDICTED.json');
  const sets = Object.entries(pred.predicted);
  is(`T12 tilt width fit: the finding predicts unseen sets (${sets.length})`, sets.length >= 6);
  for (const [set, p] of sets) {
    const got = +tiltOf(p.labels).toFixed(1);
    is(`T12 tilt width fit: ${set} (${p.labels.join(', ')}) is unseen`, !Object.values(SEEN_SETS).some((s) => s.join() === p.labels.join()));
    is(`T12 tilt width fit: the prediction for ${set} is the candidate's (${p.candidate} against ${got})`, p.candidate === got && p.ours === 0);
    is(`T12 tilt width fit: ${set} names its two reads`, pred.cases[set]?.join() === [`A ${set}`, `B ${set}`].join());
  }
};
