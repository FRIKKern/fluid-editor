// A2: the stopped-phone move rule, frozen in CAP-STOPMOVEPREDICT.json and never built, fitted on its 8 seen reads (f1, g1, g3,
// g4, h1, h4, k1, k2). On a phone stopped by overlap a block moved on desktop leaves its phone place (the blocks under it rise
// by its height) and goes right after the latest, in phone order, of the blocks whose phone rows overlap and the blocks that
// share its desktop columns and come before it in desktop reading order (a tie counts as before); the blocks after it move
// down by its height. A fit of the rule on the oracle's reads, not of our editor: ours changes nothing (0 of 8). Fresh
// setups for it: CAP-A2STOPMOVE4-PREDICTED.json.
import { readFileSync } from 'node:fs';

const A = (t) => t.split('/').map(Number);
export function stopMove(stack, id, desk) {
  const m = stack.find((b) => b.id === id), [p0, , p1] = A(m.phone), h = p1 - p0;
  const rest = stack.filter((b) => b !== m).map((b) => { const p = A(b.phone); if (p[0] >= p1) { p[0] -= h; p[2] -= h; } return { ...b, phone: p.join('/') }; });
  const d = A(desk), share = (o) => { const q = A(o.desktop); return q[1] < d[3] && d[1] < q[3]; };
  const before = (o) => { const q = A(o.desktop); return q[0] < d[0] || (q[0] === d[0] && q[1] <= d[1]); };
  const over = (o) => rest.some((x) => x !== o && A(x.phone)[0] < A(o.phone)[2] && A(o.phone)[0] < A(x.phone)[2]);
  let k = -1; rest.forEach((o, i) => { if (over(o) || (share(o) && before(o))) k = i; });
  const at = k < 0 ? 1 : Math.max(...rest.slice(0, k + 1).map((o) => A(o.phone)[2]));
  const after = rest.slice(k + 1).map((o) => { const p = A(o.phone); p[0] += h; p[2] += h; return { ...o, phone: p.join('/') }; });
  return [...rest.slice(0, k + 1), { ...m, desktop: desk, phone: `${at}/2/${at + h}/10` }, ...after];
}

const SEEN = [['CAP-A2ROUND2', 'f1 add video', 'f1 video moved'], ['CAP-STOPMOVE', 'g1 add video', 'g1 video moved'], ['CAP-STOPMOVE', 'g3 add video', 'g3 video moved down'], ['CAP-STOPMOVE', 'g4 add video', 'g4 video moved'], ['CAP-STOPMOVE2', 'h1 add video', 'h1 video moved'], ['CAP-STOPMOVE2', 'h4 add video', 'h4 video moved down'], ['CAP-STOPMOVE3', 'k1 add video', 'k1 video moved down'], ['CAP-STOPMOVE3', 'k2 add video', 'k2 video moved down']];

export default async function ({ groupCases }) {
  for (const [f, was, now] of SEEN) {
    const R = JSON.parse(readFileSync(new URL(`../../../parity/findings/${f}.json`, import.meta.url))).reads;
    const before = R[was].stack, want = R[now].stack, moved = before.filter((x) => !want.some((y) => y.id === x.id && y.desktop === x.desktop));
    if (moved.length !== 1) { groupCases.push({ name: `A2 stopped-phone move rule fits ${f} ${now}`, diffs: [`${moved.length} blocks moved, not 1`] }); continue; }
    const got = stopMove(before, moved[0].id, want.find((y) => y.id === moved[0].id).desktop);
    const diffs = want.map((w, k) => (got[k]?.id !== w.id || got[k].phone !== w.phone) && `phone ${k + 1}: oracle ${w.id} ${w.phone}, rule ${got[k]?.id} ${got[k]?.phone}`).filter(Boolean);
    groupCases.push({ name: `A2 stopped-phone move rule fits ${f} ${now}`, diffs: got.length === want.length ? diffs : [...diffs, `blocks: oracle ${want.length}, rule ${got.length}`] });
  }
}
