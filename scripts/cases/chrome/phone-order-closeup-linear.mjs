// scripts/cases/chrome/phone-order-closeup-linear.mjs: taking a block away from a phone stack (phone-order.js closeUp)
// closes up the blocks under it in linear time, and in memory that follows the blocks, not how far down their rows go. Each block below walked every row the gone block held and, for each
// row, every other block: 5,000 blocks under a 4-row block took about 0.8 s, 20,000 about 11 s. Every stack closes as before.
import { closeUp } from '../../../app/src/phone-order.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`phone closeUp linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const M = Number.MAX_SAFE_INTEGER;
  const run = (areas, gone) => {
    const s = { blocks: areas.map((area, id) => ({ id, layout: { mobile: { area: [...area] } } })) };
    closeUp(s, gone);
    return s.blocks.map((b) => b.layout.mobile.area);
  };

  // Small stacks close up as they did: a plain gap, a tall block over the gone one, a gap kept, two gone, rows not whole.
  for (const [areas, gone, want] of [
    [[[1, 2, 3, 10], [5, 2, 7, 10]], [[3, 2, 5, 10]], [[1, 2, 3, 10], [3, 2, 5, 10]]],
    [[[1, 2, 3, 10], [7, 2, 9, 10]], [[3, 2, 5, 10]], [[1, 2, 3, 10], [5, 2, 7, 10]]],
    [[[1, 2, 6, 5], [9, 2, 11, 10]], [[3, 5, 9, 10]], [[1, 2, 6, 5], [6, 2, 8, 10]]],
    [[[1, 2, 2, 10], [8, 2, 9, 10]], [[2, 2, 4, 10], [5, 2, 7, 10]], [[1, 2, 2, 10], [4, 2, 5, 10]]],
    [[[3, 2, 4, 10], [2, 2, 3, 10]], [[4, 2, 6, 10]], [[3, 2, 4, 10], [2, 2, 3, 10]]],
    [[[1.5, 2, 2.5, 10], [5.5, 2, 6.5, 10]], [[2.5, 2, 4.5, 10]], [[1.5, 2, 2.5, 10], [3.5, 2, 4.5, 10]]],
    [[[1, 2, 2, 10], [6, 2, 7, 10]], [[2, 2, 2, 10]], [[1, 2, 2, 10], [6, 2, 7, 10]]],
    [[[1, 2, 2, 10], [6, 2, 7, 10]], [[2, 2, Infinity, 10]], [[1, 2, 2, 10], [2, 2, 3, 10]]],
    [[], [[1, 2, 3, 10]], []],
    // Near the last safe whole number a covered run's length is taken before it is added, so no sum rounds.
    [[[M - 8, 2, M - 4, 10], [M - 3, 2, M - 2, 10], [M - 1, 2, M, 10]], [[M - 8, 2, M - 1, 10]], [[M - 8, 2, M - 4, 10], [M - 4, 2, M - 3, 10], [M - 3, 2, M - 2, 10]]],
  ]) {
    const got = run(areas, gone);
    if (j(got) !== j(want)) say(`closeUp(${j(areas)}, ${j(gone)}) is ${j(got)}, want ${j(want)}`);
  }

  // Rows far down the page (a saved file may hold any whole row): the work and memory follow the blocks, not the rows.
  for (const [what, areas, gone, want] of [
    ['a block at row 1e9 under a gone block from row 1', [[1e9, 2, 1e9 + 2, 10]], [[1, 2, 1e9 + 1, 10]], [[1, 2, 3, 10]]],
    ['a tall block and a block at row 1e9 under a gone block from row 1', [[5, 2, 5e8, 10], [1e9, 2, 1e9 + 2, 10]], [[1, 2, 1e9 + 1, 10]], [[1, 2, 5e8 - 4, 10], [499999996, 2, 499999998, 10]]],
    ['a block at row 2e9 under a gone block from row 1e9', [[2, 2, 3, 10], [2e9, 3, 2e9 + 1, 9]], [[1e9, 2, 3e9, 10]], [[2, 2, 3, 10], [1e9, 3, 1e9 + 1, 9]]],
  ]) {
    const t = performance.now();
    let got;
    try { got = run(areas, gone); } catch (e) { got = String(e); }
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} is ${j(got)}, want ${j(want)}`);
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
  }

  // A long stack under a 4-row block: each block rises by 4.
  for (const n of [10000, 20000]) {
    const areas = Array.from({ length: n }, (_, i) => [5 + i * 2, 2, 7 + i * 2, 10]);
    const t = performance.now();
    const got = run(areas, [[1, 2, 5, 10]]);
    const ms = performance.now() - t;
    const off = got.findIndex((a, i) => a[0] !== 1 + i * 2 || a[2] !== 3 + i * 2);
    if (off !== -1) say(`${n} blocks under a 4-row block: block ${off} is at ${j(got[off])}`);
    if (ms > 800) say(`${n} blocks under a 4-row block took ${Math.round(ms)} ms`);
  }
};
