// scripts/cases/chrome/image-presets-linear.mjs: Edit image's Presets (image-presets.js nextName) names a new preset in
// linear time. Each Preset n+1, n+2... was looked for with list.some, which walked the whole list again for every name in
// use, so 20,000 presets named past the count took about 1.4 s, and time grew with the square of the list. The names are
// now read once; the name given, and the TypeError thrown at a missing preset, are as before.
import { nextName } from '../../../app/src/image-presets.js';

// The line this file replaced, as the oracle.
const before = (list) => { let i = list.length + 1; while (list.some((p) => p.name === `Preset ${i}`)) i++; return `Preset ${i}`; };
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const SOME = Array.prototype.some;
const run = (f, list) => { try { return { value: f(list) }; } catch (e) { return { error: `${e?.constructor?.name}: ${e?.message}` }; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`image presets linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const same = (what, list) => {
    const want = run(before, list), got = run(nextName, list);
    if (j(got) !== j(want)) say(`${what}: got ${j(got)}, want ${j(want)}`);
  };
  const fast = (what, list, want) => {
    const t = performance.now();
    const got = run(nextName, list);
    const ms = performance.now() - t;
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
    if (j(got) !== j(want)) say(`${what}: got ${j(got)}, want ${j(want)}`);
  };

  const name = (value) => ({ value });
  // Every name in use past the count: one read of the list, in any order.
  const n = 30000;
  const past = Array.from({ length: n }, (_, i) => ({ name: `Preset ${n + 1 + i}` }));
  fast('30,000 presets named past the count', past, name(`Preset ${2 * n + 1}`));
  fast('30,000 presets named past the count, last first', [...past].reverse(), name(`Preset ${2 * n + 1}`));
  const twice = Array.from({ length: n }, (_, i) => ({ name: `Preset ${2 * n + 1 + i}` }));
  fast('60,000 presets, every name twice', [...twice, ...twice], name(`Preset ${3 * n + 1}`));
  fast('30,000 presets named past the count, then an Other', [...past.slice(0, n - 1), { name: 'Other' }], name(`Preset ${2 * n}`));
  fast('30,000 presets named past the count, then a null', [...past.slice(0, n - 1), null], { error: "TypeError: Cannot read properties of null (reading 'name')" });

  // Short lists read as the old line did: holes, missing presets, names that are no strings, lists that are no Array.
  const holey = [{ name: 'Preset 4' }, , { name: 'Preset 5' }]; // eslint-disable-line no-sparse-arrays
  const own = Object.assign([{ name: 'Preset 2' }], { some: () => false });
  class Presets extends Array { some(f) { return super.some(f); } }
  for (const [what, list] of [
    ['none', []],
    ['one not in the way', [{ name: 'Preset 1' }]],
    ['one in the way', [{ name: 'Preset 2' }]],
    ['a run in the way', [{ name: 'Preset 4' }, { name: 'Preset 5' }, { name: 'Preset 6' }]],
    ['a hole', holey],
    ['a null before the name', [null, { name: 'Preset 3' }]],
    ['a null after the name', [{ name: 'Preset 3' }, null]],
    ['the name after a null', [{ name: 'Preset 4' }, null, { name: 'Preset 5' }]],
    ['undefined, not in the way', [{ name: 'Preset 3' }, undefined, { name: 'x' }]],
    ['a number, a string, a symbol', [1, 'Preset 4', Symbol('s')]],
    ['names that are no strings', [{ name: new String('Preset 3') }, { name: 3 }, { name: { toString: () => 'Preset 3' } }]],
    ['a name with spaces', [{ name: 'Preset  2' }, { name: ' Preset 2' }]],
    ['an Array with its own some', own],
    ['an Array subclass', Presets.from([{ name: 'Preset 2' }, { name: 'Preset 3' }])],
    ['an array-like', { length: 1, some: (f) => [{ name: 'Preset 2' }].some(f) }],
    ['a string', 'ab'],
    ['null', null],
    ['undefined', undefined],
    ['a getter that throws', [{ name: 'Preset 2' }, { get name() { throw new RangeError('no name'); } }]],
  ]) same(what, list);

  // Getters and some read as often, and in the same order, as by the old line: each side gets a fresh list.
  const fresh = (what, make) => {
    const a = make(), b = make();
    const want = { ...run(before, a.list), reads: a.reads() }, got = { ...run(nextName, b.list), reads: b.reads() };
    if (j(got) !== j(want)) say(`${what}: got ${j(got)}, want ${j(want)}`);
  };
  const counted = (build) => () => { const log = []; return { list: build(log), reads: () => log.join(' ') }; };
  fresh('a name getter that throws on its second read', counted((log) => [{ get name() { log.push('name'); if (log.length > 1) throw new RangeError('read twice'); return 'Preset 2'; } }]));
  fresh('a name getter that changes', counted((log) => [{ get name() { log.push('name'); return log.length < 4 ? `Preset ${log.length + 1}` : 'Other'; } }]));
  fresh('a name getter on the prototype', counted((log) => { const proto = { get name() { log.push('proto'); return 'Preset 3'; } }; return [{ name: 'Preset 2' }, Object.create(proto)]; }));
  fresh('an inherited plain name', counted(() => [Object.create({ name: 'Preset 2' }), { name: 'Preset 3' }]));
  fresh('a some getter', counted((log) => Object.defineProperty([{ name: 'Preset 2' }, { name: 'Preset 3' }], 'some', { get() { log.push('some'); return SOME; } })));
  fresh('an index getter', counted((log) => Object.defineProperty([{ name: 'Preset 3' }, null], 0, { get() { log.push('0'); return { name: 'Preset 3' }; } })));
  // A Proxy cannot be told from a plain object without running one of its traps. One whose traps agree with its target
  // (no trap, or getOwnPropertyDescriptor and get that throw alike) gives the old name and error, though not the old trap
  // count. One whose get or has answers otherwise than getOwnPropertyDescriptor can give another name: the one pass reads
  // descriptors, so it never runs get. The app's presets come from readPresets as plain JSON objects, so none is a Proxy.
  {
    const got = run(nextName, [new Proxy({}, { get: () => 'Preset 2' })]), old = run(before, [new Proxy({}, { get: () => 'Preset 2' })]);
    if (j(got) !== j({ value: 'Preset 2' }) || j(old) !== j({ value: 'Preset 3' })) say(`a Proxy whose get answers alone: got ${j(got)} (old line ${j(old)}), want Preset 2 (old line Preset 3)`);
  }
  same('a Proxy preset', [new Proxy({ name: 'Preset 2' }, {})]);
  same('a Proxy preset that throws', [{ name: 'Preset 2' }, new Proxy({}, { getOwnPropertyDescriptor() { throw new RangeError('trap'); }, get() { throw new RangeError('trap'); } })]);

  // Seeded lists of names near the count, holes, nulls and other values.
  const rand = mulberry32(80);
  for (let round = 0; round < 3000; round++) {
    const size = Math.floor(rand() * 12);
    const list = [];
    for (let k = 0; k < size; k++) {
      const r = rand();
      if (r < 0.04) continue;
      if (r < 0.08) list[k] = null;
      else if (r < 0.1) list[k] = undefined;
      else if (r < 0.13) list[k] = { name: Math.floor(rand() * 20) };
      else if (r < 0.15) list[k] = {};
      else list[k] = { name: `Preset ${Math.floor(rand() * (size + 8))}` };
    }
    list.length = size;
    same(`seed 80 round ${round} ${j(list)}`, list);
  }
};
