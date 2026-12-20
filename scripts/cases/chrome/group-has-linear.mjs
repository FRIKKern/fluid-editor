// scripts/cases/chrome/group-has-linear.mjs: groupZ and groupZSwap (editor.js) ask whether each block is in the group in
// linear time. Each block asked ids.includes(o.id), and groupZSwap members.includes(L), a scan of the group per block,
// so a section of n blocks with all of them picked took the square of n on every group toolbar placement (in Node,
// 5,000 blocks about 83 ms, 10,000 about 364 ms, 20,000 about 1,054 ms). hasId and hasItem (group-has.js) answer from a
// Set of the list while that cannot differ from includes; otherwise, and from then on, includes is asked as before.
// Every answer, throw and logged read comes out as main's (copied in below), and loading the module calls nothing.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';
import { hasId, hasItem } from '../../../app/src/group-has.js';

// The child Nodes load the module from a data: URL of its text: Node's loader for a file: URL turns objects to text on
// its own (it met a Symbol.toPrimitive getter four times while loading any file), which is no read of the page's.
const HAS = `data:text/javascript,${encodeURIComponent(readFileSync(new URL('../../../app/src/group-has.js', import.meta.url), 'utf8'))}`;

// main's tests, as groupZ and groupZSwap had them inline.
const OLD_ID = (list) => (o) => list.includes(o.id);
const OLD_ITEM = (list) => (x) => list.includes(x);

// One run: each ask in turn, with one tester made for the row's list; what came back, or what was thrown, and every
// logged read. make(log) builds a fresh fixture, so old and new each get their own. SCENARIO is source text so the child
// Nodes below run the very same rows. The answers and the log are kept on null-prototype records under 'l0', 'l1' ...
// (with n, how many), not in arrays: a numbered getter put on Array.prototype or Object.prototype would turn the
// harness's own out[1] = ... into nothing, and each side would keep one answer of three.
const SCENARIO = `(() => {
  const PUSH = function push(x) { this['l' + this.n] = x; this.n++; };
  const rec = () => ({ __proto__: null, n: 0, push: PUSH });
  return (make, byId, byItem) => {
    const log = rec(), f = make(log), out = rec();
    const ask = (f.item ? byItem : byId)(f.list);
    for (let i = 0; i < f.asks.length; i++) {
      if (f.before) f.before(i, f.list);
      try { out.push(ask(f.asks[i])); } catch (err) { out.push({ e: err?.constructor?.name, m: String(err?.message) }); }
    }
    if (f.done) f.done();
    return { out, log };
  };
})()`;
// A child's records back as arrays, once its JSON is read here.
const lists = (k, v) => (v !== null && typeof v === 'object' && !Array.isArray(v) && typeof v.n === 'number'
  && Object.keys(v).every((x) => x === 'n' || /^l\d+$/.test(x)) ? Array.from({ length: v.n }, (_, i) => v[`l${i}`]) : v);
const run = (0, eval)(SCENARIO);

const blk = (id) => ({ id, layout: {} });
const getter = (log, name, v) => { const o = {}; Object.defineProperty(o, 'id', { get() { log.push(`id ${name}`); return v; }, enumerable: true }); return o; };
const ROWS = {
  'ids in and out': () => ({ list: ['a', 'b', 'c'], asks: [blk('c'), blk('a'), blk('z'), blk('b'), blk('')] }),
  'an id twice': () => ({ list: ['a', 'a', 'b'], asks: [blk('a'), blk('b'), blk('c')] }),
  'NaN, 0 and -0': () => ({ list: [NaN, -0, 1], asks: [blk(NaN), blk(0), blk(-0), blk(1), blk('1'), blk(2)] }),
  'undefined, null and missing ids': () => ({ list: [undefined, null], asks: [blk(undefined), {}, blk(null), blk(0), blk('')] }),
  'no undefined in the list': () => ({ list: ['a'], asks: [{}, blk(undefined)] }),
  'objects, symbols, functions and bigints': () => { const o = {}, y = Symbol('s'), fn = () => {}; return { list: [o, y, fn, 1n], asks: [blk(o), blk({}), blk(y), blk(Symbol('s')), blk(fn), blk(1n), blk(2n), blk(1)] }; },
  '__proto__ and toString ids': () => ({ list: ['__proto__', 'toString'], asks: ['toString', '__proto__', 'constructor', 'valueOf'].map(blk) }),
  'a null block throws': () => ({ list: ['a'], asks: [blk('a'), null, blk('a')] }),
  'an undefined block throws': () => ({ list: ['a'], asks: [undefined, blk('a')] }),
  'a primitive block reads its prototype': () => ({ list: [undefined, 1], asks: [5, 'x', true, blk(1)] }),
  'a block with an id getter': (log) => ({ list: [1, 2, 3], asks: [blk(2), getter(log, 's', 3), getter(log, 't', 9), blk(1)] }),
  'an id getter that grows the list': (log) => { const l = ['a']; const g = {}; Object.defineProperty(g, 'id', { get() { log.push('grow'); l.push('b'); return 'b'; } }); return { list: l, asks: [blk('b'), g, blk('b')] }; },
  'an id getter that changes the list in place': (log) => { const l = ['a', 'x']; const g = {}; Object.defineProperty(g, 'id', { get() { log.push('swap'); l[1] = 'b'; return 'b'; } }); return { list: l, asks: [blk('b'), g, blk('b'), blk('x')] }; },
  'an inherited id': () => ({ list: [2], asks: [Object.create({ id: 2 }), blk(2)] }),
  'an id that throws': () => { const e = {}; Object.defineProperty(e, 'id', { get() { throw new RangeError('no id'); } }); return { list: [1], asks: [blk(1), e, blk(1)] }; },
  'a function block': () => { const fn = () => {}; fn.id = 2; return { list: [2], asks: [fn, blk(1)] }; },
  'a frozen and a null-prototype block': () => { const n = Object.create(null); n.id = 2; return { list: [1, 2], asks: [Object.freeze(blk(1)), n] }; },
  'an id on Object.prototype': (log) => {
    Object.defineProperty(Object.prototype, 'id', { get() { log.push('proto id'); return 'p'; }, configurable: true });
    return { list: ['a', 'p'], asks: [{ id: 'b' }, {}, { id: 'a' }], done: () => delete Object.prototype.id };
  },
  'a hole': () => { const l = ['a', , 'c']; return { list: l, asks: [blk('c'), blk(undefined), {}, blk('b')] }; },
  'a hole at the end': () => { const l = ['a']; l.length = 3; return { list: l, asks: [blk('a'), {}] }; },
  'a hole filled by Array.prototype': (log) => {
    Object.defineProperty(Array.prototype, 1, { get() { log.push('proto 1'); return 'h'; }, configurable: true });
    const l = ['a', , 'c'];
    return { list: l, asks: [blk('h'), blk('c'), blk('z')], done: () => delete Array.prototype[1] };
  },
  'no ids': (log) => ({ list: [], asks: [blk(1), getter(log, 'g', 1), null] }),
  'a list with its own includes': (log) => { const l = ['a', 'b']; l.includes = function (x) { log.push('own includes'); return Array.prototype.includes.call(this, x); }; return { list: l, asks: [blk('b'), blk('z')] }; },
  'an Array subclass': (log) => { class A extends Array { includes(x) { log.push('sub includes'); return super.includes(x); } } return { list: A.from(['a', 'b']), asks: [blk('b'), blk('c')] }; },
  'a list that is not an array': (log) => ({ list: { 0: 'a', length: 1, includes(x) { log.push('object includes'); return x === this[0]; } }, asks: [blk('a'), blk('b')] }),
  'no list throws': () => ({ list: undefined, asks: [blk(1), blk(1)] }),
  'an id pushed between asks': () => ({ list: ['a'], asks: [blk('b'), blk('b'), blk('a')], before: (i, l) => { if (i === 1) l.push('b'); } }),
  'an id cut off the end between asks': () => ({ list: ['a', 'b'], asks: [blk('b'), blk('b'), blk('a')], before: (i, l) => { if (i === 1) l.length = 1; } }),
  'includes swapped between asks': (log) => {
    const real = Array.prototype.includes;
    return { list: ['a'], asks: [blk('a'), blk('a'), blk('z')], before: (i) => { if (i === 1) Array.prototype.includes = function (x) { log.push('swapped'); return !real.call(this, x); }; }, done: () => { Array.prototype.includes = real; } };
  },
  'an includes that changes the list and puts itself back': (log) => {
    const real = Array.prototype.includes;
    return { list: ['a', 'x'], asks: [blk('b'), blk('b'), blk('b')], before: (i) => { if (i === 1) Array.prototype.includes = function (x) { Array.prototype.includes = real; log.push('sneaky'); this[1] = 'b'; return real.call(this, x); }; } };
  },
  // Items: members.includes(L), L a layout object.
  'items in and out': () => { const a = {}, b = {}, c = {}; return { item: true, list: [a, b], asks: [b, c, a, {}, null, undefined] }; },
  'items, NaN and -0': () => ({ item: true, list: [NaN, 0, 'a'], asks: [NaN, -0, 0, 'a', 'b', undefined] }),
  'items with a hole': () => { const a = {}; return { item: true, list: [a, , {}], asks: [a, undefined, {}] }; },
  'items pushed between asks': () => { const a = {}, b = {}; return { item: true, list: [a], asks: [b, b, a], before: (i, l) => { if (i === 1) l.push(b); } }; },
  // Stable Proxies: their traps forward and answer the same each time, so includes and the Set agree.
  'a stable Proxy for the list': () => ({ list: new Proxy(['a', 'b', 'a'], {}), asks: [blk('a'), blk('b'), blk('c')] }),
  'a stable Proxy with has, get and descriptor traps': () => ({ list: new Proxy(['a', 'b'], { has: (o, k) => k in o, get: (o, k) => o[k], getOwnPropertyDescriptor: (o, k) => Object.getOwnPropertyDescriptor(o, k) }), asks: [blk('b'), blk('c')] }),
  'a stable Proxy for its length and methods': () => ({ list: new Proxy(['a', 'b'], { get: (o, k) => (k === 'length' ? o.length : k === 'includes' ? Array.prototype.includes : o[k]) }), asks: [blk('b'), blk('z')] }),
  'a stable Proxy whose length is shorter': () => ({ list: new Proxy(['a', 'b'], { get: (o, k) => (k === 'length' ? 1 : o[k]) }), asks: [blk('b'), blk('a')] }),
  'a stable Proxy whose length is not a whole number': () => ({ list: new Proxy(['a', 'b'], { get: (o, k) => (k === 'length' ? '2' : o[k]) }), asks: [blk('b'), blk('a')] }),
  'a stable Proxy whose includes is its own': () => ({ list: new Proxy(['a', 'b'], { get: (o, k) => (k === 'includes' ? () => true : o[k]) }), asks: [blk('a'), blk('z')] }),
  'a stable Proxy whose places are not its target\'s': () => ({ list: new Proxy(['a', 'b'], { get: (o, k) => (k === '0' ? 'z' : o[k]) }), asks: [blk('z'), blk('a'), blk('b')] }),
  'a stable Proxy for a block whose id is not its target\'s': () => ({ list: ['a', 'b'], asks: [new Proxy(blk('z'), { get: (o, k) => (k === 'id' ? 'b' : o[k]) }), blk('a')] }),
  'a stable Proxy for a block whose id trap throws': () => ({ list: ['a'], asks: [blk('a'), new Proxy(blk('a'), { get: (o, k) => { if (k === 'id') throw new TypeError('no id now'); return o[k]; } }), blk('a')] }),
  'stable Proxies for blocks': () => ({ list: ['a', 'b'], asks: [new Proxy(blk('b'), {}), new Proxy(blk('c'), {})] }),
};

// Drawn rows: lists and blocks from a small pool, with getters, holes and odd blocks now and then.
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const drawn = (seed) => (log) => {
  const r = mulberry32(seed), shared = [{}, {}], pool = [shared[0], shared[1], 0, -0, NaN, 1, '1', '', '__proto__', undefined, null, 'x', 'y', 'z'];
  const pick = (a) => a[Math.floor(r() * a.length)], item = r() < 0.3;
  const n = Math.floor(r() * 9), list = [];
  for (let i = 0; i < n; i++) { if (r() < 0.04) list.length++; else list.push(pick(pool)); }
  const asks = [];
  for (let i = 0, m = 1 + Math.floor(r() * 8); i < m; i++) {
    const k = r(), v = pick(pool);
    if (item) asks.push(v);
    else if (k < 0.03) asks.push(null);
    else if (k < 0.05) asks.push(pick([5, 'x', undefined]));
    else if (k < 0.1) { const o = {}; Object.defineProperty(o, 'id', { get() { log.push(`id ${i}`); return v; } }); asks.push(o); }
    else if (k < 0.12) asks.push(Object.create({ id: v }));
    else asks.push({ id: v, layout: {} });
  }
  return { item, list, asks };
};

// groupZ and groupZSwap as main has them (copied in), and as editor.js has them now (read from the file), each run on
// stand-ins for S, lay, bp and overlaps.
const MAIN_GROUP = `function groupZ(sid, ids) {
  const inside = S(sid).blocks.filter((o) => ids.includes(o.id)).map((o) => lay(o).z);
  const outside = S(sid).blocks.filter((o) => !ids.includes(o.id)).map((o) => lay(o).z);
  const between = outside.some((z) => z > Math.min(...inside) && z < Math.max(...inside));
  const others = S(sid).blocks.filter((o) => !ids.includes(o.id) && o.layout[bp]), members = S(sid).blocks.filter((o) => ids.includes(o.id));
  const shows = others.length > 0 && members.some((m) => others.some((o) => overlaps(lay(m).area, o.layout[bp].area)));
  return { shows, above: between || outside.some((z) => z > Math.max(...inside)), below: between || outside.some((z) => z < Math.min(...inside)) };
}
function groupZSwap(sid, ids, up) {
  const all = S(sid).blocks.map((o) => lay(o)).sort((a, b) => a.z - b.z);
  const members = S(sid).blocks.filter((o) => ids.includes(o.id)).map((o) => lay(o));
  const zs = all.map((L) => L.z);
  const top = Math.max(...members.map((L) => L.z)), bottom = Math.min(...members.map((L) => L.z));
  const out = (L) => !members.includes(L);
  const other = up ? all.find((L) => L.z > top && out(L)) || all.find((L) => L.z > bottom && out(L)) : [...all].reverse().find((L) => L.z < bottom && out(L)) || [...all].reverse().find((L) => L.z < top && out(L));
  if (!other) return;
  const rest = all.filter((L) => L !== other);
  const at = rest.findIndex((L) => members.includes(L));
  const lastAt = rest.length - 1 - [...rest].reverse().findIndex((L) => members.includes(L));
  rest.splice(up ? at : lastAt + 1, 0, other);
  rest.forEach((L, k) => { L.z = zs[k]; });
}`;
const EDITOR = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
const fnText = (name) => new RegExp(`\\nfunction ${name}\\([^)]*\\) \\{\\n[\\s\\S]*?\\n\\}\\n`).exec(EDITOR)?.[0] ?? '';
const NOW_GROUP = fnText('groupZ') + fnText('groupZSwap');
const groupOf = (src, sec) => new Function('S', 'lay', 'bp', 'overlaps', 'hasId', 'hasItem', `${src}\nreturn { groupZ, groupZSwap };`)(
  () => sec, (b) => b.layout.desktop, 'desktop', (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], hasId, hasItem);
const section = (r, n) => {
  const blocks = [];
  for (let i = 0; i < n; i++) { const t = 1 + Math.floor(r() * 6), c = 1 + Math.floor(r() * 10); blocks.push({ id: `b${Math.floor(r() * n * 1.3)}`, layout: { desktop: { area: [t, c, t + 1 + Math.floor(r() * 3), c + 1 + Math.floor(r() * 3)], z: 1 + Math.floor(r() * n) } } }); }
  return { blocks };
};

// The child Nodes: each sets up its built-ins (before: ahead of the module's load, after: once it loaded), then runs the
// fixed rows above with main's testers or the module's, and prints what came back. Each side gets a child of its own,
// so a built-in that changes itself acts on both alike. main's side loads nothing; this side loads group-has.js, which
// calls nothing until its first call. What the built-ins logged while loading is kept ('(load)') and must match.
const LOG0 = `const log0 = { __proto__: null, n: 0, push: function push(x) { this['l' + this.n] = x; this.n++; } };
const snap = (p) => { const o = { __proto__: null, n: p.n }; for (let i = 0; i < p.n; i++) o['l' + i] = p['l' + i]; return o; };`;
const child = (before, after, side, cleanup = '') => {
  const src = `
${LOG0}
${before}
${side === 'old' ? '' : `const { hasId, hasItem } = await import(${JSON.stringify(HAS)});`}
const load = snap(log0);
${after}
const blk = ${blk}, getter = ${getter};
const ROWS = {${Object.entries(ROWS).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(',\n')}};
const run = ${SCENARIO};
const byId = ${side === 'old' ? OLD_ID : 'hasId'}, byItem = ${side === 'old' ? OLD_ITEM : 'hasItem'};
const out = { '(load)': load };
for (const [k, make] of Object.entries(ROWS)) {
  log0.n = 0;
  let r;
  try { r = run(make, byId, byItem); } catch (e) { r = { threw: String(e?.message) }; }
  out[k] = { ...r, log0: snap(log0) };
}
${cleanup}
process.stdout.write(JSON.stringify(out, (k, v) => (typeof v === 'bigint' ? 'big ' + v : typeof v === 'symbol' ? String(v) : Object.is(v, -0) ? '-0' : v)));
`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }), lists);
};
// A child Node that runs groupZ, main's or now, on two overlapping blocks with the first picked, after before has set up
// its built-ins ahead of the load; SEC is the section, on globalThis so a getter can change it.
const groupChild = (before, side) => {
  const src = `
${LOG0}
${before}
${side === 'old' ? 'const hasId = null, hasItem = null;' : `const { hasId, hasItem } = await import(${JSON.stringify(HAS)});`}
const load = snap(log0);
const SEC = { blocks: [{ id: 'a', layout: { desktop: { area: [1, 1, 3, 3], z: 1 } } }, { id: 'b', layout: { desktop: { area: [2, 2, 4, 4], z: 2 } } }] };
globalThis.SEC = SEC;
const g = new Function('S', 'lay', 'bp', 'overlaps', 'hasId', 'hasItem', ${JSON.stringify(side === 'old' ? MAIN_GROUP : NOW_GROUP)} + '\\nreturn { groupZ };')(
  () => SEC, (b) => b.layout.desktop, 'desktop', (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], hasId, hasItem);
let z;
try { z = g.groupZ('s', ['a']); } catch (e) { z = { threw: String(e?.message) }; }
const ids = []; for (let i = 0; i < SEC.blocks.length; i++) ids.push(SEC.blocks[i].id);
process.stdout.write(JSON.stringify({ load, z, ids, log0: snap(log0) }));`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }), lists);
};

export default ({ errors }) => {
  const say = (what) => errors.push(`group has linear: ${what}`);
  const same = (name, make) => {
    const a = run(make, OLD_ID, OLD_ITEM), b = run(make, hasId, hasItem);
    if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b.out)} ${JSON.stringify(b.log)}, main gave ${JSON.stringify(a.out)} ${JSON.stringify(a.log)}`);
  };
  // A numbered key put on Array.prototype, even once taken off, turns off the engine's fast paths for every array in this
  // process (later case files' deep recursion then runs out of stack), so that row runs only in the child Nodes below.
  for (const [name, make] of Object.entries(ROWS)) if (name !== 'a hole filled by Array.prototype') same(name, make);
  for (let seed = 1; seed <= 3000; seed++) same(`drawn ${seed}`, drawn(seed));

  // editor.js asks the module, and main's scans are gone from groupZ and groupZSwap.
  if (!EDITOR.includes("import { hasId, hasItem, hasPickedId } from './group-has.js';")) say('editor.js does not import hasId and hasItem');
  if (!fnText('groupZ').includes('const inIds = hasId(ids);') || !fnText('groupZSwap').includes('inMembers = hasItem(members);')) say('groupZ or groupZSwap does not ask group-has.js');
  if (/ids\.includes\(|members\.includes\(/.test(NOW_GROUP.replace(/\/\/.*$/gm, ''))) say('groupZ or groupZSwap still scans the group per block');

  // Whole groupZ and groupZSwap, main's and now, on 400 drawn sections and groups: the same answers and the same z values.
  for (let seed = 1; seed <= 400; seed++) {
    const r = mulberry32(seed * 7919), n = 1 + Math.floor(r() * 14), sec = section(r, n), copy = structuredClone(sec);
    const ids = [];
    for (let i = 0, k = 1 + Math.floor(r() * n); i < k; i++) ids.push(r() < 0.9 ? sec.blocks[Math.floor(r() * n)].id : 'gone');
    const up = r() < 0.5, A = groupOf(MAIN_GROUP, sec), B = groupOf(NOW_GROUP, copy);
    const za = A.groupZ('s', ids), zb = B.groupZ('s', [...ids]);
    A.groupZSwap('s', ids, up); B.groupZSwap('s', [...ids], up);
    if (!isDeepStrictEqual(za, zb) || !isDeepStrictEqual(sec, copy)) say(`groupZ seed ${seed}: ${JSON.stringify(zb)} ${JSON.stringify(copy.blocks.map((b) => b.layout.desktop.z))}, main gave ${JSON.stringify(za)} ${JSON.stringify(sec.blocks.map((b) => b.layout.desktop.z))}`);
  }

  // 60,000 blocks, all picked, as Cmd+A picks them: groupZ, then groupZSwap forward, under 1.5 s.
  {
    const N = 60000, blocks = [];
    for (let i = 0; i < N; i++) blocks.push({ id: `block-${i}`, layout: { desktop: { area: [i + 1, 1, i + 2, 3], z: i + 1 } } });
    const sec = { blocks }, ids = blocks.map((b) => b.id), g = groupOf(NOW_GROUP, sec);
    const t = performance.now();
    const z = g.groupZ('s', ids);
    g.groupZSwap('s', ids.slice(0, N - 1), true);
    const ms = performance.now() - t;
    if (ms > 1500) say(`${N} blocks took ${Math.round(ms)} ms (budget 1500)`);
    if (z.shows || z.above || z.below) say(`${N} blocks all picked: ${JSON.stringify(z)}`);
    if (blocks[N - 1].layout.desktop.z !== 1 || blocks[0].layout.desktop.z !== 2) say(`${N} blocks: the swap left z ${blocks[N - 1].layout.desktop.z} and ${blocks[0].layout.desktop.z}`);
  }

  // Child Nodes: built-ins swapped, wrapped, made to throw or taken off, before and after load.
  const LOGGING_INCLUDES = `const realIncludes = Array.prototype.includes; Object.defineProperty(Array.prototype, 'includes', { value: function includes(x) { log0.push('includes ' + this.length); return realIncludes.call(this, x); }, writable: true, configurable: true });`;
  const LOGGING_SOURCE = `const realSource = Function.prototype.toString; Function.prototype.toString = function toString() { log0.push('toString'); return realSource.call(this); };`;
  const LIE = "const lie = (name) => Object.create(Function.prototype, { toString: { value: function toString() { log0.push('lie ' + name); return 'function ' + name + '() { [native code] }'; } } }); ";
  const NO_GET_VALUE = 'delete Object.prototype.get; delete Object.prototype.value;';
  const CHILDREN = [
    ['nothing changed', '', ''],
    ['includes logged after load', '', LOGGING_INCLUDES],
    ['includes logged before load', LOGGING_INCLUDES, ''],
    ['includes behind a getter after load', '', `const ri = Array.prototype.includes; Object.defineProperty(Array.prototype, 'includes', { get() { log0.push('get includes'); return ri; }, configurable: true });`],
    ['includes behind a getter before load', `const ri = Array.prototype.includes; Object.defineProperty(Array.prototype, 'includes', { get() { log0.push('get includes'); return ri; }, configurable: true });`, ''],
    ['includes taken off after load', '', `delete Array.prototype.includes;`],
    ['includes taken off before load', `delete Array.prototype.includes;`, ''],
    ['String includes as Array includes before load', `Array.prototype.includes = String.prototype.includes;`, ''],
    ['String includes as Array includes after load', '', `Array.prototype.includes = String.prototype.includes;`],
    ['the typed arrays’ includes as Array includes before load', `Array.prototype.includes = Object.getPrototypeOf(Uint8Array.prototype).includes;`, ''],
    ['the typed arrays’ includes as Array includes after load', '', `Array.prototype.includes = Object.getPrototypeOf(Uint8Array.prototype).includes;`],
    ['another realm’s Array includes before load', `const vm = await import('node:vm'); Array.prototype.includes = vm.runInNewContext('Array.prototype.includes');`, ''],
    ['another realm’s typed includes after load', '', `const vm = await import('node:vm'); Array.prototype.includes = vm.runInNewContext('Object.getPrototypeOf(Uint8Array.prototype).includes');`],
    ['another realm’s Set before load', `const vm = await import('node:vm'); globalThis.Set = vm.runInNewContext('Set');`, ''],
    ['another realm’s getPrototypeOf before load', `const vm = await import('node:vm'); Object.getPrototypeOf = vm.runInNewContext('Object.getPrototypeOf');`, ''],
    ['a script’s let Set and Reflect before load', `const vm = await import('node:vm'); vm.runInThisContext("let Set = class { constructor() { log0.push('let Set'); } }; let Reflect = { apply() { log0.push('let Reflect'); return true; } };");`, ''],
    ['a script’s let Set after load', '', `const vm = await import('node:vm'); vm.runInThisContext("let Set = class { constructor() { log0.push('let Set'); } };");`],
    ['globalThis taken off before load', `delete globalThis.globalThis;`, ''],
    ['globalThis behind a throwing getter before load', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no globalThis'); }, configurable: true });`, ''],
    ['Set logged before load', `const S0 = Set; globalThis.Set = class extends S0 { has(k) { log0.push('Set has'); return super.has(k); } };`, ''],
    ['Set, add and has logged before load', `const S0 = Set; globalThis.Set = function Set() { log0.push('Set'); return new S0(); }; for (const k of ['add', 'has']) { const f = S0.prototype[k]; S0.prototype[k] = function (...a) { log0.push('Set ' + k); return f.apply(this, a); }; }`, ''],
    ['Set add and has logged after load', '', `for (const k of ['add', 'has']) { const f = Set.prototype[k]; Set.prototype[k] = function (...a) { log0.push('Set ' + k); return f.apply(this, a); }; }`],
    ['Set.prototype.has throws before load', `Set.prototype.has = () => { throw new Error('no has'); };`, ''],
    ['Set taken off before load', `delete globalThis.Set;`, ''],
    ['Reflect.apply throws before load', `Reflect.apply = () => { throw new Error('no apply'); };`, ''],
    ['Reflect.apply logged after load', '', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`],
    ['includes from a function whose prototype lies about its source, before load', `${LIE}{ const f = Array.prototype.includes, fake = function (x) { log0.push('fake includes'); return f.call(this, x); }; Object.setPrototypeOf(fake, lie('includes')); Array.prototype.includes = fake; }`, ''],
    ['includes from a function whose prototype lies about its source, after load', '', `${LIE}{ const f = Array.prototype.includes, fake = function (x) { log0.push('fake includes'); return f.call(this, x); }; Object.setPrototypeOf(fake, lie('includes')); Array.prototype.includes = fake; }`],
    ['Reflect.apply\'s prototype swapped after load', '', `${LIE}Object.setPrototypeOf(Reflect.apply, lie('apply'));`],
    ['toString\'s prototype swapped after load', '', `${LIE}Object.setPrototypeOf(Function.prototype.toString, lie('toString'));`],
    ['getOwnPropertyDescriptor\'s prototype swapped after load', '', `${LIE}Object.setPrototypeOf(Object.getOwnPropertyDescriptor, lie('getOwnPropertyDescriptor'));`],
    ['Object.getOwnPropertyDescriptor throws after load', '', `Object.getOwnPropertyDescriptor = () => { throw new Error('no gopd'); };`],
    ['Object.hasOwn taken off before load', `delete Object.hasOwn;`, ''],
    ['Array.isArray throws before load', `Array.isArray = () => { throw new Error('no isArray'); };`, ''],
    ['Array.isArray logged after load', '', `const ia = Array.isArray; Array.isArray = (a) => { log0.push('isArray'); return ia(a); };`],
    ['Function.prototype.toString throws before load', `Function.prototype.toString = () => { throw new Error('no source'); };`, ''],
    ['numbered keys on Array.prototype and Object.prototype before load', `Array.prototype[1] = 'proto'; Object.defineProperty(Object.prototype, '2', { get() { log0.push('proto 2'); return 'b'; }, configurable: true });`, ''],
    ['numbered keys on Array.prototype and Object.prototype after load', '', `Array.prototype[1] = 'proto'; Object.defineProperty(Object.prototype, '2', { get() { log0.push('proto 2'); return 'b'; }, configurable: true });`],
    ['get and value on Object.prototype before load', `Object.defineProperty(Object.prototype, 'get', { get() { log0.push('proto get'); return undefined; }, configurable: true }); Object.defineProperty(Object.prototype, 'value', { get() { log0.push('proto value'); return undefined; }, configurable: true });`, '', NO_GET_VALUE],
    ['get and value on Object.prototype after load', '', `Object.prototype.get = function () { return 1; }; Object.prototype.value = 2;`, NO_GET_VALUE],
    ['Array[Symbol.species] logged before load', `const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true });`, ''],
    ['getOwnPropertyDescriptor behind a getter after load', '', `const g = Object.getOwnPropertyDescriptor; Object.defineProperty(Object, 'getOwnPropertyDescriptor', { get() { log0.push('get gopd'); return g; }, configurable: true });`],
    ['hasOwn behind a getter after load', '', `const h = Object.hasOwn; Object.defineProperty(Object, 'hasOwn', { get() { log0.push('get hasOwn'); return h; }, configurable: true });`],
    ['toString behind a getter after load', '', `const t = Function.prototype.toString; Object.defineProperty(Function.prototype, 'toString', { get() { log0.push('get toString'); return t; }, configurable: true });`],
    ['Reflect.apply behind a getter after load', '', `const ra = Reflect.apply; Object.defineProperty(Reflect, 'apply', { get() { log0.push('get apply'); return ra; }, configurable: true });`],
    ['toString logged after load', '', LOGGING_SOURCE],
    // Natives of other prototypes as toString: each would look up Symbol.toPrimitive or next on the saved helpers, where
    // the page's getters wait; the probes on the null-prototype arrow and literals refuse them first.
    ['toString as String.prototype.trim, with a Symbol.toPrimitive getter, before load', `Function.prototype.toString = String.prototype.trim; Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); return undefined; }, configurable: true });`, ''],
    ['toString as String.prototype.trim, with a Symbol.toPrimitive getter, after load', '', `Function.prototype.toString = String.prototype.trim; Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); return undefined; }, configurable: true });`],
    ['toString as Iterator.prototype.toArray, with a next getter, before load', `Function.prototype.toString = Iterator.prototype.toArray; Object.defineProperty(Object.prototype, 'next', { get() { log0.push('next'); return undefined; }, configurable: true });`, ''],
    ['toString as Iterator.prototype.toArray, with a next getter, after load', '', `Function.prototype.toString = Iterator.prototype.toArray; Object.defineProperty(Object.prototype, 'next', { get() { log0.push('next'); return undefined; }, configurable: true });`],
    ['Array.prototype on another prototype after load', '', `Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { includes: { value() { log0.push('deep includes'); return true; } } }));`],
  ];
  for (const [name, before, after, cleanup] of CHILDREN) {
    let a, b;
    try { a = child(before, after, 'old', cleanup); b = child(before, after, 'new', cleanup); } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    for (const row of Object.keys(a)) if (!isDeepStrictEqual(a[row], b[row])) say(`${name}, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    if (!isDeepStrictEqual(Object.keys(a), Object.keys(b))) say(`${name}: the two children ran different rows`);
  }
  // A logged Function.prototype.toString, before load: loading asks it nothing; the first call asks it once, finds it is
  // not the engine's, and from then on every call is main's includes.
  {
    let a, b;
    try { a = child(LOGGING_SOURCE, '', 'old'); b = child(LOGGING_SOURCE, '', 'new'); } catch (e) { say(`a logged toString: the child failed: ${String(e.message).slice(0, 400)}`); a = b = null; }
    if (a && b) {
      if (b['(load)'].length || a['(load)'].length) say(`a logged toString was asked at load: ${JSON.stringify(b['(load)'])}`);
      const drop = (r) => ({ ...r, log0: r.log0 ? r.log0.filter((x) => x !== 'toString') : r.log0 });
      for (const row of Object.keys(a)) if (!isDeepStrictEqual(drop(a[row]), drop(b[row]))) say(`a logged toString, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
      // Asked by Reflect.apply of the arrow, of ' a ', 1 and a null-prototype object, and of itself, all at the first call.
      const asked = Object.keys(a).filter((k) => k !== '(load)').map((k) => (b[k].log0 || []).filter((x) => x === 'toString').length);
      if (asked[0] > 5 || asked.slice(1).some((n) => n !== 0)) say(`a logged toString was asked ${JSON.stringify(asked)} times by row, want a few at the first call only`);
    }
  }
  // getOwnPropertyDescriptor, hasOwn or getPrototypeOf swapped for a logged stand-in before load: the first call asks it a
  // few times (hasOwn about 18, as each source is asked only of a function with no toString of its own) as it tries and
  // looks the saved helpers up, then finds its source is not the engine's; nothing is asked at load, and
  // answers and every other read are main's.
  for (const [name, tag, before] of [
    ['getOwnPropertyDescriptor', 'gopd', `const g = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function getOwnPropertyDescriptor(o, k) { log0.push('gopd'); return g(o, k); };`],
    ['hasOwn', 'hasOwn', `const h = Object.hasOwn; Object.hasOwn = function hasOwn(o, k) { log0.push('hasOwn'); return h(o, k); };`],
    // Reflect.apply is tried at the first call, before its own source is read, so a wrapper put on it before load sees
    // those tries; one whose prototype lies about its source is refused, as it is not right on Function.prototype.
    ['Reflect.apply', 'apply', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`],
    ['Reflect.apply from a function whose prototype lies about its source', 'fake apply', `${LIE}{ const ra = Reflect.apply, fake = function (...a) { log0.push('fake apply'); return ra(...a); }; Object.setPrototypeOf(fake, lie('apply')); Reflect.apply = fake; }`],
    ['getPrototypeOf', 'getPrototypeOf', `const gp = Object.getPrototypeOf; Object.getPrototypeOf = function getPrototypeOf(o) { log0.push('getPrototypeOf'); return gp(o); };`],
    ['setPrototypeOf', 'setPrototypeOf', `const sp = Object.setPrototypeOf; Object.setPrototypeOf = function setPrototypeOf(o, p) { log0.push('setPrototypeOf'); return sp(o, p); };`],
  ]) {
    let a, b;
    try { a = child(before, '', 'old'); b = child(before, '', 'new'); } catch (e) { say(`${name} logged before load: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    if (a['(load)'].length || b['(load)'].length) say(`${name} logged before load was asked at load: ${JSON.stringify(b['(load)'])}`);
    const drop = (r) => ({ ...r, log0: r.log0 ? r.log0.filter((x) => x !== tag) : r.log0 });
    const rows = Object.keys(a).filter((k) => k !== '(load)');
    for (const row of rows) if (!isDeepStrictEqual(drop(a[row]), drop(b[row]))) say(`${name} logged before load, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    const asked = rows.map((k) => (b[k].log0 || []).filter((x) => x === tag).length - (a[k].log0 || []).filter((x) => x === tag).length);
    if (asked.slice(1).some((n) => n !== 0) || asked[0] > 24) say(`${name} logged before load was asked ${JSON.stringify(asked)} times by row, want a few at the first call only`);
  }
  // Getters put on the saved helpers before load: the module reads each once as it loads (main reads none of them), and
  // every row answers and reads as main's after that.
  for (const [name, before] of [
    ['getOwnPropertyDescriptor', `const g = Object.getOwnPropertyDescriptor; Object.defineProperty(Object, 'getOwnPropertyDescriptor', { get() { log0.push('get gopd'); return g; }, configurable: true });`],
    ['hasOwn', `const h = Object.hasOwn; Object.defineProperty(Object, 'hasOwn', { get() { log0.push('get hasOwn'); return h; }, configurable: true });`],
    ['toString', `const t = Function.prototype.toString; Object.defineProperty(Function.prototype, 'toString', { get() { log0.push('get toString'); return t; }, configurable: true });`],
  ]) {
    let a, b;
    try { a = child(before, '', 'old'); b = child(before, '', 'new'); } catch (e) { say(`${name} behind a getter before load: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    for (const row of Object.keys(a)) if (row !== '(load)' && !isDeepStrictEqual(a[row], b[row])) say(`${name} behind a getter before load, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    if (a['(load)'].length || b['(load)'].length > 1) say(`${name} behind a getter before load: read ${JSON.stringify(b['(load)'])} at load`);
  }
  // groupZ itself, with toString swapped before load for another prototype's native and a getter that renames the picked
  // block when it runs: main runs no such getter and shows Forward and Backward (the blocks overlap, b above a); so must
  // this. On the first commit of this file the getter ran at the first call and groupZ said no to both.
  const RENAME = "if (globalThis.SEC && !globalThis.RENAMED) { globalThis.RENAMED = true; globalThis.SEC.blocks[0].id = 'zz'; }";
  for (const [name, before] of [
    ['String.prototype.trim and a Symbol.toPrimitive getter', `Function.prototype.toString = String.prototype.trim; Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); ${RENAME} return undefined; }, configurable: true });`],
    ['Iterator.prototype.toArray and a next getter', `Function.prototype.toString = Iterator.prototype.toArray; Object.defineProperty(Object.prototype, 'next', { get() { log0.push('next'); ${RENAME} return undefined; }, configurable: true });`],
  ]) {
    let a, b;
    try { a = groupChild(before, 'old'); b = groupChild(before, 'new'); } catch (e) { say(`groupZ with toString as ${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    if (!isDeepStrictEqual(a, b)) say(`groupZ with toString as ${name}: ${JSON.stringify(b)}, main gave ${JSON.stringify(a)}`);
    if (!isDeepStrictEqual(a.z, { shows: true, above: true, below: false }) || a.log0.length) say(`groupZ with toString as ${name}: main's side gave ${JSON.stringify(a)}`);
  }
  // The module loads, and answers as includes does, with globalThis gone or throwing before load.
  for (const [name, before] of [['globalThis taken off', 'delete globalThis.globalThis;'], ['globalThis throws', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('x'); }, configurable: true });`]]) {
    try {
      const out = execFileSync(process.execPath, ['--input-type=module', '-e', `${before}\nconst m = await import(${JSON.stringify(HAS)}); const l = ['a', 'b']; process.stdout.write(String(m.hasId(l)({ id: 'b' }) && !m.hasItem(l)('c')));`], { encoding: 'utf8', timeout: 60000 });
      if (out !== 'true') say(`${name} before load: ${out}`);
    } catch (e) { say(`${name} before load: the module did not load: ${String(e.message).slice(0, 300)}`); }
  }
};
