// scripts/cases/chrome/z-keys-linear.mjs: Arrange's Move to front and Move to back on a pick (z-keys.js) read the pick in
// one pass. Each block of the section asked ids.includes, so zEndOrder scanned the pick once per block, and the Arrange
// rows' grey state (arrangeEnds) asked it twice over; 20,000 picked of 40,000 blocks took seconds, and time grew with the
// square of the length. The ids now go in a Set once; anything but a plain array keeps its own includes. Every order,
// grey state and error reads as before: a seeded fuzz checks them against the old reading kept below.
import { zEndOrder, groupArrange, arrangeEnds } from '../../../app/src/z-keys.js';

// The old reading, as it was, for the fuzz.
function oldZEndOrder(blocks, ids, step, zOf) {
  const mine = blocks.filter((b) => ids.includes(b.id)), rest = blocks.filter((b) => !ids.includes(b.id));
  const front = step === 'front';
  if (!rest.length || (front ? Math.min(...mine.map(zOf)) >= Math.max(...rest.map(zOf)) : Math.max(...mine.map(zOf)) <= Math.min(...rest.map(zOf)))) return [];
  return mine.sort((x, y) => (front ? zOf(x) - zOf(y) : zOf(y) - zOf(x))).map((b) => b.id);
}
function oldGroupArrange(blocks, ids, how, z) {
  if (how === 'front' || how === 'back') return oldZEndOrder(blocks, ids, how, z).map((id) => ({ id, how }));
  return ids.length > 1 ? [{ ids, how }] : [{ id: ids[0], how }];
}
const oldArrangeEnds = (blocks, ids, z) => ({ top: !oldZEndOrder(blocks, ids, 'front', z).length, bottom: !oldZEndOrder(blocks, ids, 'back', z).length });

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`z keys linear: ${what}: got ${String(got).slice(0, 200)}, want ${String(want).slice(0, 200)}`); };
  const fast = (what, budget, run) => {
    const t = performance.now();
    const got = run();
    const ms = performance.now() - t;
    if (ms > budget) errors.push(`z keys linear: ${what} took ${Math.round(ms)} ms (budget ${budget} ms)`);
    return got;
  };
  const section = (n) => Array.from({ length: n }, (_, i) => ({ id: `b${i}`, z: i }));
  const z = (b) => b.z;

  // Long picks in a long section: the even blocks of 40,000, or the first half of them.
  {
    const blocks = section(40000), even = blocks.filter((_, i) => i % 2 === 0).map((b) => b.id);
    const front = fast('Move to front, 20,000 picked of 40,000', 1000, () => zEndOrder(blocks, even, 'front', z));
    same('front: the 20,000 ids, backmost first', JSON.stringify(front), JSON.stringify(even));
    const back = fast('Move to back, 20,000 picked of 40,000', 1000, () => zEndOrder(blocks, even, 'back', z));
    same('back: the 20,000 ids, frontmost first', JSON.stringify(back), JSON.stringify(even.slice().reverse()));
    const steps = fast('Arrange Move to front, 20,000 picked of 40,000', 1000, () => groupArrange(blocks, even, 'front', z));
    same('Arrange front: one step per id, backmost first', JSON.stringify(steps), JSON.stringify(even.map((id) => ({ id, how: 'front' }))));
    const ends = fast('Arrange rows grey state, 20,000 picked of 40,000', 1000, () => arrangeEnds(blocks, even, z));
    same('neither end greyed', JSON.stringify(ends), '{"top":false,"bottom":false}');
    const lower = blocks.slice(0, 20000).map((b) => b.id);
    const atBack = fast('Arrange rows grey state, the back 20,000 of 40,000', 1000, () => arrangeEnds(blocks, lower, z));
    same('the back half greys Move to back', JSON.stringify(atBack), '{"top":false,"bottom":true}');
    const all = blocks.map((b) => b.id);
    same('all picked: nothing to move', fast('Move to front, all 40,000 picked', 1000, () => zEndOrder(blocks, all, 'front', z)).length, 0);
  }

  // As before: odd ids, a string or String of ids read by includes, and the errors the old reading threw.
  // Each value keeps its type in the comparison: 1 and '1', 0 and -0, a symbol and its name all differ. What the ids saw
  // (getter reads, includes calls, iterator runs) is part of the result too.
  const sym = Symbol('s'), seen = [];
  const typed = (_, v) => (typeof v === 'number' ? `n:${Object.is(v, -0) ? '-0' : String(v)}` : typeof v === 'string' ? `s:${v}`
    : typeof v === 'symbol' ? `y:${v.toString()}` : v === undefined ? 'u' : typeof v === 'boolean' ? `b:${v}` : v);
  const run = (f) => {
    seen.length = 0;
    let out;
    try { out = `ok ${JSON.stringify(f(), typed)}`; } catch (e) { out = `${e?.constructor?.name}: ${e?.message}`; }
    return `${out} seen ${seen.join(',')}`;
  };
  // Arrays whose reads can be seen, made fresh for each run.
  const odd = {
    includesGetter: () => Object.defineProperty(['b'], 'includes', { get() { seen.push('includes'); throw new TypeError('includes read'); } }),
    ownIncludes: () => Object.assign(['x'], { includes(id) { seen.push(`includes ${String(id)}`); return id === 'b'; } }),
    iterator: () => Object.assign(['b'], { [Symbol.iterator]: function* () { seen.push('iterator'); yield 'x'; } }),
    indexGetter: () => { let n = 0; return Object.defineProperty(['a', 'a'], 0, { get() { seen.push('index 0'); return n++ ? 'x' : 'b'; } }); },
    subclass: () => { class Ids extends Array { includes(id) { seen.push(`sub ${String(id)}`); return super.includes(id); } } return Ids.from(['b']); },
    otherProto: () => Object.setPrototypeOf([, 'a'], Object.assign(Object.create(Array.prototype), { 0: 'b' })),
    lengthy: () => { const a = ['b']; a.length = 3; return a; },
  };
  const pairs = [
    ['NaN matches NaN', [{ id: NaN, z: 2 }, { id: 'x', z: 1 }], [NaN], 'back'],
    ['-0 matches 0', [{ id: 0, z: 0 }, { id: 'x', z: 1 }], [-0], 'front'],
    ['a symbol id', [{ id: sym, z: 0 }, { id: 'x', z: 1 }], [sym], 'front'],
    ['a hole reads as undefined', [{ z: 0 }, { id: 'x', z: 1 }], [, 'y'], 'front'],
    ['a string of ids reads by includes', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], 'abc', 'front'],
    ['a String of ids reads by includes', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], new String('abc'), 'front'],
    ['an object with its own includes', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], { includes: (id) => id === 'b' }, 'front'],
    ['an array with its own includes', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], Object.assign(['x'], { includes: (id) => id === 'b' }), 'front'],
    ['null ids on an empty section', [], null, 'front'],
    ['null ids', [{ id: 'b', z: 0 }], null, 'front'],
    ['undefined ids', [{ id: 'b', z: 0 }], undefined, 'back'],
    ['a symbol for ids', [{ id: 'b', z: 0 }], Symbol('ids'), 'back'],
    ['a number for ids', [{ id: 'b', z: 0 }], 5, 'back'],
    ['an object with toString for ids', [{ id: 'b', z: 0 }], { toString: () => 'b' }, 'back'],
    ['null blocks', null, ['b'], 'front'],
    ['an empty section never reads includes', [], odd.includesGetter, 'front'],
    ['an includes getter that throws', [{ id: 'b', z: 0 }], odd.includesGetter, 'front'],
    ['an array with its own includes is called per block', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }, { id: 'y', z: 2 }], odd.ownIncludes, 'front'],
    ['an array with its own iterator is read by index', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], odd.iterator, 'front'],
    ['an id behind a getter is read per block', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }, { id: 'b', z: 2 }], odd.indexGetter, 'back'],
    ['an Array subclass keeps its includes', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], odd.subclass, 'front'],
    ['a hole the prototype fills', [{ id: 'b', z: 0 }, { id: 'x', z: 1 }], odd.otherProto, 'front'],
    ['holes past the end read as undefined', [{ z: 0 }, { id: 'x', z: 1 }], odd.lengthy, 'front'],
    ['undefined blocks', undefined, ['b'], 'front'],
  ];
  const fresh = (ids) => (Object.values(odd).includes(ids) ? ids() : ids);
  for (const [what, blocks, ids, step] of pairs) {
    same(what, run(() => zEndOrder(blocks, fresh(ids), step, z)), run(() => oldZEndOrder(blocks, fresh(ids), step, z)));
  }
  same('a zOf that throws', run(() => zEndOrder([{ id: 'a' }, { id: 'b' }], ['a'], 'front', () => { throw new TypeError('no z'); })),
    run(() => oldZEndOrder([{ id: 'a' }, { id: 'b' }], ['a'], 'front', () => { throw new TypeError('no z'); })));

  // Seeded fuzz (mulberry32): small sections and picks of mixed ids, the odd arrays above among them, against the old
  // reading; 0 differences in output, in the error thrown or in what the ids saw.
  let seed = 0x5eed2;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const pool = ['a', 'b', 'c', 'ab', '', 0, -0, 1, '0', '1', NaN, null, undefined, sym, true];
  const zs = [0, 1, 2, 3, -1, 0.5, NaN, Infinity, '2', null];
  const stepsList = ['front', 'back', 'forward', 'backward', '', undefined];
  let diffs = 0;
  for (let k = 0; k < 20000; k++) {
    const n = Math.floor(rnd() * 7);
    const blocks = Array.from({ length: n }, () => (rnd() < 0.1 ? { z: pick(zs) } : { id: pick(pool), z: pick(zs) }));
    const kind = rnd();
    const ids = kind < 0.7 ? Array.from({ length: Math.floor(rnd() * 5) }, () => pick(pool))
      : kind < 0.8 ? 'abc0'.slice(Math.floor(rnd() * 3))
      : kind < 0.85 ? new String('ab1')
      : kind < 0.9 ? pick([null, undefined, 3, Symbol('k'), { toString: () => 'a' }])
      : kind < 0.93 ? Object.assign(['a'], { includes: (id) => id === 'b' })
      : kind < 0.96 ? pick(Object.values(odd))
      : [, 'a', ,];
    const step = pick(stepsList), zOf = rnd() < 0.05 ? () => { throw new RangeError('z'); } : z;
    const checks = [
      [() => zEndOrder(blocks, fresh(ids), step, zOf), () => oldZEndOrder(blocks, fresh(ids), step, zOf)],
      [() => groupArrange(blocks, fresh(ids), step, zOf), () => oldGroupArrange(blocks, fresh(ids), step, zOf)],
      [() => arrangeEnds(blocks, fresh(ids), zOf), () => oldArrangeEnds(blocks, fresh(ids), zOf)],
    ];
    for (const [now, was] of checks) {
      const got = run(now), want = run(was);
      if (got !== want && diffs++ < 5) errors.push(`z keys linear: fuzz case ${k} differs: got ${got.slice(0, 160)}, want ${want.slice(0, 160)}`);
    }
  }
  same('fuzz differences', diffs, 0);
};
