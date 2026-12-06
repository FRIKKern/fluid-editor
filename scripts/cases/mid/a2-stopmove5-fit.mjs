// A2: refit 1 of the stopped-phone move rule, the last, fitted on all 21 seen moves (CAP-A2ROUND2 f1, CAP-STOPMOVE/2/3 g1 to
// k2, and the 13 of CAP-A2STOPMOVE4, both runs). On a phone stopped by overlap a block moved on desktop leaves its phone place
// (the blocks under it rise by its height). Then the desktop is ordered the way a following phone would be (app/src/phone-order.js
// desktopOrder: a block 80% inside a bigger one comes right after the smallest such holder; top first, then left first, each
// after the last block it shares columns with and past blocks to its left that share none). The moved block goes right after
// the latest, in phone order, of the blocks whose phone rows overlap and the block just before it in that desktop order; the
// blocks after it move down by its height. A fit on the oracle's reads, not of our editor: ours changes nothing (5 of 21).
// Fresh setups for it: CAP-A2STOPMOVE5-PREDICTED.json.
import { readFileSync } from 'node:fs';

const A = (t) => t.split('/').map(Number);
const share = (a, b) => a[3] > b[1] && b[3] > a[1];
const size = (a) => (a[3] - a[1]) * (a[2] - a[0]);
const inside = (a, b) => {
  const w = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), h = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
  return w > 0 && h > 0 && size(a) < size(b) && w * h >= 0.8 * size(a);
};
// The order a following phone takes from these desktop areas, as desktopOrder in app/src/phone-order.js.
function desktopOrder(stack) {
  const box = (b) => A(b.desktop);
  const sorted = [...stack].sort((p, q) => box(p)[0] - box(q)[0] || box(p)[1] - box(q)[1]);
  const host = (b) => sorted.filter((o) => inside(box(b), box(o))).reduce((best, o) => (!best || size(box(o)) < size(box(best)) ? o : best), null);
  const tops = [];
  const place = (b) => { tops.push(b); sorted.filter((x) => host(x) === b).forEach(place); };
  sorted.filter((b) => !host(b)).forEach(place);
  const out = [];
  for (const b of tops) {
    let at = out.reduce((far, o, k) => (share(box(o), box(b)) ? k + 1 : far), 0);
    while (at < out.length && box(out[at])[1] < box(b)[1] && !share(box(out[at]), box(b))) at++;
    out.splice(at, 0, b);
  }
  return out;
}
export function stopMove5(stack, id, desk) {
  const m = stack.find((b) => b.id === id), [p0, , p1] = A(m.phone), h = p1 - p0;
  const rest = stack.filter((b) => b !== m).map((b) => { const p = A(b.phone); if (p[0] >= p1) { p[0] -= h; p[2] -= h; } return { ...b, phone: p.join('/') }; });
  const moved = { ...m, desktop: desk }, order = desktopOrder([...rest, moved]), prev = order[order.indexOf(moved) - 1];
  const over = (o) => rest.some((x) => x !== o && A(x.phone)[0] < A(o.phone)[2] && A(o.phone)[0] < A(x.phone)[2]);
  let k = -1; rest.forEach((o, i) => { if (over(o) || o.id === prev?.id) k = i; });
  const at = k < 0 ? 1 : Math.max(...rest.slice(0, k + 1).map((o) => A(o.phone)[2]));
  const after = rest.slice(k + 1).map((o) => { const p = A(o.phone); p[0] += h; p[2] += h; return { ...o, phone: p.join('/') }; });
  return [...rest.slice(0, k + 1), { ...moved, phone: `${at}/${A(m.phone)[1]}/${at + h}/${A(m.phone)[3]}` }, ...after];
}

const OLD = [['CAP-A2ROUND2', 'f1 add video', 'f1 video moved'], ['CAP-STOPMOVE', 'g1 add video', 'g1 video moved'], ['CAP-STOPMOVE', 'g3 add video', 'g3 video moved down'], ['CAP-STOPMOVE', 'g4 add video', 'g4 video moved'], ['CAP-STOPMOVE2', 'h1 add video', 'h1 video moved'], ['CAP-STOPMOVE2', 'h4 add video', 'h4 video moved down'], ['CAP-STOPMOVE3', 'k1 add video', 'k1 video moved down'], ['CAP-STOPMOVE3', 'k2 add video', 'k2 video moved down']];
const R4 = JSON.parse(readFileSync(new URL('../../../parity/findings/CAP-A2STOPMOVE4.json', import.meta.url))).reads;
const NEW = Object.keys(R4).flatMap((now, i, all) => (/ moved /.test(now) ? [['CAP-A2STOPMOVE4', all[i - 1], now]] : []));

export default async function ({ groupCases }) {
  const seen = [...OLD, ...NEW];
  if (seen.length !== 8 + 26) groupCases.push({ name: 'A2 stopped-phone move refit: seen moves', diffs: [`${seen.length} reads, not 34 (8, and 13 moves read twice)`] });
  for (const [f, was, now] of seen) {
    const R = JSON.parse(readFileSync(new URL(`../../../parity/findings/${f}.json`, import.meta.url))).reads;
    const before = R[was].stack, want = R[now].stack, moved = before.filter((x) => !want.some((y) => y.id === x.id && y.desktop === x.desktop));
    const name = `A2 stopped-phone move refit fits ${f} ${now}`;
    if (moved.length !== 1) { groupCases.push({ name, diffs: [`${moved.length} blocks moved, not 1`] }); continue; }
    const got = stopMove5(before, moved[0].id, want.find((y) => y.id === moved[0].id).desktop);
    const diffs = want.map((w, k) => (got[k]?.id !== w.id || got[k].phone !== w.phone) && `phone ${k + 1}: oracle ${w.id} ${w.phone}, rule ${got[k]?.id} ${got[k]?.phone}`).filter(Boolean);
    groupCases.push({ name, diffs: got.length === want.length ? diffs : [...diffs, `blocks: oracle ${want.length}, rule ${got.length}`] });
  }
}
