// scripts/cases/chrome/drag-spacing-linear.mjs: a held block's equal-gap marks (drag-spacing.js equalGaps) find the gaps
// between the other blocks without reading every block again for each block. The pairs list asked sideGaps of each other
// block among all the rest, on every move of a drag, so time grew with the square of the section's blocks: 20,000 blocks
// took about 10 s a move (40,000: 40 s or more). A plain list of plain areas is now swept once, nearest neighbour after each block
// by a tree over the cross ends' order. The marks, their order, each number (-0 and huge lines too) and every error are
// held to main's; anything unusual (holes, getters, NaN, strings, a changed Array) is read the old way.
import { execFileSync } from 'node:child_process';
import { equalGaps } from '../../../app/src/drag-spacing.js';

// main's sideGaps and equalGaps, as they read before the change.
const AX = { cols: [1, 3, 0, 2], rows: [0, 2, 1, 3] };
function mainSideGaps(a, others, axis) {
  const [s, e, cs, ce] = AX[axis];
  let before = null, after = null;
  for (const o of others) {
    const lo = Math.max(a[cs], o[cs]), hi = Math.min(a[ce], o[ce]);
    if (lo >= hi) continue;
    if (o[e] <= a[s] && (!before || o[e] > before.from)) before = { from: o[e], to: a[s], lo, hi };
    if (o[s] >= a[e] && (!after || o[s] < after.to)) after = { from: a[e], to: o[s], lo, hi };
  }
  return [before, after].filter((g) => g && g.to - g.from >= 1);
}
export function mainEqualGaps(target, others, axis) {
  const own = mainSideGaps(target, others, axis), size = (g) => g.to - g.from, out = [];
  const add = (g) => { if (!out.some((x) => x.from === g.from && x.to === g.to && x.lo === g.lo)) out.push({ ...g, axis, size: size(g) }); };
  if (own.length === 2 && size(own[0]) === size(own[1])) own.forEach(add);
  const pairs = others.flatMap((o, k) => mainSideGaps(o, others.filter((_, j) => j !== k), axis).filter((g) => g.from === o[AX[axis][1]]));
  for (const g of own) {
    const match = pairs.find((p) => size(p) === size(g));
    if (match) { add(g); add(match); }
  }
  return out;
}

// Deep sameness by Object.is, keys in order: NaN is NaN, -0 is not 0.
const same = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null || Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k, i) => k === kb[i] && same(a[k], b[k]));
};
const run = (f, ...a) => { try { return { ok: f(...a) }; } catch (e) { return { err: `${e?.constructor?.name}: ${e?.message}` }; } };
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const show = (v) => { try { return JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x) ? String(x) : Object.is(x, -0) ? '-0' : x)) ?? String(v); } catch { return typeof v; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`drag spacing linear: ${what}`);
  const both = (what, target, others, axis) => {
    const got = run(equalGaps, target, others, axis), want = run(mainEqualGaps, target, others, axis);
    if (got.err !== want.err || !same(got.ok, want.ok)) say(`${what}: ${show(got.ok) ?? got.err}, main gave ${show(want.ok) ?? want.err}`);
    return got;
  };
  const known = (what, target, others, axis, want) => {
    const got = both(what, target, others, axis);
    if (!same(got.ok, want)) say(`${what}: ${show(got.ok) ?? got.err}, want ${show(want)}`);
  };

  // Known answers: a held block 2 cols from each neighbour, and a pair of others 2 apart.
  known('two equal side gaps and a pair', [1, 5, 3, 7], [[1, 1, 3, 3], [1, 9, 3, 11], [5, 1, 7, 2], [5, 4, 7, 6]], 'cols', [
    { from: 3, to: 5, lo: 1, hi: 3, axis: 'cols', size: 2 }, { from: 7, to: 9, lo: 1, hi: 3, axis: 'cols', size: 2 },
    { from: 2, to: 4, lo: 5, hi: 7, axis: 'cols', size: 2 },
  ]);
  known('the earliest of two equal nearest, its own cross span', [1, 5, 3, 6], [[1, 3, 3, 4], [1, 8, 3, 9], [10, 1, 12, 2], [11, 4, 12, 5], [10, 4, 11, 5]], 'cols', [
    { from: 6, to: 8, lo: 1, hi: 3, axis: 'cols', size: 2 }, { from: 2, to: 4, lo: 11, hi: 12, axis: 'cols', size: 2 },
  ]);
  known('rows', [5, 1, 7, 3], [[1, 1, 3, 3], [9, 1, 11, 3]], 'rows', [
    { from: 3, to: 5, lo: 1, hi: 3, axis: 'rows', size: 2 }, { from: 7, to: 9, lo: 1, hi: 3, axis: 'rows', size: 2 },
  ]);
  known('no others', [1, 1, 2, 2], [], 'cols', []);
  known('-0 kept where main kept it', [-0, 4, 2, 6], [[-0, 1, 2, 2], [0, 8, 2, 9], [-0, -0, 2, 1], [0, 3, 2, 4]], 'cols', mainEqualGaps([-0, 4, 2, 6], [[-0, 1, 2, 2], [0, 8, 2, 9], [-0, -0, 2, 1], [0, 3, 2, 4]], 'cols'));
  const big = Number.MAX_SAFE_INTEGER;
  both('lines near 2^53', [big - 9, big - 6, big - 7, big - 5], [[big - 9, big - 8, big - 7, big - 7], [big - 9, big - 4, big - 7, big - 2], [big - 3, big - 9, big - 1, big - 8], [big - 3, big - 6, big - 1, big - 5]], 'cols');
  both('lines past 2^53', [2 ** 60, 2 ** 60 + 4096, 2 ** 60 + 2048, 2 ** 60 + 8192], [[2 ** 60, 2 ** 60, 2 ** 60 + 2048, 2 ** 60 + 2048], [2 ** 60, 2 ** 61, 2 ** 60 + 2048, 2 ** 61 + 4096], [2 ** 61, 1, 2 ** 61 + 4096, 3], [2 ** 61, 2 ** 61 + 1e6, 2 ** 61 + 4096, 2 ** 62]], 'cols');
  both('fractions', [1.5, 2.25, 3, 4.75], [[1, 0.5, 2, 1.25], [1, 5.75, 4, 9], [0.1, 0.2, 0.3, 0.4], [0.2, 1.4, 0.3, 2.5]], 'rows');

  // Odd input, read as main read it (results and errors alike).
  const plain = [[1, 1, 3, 3], [1, 9, 3, 11], [5, 1, 7, 2], [5, 4, 7, 6]], t = [1, 5, 3, 7];
  const odd = {
    'NaN line': [[1, NaN, 3, 3], ...plain],
    'Infinity line': [[1, 1, 3, Infinity], [1, -Infinity, 3, 0], ...plain],
    'a string line': [[1, '2', 3, 3], ...plain],
    'an inverted area': [[1, 7, 3, 4], ...plain],
    'an empty area': [[1, 4, 3, 4], ...plain],
    'a hole': [, ...plain], // eslint-disable-line no-sparse-arrays
    'a hole in an area': [[1, , 3, 3], ...plain], // eslint-disable-line no-sparse-arrays
    'null': [null, ...plain],
    'undefined': [undefined, ...plain],
    'an object area': [{ 0: 1, 1: 1, 2: 3, 3: 3 }, ...plain],
    'a typed area': [Int32Array.of(1, 1, 3, 3), ...plain],
    'a short area': [[1, 1, 3], ...plain],
    'the same area twice': [plain[0], plain[0], plain[1], plain[1], plain[2]],
  };
  for (const [what, others] of Object.entries(odd)) for (const axis of ['cols', 'rows']) both(`${what} (${axis})`, t, others, axis);
  for (const axis of ['x', '', undefined, null, 'toString', '__proto__', 'constructor', ['cols']]) both(`axis ${show(axis)}`, t, plain, axis);
  for (const others of [null, undefined, 'abcd', 12, {}, { length: 2, 0: plain[0], 1: plain[1] }]) both(`others ${show(others)}`, t, others, 'cols');
  for (const target of [null, undefined, [], [NaN, NaN, NaN, NaN], [1, 5, 3, '7']]) both(`target ${show(target)}`, target, plain, 'cols');

  // Reads main made are made the same: a getter line, an axis that names itself by toString, a subclass list.
  {
    const log = (into) => { const a = [1, 1, 3, 3]; Object.defineProperty(a, 1, { get() { into.push('read'); return 1; }, enumerable: true }); return a; };
    both('a getter line', t, [log([]), ...plain], 'cols');
    const g1 = [], g2 = [];
    run(equalGaps, t, [log(g1), ...plain], 'cols');
    run(mainEqualGaps, t, [log(g2), ...plain], 'cols');
    if (g1.length !== g2.length || !g1.length) say(`a getter line was read ${g1.length} times, main read it ${g2.length}`);
    let n1 = 0, n2 = 0;
    const ax = (c) => ({ toString: () => { c(); return 'cols'; } });
    run(equalGaps, t, plain, ax(() => n1++));
    run(mainEqualGaps, t, plain, ax(() => n2++));
    if (n1 !== n2 || !n1) say(`an axis's toString ran ${n1} times, main ran it ${n2}`);
    class Rows extends Array {}
    const sub = Rows.from(plain);
    both('a subclass list', t, sub, 'cols');
  }

  // Random sections, small grids so gaps match often, with now and then an odd line, read exactly as main read them.
  const rnd = mulberry32(146);
  const pick = (xs) => xs[Math.floor(rnd() * xs.length)];
  let differ = 0, marked = 0;
  for (let i = 0; i < 20000 && differ < 3; i++) {
    const area = () => {
      if (rnd() < 0.03) return pick([[1, NaN, 2, 3], [0, -0, 1, 1], [-0, -0, 1, 1], [2, 2, 1, 1], [1, 1, 1, 2], [1, '1', 2, 2], null]);
      const r = Math.floor(rnd() * 8) - 1, c = Math.floor(rnd() * 12) - 1;
      return [r === -1 && rnd() < 0.5 ? -0 : r, c === -1 && rnd() < 0.5 ? -0 : c, r + 1 + Math.floor(rnd() * 3), c + 1 + Math.floor(rnd() * 4)];
    };
    const others = Array.from({ length: Math.floor(rnd() * 9) }, area);
    if (others.length && rnd() < 0.1) others.push(others[Math.floor(rnd() * others.length)]);
    const target = area(), axis = rnd() < 0.5 ? 'cols' : 'rows';
    const got = run(equalGaps, target, others, axis), want = run(mainEqualGaps, target, others, axis);
    if (got.err !== want.err || !same(got.ok, want.ok)) { differ++; say(`equalGaps(${show(target)}, ${show(others)}, ${axis}) is ${show(got.ok) ?? got.err}, main gave ${show(want.ok) ?? want.err}`); }
    if (got.ok?.length) marked++;
  }
  if (marked < 2000) say(`only ${marked} of the random sections had marks, too few to hold anything`);

  // Big sections: a grid of blocks in rows of 40, the held one taken from its middle, read in well under a second.
  const grid = (n) => Array.from({ length: n }, (_, k) => [1 + 3 * Math.floor(k / 40), 1 + 3 * (k % 40), 3 + 3 * Math.floor(k / 40), 3 + 3 * (k % 40)]);
  const held = (n) => { const others = grid(n), [target] = others.splice(n / 2 + 20, 1); return [target, others]; };
  for (const n of [20000]) {
    const [target, others] = held(n);
    for (const axis of ['cols', 'rows']) {
      const t0 = performance.now(), got = run(equalGaps, target, others, axis), ms = performance.now() - t0;
      if (ms > 1000) say(`${n} blocks (${axis}) took ${Math.round(ms)} ms`);
      if (!got.ok?.length) say(`${n} blocks (${axis}) gave ${show(got.ok) ?? got.err}, want marks`);
    }
  }
  {
    const [target, others] = held(2000);
    for (const axis of ['cols', 'rows']) both(`2,000 blocks (${axis})`, target, others, axis);
  }

  // A changed Array is read the old way, in a child Node so this one keeps its own.
  const child = `
    import { equalGaps } from ${JSON.stringify(new URL('../../../app/src/drag-spacing.js', import.meta.url).href)};
    import { mainEqualGaps } from ${JSON.stringify(import.meta.url)};
    const plain = [[1, 1, 3, 3], [1, 9, 3, 11], [5, 1, 7, 2], [5, 4, 7, 6]], t = [1, 5, 3, 7];
    const run = (f) => { try { return ['ok', JSON.stringify(f(t, plain, 'cols'))]; } catch (e) { return ['throws', e?.constructor?.name, e?.message]; } };
    const out = [];
    const tryOne = (what, change) => {
      const log = [], undo = change(log);
      const a = run(mainEqualGaps), logA = log.splice(0), b = run(equalGaps), logB = log.splice(0);
      undo();
      out.push({ what, a, b, logA, logB });
    };
    const swap = (obj, key, make) => (log) => { const had = Object.getOwnPropertyDescriptor(obj, key); Object.defineProperty(obj, key, { ...had, value: make(had.value, log) }); return () => Object.defineProperty(obj, key, had); };
    tryOne('a counting filter', swap(Array.prototype, 'filter', (f, log) => function (...a) { log.push('filter'); return f.apply(this, a); }));
    tryOne('a counting flatMap', swap(Array.prototype, 'flatMap', (f, log) => function (...a) { log.push('flatMap'); return f.apply(this, a); }));
    tryOne('a counting iterator', swap(Array.prototype, Symbol.iterator, (f, log) => function () { log.push('iterator'); return f.call(this); }));
    tryOne('a throwing filter', swap(Array.prototype, 'filter', () => () => { throw new TypeError('filter is not to be read'); }));
    process.stdout.write(JSON.stringify(out));
  `;
  let results = [];
  try {
    results = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', child], { encoding: 'utf8', timeout: 60000 }));
  } catch (e) { say(`the changed-Array child Node failed: ${String(e?.message).slice(0, 300)}`); }
  if (results.length !== 4) say(`the changed-Array child Node gave ${results.length} cases, want 4`);
  for (const { what, a, b, logA, logB } of results) {
    if (!same(b, a)) say(`${what}: ${show(b)}, main gave ${show(a)}`);
    if (!same(logB, logA)) say(`${what}: ${logB.length} calls, main made ${logA.length}`);
    if (!logA.length && a[0] !== 'throws') say(`${what} was never called by main, so it holds nothing`);
  }
};
