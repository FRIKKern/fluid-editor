// scripts/cases/chrome/row-insert-empty-rows-linear.mjs: Remove Empty Rows on the section menu (row-insert.js) finds the
// empty rows and moves the blocks up without reading every block for every row. emptyRows, which also counts the empty rows
// each time the section menu opens, asked every shown block of each row from 1 down to the last one, and closeRows counted
// the rows above each block's two lines by filtering every row taken out: rows times blocks both ways. 20,000 blocks below
// 40,000 empty rows took about 1.5 s to open the menu and 8 s to remove them. Plain areas are now read once as spans,
// sorted and merged, and the rows above a line found by a binary search. The rows, the areas (-0 too), every error and
// every read page code can see are held to main's; anything unusual (getters, strings, valueOf, a changed Array) reads the
// old way.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { emptyRows, removeEmptyRows, removeRow, insertRows } from '../../../app/src/row-insert.js';

// main's row-insert.js functions, as they read before the change.
const areaOf = (b, view) => b.layout[view].area;
const shown = (b, view) => !b.layout[view].hidden;
export function mainInsertRows(blocks, row, n, view) {
  return blocks.map((b) => {
    const [r0, c0, r1, c1] = areaOf(b, view);
    if (r0 >= row) return [r0 + n, c0, r1 + n, c1];
    if (r1 > row) return [r0, c0, r1 + n, c1];
    return [r0, c0, r1, c1];
  });
}
function mainCloseRows(blocks, rows, view) {
  const above = (line) => rows.filter((r) => r < line).length;
  return blocks.map((b) => {
    const [r0, c0, r1, c1] = areaOf(b, view);
    const t = r0 - above(r0);
    return [t, c0, Math.max(t + 1, r1 - above(r1)), c1];
  });
}
const mainRowBlocker = (blocks, row, view) => blocks.find((b) => shown(b, view) && (areaOf(b, view)[0] === row || areaOf(b, view)[2] - 1 === row)) || null;
export function mainRemoveRow(blocks, row, view) {
  const blocker = mainRowBlocker(blocks, row, view);
  return blocker ? { blocker } : { areas: mainCloseRows(blocks, [row], view) };
}
export function mainEmptyRows(blocks, rows, view) {
  const on = blocks.filter((b) => shown(b, view)).map((b) => areaOf(b, view));
  const last = Math.min(rows, Math.max(0, ...on.map((a) => a[2] - 1)));
  const out = [];
  for (let r = 1; r <= last; r++) if (!on.some((a) => a[0] <= r && a[2] > r)) out.push(r);
  return out;
}
export function mainRemoveEmptyRows(blocks, rows, view) {
  const gone = mainEmptyRows(blocks, rows, view);
  return { areas: mainCloseRows(blocks, gone, view), count: gone.length };
}

const run = (f, ...a) => { try { return { ok: f(...a) }; } catch (e) { return { err: `${e?.constructor?.name}: ${e?.message}` }; } };
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const show = (v) => { try { return JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x) ? String(x) : Object.is(x, -0) ? '-0' : x)) ?? String(v); } catch { return typeof v; } };

// Values compared by kind and Object.is, a case's own odd objects by their number, so two fresh cases compare alike.
const IDS = new WeakMap();
const canon = (v) => {
  if (typeof v === 'number') return `number ${Object.is(v, -0) ? '-0' : String(v)}`;
  if (typeof v !== 'object' || v === null) return `${typeof v} ${String(v)}`;
  if (IDS.has(v)) return `odd ${IDS.get(v)}`;
  if (Array.isArray(v)) return v.map(canon);
  return Object.fromEntries(Object.keys(v).map((k) => [k, canon(v[k])]));
};

// Random sections whose old walk ends soon (last at most a few thousand rows). log: every read page code can see.
export function makeCase(seed) {
  const rnd = mulberry32(seed), pick = (l) => l[Math.floor(rnd() * l.length)], log = [];
  const int = (n) => Math.floor(rnd() * n);
  const small = () => {
    const k = rnd();
    if (k < 0.45) return 1 + int(60);
    if (k < 0.6) return 1 + int(120) / 2;
    if (k < 0.7) return 1 + int(240) / 4;
    if (k < 0.74) return -int(5);
    if (k < 0.76) return -0;
    if (k < 0.78) return NaN;
    if (k < 0.8) return 1 + int(30) / 3;
    if (k < 0.82) return 0.1 * int(300);
    return 1 + int(400);
  };
  let id = 0;
  const odd = (v) => {
    const k = rnd(), me = id++, tag = (o) => { IDS.set(o, me); return o; };
    if (k < 0.3) return String(v);
    if (k < 0.45) return null;
    if (k < 0.55) return undefined;
    if (k < 0.75) return tag({ valueOf() { log.push(`valueOf ${me}`); return v; } });
    if (k < 0.85) return tag([v]);
    if (k < 0.9) return tag({ valueOf() { log.push(`throw ${me}`); throw new RangeError(`value ${me}`); } });
    return true;
  };
  const kind = pick(['plain', 'plain', 'plain', 'mixed', 'odd', 'getters', 'infinite']);
  const rowsK = rnd();
  const rows = rowsK < 0.7 ? 1 + int(500) : rowsK < 0.8 ? String(1 + int(500)) : rowsK < 0.85 ? NaN : rowsK < 0.9 ? -0 : rowsK < 0.95 ? Infinity : (1 + int(500)) / 2;
  const endless = !Number.isFinite(Number(rows));
  const value = (start) => {
    let v = small();
    if (kind === 'infinite' && rnd() < 0.15) v = start ? -Infinity : endless ? 1 + int(50) : Infinity;
    if (kind === 'plain') return v;
    if (kind === 'mixed' && rnd() < 0.9) return v;
    if (kind === 'getters' && rnd() < 0.95) return v;
    if (endless && !start) return v;
    return kind === 'odd' || rnd() < 0.5 ? odd(v) : v;
  };
  const n = int(rnd() < 0.1 ? 60 : 14);
  const blocks = [];
  for (let i = 0; i < n; i++) {
    const a0 = value(true), span = 1 + int(6), a2raw = rnd() < 0.1 ? small() : typeof a0 === 'number' ? a0 + span : small();
    const a2 = typeof a2raw === 'number' && kind !== 'plain' && !endless && rnd() < 0.1 ? odd(a2raw) : a2raw;
    let area = [a0, 1 + int(10), a2, 2 + int(10)];
    if (kind === 'getters' && rnd() < 0.2) {
      const me = id++, vals = area;
      area = [];
      for (let k = 0; k < 4; k++) Object.defineProperty(area, k, { enumerable: true, get() { log.push(`area ${me}[${k}]`); return vals[k]; } });
    } else if (kind === 'getters' && rnd() < 0.1) {
      const me = id++;
      area = { 0: area[0], 1: area[1], 2: area[2], 3: area[3], length: 4, [Symbol.iterator]() { log.push(`iterate ${me}`); return [this[0], this[1], this[2], this[3]][Symbol.iterator](); } };
    }
    const hidden = rnd() < 0.12 ? (rnd() < 0.5 ? true : 1) : rnd() < 0.05 ? 0 : undefined;
    const lay = { mobile: { area: [1, 1, 2, 2] } };
    lay.desktop = { area };
    if (hidden !== undefined) lay.desktop.hidden = hidden;
    const b = { id: `b${i}` };
    if (kind === 'getters' && rnd() < 0.2) {
      const me = id++, throwIt = rnd() < 0.1;
      Object.defineProperty(b, 'layout', { enumerable: true, get() { log.push(`layout ${me}`); if (throwIt && log.length > 3) throw new TypeError(`layout ${me}`); return lay; } });
    } else b.layout = lay;
    blocks.push(b);
    if (rnd() < 0.05) blocks.push(b); // the same block twice
  }
  if (rnd() < 0.03) blocks.length += 2; // holes: main throws on them
  return { blocks, rows, log, kind };
}

// One call on a fresh case, by the new code (fresh) or main's: its result or error and page code's reads.
const FUNCS = {
  empty: [(c) => emptyRows(c.blocks, c.rows, 'desktop'), (c) => mainEmptyRows(c.blocks, c.rows, 'desktop')],
  remove: [(c) => removeEmptyRows(c.blocks, c.rows, 'desktop'), (c) => mainRemoveEmptyRows(c.blocks, c.rows, 'desktop')],
  row: [(c, s) => removeRow(c.blocks, 1 + (s % 7), 'desktop'), (c, s) => mainRemoveRow(c.blocks, 1 + (s % 7), 'desktop')],
  insert: [(c, s) => insertRows(c.blocks, 1 + (s % 7), 2, 'desktop'), (c, s) => mainInsertRows(c.blocks, 1 + (s % 7), 2, 'desktop')],
};
export function once(seed, which, fresh) {
  const c = makeCase(seed), r = run(FUNCS[which][fresh ? 0 : 1], c, seed);
  // A blocker is the block itself: compare where it sits.
  return { kind: c.kind, r: r.ok && r.ok.blocker ? { ok: { blocker: c.blocks.indexOf(r.ok.blocker) } } : { ...r, ok: canon(r.ok) }, log: c.log };
}

export default ({ errors }) => {
  const say = (what) => errors.push(`row insert empty rows linear: ${what}`);
  const blk = (area, hidden) => ({ layout: { desktop: hidden ? { area, hidden } : { area }, mobile: { area: [1, 1, 2, 2] } } });
  const both = (what, f, g, ...args) => {
    const got = run(f, ...args), want = run(g, ...args);
    if (!isDeepStrictEqual(got, want)) say(`${what}: ${show(got.ok) ?? got.err}, main gave ${show(want.ok) ?? want.err}`);
    return got;
  };
  const known = (what, blocks, rows, wantEmpty, wantAreas) => {
    const e = both(`${what} (emptyRows)`, emptyRows, mainEmptyRows, blocks, rows, 'desktop');
    const r = both(`${what} (removeEmptyRows)`, removeEmptyRows, mainRemoveEmptyRows, blocks, rows, 'desktop');
    if (!isDeepStrictEqual(e.ok, wantEmpty)) say(`${what}: empty rows ${show(e.ok) ?? e.err}, want ${show(wantEmpty)}`);
    if (!isDeepStrictEqual(r.ok, { areas: wantAreas, count: wantEmpty.length })) say(`${what}: ${show(r.ok) ?? r.err}, want ${show(wantAreas)}`);
  };

  // Known answers.
  known('a gap of two rows', [blk([1, 1, 2, 5]), blk([4, 1, 6, 5])], 10, [2, 3], [[1, 1, 2, 5], [2, 1, 4, 5]]);
  known('a hidden block in the gap', [blk([1, 1, 2, 5]), blk([2, 1, 3, 5], true), blk([4, 1, 5, 5])], 10, [2, 3], [[1, 1, 2, 5], [2, 1, 3, 5], [2, 1, 3, 5]]);
  known('half rows', [blk([1.5, 1, 2.5, 5]), blk([5.5, 1, 6, 5])], 10, [1, 3, 4, 5], [[0.5, 1, 1.5, 5], [1.5, 1, 2.5, 5]]);
  known('a top at -0', [blk([-0, 1, 2, 5]), blk([4, 1, 5, 5])], 10, [2, 3], [[-0, 1, 2, 5], [2, 1, 3, 5]]);
  known('rows cut the walk short', [blk([1, 1, 2, 5]), blk([8, 1, 9, 5])], 4, [2, 3, 4], [[1, 1, 2, 5], [5, 1, 6, 5]]);
  known('no blocks', [], 10, [], []);
  known('overlapping blocks', [blk([1, 1, 4, 5]), blk([2, 1, 3, 5]), blk([6, 1, 7, 5])], 10, [4, 5], [[1, 1, 4, 5], [2, 1, 3, 5], [4, 1, 5, 5]]);
  known('a NaN area', [blk([NaN, 1, 3, 5]), blk([3, 1, 4, 5])], 10, [1, 2], [[NaN, 1, NaN, 5], [1, 1, 2, 5]]);
  known('a start at -Infinity', [blk([-Infinity, 1, 3, 5]), blk([5, 1, 6, 5])], 10, [3, 4], [[-Infinity, 1, 3, 5], [3, 1, 4, 5]]);
  known('fractional rows', [blk([1, 1, 2.5, 5]), blk([3, 1, 3.25, 5])], 9.5, [], [[1, 1, 2.5, 5], [3, 1, 4, 5]]);
  const big = Number.MAX_SAFE_INTEGER;
  both('rows near 2^53', emptyRows, mainEmptyRows, [blk([big - 6, 1, big - 5, 5]), blk([big - 3, 1, big - 1, 5])], 3, 'desktop');
  both('rows near 2^53, removed', removeEmptyRows, mainRemoveEmptyRows, [blk([big - 6, 1, big - 5, 5]), blk([1, 1, 2, 5]), blk([5, 1, 6, 5])], 10, 'desktop');
  both('mobile view', removeEmptyRows, mainRemoveEmptyRows, [blk([1, 1, 2, 5]), blk([4, 1, 5, 5])], 10, 'mobile');

  // 20,000 random sections, each call against main's.
  const kinds = {};
  let n = 0, found = 0;
  for (let seed = 1; seed <= 20000; seed++) {
    const which = ['empty', 'remove', 'remove', 'row', 'insert'][seed % 5];
    const got = once(seed, which, true), want = once(seed, which, false);
    n++;
    kinds[got.kind] = (kinds[got.kind] ?? 0) + 1;
    if ((which === 'empty' && got.r.ok?.length) || (which === 'remove' && got.r.ok?.count !== 'number 0' && got.r.ok?.count)) found++;
    if (!isDeepStrictEqual(got, want)) { say(`random section ${seed} (${got.kind}, ${which}): ${show(got).slice(0, 400)}, main gave ${show(want).slice(0, 400)}`); break; }
  }
  if (n < 20000 || found < 3000 || Object.keys(kinds).length < 5) say(`random sections: ${n} checked, ${found} with empty rows (${show(kinds)})`);

  // A changed Array or Object.prototype reads the old way, with the same calls to the change in the same order: each in a
  // Node of its own, so this one stays as it was.
  const child = `
    import { once } from ${JSON.stringify(import.meta.url)};
    import { isDeepStrictEqual } from 'node:util';
    const P = Array.prototype, O = Object.prototype;
    let log = '';
    const keep = (o, k) => Object.getOwnPropertyDescriptor(o, k);
    const wrap = (k) => () => { const d = keep(P, k); P[k] = function (...a) { log += k + ','; return d.value.apply(this, a); }; return () => Object.defineProperty(P, k, d); };
    const patch = {
      some: wrap('some'), push: wrap('push'), filter: wrap('filter'),
      someGetter: () => { const d = keep(P, 'some'); Object.defineProperty(P, 'some', { configurable: true, get() { log += 'get some,'; Object.defineProperty(P, 'some', d); return d.value; } }); return () => Object.defineProperty(P, 'some', d); },
      species: () => { const d = keep(Array, Symbol.species); Object.defineProperty(Array, Symbol.species, { configurable: true, get() { log += 'species,'; return Array; } }); return () => Object.defineProperty(Array, Symbol.species, d); },
      // Array[Symbol.species] made a data property while Object.prototype.get holds the old getter: a descriptor read
      // without its own get would still find the getter and take the fast way.
      speciesData: () => {
        const d = keep(Array, Symbol.species);
        Object.defineProperty(Array, Symbol.species, { configurable: true, writable: true, value: function S(n) { log += 'species,'; return new Array(n); } });
        O.get = d.get;
        return () => { delete O.get; Object.defineProperty(Array, Symbol.species, d); };
      },
      ctor: () => { const d = keep(P, 'constructor'); P.constructor = function C(n) { log += 'ctor,'; return new Array(n); }; return () => Object.defineProperty(P, 'constructor', d); },
      indexSetter: () => { Object.defineProperty(P, '3', { configurable: true, set(v) { log += 'set 3,'; Object.defineProperty(this, '3', { value: v, writable: true, enumerable: true, configurable: true }); } }); return () => delete P[3]; },
      objectIndex: () => { Object.defineProperty(O, '0', { configurable: true, get() { log += 'get 0,'; return undefined; }, set(v) { log += 'set 0,'; Object.defineProperty(this, '0', { value: v, writable: true, enumerable: true, configurable: true }); } }); return () => delete O[0]; },
    }[process.argv[1]];
    const under = (seed, which, fresh) => { log = ''; const undo = patch(); try { const got = once(seed, which, fresh); return { ...got, calls: log }; } finally { undo(); } };
    let bad = '', calls = 0;
    for (let seed = 1; seed <= 1500 && !bad; seed++) {
      for (const which of ['empty', 'remove', 'row']) {
        const a = under(seed, which, true), b = under(seed, which, false);
        calls += b.calls.length;
        if (!isDeepStrictEqual(a, b)) { bad = seed + ' ' + which + ': ' + JSON.stringify(a).slice(0, 300) + ' / main: ' + JSON.stringify(b).slice(0, 300); break; }
      }
    }
    process.stdout.write(bad || (calls ? 'ok' : 'no calls seen'));
  `;
  for (const p of ['some', 'someGetter', 'push', 'filter', 'species', 'speciesData', 'indexSetter', 'objectIndex', 'ctor']) {
    let out;
    try { out = execFileSync(process.execPath, ['--input-type=module', '-e', child, p], { encoding: 'utf8', timeout: 120000 }); } catch (e) { out = `child failed: ${e.message.slice(0, 300)}`; }
    if (out !== 'ok' && !(p === 'ctor' && out === 'no calls seen')) say(`with a patched ${p}: ${out}`);
  }

  // Timings: a big section with many empty rows above its blocks, and blocks with an empty row between each.
  const tall = (n, gap) => Array.from({ length: n }, (_, i) => blk([gap + 1 + i, 1 + (i % 3), gap + 2 + i, 5 + (i % 3)]));
  const every = (n) => Array.from({ length: n }, (_, i) => blk([1 + 2 * i, 1, 2 + 2 * i, 5]));
  const timed = (what, f, want) => {
    const t = performance.now();
    const got = run(f);
    const ms = performance.now() - t;
    if (!isDeepStrictEqual(got.ok, want)) say(`${what}: ${show(got.ok).slice(0, 200) ?? got.err}`);
    if (ms > 500) say(`${what} took ${Math.round(ms)} ms`);
  };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  timed('emptyRows, 20,000 blocks below 40,000 empty rows', () => emptyRows(tall(20000, 40000), 70000, 'desktop'), range(1, 40000));
  timed('removeEmptyRows, 10,000 blocks below 20,000 empty rows', () => removeEmptyRows(tall(10000, 20000), 40000, 'desktop'),
    { areas: tall(10000, 0).map((b) => b.layout.desktop.area), count: 20000 });
  timed('removeEmptyRows, 10,000 blocks one empty row apart', () => removeEmptyRows(every(10000), 30000, 'desktop'),
    { areas: Array.from({ length: 10000 }, (_, i) => [1 + i, 1, 2 + i, 5]), count: 9999 });
};
