// scripts/cases/chrome/phone-order-heap.mjs: a section's phone order (phone-order.js phoneOrder) is taken by a sweep and a
// heap, in time that follows the blocks and the pairs whose rows meet, not the cube of the blocks. Each turn read every
// block against every block before it, and there were as many turns as blocks: 400 blocks took about 0.3 s, 800 about
// 2.4 s, 1,000 about 10 s. Every order, and every error, is as before; blocks behind a getter and replaced array methods
// take the old walk.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';
import { phoneOrder } from '../../../app/src/phone-order.js';

// phoneOrder as it was, kept to check the new one against.
const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const holdsIn = (names) => (x, y) => names.some((name) => {
  const L = x.layout[name], R = y.layout[name];
  return !!L && !!R && L.z === R.z && overlaps(L.area, R.area);
});
const phoneRank = (b) => b.layout.mobile?.area ?? [Infinity, Infinity];
function oldPhoneOrder(blocks, made = false) {
  const held = holdsIn(made ? ['mobile'] : ['desktop', 'mobile']);
  const left = [...blocks], out = [];
  while (left.length) {
    const free = left.filter((b, k) => !left.slice(0, k).some((o) => held(o, b)));
    const next = free.reduce((best, b) => {
      const p = phoneRank(best), q = phoneRank(b);
      return q[0] < p[0] || (q[0] === p[0] && q[1] < p[1]) ? b : best;
    });
    out.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return out;
}

const run = (f, blocks, made) => {
  try { return { out: f(blocks, made) }; } catch (e) { return { threw: [e?.constructor?.name, e?.message] }; }
};

export default ({ errors }) => {
  const say = (what) => errors.push(`phone order heap: ${what}`);
  const j = (v) => JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x) ? String(x) : Object.is(x, -0) ? '-0' : x));
  const b = (id, desktop, mobile) => ({ id, layout: { ...(desktop === undefined ? {} : { desktop }), ...(mobile === undefined ? {} : { mobile }) } });
  const L = (area, z = 1) => ({ area, z });
  const ids = (r) => (r.out ? r.out.map((x) => x?.id) : r.threw);

  // Small sections order as they did: phone rows first, a held desktop pair kept, a held chain, made sections, half and
  // quarter rows, no phone layout, the same block twice, and what throws.
  const one = b('a', L([1, 1, 3, 5]), L([1, 2, 3, 10]));
  for (const [what, blocks, made, want] of [
    ['phone rows', [b('a', L([1, 1, 2, 5]), L([3, 2, 4, 10])), b('b', L([1, 5, 2, 9]), L([1, 2, 2, 10]))], false, ['b', 'a']],
    ['a held desktop pair', [b('a', L([1, 1, 3, 5]), L([3, 2, 4, 10])), b('b', L([2, 2, 4, 6]), L([1, 2, 2, 10]))], false, ['a', 'b']],
    ['a desktop pair in a made section', [b('a', L([1, 1, 3, 5]), L([3, 2, 4, 10])), b('b', L([2, 2, 4, 6]), L([1, 2, 2, 10]))], true, ['b', 'a']],
    ['a held chain', [b('a', L([1, 1, 3, 5]), L([9, 2, 10, 10])), b('b', L([2, 4, 4, 8]), L([5, 2, 6, 10])), b('c', L([3, 7, 5, 12]), L([1, 2, 2, 10]))], false, ['a', 'b', 'c']],
    ['other z', [b('a', L([1, 1, 3, 5], 1), L([3, 2, 4, 10])), b('b', L([2, 2, 4, 6], 2), L([1, 2, 2, 10]))], false, ['b', 'a']],
    ['half and quarter rows', [b('a', L([1.5, 1, 2.25, 5]), L([2.5, 2, 3.25, 10])), b('b', L([2.25, 1, 3, 5]), L([1.25, 2, 2.5, 10]))], false, ['b', 'a']],
    ['no phone layout', [b('a', L([1, 1, 2, 5])), b('b', L([3, 1, 4, 5]), L([1, 2, 2, 10]))], false, ['b', 'a']],
    ['the same block twice', [one, one], false, ['a', 'a']],
    ['no blocks', [], false, []],
    ['one block with no layout', [{ id: 'x' }], false, ['x']],
  ]) {
    const got = run(phoneOrder, blocks, made), old = run(oldPhoneOrder, blocks, made);
    if (!isDeepStrictEqual(got, old)) say(`${what} orders ${j(ids(got))}, the old code ${j(ids(old))}`);
    if (!isDeepStrictEqual(ids(got), want)) say(`${what} orders ${j(ids(got))}, want ${j(want)}`);
  }
  for (const [what, blocks] of [
    ['a block with no layout among two', [{ id: 'x' }, b('a', L([1, 1, 2, 5]), L([1, 2, 2, 10]))]],
    ['a phone layout with no area', [b('a', L([1, 1, 2, 5]), { z: 1 }), b('b', L([3, 1, 4, 5]), { z: 1 })]],
    ['null among blocks', [b('a', L([1, 1, 2, 5]), L([1, 2, 2, 10])), null]],
    ['not a list', 5],
  ]) {
    const got = run(phoneOrder, blocks), old = run(oldPhoneOrder, blocks);
    if (!isDeepStrictEqual(got, old)) say(`${what} gives ${j(got)}, the old code ${j(old)}`);
  }

  // Seeded random sections against the old code, outputs and errors alike: whole, half, quarter, third and tenth rows;
  // phone rows -0, Infinity and NaN; z of 1, 2, '1' and NaN; upside-down and empty areas; no desktop or phone layout, a
  // falsy layout, a layout with no area or a short one; strings in an area; the same block twice; null and empty blocks.
  let seed = 153;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const UNIT = { whole: 1, half: 0.5, quarter: 0.25, third: 1 / 3, tenth: 0.1 };
  let checked = 0, threw = 0, held = 0;
  const seen = {};
  for (let t = 0; t < 6000; t++) {
    const mode = pick(['whole', 'whole', 'half', 'quarter', 'third', 'tenth', 'mixed', 'odd']);
    const unit = () => (mode === 'mixed' ? pick([1, 0.5, 0.25]) : UNIT[mode] ?? 1);
    const num = () => {
      if (mode === 'odd' && rnd() < 0.15) return pick([NaN, -0, Infinity, -Infinity, '3', null, undefined, 1e300]);
      return 1 + Math.floor(rnd() * 8) * unit();
    };
    const area = () => {
      if (mode === 'odd' && rnd() < 0.05) return pick([[1, 2], [], undefined, null, 'abc']);
      const r = num(), c = num();
      return rnd() < 0.05 ? [r, c, r, c] : [r, c, typeof r === 'number' ? r + (1 + Math.floor(rnd() * 3)) * unit() : num(), typeof c === 'number' ? c + (1 + Math.floor(rnd() * 4)) * unit() : num()];
    };
    const lay = () => {
      const k = rnd();
      if (k < 0.08) return undefined;
      if (mode === 'odd' && k < 0.12) return pick([null, 0, false, '', { z: 1 }]);
      const out = { area: area(), z: mode === 'odd' && rnd() < 0.1 ? pick([NaN, '1', undefined]) : pick([1, 1, 1, 2]) };
      if (rnd() < 0.02) delete out.z;
      return out;
    };
    const blocks = [];
    for (let n = Math.floor(rnd() * 10), i = 0; i < n; i++) {
      if (blocks.length && rnd() < 0.06) { blocks.push(pick(blocks)); continue; }
      if (mode === 'odd' && rnd() < 0.02) { blocks.push(pick([null, {}, { layout: null }])); continue; }
      blocks.push(b(i, lay(), lay()));
    }
    const made = rnd() < 0.3;
    const got = run(phoneOrder, blocks, made), old = run(oldPhoneOrder, blocks, made);
    checked++;
    if (old.threw) threw++;
    else if (old.out.some((x, k) => x !== blocks[k])) { held++; seen[mode] = (seen[mode] ?? 0) + 1; }
    if (!isDeepStrictEqual(got, old) || (got.out && got.out.some((x, k) => x !== old.out[k]))) {
      say(`random section ${t} (${mode}, made ${made}) ${j(blocks.map((x) => x?.layout))} orders ${j(ids(got))}, the old code ${j(ids(old))}`);
      break;
    }
  }
  const thin = ['whole', 'half', 'quarter', 'third', 'tenth', 'mixed', 'odd'].filter((m) => !(seen[m] >= 100));
  if (checked < 6000 || threw < 50 || held < 2000 || thin.length) say(`random sections: ${checked} checked, ${threw} threw, ${held} reordered (${j(seen)}), too few for ${j(thin)}`);

  // Many blocks: phone rows the other way up from desktop rows, a grid of desktop rows three blocks across, every block
  // over the one before on desktop (one held chain), and half rows. Each is checked against what it must give.
  const n = 1000;
  const flip = Array.from({ length: n }, (_, i) => b(i, L([1 + i, 1, 2 + i, 5]), L([n - i, 2, n - i + 1, 10])));
  const grid = Array.from({ length: n }, (_, i) => b(i, L([1 + Math.floor(i / 3), 1 + (i % 3) * 4, 2 + Math.floor(i / 3), 5 + (i % 3) * 4]), L([n - i, 2, n - i + 1, 10])));
  const chain = Array.from({ length: n }, (_, i) => b(i, L([1 + i, 1, 3 + i, 5]), L([n - i, 2, n - i + 1, 10])));
  const halves = Array.from({ length: n }, (_, i) => b(i, L([1.5 + i / 2, 1, 2 + i / 2, 5]), L([(n - i) / 2 + 0.25, 2, (n - i) / 2 + 0.75, 10])));
  const down = Array.from({ length: n }, (_, i) => n - 1 - i), up = Array.from({ length: n }, (_, i) => i);
  for (const [what, blocks, made, want] of [
    [`${n} blocks, phone rows the other way up`, flip, false, down],
    [`${n} blocks in a grid three across, phone rows the other way up`, grid, false, down],
    [`${n} blocks each over the one before on desktop`, chain, false, up],
    [`${n} such blocks in a made section`, chain, true, down],
    [`${n} blocks on half rows`, halves, false, down],
  ]) {
    const t = performance.now();
    const got = run(phoneOrder, blocks, made);
    const ms = performance.now() - t;
    if (!isDeepStrictEqual(ids(got), want)) say(`${what} orders ${j(ids(got)).slice(0, 120)}, want ${j(want).slice(0, 120)}`);
    if (ms > 500) say(`${what} took ${Math.round(ms)} ms`);
  }

  // Getters, prototypes that are not Object's and replaced array methods take the old walk: the same order, the same reads
  // and calls as the old code. Each runs in a child Node, so no change to a built-in reaches the other checks.
  const self = fileURLToPath(new URL('../../../app/src/phone-order.js', import.meta.url));
  const child = `
    const { phoneOrder } = await import(${JSON.stringify(self)});
    const overlaps = ${overlaps}, holdsIn = ${holdsIn}, phoneRank = ${phoneRank};
    ${oldPhoneOrder}
    const mk = (id, d, m) => ({ id, layout: { desktop: { area: d, z: 1 }, mobile: { area: m, z: 1 } } });
    const blocks = () => [mk('a', [1, 1, 3, 5], [3, 2, 4, 10]), mk('b', [2, 2, 4, 6], [1, 2, 2, 10]), mk('c', [9, 1, 10, 5], [2, 2, 3, 10])];
    const order = (f, bs) => { try { return f(bs).map((x) => x.id).join(''); } catch (e) { return e.constructor.name + ': ' + e.message; } };
    const cases = {
      getter: (f) => { const bs = blocks(); let reads = 0; Object.defineProperty(bs[1], 'layout', { get() { reads++; return { desktop: { area: [2, 2, 4, 6], z: 1 }, mobile: { area: [1, 2, 2, 10], z: 1 } }; } }); return [order(f, bs), reads]; },
      areaGetter: (f) => { const bs = blocks(); let reads = 0; Object.defineProperty(bs[0].layout.mobile.area, 0, { get() { reads++; return 3; } }); return [order(f, bs), reads]; },
      proto: (f) => { const bs = blocks(); Object.setPrototypeOf(bs[2], { kind: 'x' }); return order(f, bs); },
      protoGetter: (f) => { const bs = blocks(); let reads = 0; Object.defineProperty(Object.prototype, 'mobile', { configurable: true, get() { reads++; return { area: [0, 0, 1, 1], z: 1 }; } }); delete bs[0].layout.mobile; try { return [order(f, bs), reads]; } finally { delete Object.prototype.mobile; } },
      valueOfArea: (f) => { const bs = blocks(); let calls = 0; bs[2].layout.mobile.area[0] = { valueOf() { calls++; return 2; } }; return [order(f, bs), calls]; },
      species: (f) => { const was = Object.getOwnPropertyDescriptor(Array, Symbol.species); let calls = 0; Object.defineProperty(Array, Symbol.species, { configurable: true, get() { calls++; return this; } }); try { return [order(f, blocks()), calls]; } finally { Object.defineProperty(Array, Symbol.species, was); } },
      ctor: (f) => { const d = Object.getOwnPropertyDescriptor(Array.prototype, 'constructor'); let calls = 0; Object.defineProperty(Array.prototype, 'constructor', { configurable: true, get() { calls++; return Array; } }); try { return [order(f, blocks()), calls]; } finally { Object.defineProperty(Array.prototype, 'constructor', d); } },
      plain: (f) => order(f, blocks()),
    };
    for (const m of ['filter', 'slice', 'some', 'reduce', 'splice', 'indexOf', 'push', 'sort', 'map', 'pop']) {
      cases[m] = (f) => { const was = Array.prototype[m]; let calls = 0; Array.prototype[m] = function (...a) { calls++; return was.apply(this, a); }; try { return [order(f, blocks()), calls]; } finally { Array.prototype[m] = was; } };
    }
    for (const [k, proto] of [['arrayIndexSetter', Array.prototype], ['objectIndexSetter', Object.prototype]]) {
      cases[k] = (f) => { let sets = 0, gets = 0; Object.defineProperty(proto, 0, { configurable: true, set() { sets++; }, get() { gets++; return undefined; } }); try { return [order(f, blocks()), sets, gets]; } finally { delete proto[0]; } };
      cases[k + 'Only'] = (f) => { let sets = 0; Object.defineProperty(proto, 0, { configurable: true, set() { sets++; } }); try { return [order(f, blocks()), sets]; } finally { delete proto[0]; } };
    }
    cases.midProtoSetter = (f) => { let sets = 0; const mid = Object.create(Object.prototype, { 3: { configurable: true, set() { sets++; throw new Error('set 3'); } } }); Object.setPrototypeOf(Array.prototype, mid); try { return [order(f, blocks()), sets]; } finally { Object.setPrototypeOf(Array.prototype, Object.prototype); } };
    cases.arrayIndexValue = (f) => { Object.defineProperty(Array.prototype, 5, { configurable: true, writable: true, value: 'x' }); try { return order(f, blocks()); } finally { delete Array.prototype[5]; } };
    cases.iterator = (f) => { const it = Object.getPrototypeOf([][Symbol.iterator]()), was = it.next; let calls = 0; const bs = blocks(); it.next = function () { calls++; return was.call(this); }; try { return [order(f, bs), calls]; } finally { it.next = was; } };
    const out = {};
    for (const [k, c] of Object.entries(cases)) out[k] = [c(phoneOrder), c(oldPhoneOrder)];
    console.log(JSON.stringify(out));`;
  let got;
  try { got = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', child], { encoding: 'utf8' })); } catch (e) { say(`the child Node failed: ${e.message}`); return; }
  const names = ['getter', 'areaGetter', 'proto', 'protoGetter', 'valueOfArea', 'species', 'ctor', 'plain', 'filter', 'slice', 'some', 'reduce', 'splice', 'indexOf', 'push', 'sort', 'map', 'pop', 'arrayIndexSetter', 'arrayIndexSetterOnly', 'objectIndexSetter', 'objectIndexSetterOnly', 'midProtoSetter', 'arrayIndexValue', 'iterator'];
  if (!isDeepStrictEqual(Object.keys(got), names)) say(`the child Node ran ${j(Object.keys(got))}, want ${j(names)}`);
  for (const k of names) if (!got[k] || !isDeepStrictEqual(got[k][0], got[k][1])) say(`with ${k}: ${j(got[k]?.[0])}, the old code ${j(got[k]?.[1])}`);
  if (got.plain?.[0] !== 'cab' || got.getter?.[1]?.[1] < 1) say(`the child Node's sections read ${j(got)}`);

  // Setters on index 0 of Array.prototype and Object.prototype while the module loads do not keep it from its own
  // functions: with them taken away, 800 blocks still order by the sweep and the heap.
  const early = `
    let sets = 0;
    for (const proto of [Array.prototype, Object.prototype]) Object.defineProperty(proto, 0, { configurable: true, set() { sets++; } });
    const { phoneOrder } = await import(${JSON.stringify(self)});
    delete Array.prototype[0]; delete Object.prototype[0];
    const n = 800, bs = Array.from({ length: n }, (_, i) => ({ id: i, layout: { desktop: { area: [1 + i, 1, 2 + i, 5], z: 1 }, mobile: { area: [n - i, 2, n - i + 1, 10], z: 1 } } }));
    const t = performance.now(), ids = phoneOrder(bs).map((b) => b.id), ms = performance.now() - t;
    console.log(JSON.stringify({ sets, right: ids.every((id, k) => id === n - 1 - k) && ids.length === n, ms }));`;
  let late;
  try { late = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', early], { encoding: 'utf8' })); } catch (e) { say(`the second child Node failed: ${e.message}`); return; }
  if (late.sets !== 0 || !late.right || late.ms > 500) say(`loaded under index setters: ${j(late)}, want no set, the right order, under 500 ms`);
};
