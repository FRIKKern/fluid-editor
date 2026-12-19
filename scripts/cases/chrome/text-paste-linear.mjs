// scripts/cases/chrome/text-paste-linear.mjs: a paste onto the page finds its free place (text-paste.js freeArea) in one
// sweep down the rows. It read every block again for each row and column it tried, so a section of 12,000 blocks one under
// another took about 4 s and time grew with the square of the blocks. The places found are the same, and so are the
// errors: an area that is not a plain list of four numbers, or a size that is not a number, is read cell by cell as before.
import { freeArea } from '../../../app/src/text-paste.js';
import { LAST_LINE } from '../../../app/src/render.js';

// The cell-by-cell read as it was, for the seeded comparison below.
function oldFreeArea(blocks, w = 6, h = 2) {
  const areas = blocks.map((b) => b.layout.desktop.area);
  const bottom = Math.max(1, ...areas.map((a) => a[2]));
  for (let r = 1; r < bottom; r++) {
    for (let c = 2; c + w <= LAST_LINE.desktop - 1; c++) {
      if (!areas.some(([r0, c0, r1, c1]) => r < r1 && r0 < r + h && c < c1 && c0 < c + w)) return [r, c, r + h, c + w];
    }
  }
  return [bottom, 2, bottom + h, 2 + w];
}

export default ({ errors }) => {
  const say = (what, got, want) => {
    const g = JSON.stringify(got), w = JSON.stringify(want);
    if (g !== w) errors.push(`text paste linear: ${what}: got ${g}, want ${w}`);
  };
  const B = (...areas) => areas.map((area) => ({ layout: { desktop: { area } } }));
  const fast = (what, blocks, want) => {
    const t = performance.now();
    const got = freeArea(blocks);
    const ms = performance.now() - t;
    if (ms > 800) errors.push(`text paste linear: ${what} (${blocks.length} blocks) took ${Math.round(ms)} ms`);
    say(what, got, want);
  };
  const throws = (what, run) => {
    try { errors.push(`text paste linear: ${what}: gave ${JSON.stringify(run())}, want a TypeError`); } catch (e) {
      if (!(e instanceof TypeError)) errors.push(`text paste linear: ${what}: threw ${e?.constructor?.name}, want a TypeError`);
    }
  };

  // Many blocks: full-width rows one under another, the last first; and 6-column tiles four to a row.
  const n = 12000;
  fast('12,000 full-width rows', B(...Array.from({ length: n }, (_, i) => [n - i, 1, n - i + 1, 27])), [n + 1, 2, n + 3, 8]);
  fast('16,000 tiles four to a row', B(...Array.from({ length: 16000 }, (_, i) => [Math.floor(i / 4) + 1, (i % 4) * 6 + 2, Math.floor(i / 4) + 2, (i % 4) * 6 + 8])).reverse(),
    [4001, 2, 4003, 8]);

  // The places the cell-by-cell read gave.
  say('no blocks', freeArea([]), [1, 2, 3, 8]);
  say('one block', freeArea(B([1, 2, 3, 8])), [1, 8, 3, 14]);
  say('a full-width block', freeArea(B([1, 1, 3, 27])), [3, 2, 5, 8]);
  say('room at the right', freeArea(B([1, 2, 3, 20])), [1, 20, 3, 26]);
  say('3 by 1', freeArea(B([1, 2, 2, 23], [2, 5, 4, 9]), 3, 1), [1, 23, 2, 26]);
  say('parts of rows', freeArea(B([1.5, 2, 2.5, 26.5], [3, 1, 4.2, 9])), [3, 9, 5, 15]);
  say('a NaN top', freeArea(B([NaN, 2, 3, 8], [1, 2, 3, 26])), [3, 2, 5, 8]);
  say('a NaN bottom', freeArea(B([1, 2, NaN, 8])), [NaN, 2, NaN, 8]);
  say('24 wide', freeArea(B([1, 2, 3, 8]), 24, 2), [3, 2, 5, 26]);
  say('25 wide, no column fits', freeArea(B([1, 2, 5, 8]), 25, 2), [5, 2, 7, 27]);
  say('0 high', freeArea(B([1, 2, 3, 27]), 6, 0), [1, 2, 1, 8]);
  say('-1 wide', freeArea(B([1, 1, 3, 27], [3, 1, 4, 20]), -1, 2), [1, 2, 3, 1]);
  say('a width as text', freeArea(B([1, 2, 3, 8], [3, 1, 4, 27]), '6', 2), [4, 2, 6, '26']);
  say('a height as text', freeArea(B([1, 2, 3, 8], [3, 1, 4, 27]), 6, '2'), [4, 2, '42', 8]);
  say('numbers as text', freeArea(B(['1', '1', '3', '27'])), [3, 2, 5, 8]);
  say('an area of two', freeArea(B([1, 2], [2, 1, 4, 27])), [NaN, 2, NaN, 8]);
  say('an area with a gap', (() => { const a = [1, 1, 3, 27]; delete a[1]; return freeArea(B(a)); })(), [1, 2, 3, 8]);
  say('a gap among the blocks', (() => { const b = B([1, 1, 3, 27], [3, 1, 6, 27]); delete b[0]; return freeArea(b); })(), [NaN, 2, NaN, 8]);
  say('a number for an area', freeArea(B([1, 2, 3, 8], 7)), [NaN, 2, NaN, 8]);
  say('a subclass of Array', (() => { class L extends Array {} return freeArea(B(L.from([1, 1, 3, 27]))); })(), [3, 2, 5, 8]);
  say('blocks with their own map', freeArea({ map: () => [[1, 2, 4, 27]] }), [4, 2, 6, 8]);

  // Reads and errors as before: a getter is read as often, an own iterator used, a symbol or a missing area throws.
  let reads = 0;
  const getter = [0, 1, 3, 27];
  Object.defineProperty(getter, 0, { get: () => (reads++, 1) });
  say('a getter on the top', [freeArea(B(getter, [3, 1, 4, 27])), reads], [[4, 2, 6, 8], 57]);
  let walks = 0;
  const own = [1, 1, 3, 27];
  own[Symbol.iterator] = function* () { walks++; yield 5; yield 1; yield 6; yield 27; };
  say('an own iterator', [freeArea(B(own)), walks], [[1, 2, 3, 8], 1]);
  let values = 0;
  say('a bottom with valueOf', [freeArea(B([1, 1, { valueOf: () => (values++, 3) }, 27])), values], [[3, 2, 5, 8], 39]);
  throws('a symbol top', () => freeArea(B([Symbol('top'), 2, 3, 8])));
  throws('a symbol top after a block', () => freeArea(B([3, 2, 4, 8], [Symbol('top'), 2, 3, 8])));
  throws('a null area', () => freeArea(B([1, 2, 3, 8], null)));
  // Seeded comparison (mulberry32) with the old read: whole, part, NaN, infinite and negative edges, and odd sizes.
  let seed = 2026;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  const edge = () => pick([() => Math.floor(rnd() * 12), () => Math.floor(rnd() * 32) - 3, () => rnd() * 12, () => pick([NaN, -Infinity, 0, -0, 0.5, 1, 2, 26, 27, 28])])();
  const shown = (run) => { try { return JSON.stringify(run(), (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v)); } catch (e) { return `${e.constructor.name}`; } };
  let differ = 0;
  for (let t = 0; t < 2000; t++) {
    const blocks = B(...Array.from({ length: Math.floor(rnd() * (rnd() < 0.1 ? 40 : 8)) }, () => [edge(), edge(), Math.min(edge(), 60), edge()]));
    const size = rnd() < 0.6 ? [] : [pick([6, 1, 2, 3, 24, 25, 0, -1, 2.5, NaN, '6', undefined]), pick([2, 1, 0, 3, 0.5, -1, NaN, '2', undefined])];
    const want = shown(() => oldFreeArea(blocks, ...size)), got = shown(() => freeArea(blocks, ...size));
    if (got !== want && differ++ < 3) errors.push(`text paste linear: seeded case ${t}: got ${got}, want ${want}`);
  }
  if (differ) errors.push(`text paste linear: ${differ} of 2,000 seeded cases differ from the old read`);
  throws('an array-like area', () => freeArea(B({ 0: 1, 1: 1, 2: 3, 3: 27, length: 4 })));
};
