// scripts/cases/chrome/tidy-section-rows-linear.mjs: Tidy Section (tidy-section.js) closes the empty rows between a
// section's blocks in time and memory that follow the blocks, not how many rows lie between them. It walked every row from
// the top block down to the bottom one and, for each row, read every block: 1,000 blocks 100 rows apart took about 2 s,
// 2,000 blocks 50 rows apart about 6 s, and one gap of 1,000,000 rows threw a RangeError (the run of empty rows was spread
// into one push). Every section tidies as before.
import { tidy } from '../../../app/src/tidy-section.js';
import { LAST_LINE } from '../../../app/src/render.js';

// tidy as it was before rows were read from the blocks' spans, kept to check the new one against.
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const key = (i, j) => (i < j ? `${i},${j}` : `${j},${i}`);
const steps = (a, b) => [
  a[0] === b[2] - 1 && a[0] > b[0] && [1, 0], a[2] === b[0] + 1 && a[2] < b[2] && [-1, 0],
  a[1] === b[3] - 1 && a[1] > b[1] && [0, 1], a[3] === b[1] + 1 && a[3] < b[3] && [0, -1],
].filter(Boolean);
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
function oldTidy(blocks, view, minRows = () => 1, locked = () => false) {
  const last = LAST_LINE[view], L = (b) => b.layout[view];
  const A = blocks.map((b) => [...L(b).area]), held = blocks.map((b) => !!locked(b));
  const live = blocks.map((b, i) => i).filter((i) => !L(blocks[i]).hidden);
  const before = (i, j) => A[i][0] - A[j][0] || A[i][1] - A[j][1] || i - j;
  const was = new Set();
  for (const i of live) for (const j of live) if (i < j && hit(A[i], A[j])) was.add(key(i, j));
  const fits = (i, a) => a[0] >= 1 && a[1] >= 1 && a[3] <= last && a[2] > a[0] && a[3] > a[1]
    && live.every((j) => j === i || !hit(a, A[j]) || was.has(key(i, j)));
  let apart = 0;
  const order = [...live].sort(before);
  for (const [n, i] of order.entries()) for (const j of order.slice(n + 1)) {
    if (L(blocks[i]).z !== L(blocks[j]).z || !hit(A[i], A[j])) continue;
    const [k, o] = !held[j] ? [j, i] : !held[i] ? [i, j] : [];
    if (k == null) continue;
    for (const [dr, dc] of steps(A[k], A[o])) {
      const a = [A[k][0] + dr, A[k][1] + dc, A[k][2] + dr, A[k][3] + dc];
      was.delete(key(i, j));
      if (fits(k, a)) { A[k] = a; apart++; break; }
      was.add(key(i, j));
    }
  }
  const top = Math.min(...live.map((i) => A[i][0])), bottom = Math.max(...live.map((i) => A[i][2]));
  const lockTop = Math.max(0, ...live.filter((i) => held[i]).map((i) => A[i][0]));
  const cut = [];
  for (let r = top, run = []; r < bottom; r++) {
    if (!live.some((i) => A[i][0] <= r && r < A[i][2])) { run.push(r); continue; }
    if (run.length > 1 && run[0] > lockTop) cut.push(...run.slice(1));
    run = [];
  }
  const up = (line) => line - cut.filter((r) => r < line).length;
  for (const i of live) if (!held[i]) A[i] = [up(A[i][0]), A[i][1], up(A[i][2]), A[i][3]];
  let edges = 0;
  const done = [];
  for (const i of [...live].sort(before)) {
    const marks = [...done, ...live.filter((j) => held[j] && j !== i)];
    if (!held[i]) for (let e = 0; e < 4; e++) {
      const at = marks.map((j) => A[j][e]);
      const to = at.includes(A[i][e]) ? undefined : at.find((v) => Math.abs(v - A[i][e]) === 1);
      if (to === undefined) continue;
      const a = [...A[i]]; a[e] = to;
      const h = a[2] - a[0];
      if (h < A[i][2] - A[i][0] && h < minRows(blocks[i])) continue;
      if (fits(i, a)) { A[i] = a; edges++; }
    }
    done.push(i);
  }
  const said = [cut.length && `closed ${count(cut.length, 'row')}`, edges && `lined up ${count(edges, 'edge')}`, apart && `pushed apart ${count(apart, 'overlap')}`].filter(Boolean).join(', ');
  return { areas: A, rows: cut.length, edges, apart, note: said ? said[0].toUpperCase() + said.slice(1) : 'Section already tidy' };
}

// Equal leaf by leaf with Object.is, so -0, NaN and holes count.
const same = (x, y) => {
  if (Object.is(x, y)) return true;
  if (!x || !y || typeof x !== 'object' || typeof y !== 'object' || Array.isArray(x) !== Array.isArray(y)) return false;
  const kx = Object.keys(x), ky = Object.keys(y);
  return (!Array.isArray(x) || x.length === y.length) && kx.length === ky.length && kx.every((k, i) => k === ky[i] && same(x[k], y[k]));
};

export default ({ errors }) => {
  const say = (what) => errors.push(`tidy section rows linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const M = Number.MAX_SAFE_INTEGER;
  const block = (area, more = {}) => ({ layout: { desktop: { area, z: 1, ...more } } });
  const run = (f, blocks, locked = () => false) => {
    const calls = [];
    try {
      return { out: f(blocks, 'desktop', (b) => { calls.push(['rows', blocks.indexOf(b)]); return 1; }, (b) => { calls.push(['locked', blocks.indexOf(b)]); return locked(b); }), calls };
    } catch (e) { return { threw: [e?.constructor?.name, e?.message], calls }; }
  };

  // Small sections tidy as they did: a plain gap, a locked block below the gap, rows not whole, a top at -0, a hidden block
  // in the gap, a gap at the end, and a gap near the last safe whole number.
  const locked = block([10, 1, 11, 5]);
  for (const [what, blocks, want, lock] of [
    ['a gap of three rows', [block([1, 1, 2, 5]), block([5, 1, 6, 5])], { rows: 2, areas: [[1, 1, 2, 5], [3, 1, 4, 5]] }],
    ['a gap above a locked block', [block([1, 1, 2, 5]), locked], { rows: 0, areas: [[1, 1, 2, 5], [10, 1, 11, 5]] }, (b) => b === locked],
    ['half rows', [block([1.5, 1, 2.5, 5]), block([6.5, 1, 7.5, 5])], { rows: 3, areas: [[1.5, 1, 2.5, 5], [3.5, 1, 4.5, 5]] }],
    ['a whole top, a half end', [block([1, 1, 2.5, 5]), block([6, 1, 7, 5])], { rows: 2, areas: [[1, 1, 2.5, 5], [4, 1, 5, 5]] }],
    ['a top at -0', [block([-0, 1, 1, 5]), block([4, 1, 5, 5])], { rows: 2, areas: [[-0, 1, 1, 5], [2, 1, 3, 5]] }],
    ['a hidden block in the gap', [block([1, 1, 2, 5]), block([3, 1, 4, 5], { hidden: true }), block([6, 1, 7, 5])], { rows: 3, areas: [[1, 1, 2, 5], [3, 1, 4, 5], [3, 1, 4, 5]] }],
    ['third rows (the old walk)', [block([1 / 3, 1, 4 / 3, 5]), block([16 / 3, 1, 19 / 3, 5])], { rows: 3, areas: [[1 / 3, 1, 4 / 3, 5], [16 / 3 - 3, 1, 19 / 3 - 3, 5]] }],
    ['quarter rows', [block([1.25, 1, 2.25, 5]), block([6.25, 1, 7.25, 5])], { rows: 3, areas: [[1.25, 1, 2.25, 5], [3.25, 1, 4.25, 5]] }],
    ['a start at Infinity', [block([1, 1, 2, 5]), block([Infinity, 1, 3, 5]), block([6, 1, 7, 5])], { rows: 3, areas: [[1, 1, 2, 5], [Infinity, 1, 3, 5], [3, 1, 4, 5]] }],
    ['near the last safe row', [block([M - 10, 1, M - 9, 5]), block([M - 3, 1, M - 2, 5])], { rows: 5, areas: [[M - 10, 1, M - 9, 5], [M - 8, 1, M - 7, 5]] }],
    ['no blocks', [], { rows: 0, areas: [] }],
  ]) {
    const got = run(tidy, blocks, lock), old = run(oldTidy, blocks, lock);
    if (!same(got, old)) say(`${what} tidies to ${j(got)}, the old code to ${j(old)}`);
    if (!got.out || got.out.rows !== want.rows || !same(got.out.areas, want.areas)) say(`${what} tidies to ${j(got.out ?? got.threw)}, want ${j(want)}`);
  }

  // Seeded random sections against the old code. What they hold: whole, half, quarter, third and tenth rows and a mix of
  // them; gaps of up to 9,000 rows; rows near MAX_SAFE_INTEGER, near 2^52 in halves, and near -MAX_SAFE_INTEGER; -0, NaN,
  // 1e300, strings, null and undefined; a start at Infinity; upside-down areas; the same block twice; hidden and locked
  // blocks; z; blocks that throw. What they leave out: only sections the old walk cannot finish or would take long on,
  // that is an end at Infinity or a start at -Infinity (endless), a top whose r++ no longer moves, a bottom past
  // MAX_SAFE_INTEGER, and more than 20,000 rows. Thirds, tenths, NaN and strings take the old walk in the new code too.
  let seed = 145;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const UNIT = { whole: 1, half: 0.5, quarter: 0.25, third: 1 / 3, tenth: 0.1, near52: 0.5 };
  const BASE = { near: M - 40, near52: 2 ** 52 - 20.5, nearNeg: -M, zero: -3, far: 1.5 };
  let checked = 0, closed = 0, skipped = 0;
  const seen = {};
  for (let t = 0; t < 4000; t++) {
    const mode = pick(['whole', 'whole', 'half', 'quarter', 'third', 'tenth', 'mixed', 'odd', 'near', 'near52', 'nearNeg', 'zero', 'far']);
    const base = BASE[mode] ?? 1, unit = UNIT[mode] ?? 1;
    const row = () => {
      if (mode === 'odd' && rnd() < 0.3) return pick([NaN, -0, 0, '3', 2.5, -1, 1e300, null, undefined, Infinity]);
      if (mode === 'mixed') return base + Math.floor(rnd() * 30) * pick([1, 0.5, 0.25, 1 / 3, 0.1]);
      if (mode === 'far') return base + Math.floor(rnd() * 4) * 3000 + 0.5 * Math.floor(rnd() * 4);
      if (rnd() < 0.05 && (mode === 'whole' || mode === 'zero')) return -0;
      return base + Math.floor(rnd() * 30) * unit;
    };
    const blocks = [];
    for (let n = Math.floor(rnd() * 9), i = 0; i < n; i++) {
      if (blocks.length && rnd() < 0.08) { blocks.push(pick(blocks)); continue; }
      if (rnd() < 0.01) { blocks.push(pick([null, {}, { layout: {} }])); continue; }
      const r0 = row(), r1 = rnd() < 0.85 && Number.isFinite(r0) ? Math.min(r0 + (1 + Math.floor(rnd() * 4)) * pick([1, unit]), mode === 'near' ? M : Infinity) : row();
      const c0 = 1 + Math.floor(rnd() * 20);
      blocks.push(block([r0, c0, r1, c0 + 1 + Math.floor(rnd() * 6)], { z: pick([1, 1, 2]), ...(rnd() < 0.1 ? { hidden: true } : {}) }));
    }
    const live = blocks.filter((b) => b?.layout?.desktop && !b.layout.desktop.hidden);
    const top = Math.min(...live.map((b) => Number(b.layout.desktop.area[0]))), bottom = Math.max(...live.map((b) => Number(b.layout.desktop.area[2])));
    if (top < bottom && (!(bottom - top < 2e4) || top + 1 === top || bottom > M)) { skipped++; continue; }
    const held = new Set(blocks.filter(() => rnd() < 0.15));
    const got = run(tidy, blocks, (b) => held.has(b)), old = run(oldTidy, blocks, (b) => held.has(b));
    checked++;
    if (old.out?.rows) { closed++; seen[mode] = (seen[mode] ?? 0) + 1; }
    if (!same(got, old)) { say(`random section ${t} (${mode}) ${j(blocks.map((b) => b?.layout?.desktop?.area))} tidies to ${j(got).slice(0, 200)}, the old code to ${j(old).slice(0, 200)}`); break; }
  }
  const thin = ['whole', 'half', 'quarter', 'mixed', 'near', 'near52', 'far'].filter((m) => !(seen[m] >= 20));
  if (checked < 3000 || closed < 1000 || skipped > 400 || thin.length) say(`random sections: ${checked} checked, ${skipped} left out, ${closed} with rows closed (${j(seen)}), too few for ${j(thin)}`);

  // Many blocks far apart, and one long gap: whole, half and quarter rows, read from the blocks.
  const apart = (n, gap) => Array.from({ length: n }, (_, i) => block([1 + gap * i, 1 + (i % 2) * 10, 2 + gap * i, 5 + (i % 2) * 10]));
  for (const [what, blocks, want] of [
    ['1,000 blocks 100 rows apart', apart(1000, 100), { rows: 98 * 999, areas: apart(1000, 2).map((b) => b.layout.desktop.area) }],
    ['500 blocks 400 rows apart', apart(500, 400), { rows: 398 * 499, areas: apart(500, 2).map((b) => b.layout.desktop.area) }],
    ['two blocks 1,000,000 rows apart', [block([1, 1, 2, 5]), block([1e6, 1, 1e6 + 1, 5])], { rows: 1e6 - 3, areas: [[1, 1, 2, 5], [3, 1, 4, 5]] }],
    ['two half-row blocks 1,000,000 rows apart', [block([1.5, 1, 2.5, 5]), block([1000001.5, 1, 1000002.5, 5])], { rows: 999998, areas: [[1.5, 1, 2.5, 5], [3.5, 1, 4.5, 5]] }],
    ['500 quarter-row blocks 400 rows apart', apart(500, 400).map((b) => block(b.layout.desktop.area.map((v, k) => (k % 2 ? v : v + 0.25)))), { rows: 398 * 499, areas: apart(500, 2).map((b) => b.layout.desktop.area.map((v, k) => (k % 2 ? v : v + 0.25))) }],
  ]) {
    const t = performance.now();
    const got = run(tidy, blocks);
    const ms = performance.now() - t;
    if (!got.out || got.out.rows !== want.rows || !same(got.out.areas, want.areas)) say(`${what} tidies to ${j(got.threw ?? { rows: got.out.rows, first: got.out.areas.slice(0, 3) })}, want ${want.rows} rows closed and every block 2 rows apart`);
    if (ms > 500) say(`${what} took ${Math.round(ms)} ms`);
  }
};
