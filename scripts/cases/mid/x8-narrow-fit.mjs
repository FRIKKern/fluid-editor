// X8: refit 1 of the narrowing lag, fitted on CAP-X8LAG2 (m1 to m6) and CAP-SHORTPULL (a, b, c, shape, image): after a group
// narrowing leaves a Text short, over = its content rows ((content height + 11) / 41.05) less its kept rows. Under half a row
// over it is not short (CAP-X8LAG2 m3: 0.09 over, the pull adds only the 1 row). Else, at the next layout gesture, the Text
// grows ceil(over) rows; with L its bottom line, a block across L grows round(over), and so does one ending on L whose top is
// not below the Text's (m6); one ending on L lower down moves round(over) (CAP-X8LAG3 n3, n5, outside this fit); the rest stay
// (above L, or starting at or below it: m5). The block the gesture takes, unless it is the Text, takes only the
// gesture (shape, image). Then the gesture; letting go changes nothing. A fit on the oracle's reads, not of our editor.
// Rival: ours, the stored-rows rule as CAP-X8LAG2-PREDICTED.json writes it (d = round(over) for the Text and every block
// across, ending on or below L), computed here, not run. Fresh setups: CAP-X8NARROW-PREDICTED.json.
import { readFileSync } from 'node:fs';

const A = (t) => t.split('/').map(Number);
export const overRows = (contentH, area) => (contentH + 11) / 41.05 - (A(area)[2] - A(area)[0]);
// One gesture: [block, 'pull', rows] (south or south-east handle), [block, 'move', rows], [block, 'widen', columns].
function gesture(areas, [i, kind, n]) {
  const a = A(areas[i]);
  if (kind === 'pull') a[2] += n;
  if (kind === 'move') { a[0] += n; a[2] += n; }
  if (kind === 'widen') a[3] += n;
  return areas.map((x, k) => (k === i ? a.join('/') : x));
}
function drift(areas, t, over, gi, { dT, dO, exempt, belowMoves }) {
  const [top, , L] = A(areas[t]);
  return areas.map((x, k) => {
    const a = A(x);
    if (k === t) a[2] += dT;
    else if (exempt && k === gi) return x;
    else if ((a[0] < L && a[2] > L) || (!belowMoves && a[2] === L && a[0] <= top)) a[2] += dO;
    else if (a[2] === L || (belowMoves && a[0] >= L)) { a[0] += dO; a[2] += dO; }
    return a.join('/');
  });
}
export function refit(areas, t, contentH, gestures) {
  const over = overRows(contentH, areas[t]);
  let out = over < 0.5 ? areas : drift(areas, t, over, gestures[0][0], { dT: Math.ceil(over), dO: Math.round(over), exempt: true });
  for (const g of gestures) out = gesture(out, g);
  return out;
}
export function oursWritten(areas, t, contentH, gestures) {
  const d = Math.max(0, Math.round(overRows(contentH, areas[t])));
  let out = d ? drift(areas, t, d, gestures[0][0], { dT: d, dO: d, exempt: false, belowMoves: true }) : areas;
  for (const g of gestures) out = gesture(out, g);
  return out;
}

const SEEN = [
  ['CAP-X8LAG2', 'm1', [[0, 'pull', 1]]], ['CAP-X8LAG2', 'm2', [[0, 'move', 2]]], ['CAP-X8LAG2', 'm3', [[0, 'pull', 1]]],
  ['CAP-X8LAG2', 'm4', [[0, 'move', 2]]], ['CAP-X8LAG2', 'm6', [[0, 'widen', 1]]],
  ['CAP-SHORTPULL', 'a', [[0, 'pull', 1]]], ['CAP-SHORTPULL', 'b', [[0, 'pull', 1]]], ['CAP-SHORTPULL', 'c', [[0, 'pull', 1]]],
  ['CAP-SHORTPULL', 'shape', [[1, 'pull', 1]]], ['CAP-SHORTPULL', 'image', [[1, 'move', 0], [1, 'pull', 1]]],
];

export default async function ({ groupCases }) {
  const R = (f) => JSON.parse(readFileSync(new URL(`../../../parity/findings/${f}.json`, import.meta.url))).reads;
  let n = 0;
  for (const [f, m, g] of SEEN) {
    const drop = R(f)[`${m} dropped`], areas = drop.areas.map((x) => x[0]), got = refit(areas, 0, drop.contentH, g);
    for (const read of [`${m} next`, `${m} next let go`]) {
      const want = R(f)[read].areas.map((x) => x[0]); n++;
      groupCases.push({ name: `X8 narrowing refit fits ${f} ${read}`, diffs: want.map((w, k) => got[k] !== w && `block ${k + 1}: oracle ${w}, refit ${got[k]}`).filter(Boolean) });
    }
  }
  // m5 is a short Quote: its need is not its content height (CAP-X8OTHERQUOTE), so its 1 row is taken as read; both Shapes stay.
  const m5 = R('CAP-X8LAG2'), d5 = m5['m5 dropped'].areas.map((x) => x[0]), a = A(d5[0]);
  const got5 = gesture([`${a[0]}/${a[1]}/${a[2] + 1}/${a[3]}`, ...d5.slice(1)], [0, 'move', 2]);
  for (const read of ['m5 next', 'm5 next let go']) {
    const want = m5[read].areas.map((x) => x[0]); n++;
    groupCases.push({ name: `X8 narrowing refit fits CAP-X8LAG2 ${read} (Quote, its Shapes)`, diffs: want.map((w, k) => got5[k] !== w && `block ${k + 1}: oracle ${w}, refit ${got5[k]}`).filter(Boolean) });
  }
  if (n !== 22) groupCases.push({ name: 'X8 narrowing refit: seen reads', diffs: [`${n} reads, not 22`] });
}
