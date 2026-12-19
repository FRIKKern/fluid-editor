// scripts/cases/chrome/drop-new-section-linear.mjs: a group of held blocks let go on the line between two sections finds
// its blocks' areas (drop-new-section.js newSectionAreas) in linear time. Each held id walked the section's blocks from
// the first to find its own, so 40,000 held blocks took about 2.6 s and time grew with the square of their count. The ids
// are now looked up in a map of the blocks; the areas, nulls and throws read as before.
import { newSectionAreas } from '../../../app/src/drop-new-section.js';

// drop-new-section.js as main has it: what the map must give.
function oldNewSectionAreas(ids, from) {
  const as = ids.map((id) => from.blocks.find((b) => b.id === id)?.layout.desktop.area);
  if (as.some((a) => !a)) return null;
  const dr = 1 - Math.min(...as.map((a) => a[0]));
  return new Map(ids.map((id, k) => [id, [as[k][0] + dr, as[k][1], as[k][2] + dr, as[k][3]]]));
}

// A result as text that tells -0 from 0, NaN from null and a number id from a string one.
const num = (v) => (Object.is(v, -0) ? '-0' : typeof v === 'number' ? String(v) : `${typeof v}:${String(v)}`);
const shown = (m) => (m === null ? 'null' : m instanceof Map ? `Map ${[...m].map(([k, a]) => `${num(k)}=${a.map(num).join(',')}`).join(' ')}` : `? ${String(m)}`);
const outcome = (fn) => { try { return `ok ${shown(fn())}`; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`drop new section linear: ${what}`);
  const block = (id, r) => ({ id, layout: { desktop: { area: [r, 1 + (r % 5), r + 2, 3 + (r % 7)] } } });
  const fast = (what, ids, from, check) => {
    const t = performance.now();
    const got = newSectionAreas(ids, from);
    const ms = performance.now() - t;
    if (ms > 400) say(`${what} took ${Math.round(ms)} ms`);
    const bad = check(got);
    if (bad) say(`${what}: ${bad}`);
  };
  const N = 60000;

  // 60,000 blocks, every one held, the last first: each found, the group's top moved to row 1.
  const blocks = Array.from({ length: N }, (_, i) => block(`b${i}`, i + 3));
  const all = blocks.map((b) => b.id).reverse();
  fast('60,000 held blocks, last first', all, { blocks }, (got) => {
    if (!(got instanceof Map) || got.size !== N) return `got ${got === null ? 'null' : got.size} areas, want ${N}`;
    for (let i = 0; i < N; i += 997) {
      const a = got.get(`b${i}`), r = i + 3, want = [r - 2, 1 + (r % 5), r, 3 + (r % 7)];
      if (a?.join() !== want.join()) return `b${i}: got ${a}, want ${want}`;
    }
    return '';
  });
  // 60,000 held ids, the last not a block of the section: null.
  fast('60,000 held ids, the last not in the section', [...all.slice(1), 'gone'], { blocks }, (got) => (got === null ? '' : 'want null'));
  // 60,000 blocks of one id: each id is its first block, as the walk found it.
  const same = Array.from({ length: N }, (_, i) => block('x', i + 9));
  fast('60,000 blocks of one id, held 60,000 times', Array(N).fill('x'), { blocks: same },
    (got) => (got?.size === 1 && got.get('x').join() === '1,5,3,5' ? '' : `got ${shown(got).slice(0, 80)}`));

  // Small sections from a seeded draw: newSectionAreas gives what main gives, nulls, -0, NaN and throws included.
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const IDS = ['a', 'b', 'c', 'd', 0, -0, 1, '1', '0', NaN, null, undefined, '', true];
  const AREAS = [[1, 1, 2, 2], [3, 2, 5, 4], [-0, 1, 1, 2], [0, 0, 0, 0], [2.5, 1, 3, 9], [NaN, 1, 2, 2], [1e300, 1, 2, 3], [], undefined, null];
  const draw = () => {
    const k = rnd(20);
    if (k === 0) return null;
    if (k === 1) return undefined;
    if (k === 2) return { id: IDS[rnd(IDS.length)] }; // no layout: throws once it is found
    if (k === 3) return { id: IDS[rnd(IDS.length)], layout: {} };
    if (k === 4) return 7;
    return { id: IDS[rnd(IDS.length)], layout: { desktop: { area: AREAS[rnd(AREAS.length)] } } };
  };
  let runs = 0;
  for (let n = 0; n < 30000; n++) {
    const list = Array.from({ length: rnd(9) }, draw);
    if (rnd(12) === 0 && list.length) delete list[rnd(list.length)]; // a hole
    const ids = Array.from({ length: rnd(6) }, () => IDS[rnd(IDS.length)]);
    const from = { blocks: list };
    const got = outcome(() => newSectionAreas(ids, from)), want = outcome(() => oldNewSectionAreas(ids, from));
    if (got !== want) { say(`ids ${ids.map(num).join(',')} over ${list.length} blocks: got ${got}, want ${want}`); return; }
    runs++;
  }
  if (runs !== 30000) say(`drew ${runs} of 30000 sections`);

  // Sections that are not a list of blocks, and no ids, end as on main.
  const ends = [
    ['no ids, no section', [], null], ['no ids, no blocks', [], {}], ['an id, no blocks', ['a'], {}], ['an id, no section', ['a'], null],
    ['an id, blocks a string', ['a'], { blocks: 'ab' }], ['an id, blocks a number', ['a'], { blocks: 3 }],
    ['an id, blocks an object with find', ['a'], { blocks: { find: () => block('a', 4) } }],
    ['an id, a found block before a null', ['a'], { blocks: [block('a', 2), null] }], ['an id, a null before it', ['a'], { blocks: [null, block('a', 2)] }],
    ['NaN, a null after a block', [NaN], { blocks: [block(NaN, 2), null] }], ['NaN alone', [NaN], { blocks: [block(NaN, 2)] }],
  ];
  for (const [what, ids, from] of ends) {
    const got = outcome(() => newSectionAreas(ids, from)), want = outcome(() => oldNewSectionAreas(ids, from));
    if (got !== want) say(`${what}: got ${got}, want ${want}`);
  }
};
