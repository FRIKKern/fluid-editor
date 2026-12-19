// scripts/cases/chrome/anim-loop-seen-linear.mjs: on the published page, a Loop's IntersectionObserver (startPageMotion,
// animations.js) finds each entry's Loop in linear time. Each entry asked loops.find((x) => x.el === e.target), a scan of
// every Loop per entry, and the observer's first call brings an entry for every Loop: 20,000 Loops took about 0.35 s,
// 40,000 about 1.2 s, 60,000 about 2.8 s (in Node; a browser's e.target is a getter, read at every step). loopSeen
// (anim-loop-seen.js) answers from a table of the Loops by block while that cannot differ from find; otherwise, and
// from then on, find is asked as before. Every answer, throw and logged read comes out as main's (copied in below).
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';
import { loopSeen, loopSeenKit, LOOP_SEEN_SCRIPT } from '../../../app/src/anim-loop-seen.js';
import { startPageMotion, stopPageMotion, MOTION_SCRIPT } from '../../../app/src/animations.js';

const SEEN = new URL('../../../app/src/anim-loop-seen.js', import.meta.url).href;
const ANIM = new URL('../../../app/src/animations.js', import.meta.url).href;

// main's lookup, as it was before this change (inside startPageMotion's observer).
const OLD = (loops) => (e) => loops.find((x) => x.el === e.target);

// One run: each entry asked in turn; what came back (the Loop's place in loops, or 'none'), or what was thrown, and every
// logged read. make(log) builds a fresh fixture, so old and new each get their own. SCENARIO is source text so the child
// Nodes below run the very same rows.
const SCENARIO = `(make, lookup, kit) => {
  const log = [], f = make(log), loops = f.loops, out = [];
  const ask = lookup(loops, kit);
  for (const e of f.entries) {
    if (f.before) f.before(e, loops);
    try {
      const l = ask(e);
      out.push(l === undefined ? 'none' : (() => { const i = loops.indexOf(l); return i >= 0 ? i : 'other'; })());
    } catch (err) { out.push({ e: err?.constructor?.name, m: String(err?.message) }); }
  }
  f.done?.(); // a row that put a getter on a prototype takes it off
  return { out, log };
}`;
const run = (0, eval)(SCENARIO);

// Fixed rows: what loops and entries look like. log(x) is pushed for every read the page could see.
const box = (name) => ({ name });
const getter = (log, name, v) => { const o = {}; Object.defineProperty(o, 'target', { get() { log.push(`target ${name}`); return v; }, enumerable: true }); return o; };
const ROWS = {
  'one each': () => { const els = [box('a'), box('b'), box('c')]; return { loops: els.map((el) => ({ el })), entries: [...els, box('z')].reverse().map((t) => ({ target: t })) }; },
  'a block twice keeps its first Loop': () => { const a = box('a'); return { loops: [{ el: a }, { el: box('b') }, { el: a }], entries: [{ target: a }, { target: a }] }; },
  'NaN, 0 and -0': () => ({ loops: [{ el: NaN }, { el: -0 }, { el: 0 }, { el: 1 }], entries: [{ target: NaN }, { target: 0 }, { target: -0 }, { target: 1 }, { target: '1' }] }),
  'undefined, null and missing el': () => ({ loops: [{ el: 1 }, {}, { el: null }, { el: undefined }], entries: [{ target: undefined }, { target: null }, {}, { target: 2 }] }),
  '__proto__, constructor and toString blocks': () => ({ loops: [{ el: '__proto__' }, { el: 'constructor' }, { el: 'toString' }, { el: 'hasOwnProperty' }], entries: ['toString', '__proto__', 'constructor', 'valueOf', 'hasOwnProperty'].map((t) => ({ target: t })) }),
  'numbers, strings, symbols and functions': () => { const s = Symbol('s'), fn = () => {}; return { loops: [{ el: 1 }, { el: '1' }, { el: s }, { el: fn }, { el: 1n }], entries: [1, '1', s, fn, 1n, Symbol('s'), 2n].map((t) => ({ target: t })) }; },
  'a null entry throws': () => ({ loops: [{ el: 1 }], entries: [{ target: 1 }, null, { target: 1 }] }),
  'an undefined entry throws': () => ({ loops: [{ el: 1 }], entries: [undefined, { target: 1 }] }),
  'a primitive entry reads its prototype': () => ({ loops: [{ el: undefined }, { el: 1 }], entries: [5, 'x', true, { target: 1 }] }),
  'a primitive entry with a getter on Number.prototype': (log) => {
    const d = Object.getOwnPropertyDescriptor(Number.prototype, 'target');
    Object.defineProperty(Number.prototype, 'target', { get() { log.push('Number target'); return 1; }, configurable: true });
    return { loops: [{ el: 0 }, { el: 1 }], entries: [{ target: 1 }, 5, { target: 0 }], done: () => (d ? Object.defineProperty(Number.prototype, 'target', d) : delete Number.prototype.target) };
  },
  'a target behind a getter': (log) => { const a = box('a'), b = box('b'); return { loops: [{ el: a }, { el: b }, { el: a }], entries: [{ target: b }, getter(log, 'g', a), getter(log, 'h', b), { target: b }] }; },
  'a getter target with no Loop is read at every Loop': (log) => ({ loops: [{ el: 1 }, { el: 2 }, { el: 3 }], entries: [getter(log, 'g', 9)] }),
  'a target inherited from a plain object': (log) => { const p = { target: 2 }, q = Object.create({}); Object.defineProperty(Object.getPrototypeOf(q), 'target', { get() { log.push('inherited'); return 1; } }); return { loops: [{ el: 1 }, { el: 2 }], entries: [Object.create(p), q, { target: 1 }] }; },
  'a target that throws': () => { const e = {}; Object.defineProperty(e, 'target', { get() { throw new RangeError('no target'); } }); return { loops: [{ el: 1 }], entries: [{ target: 1 }, e, { target: 1 }] }; },
  'a hole in loops throws as find does': () => { const loops = [{ el: 1 }, , { el: 3 }]; return { loops, entries: [{ target: 3 }, { target: 1 }, { target: 9 }] }; },
  'a hole at the end': () => { const loops = [{ el: 1 }]; loops.length = 3; return { loops, entries: [{ target: 1 }, { target: 2 }] }; },
  'a null Loop throws': () => ({ loops: [{ el: 1 }, null, { el: 3 }], entries: [{ target: 1 }, { target: 3 }] }),
  'a primitive Loop': () => ({ loops: [{ el: 1 }, 7, { el: 3 }], entries: [{ target: 3 }, { target: undefined }] }),
  'an el behind a getter': (log) => { const l = {}; Object.defineProperty(l, 'el', { get() { log.push('el'); return 2; } }); return { loops: [{ el: 1 }, l, { el: 3 }], entries: [{ target: 3 }, { target: 2 }] }; },
  'an inherited el': () => ({ loops: [{ el: 1 }, Object.create({ el: 2 }), { el: 3 }], entries: [{ target: 2 }, { target: 3 }] }),
  'loops with its own find': (log) => { const loops = [{ el: 1 }, { el: 2 }]; loops.find = function (f) { log.push('own find'); return Array.prototype.find.call(this, f); }; return { loops, entries: [{ target: 2 }, { target: 1 }] }; },
  'an Array subclass': (log) => { class A extends Array { find(f) { log.push('sub find'); return super.find(f); } } const loops = A.from([{ el: 1 }, { el: 2 }]); return { loops, entries: [{ target: 2 }, { target: 3 }] }; },
  'a Loop pushed after the first entry': () => ({ loops: [{ el: 1 }], entries: [{ target: 1 }, { target: 2 }, { target: 2 }], before: (e, loops) => { if (e.target === 2 && loops.length === 1) loops.push({ el: 2 }); } }),
  'the found Loop swapped in place': () => { const a = box('a'); let n = 0; return { loops: [{ el: 1 }, { el: a }], entries: [{ target: a }, { target: a }, { target: 1 }], before: (e, loops) => { if (n++ === 1) loops[1] = { el: box('b') }; } }; },
  'the found Loop given another el': () => { let n = 0; return { loops: [{ el: 1 }, { el: 2 }], entries: [{ target: 2 }, { target: 2 }, { target: 1 }], before: (e, loops) => { if (n++ === 1) loops[1].el = 3; } }; },
  'a Loop cut off the end': () => { let n = 0; return { loops: [{ el: 1 }, { el: 2 }], entries: [{ target: 2 }, { target: 2 }, { target: 1 }], before: (e, loops) => { if (n++ === 1) loops.length = 1; } }; },
  'a find put in between two entries renames a Loop and puts itself back': (log) => {
    let n = 0;
    const before = () => {
      if (n++ !== 1) return;
      const realFind = Array.prototype.find;
      Array.prototype.find = function (f) { Array.prototype.find = realFind; log.push('rename'); this[0].el = 'late'; return realFind.call(this, f); };
    };
    return { loops: [{ el: 1 }, { el: 2 }], entries: [{ target: 2 }, { target: 9 }, { target: 'late' }, { target: 1 }], before };
  },
  'a frozen and a null-prototype Loop': () => { const n = Object.create(null); n.el = 2; return { loops: [Object.freeze({ el: 1 }), n], entries: [{ target: 2 }, { target: 1 }] }; },
  'no Loops': (log) => ({ loops: [], entries: [{ target: 1 }, getter(log, 'g', 1), null] }),
  'a frozen entry and a function entry': () => { const fn = () => {}; fn.target = 2; return { loops: [{ el: 1 }, { el: 2 }], entries: [Object.freeze({ target: 1 }), fn] }; },
};

// Drawn rows: loops and entries from a small pool, with getters, holes and odd entries now and then.
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const drawn = (seed) => (log) => {
  const r = mulberry32(seed), pick = (a) => a[Math.floor(r() * a.length)];
  const objs = [box('a'), box('b'), box('c'), box('d')];
  const pool = [...objs, 0, -0, NaN, 1, '1', '', '__proto__', undefined, null, 'x'];
  const n = Math.floor(r() * 8), loops = [];
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.03) loops.length++; // a hole
    else if (k < 0.05) loops.push(null);
    else if (k < 0.08) { const v = pick(pool), l = {}; Object.defineProperty(l, 'el', { get() { log.push(`el ${i}`); return v; } }); loops.push(l); }
    else loops.push({ el: pick(pool) });
  }
  const entries = [];
  for (let i = 0, m = 1 + Math.floor(r() * 8); i < m; i++) {
    const k = r(), v = pick(pool);
    if (k < 0.03) entries.push(null);
    else if (k < 0.05) entries.push(pick([5, 'x', undefined]));
    else if (k < 0.1) entries.push(getter(log, `e${i}`, v));
    else if (k < 0.12) entries.push(Object.create({ target: v }));
    else entries.push({ target: v, isIntersecting: r() < 0.5 });
  }
  return { loops, entries };
};

// The child Nodes: each sets up its built-ins (before: ahead of the module's load, after: once it loaded), then runs
// the fixed rows above (and extra, a row's source) with one lookup, main's or loopSeen, and prints what came back. Each
// lookup gets a child of its own, so a built-in that changes itself (a find that puts itself back) acts on both alike.
// main's side loads nothing at that point; this side loads anim-loop-seen.js and reads its kit, as animations.js now
// does at load. What the built-ins logged while loading is kept ('(load)') and must match too.
const child = (before, after, side, extra = '') => {
  const src = `
const log0 = [];
${before}
${side === 'old' ? 'const kit = null;' : `const { loopSeen, loopSeenKit } = await import(${JSON.stringify(SEEN)});\nconst kit = loopSeenKit();`}
const load = [...log0];
${after}
const box = ${box}, getter = ${getter};
const ROWS = {${Object.entries(ROWS).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(',\n')}${extra ? `,\n'extra': ${extra}` : ''}};
const run = ${SCENARIO};
const lookup = ${side === 'old' ? OLD : 'loopSeen'};
const out = { '(load)': load };
for (const [k, make] of Object.entries(ROWS)) {
  log0.length = 0;
  let r;
  try { r = run(make, lookup, kit); } catch (e) { r = { threw: String(e?.message) }; }
  out[k] = { ...r, log0: [...log0] };
}
process.stdout.write(JSON.stringify(out, (k, v) => (typeof v === 'bigint' ? 'big ' + v : typeof v === 'symbol' ? String(v) : Object.is(v, -0) ? '-0' : v)));
`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }));
};

export default ({ errors }) => {
  const say = (what) => errors.push(`anim loop seen linear: ${what}`);
  const kit = loopSeenKit();
  if (!kit) say('the built-ins read at load were refused in plain Node');
  const same = (name, make) => {
    const a = run(make, OLD, kit), b = run(make, loopSeen, kit);
    if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b.out)} ${JSON.stringify(b.log)}, main gave ${JSON.stringify(a.out)} ${JSON.stringify(a.log)}`);
  };
  for (const [name, make] of Object.entries(ROWS)) same(name, make);
  // Without the kit, loopSeen is main's find for every entry.
  for (const [name, make] of Object.entries(ROWS)) {
    const a = run(make, OLD, kit), b = run(make, loopSeen, null);
    if (!isDeepStrictEqual(a, b)) say(`${name} with no kit: ${JSON.stringify(b)}, main gave ${JSON.stringify(a)}`);
  }
  for (let seed = 1; seed <= 3000; seed++) same(`drawn ${seed}`, drawn(seed));

  // startPageMotion on 60,000 Loops: the observer's first call, an entry for every Loop (each third off screen), must
  // take under 1.5 s, and pause exactly the Loops off screen. Each Loop's first frame is its place + 1 (runLoop asks one
  // frame each, in order), so the frames given up name the Loops paused.
  {
    const N = 60000, cancel = [];
    let raf = 0, cb = null;
    const win = {
      matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ transform: 'none', opacity: '1' }),
      performance: { now: () => 1 }, requestAnimationFrame: () => ++raf, cancelAnimationFrame: (id) => cancel.push(id),
      addEventListener() {}, removeEventListener() {}, scrollY: 0, innerHeight: 800, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
      IntersectionObserver: class { constructor(f) { cb = f; } observe() {} disconnect() {} },
    };
    const style = () => ({ removeProperty() {} });
    const doc = { defaultView: win, hidden: false, addEventListener() {}, removeEventListener() {}, body: { append() {} },
      createElement: () => ({ style: {}, addEventListener() {}, remove() {} }), querySelectorAll: (q) => (q === '.fe-block' ? els : []) };
    const els = Array.from({ length: N }, (_, i) => ({ dataset: { blockId: `b${i}` }, ownerDocument: doc, style: style(), addEventListener() {}, removeEventListener() {}, removeAttribute() {}, querySelectorAll: () => [] }));
    const row = { trigger: 'loop', end: ['100%', '0°', '100%', '100%', '0px', '0px', '0°', '0°'], duration: '1s', type: 'Ping Pong' };
    startPageMotion(doc, () => [row], { calm: true });
    if (!cb) say('startPageMotion made no IntersectionObserver for the Loops');
    else {
      const entries = els.map((el, i) => ({ target: el, isIntersecting: i % 3 !== 0 }));
      const t = performance.now();
      cb(entries);
      const ms = performance.now() - t;
      if (ms > 1500) say(`the observer's first call on ${N} Loops took ${Math.round(ms)} ms (budget 1500)`);
      const want = [];
      for (let i = 0; i < N; i += 3) want.push(i + 1);
      if (!isDeepStrictEqual(cancel, want)) say(`the observer paused ${cancel.length} Loops, not the ${want.length} off screen`);
      // A second call brings some back: they go on (a new frame each), the others stay paused.
      cancel.length = 0;
      const was = raf;
      cb([{ target: els[0], isIntersecting: true }, { target: els[1], isIntersecting: false }, { target: { dataset: {} }, isIntersecting: false }]);
      if (raf - was !== 1 || !isDeepStrictEqual(cancel, [2])) say(`the second call went on with ${raf - was} Loops and paused ${JSON.stringify(cancel)}, not 1 and [2]`);
    }
    stopPageMotion();
  }

  // The exported page's script carries loopSeenKit and loopSeen, and reads the kit once.
  // The exported page's script carries loopSeenKit and loopSeen, and reads the kit once. They go in as written-out text
  // (LOOP_SEEN_SCRIPT), held here to the functions' own source; MOTION_SCRIPT's .map(String) list keeps main's 46.
  if (LOOP_SEEN_SCRIPT !== `${String(loopSeenKit)}\n${String(loopSeen)}\nconst LOOP_KIT = loopSeenKit();`) say('LOOP_SEEN_SCRIPT is not the source of loopSeenKit and loopSeen');
  if (!MOTION_SCRIPT.includes(LOOP_SEEN_SCRIPT)) say('MOTION_SCRIPT lacks LOOP_SEEN_SCRIPT');
  {
    const text = readFileSync(new URL('../../../app/src/animations.js', import.meta.url), 'utf8');
    const list = /\.\.\.\[(rowOn,[^\]]*)\]\.map\(String\)/.exec(text)?.[1].split(',').map((x) => x.trim()).filter(Boolean) ?? [];
    if (list.length !== 46 || list.includes('loopSeen') || list.includes('loopSeenKit')) say(`MOTION_SCRIPT's .map(String) list holds ${list.length} functions, not main's 46`);
  }
  try { new Function(MOTION_SCRIPT); } catch (e) { say(`MOTION_SCRIPT does not parse: ${e.message}`); }

  // Child Nodes: built-ins swapped, wrapped, made to throw or taken off, before and after load.
  const LOGGING_FIND = `const realFind = Array.prototype.find; Object.defineProperty(Array.prototype, 'find', { value: function find(f) { log0.push('find ' + this.length); return realFind.call(this, f); }, writable: true, configurable: true });`;
  const CHILDREN = [
    ['nothing changed', '', ''],
    ['find logged after load', '', LOGGING_FIND],
    ['find logged before load', LOGGING_FIND, ''],
    ['find that adds a Loop and puts itself back', '', `const realFind = Array.prototype.find; Array.prototype.find = function (f) { Array.prototype.find = realFind; log0.push('sneaky'); if (this.length) this.push({ el: 'late' }); return realFind.call(this, f); };`],
    ['find behind a getter after load', '', `const realFind = Array.prototype.find; Object.defineProperty(Array.prototype, 'find', { get() { log0.push('get find'); return realFind; }, configurable: true });`],
    ['find taken off after load', '', `delete Array.prototype.find;`],
    ['find taken off before load', `delete Array.prototype.find;`, ''],
    ['the typed arrays’ find as Array find before load', `Array.prototype.find = Object.getPrototypeOf(Uint8Array.prototype).find;`, ''],
    ['the typed arrays’ find as Array find after load', '', `Array.prototype.find = Object.getPrototypeOf(Uint8Array.prototype).find;`],
    ['another realm’s typed find before load', `const vm = await import('node:vm'); Array.prototype.find = vm.runInNewContext('Object.getPrototypeOf(Uint8Array.prototype).find');`, ''],
    ['another realm’s Array find before load', `const vm = await import('node:vm'); Array.prototype.find = vm.runInNewContext('Array.prototype.find');`, ''],
    ['another realm’s getPrototypeOf before load', `const vm = await import('node:vm'); Object.getPrototypeOf = vm.runInNewContext('Object.getPrototypeOf');`, ''],
    ['globalThis taken off before load', `delete globalThis.globalThis;`, ''],
    ['globalThis behind a throwing getter before load', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no globalThis'); }, configurable: true });`, ''],
    ['Map logged before load', `const M = Map; globalThis.Map = class extends M { get(k) { log0.push('Map get'); return super.get(k); } };`, ''],
    ['Map.prototype.get, set and has logged after load', '', `for (const k of ['get', 'set', 'has']) { const f = Map.prototype[k]; Map.prototype[k] = function (...a) { log0.push('Map ' + k); return f.apply(this, a); }; }`],
    ['Map.prototype.get throws before load', `Map.prototype.get = () => { throw new Error('no get'); };`, ''],
    ['Map taken off before load', `delete globalThis.Map;`, ''],
    ['Reflect.apply throws before load', `Reflect.apply = () => { throw new Error('no apply'); };`, ''],
    ['Reflect.apply logged after load', '', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`],
    ['Object.getOwnPropertyDescriptor throws after load', '', `Object.getOwnPropertyDescriptor = () => { throw new Error('no gopd'); };`],
    ['Object.hasOwn taken off before load', `delete Object.hasOwn;`, ''],
    ['Array.isArray throws before load', `Array.isArray = () => { throw new Error('no isArray'); };`, ''],
    ['Array.isArray logged after load', '', `const ia = Array.isArray; Array.isArray = (a) => { log0.push('isArray'); return ia(a); };`],
    ['Function.prototype.toString throws before load', `Function.prototype.toString = () => { throw new Error('no source'); };`, ''],
    ['numbered keys on Array.prototype and Object.prototype before load', `Array.prototype[1] = { el: 'proto' }; Object.defineProperty(Object.prototype, '2', { get() { log0.push('proto 2'); return { el: 3 }; }, configurable: true });`, ''],
    ['numbered keys on Array.prototype and Object.prototype after load', '', `Array.prototype[1] = { el: 'proto' }; Object.defineProperty(Object.prototype, '2', { get() { log0.push('proto 2'); return { el: 3 }; }, configurable: true });`],
    ['getPrototypeOf and Reflect.apply logged before load', `const gp = Object.getPrototypeOf, ra = Reflect.apply; Object.getPrototypeOf = function getPrototypeOf(o) { log0.push('getPrototypeOf'); return gp(o); }; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`, ''],
    ['getOwnPropertyNames and Array.isArray logged before load', `const gn = Object.getOwnPropertyNames, ia = Array.isArray; Object.getOwnPropertyNames = function getOwnPropertyNames(o) { log0.push('names'); return gn(o); }; Array.isArray = function isArray(a) { log0.push('isArray'); return ia(a); };`, ''],
    ['Map, Map.prototype.get, set and has logged before load', `const M = Map; globalThis.Map = function Map() { log0.push('Map'); return new M(); }; for (const k of ['get', 'set', 'has']) { const f = M.prototype[k]; M.prototype[k] = function (...a) { log0.push('Map ' + k); return f.apply(this, a); }; }`, ''],
    ['Set and Set.prototype logged before load', `const S = Set; globalThis.Set = class extends S { constructor(...a) { log0.push('Set'); super(...a); } }; for (const k of ['add', 'has', 'delete', 'values']) { const f = S.prototype[k]; S.prototype[k] = function (...a) { log0.push('Set ' + k); return f.apply(this, a); }; }`, ''],
    ['Set.prototype logged after load', '', `for (const k of ['add', 'has', 'delete', 'values']) { const f = Set.prototype[k]; Set.prototype[k] = function (...a) { log0.push('Set ' + k); return f.apply(this, a); }; }`],
    ['a get on Object.prototype before load', `Object.defineProperty(Object.prototype, 'get', { get() { log0.push('proto get'); return undefined; }, configurable: true });`, ''],
    ['Array[Symbol.species] logged before load', `const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true });`, ''],
    ['a length on Map.prototype before load', `Object.defineProperty(Map.prototype, 'length', { get() { log0.push('Map length'); return 0; }, configurable: true });`, ''],
    ['a page IntersectionObserverEntry whose target getter is not the engine’s', `globalThis.IntersectionObserverEntry = class IntersectionObserverEntry { constructor(t) { this._t = t; } get target() { log0.push('page target'); return this._t; } };`, '',
      `() => { const C = globalThis.IntersectionObserverEntry; return { loops: [{ el: 1 }, { el: 2 }, { el: 3 }], entries: [new C(3), new C(9), { target: 1 }, new C(2)] }; }`],
    ['a native target getter on a page IntersectionObserverEntry', `globalThis.IntersectionObserverEntry = class IntersectionObserverEntry {}; Object.defineProperty(IntersectionObserverEntry.prototype, 'target', { get: Object.getOwnPropertyDescriptor(Object.prototype, '__proto__').get, configurable: true });`, '',
      `() => { const C = globalThis.IntersectionObserverEntry; return { loops: [{ el: 1 }, { el: C.prototype }], entries: [new C(), { target: 1 }, new C()] }; }`],
  ];
  for (const [name, before, after, extra] of CHILDREN) {
    let a, b;
    try { a = child(before, after, 'old', extra); b = child(before, after, 'new', extra); } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    for (const row of Object.keys(a)) if (!isDeepStrictEqual(a[row], b[row])) say(`${name}, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    if (!isDeepStrictEqual(Object.keys(a), Object.keys(b))) say(`${name}: the two children ran different rows`);
  }
  // An entry on a page-made prototype whose target getter the kit took (in Node there is no IntersectionObserverEntry, so
  // the kit is made here). Then target turns into a data property and that getter goes on Object.prototype.get: the
  // descriptor's inherited get must not pass for its own, and the entry's data target is read as main reads it.
  if (kit) {
    const P = {}, TG = function () { return this._t; };
    Object.defineProperty(P, 'target', { get: TG, configurable: true });
    const mk = () => { const a = box('a'), b = box('b'), e = (t) => { const o = Object.create(P); o._t = t; return o; }; return { a, b, entries: [e(a), e(b), e(a)] }; };
    const side = (lookup, k) => {
      const f = mk(), loops = [{ el: f.a }, { el: f.b }], ask = lookup(loops, k), out = [ask(f.entries[0])];
      Object.defineProperty(P, 'target', { value: f.b, configurable: true, writable: true });
      Object.defineProperty(Object.prototype, 'get', { value: TG, configurable: true, writable: true });
      try { out.push(ask(f.entries[1]), ask(f.entries[2])); } finally { delete Object.prototype.get; Object.defineProperty(P, 'target', { get: TG, configurable: true }); }
      return out.map((l) => loops.indexOf(l));
    };
    const a = side(OLD, null), b = side(loopSeen, { ...kit, ENTRY_PROTO: P, TARGET: TG });
    if (!isDeepStrictEqual(a, b)) say(`an entry's target made data with its old getter on Object.prototype.get: ${JSON.stringify(b)}, main gave ${JSON.stringify(a)}`);
    if (b[0] !== 0) say('the kit made here did not take the entry\'s own getter');
  }
  // Array[Symbol.species] put in before load sees the same lengths from animations.js's load as on main: the .map(String)
  // list is main's 46, and anim-loop-seen.js maps, filters and slices nothing.
  try {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', `const A = Array, lens = []; class S extends A { constructor(n) { lens.push(n); super(n); } } Object.defineProperty(Array, Symbol.species, { get() { return S; }, configurable: true });
const m = await import(${JSON.stringify(SEEN)}); m.loopSeenKit(); const seen = lens.length; await import(${JSON.stringify(ANIM)}); process.stdout.write(JSON.stringify({ seen, lens }));`], { encoding: 'utf8', timeout: 60000 });
    const { seen, lens } = JSON.parse(out);
    if (seen !== 0) say(`anim-loop-seen.js built ${seen} arrays through Array[Symbol.species] at load`);
    if (!lens.includes(46) || lens.includes(48)) say(`Array[Symbol.species] saw lengths ${JSON.stringify(lens)} from animations.js: not main's 46`);
  } catch (e) { say(`the Array[Symbol.species] child failed: ${String(e.message).slice(0, 300)}`); }
  // The module and animations.js still load, and Loops still play, with globalThis gone or throwing before load.
  for (const [name, before] of [['globalThis taken off', 'delete globalThis.globalThis;'], ['globalThis throws', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('x'); }, configurable: true });`]]) {
    try {
      const out = execFileSync(process.execPath, ['--input-type=module', '-e', `${before}\nconst m = await import(${JSON.stringify(SEEN)}); const a = await import(${JSON.stringify(ANIM)}); process.stdout.write(String(m.loopSeenKit() === null) + ' ' + typeof a.startPageMotion);`], { encoding: 'utf8', timeout: 60000 });
      if (out !== 'true function') say(`${name} before load: ${out}`);
    } catch (e) { say(`${name} before load: the module did not load: ${String(e.message).slice(0, 300)}`); }
  }
};
