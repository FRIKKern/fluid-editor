// X8: refit 2 of the narrowing lag, the last, fitted on 36 seen reads: CAP-X8LAG2 (m1 to m6), CAP-SHORTPULL (a, b, c, shape,
// image) and CAP-X8NARROW (u1 to u7, run A; B read the same). After a group narrowing leaves a Text short, over = its content
// rows ((content height + 11) / 41.05) less its kept rows. Under half a row over it is not short and nothing drifts (m3, u2,
// u3). Else, at the next layout gesture, the Text grows ceil(over) rows; with L its bottom line, a block across L grows
// round(over), and so does one ending on L whose top is not below the Text's (m6); one ending on L lower down (CAP-X8LAG3 n3,
// n5, outside this fit) or starting at or below L (u6, new in refit 2) moves round(over); a block above L stays. The block
// the gesture takes, unless it is the Text, takes only the gesture (shape, image, u5). Then the gesture; letting go changes
// nothing. m5 is a short Quote 0.40 under by its content: nothing drifts, so its Shape below the line stays, as the rule
// says; the Quote's own 1 row (its need is not its content height, CAP-X8OTHERQUOTE) is taken as read. Refit 2 misses u4
// only: the Shape across L grew 2 rows where round(1.36) gives 1 (CAP-X8NARROW2-PREDICTED probes it). Rivals: refit 1 (no
// move below L) and ours, the stored-rows rule as CAP-X8LAG2-PREDICTED.json writes it, computed here, not run. A fit on
// the oracle's reads, not of our editor.
import { readFileSync } from 'node:fs';

const A = (t) => t.split('/').map(Number);
export const overRows = (contentH, area) => (contentH + 11) / 41.05 - (A(area)[2] - A(area)[0]);
// One gesture: [block, 'pull', rows] (south or south-east handle), [block, 'move', rows], [block, 'widen', columns].
export function gesture(areas, [i, kind, n]) {
  const a = A(areas[i]);
  if (kind === 'pull') a[2] += n;
  if (kind === 'move') { a[0] += n; a[2] += n; }
  if (kind === 'widen') a[3] += n;
  return areas.map((x, k) => (k === i ? a.join('/') : x));
}
function drift(areas, t, gi, { dT, dO, exempt, belowMoves, onLGrows }) {
  const [top, , L] = A(areas[t]);
  return areas.map((x, k) => {
    const a = A(x);
    if (k === t) a[2] += dT;
    else if (exempt && k === gi) return x;
    else if ((a[0] < L && a[2] > L) || (onLGrows && a[2] === L && a[0] <= top)) a[2] += dO;
    else if (a[2] === L || (belowMoves && a[0] >= L)) { a[0] += dO; a[2] += dO; }
    return a.join('/');
  });
}
// quoteRow: the Text is a Quote that takes 1 row of its own, after any drift (m5).
const fitted = (belowMoves) => (areas, t, contentH, gestures, { quoteRow = 0 } = {}) => {
  const over = overRows(contentH, areas[t]);
  let out = over < 0.5 ? areas : drift(areas, t, gestures[0][0], { dT: Math.ceil(over), dO: Math.round(over), exempt: true, belowMoves, onLGrows: true });
  if (quoteRow) out = gesture(out, [t, 'pull', quoteRow]);
  for (const g of gestures) out = gesture(out, g);
  return out;
};
export const refit = fitted(false);
export const refit2 = fitted(true);
export function oursWritten(areas, t, contentH, gestures) {
  const d = Math.max(0, Math.round(overRows(contentH, areas[t])));
  let out = d ? drift(areas, t, gestures[0][0], { dT: d, dO: d, exempt: false, belowMoves: true }) : areas;
  for (const g of gestures) out = gesture(out, g);
  return out;
}

const pull0 = [[0, 'pull', 1]];
const SEEN = [
  ['CAP-X8LAG2', 'm1', pull0], ['CAP-X8LAG2', 'm2', [[0, 'move', 2]]], ['CAP-X8LAG2', 'm3', pull0], ['CAP-X8LAG2', 'm4', [[0, 'move', 2]]],
  ['CAP-X8LAG2', 'm5', [[0, 'move', 2]], 1], ['CAP-X8LAG2', 'm6', [[0, 'widen', 1]]],
  ['CAP-SHORTPULL', 'a', pull0], ['CAP-SHORTPULL', 'b', pull0], ['CAP-SHORTPULL', 'c', pull0],
  ['CAP-SHORTPULL', 'shape', [[1, 'pull', 1]]], ['CAP-SHORTPULL', 'image', [[1, 'move', 0], [1, 'pull', 1]]],
  ['CAP-X8NARROW', 'A u1', pull0], ['CAP-X8NARROW', 'A u2', pull0], ['CAP-X8NARROW', 'A u3', pull0], ['CAP-X8NARROW', 'A u4', pull0],
  ['CAP-X8NARROW', 'A u5', [[1, 'pull', 1]]], ['CAP-X8NARROW', 'A u6', pull0], ['CAP-X8NARROW', 'A u7', [[0, 'move', 2]]],
];
// The one named miss of refit 2: u4's Shape across L, read 1 row lower than the rule's.
const MISS = { 'CAP-X8NARROW A u4 next': ['block 2: oracle 2/9/10/12, refit 2 2/9/9/12'], 'CAP-X8NARROW A u4 next let go': ['block 2: oracle 2/9/10/12, refit 2 2/9/9/12'] };

export default async function ({ groupCases }) {
  const R = (f) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${f}.json`, import.meta.url))).reads;
  const held = { refit2: 0, refit1: 0, ours: 0 };
  let n = 0;
  for (const [f, m, g, quoteRow] of SEEN) {
    const drop = R(f)[`${m} dropped`], areas = drop.areas.map((x) => x[0]);
    const got = refit2(areas, 0, drop.contentH, g, { quoteRow });
    const rivals = { refit1: refit(areas, 0, drop.contentH, g, { quoteRow }), ours: oursWritten(areas, 0, drop.contentH, g) };
    for (const read of [`${m} next`, `${m} next let go`]) {
      const want = R(f)[read].areas.map((x) => x[0]), key = `${f} ${read}`; n++;
      const diffs = want.map((w, k) => got[k] !== w && `block ${k + 1}: oracle ${w}, refit 2 ${got[k]}`).filter(Boolean);
      if (!diffs.length) held.refit2++;
      for (const [r, out] of Object.entries(rivals)) if (want.every((w, k) => out[k] === w)) held[r]++;
      const named = MISS[key];
      groupCases.push({ name: `X8 narrowing refit 2 ${named ? 'misses as named' : 'fits'} ${key}`, diffs: named ? (JSON.stringify(diffs) === JSON.stringify(named) ? [] : [`named miss ${named}, got ${diffs.join('; ') || 'a fit'}`]) : diffs });
    }
  }
  // The fresh round (CAP-X8NARROW2.json, predictions pushed first): 7 unseen setups, each read in runs A and B. Refit 2 holds
  // 10 of 14 per run and misses v3 and v7 only (historical predictions, independent of editor replay); refit 1 and ours 4 of 14.
  for (const run of ['A', 'B']) {
    const fresh = { refit2: 0, refit1: 0, ours: 0 }, misses = [];
    for (const v of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7']) {
      const drop = R('CAP-X8NARROW2')[`${run} ${v} dropped`], areas = drop.areas.map((x) => x[0]), g = [[v === 'v7' ? 2 : 0, 'pull', 1]];
      const out = { refit2: refit2(areas, 0, drop.contentH, g), refit1: refit(areas, 0, drop.contentH, g), ours: oursWritten(areas, 0, drop.contentH, g) };
      for (const read of ['next', 'next let go']) {
        const want = R('CAP-X8NARROW2')[`${run} ${v} ${read}`].areas.map((x) => x[0]);
        for (const [r, got] of Object.entries(out)) if (want.every((w, k) => got[k] === w)) fresh[r]++; else if (r === 'refit2') misses.push(`${v} ${read}`);
      }
    }
    const named = ['v3 next', 'v3 next let go', 'v7 next', 'v7 next let go'];
    groupCases.push({ name: `X8 narrowing refit 2 fresh, CAP-X8NARROW2 run ${run}: refit 2 10 of 14 (misses v3, v7), refit 1 4, ours 4`, diffs: [fresh.refit2 !== 10 && `refit 2 holds ${fresh.refit2}`, fresh.refit1 !== 4 && `refit 1 holds ${fresh.refit1}`, fresh.ours !== 4 && `ours holds ${fresh.ours}`, misses.join() !== named.join() && `refit 2 misses ${misses.join(', ')}`].filter(Boolean) });
  }
  const want = { refit2: 34, refit1: 32, ours: 16 };
  groupCases.push({ name: 'X8 narrowing refit 2: 36 seen reads, refit 2 34, refit 1 32, ours 16', diffs: [n !== 36 && `${n} reads, not 36`, ...Object.keys(want).map((r) => held[r] !== want[r] && `${r} holds ${held[r]}, not ${want[r]}`)].filter(Boolean) });
}
