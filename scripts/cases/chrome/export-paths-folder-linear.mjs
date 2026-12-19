// scripts/cases/chrome/export-paths-folder-linear.mjs: Export HTML's path check (export-paths.js assertExportPaths) finds
// a file also used as a folder in linear time. It asked paths.has(key.slice(0, slash)) at every '/' of every name, a new
// copy of the name's head each time, so time grew with a name's folders times its length: 200 names 2,000 folders deep
// took about 1 s, 300 names 4,000 deep about 6.5 s. It now walks a tree of the names' folders; every list gives main's
// answer or main's error, and with the built-ins it stands for swapped, before or after the file loads, main's calls are
// made the same times with the same values. All names here are made up.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const PATHS = new URL('../../../app/src/export-paths.js', import.meta.url).href;

// main's assertExportPaths, with the file's own isExportPath and exportPathKey: what the new one must give.
const OLD = `function oldAssert(names, isExportPath, exportPathKey) {
  const paths = new Set();
  for (const name of names) {
    if (!isExportPath(name)) throw new TypeError(\`Invalid export path: \${name}\`);
    const key = exportPathKey(name);
    if (paths.has(key)) throw new Error(\`Duplicate export path: \${name}\`);
    paths.add(key);
  }
  for (const key of paths) {
    for (let slash = key.indexOf('/'); slash >= 0; slash = key.indexOf('/', slash + 1)) {
      const folder = key.slice(0, slash);
      if (paths.has(folder)) throw new Error(\`Export file also used as a folder: \${folder}\`);
    }
  }
}`;
const oldAssert = new Function(`${OLD}; return oldAssert;`)();
const outcome = (fn) => { try { fn(); return { ok: true }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };

// Child cases: each runs in its own Node process, so a swapped built-in never reaches this one. setup runs before the
// file loads when early, else after; log(...) records a call. Both functions run each list with the same swaps, and
// their answers and logs must match.
const LISTS = [
  ['a/b/c.html', 'a/b'], ['x.html', 'y/z.html'], ['a/b', 'a/c', 'a'], ['Q/r.html', 'q'], ['ok/a', 'ok/b', 'ok2/a'],
  ['p//q', 'p/'], ['d/e/f/g/h.html', 'd/e/f', 'd/e'], ['one.html'], [], ['a/b', 'a/b'], ['bad/../x'], ['m/n.html', 'm/n.html/o'],
];
const child = (setup, early) => `
const log = [], G = globalThis;
G.__log = (...a) => { log.push(a.map((x) => typeof x === 'string' || typeof x === 'number' || typeof x === 'boolean' || x == null ? x : typeof x)); };
const R = Reflect.apply, OWN = Object.getOwnPropertyDescriptor;
const setup = () => { ${setup} };
${early ? 'setup();' : ''}
const { assertExportPaths, isExportPath, exportPathKey } = await import(${JSON.stringify(PATHS)});
${early ? '' : 'setup();'}
${OLD}
const run = (fn) => { G.__reset?.(); log.length = 0; let out; try { fn(); out = { ok: true }; } catch (e) { out = { throws: String(e && e.message) }; } return { out, log: log.slice() }; };
const lists = ${JSON.stringify(LISTS)};
const got = lists.map((l) => [run(() => assertExportPaths(l)), run(() => oldAssert(l, isExportPath, exportPathKey))]);
process.stdout.write(JSON.stringify(got));`;
const CHILD = [
  // String.prototype.indexOf and slice, logged.
  ['indexOf logged', `const f = String.prototype.indexOf; String.prototype.indexOf = function (...a) { __log('indexOf', String(this), ...a); return R(f, this, a); };`],
  ['slice logged', `const f = String.prototype.slice; String.prototype.slice = function (...a) { __log('slice', String(this), ...a); return R(f, this, a); };`],
  // Set.prototype.has, its iterator, its next, logged; a Set whose own has is logged.
  ['Set has logged', `const f = Set.prototype.has; Set.prototype.has = function (k) { __log('has', k); return R(f, this, [k]); };`],
  ['Set iterator logged', `const f = Set.prototype[Symbol.iterator]; Set.prototype[Symbol.iterator] = function () { __log('iter'); return R(f, this, []); };`],
  ['Set values logged', `const f = Set.prototype.values; Set.prototype.values = function () { __log('values'); return R(f, this, []); };`],
  ['Set next logged', `const P = Object.getPrototypeOf(new Set().values()), f = P.next; P.next = function () { const r = R(f, this, []); __log('next', r.done); return r; };`],
  ['global Set subclass', `const S = Set; globalThis.Set = class extends S { has(k) { __log('own has', k); return super.has(k); } };`],
  ['global Set as getter', `const S = Set; Object.defineProperty(globalThis, 'Set', { configurable: true, get() { __log('get Set'); return S; } });`],
  // A has that adds to the set and puts the engine's back, so the folder check meets a set it did not fill (put in again
  // before each run).
  ['has that adds', `const f = Set.prototype.has; const put = () => { Set.prototype.has = function (k) { __log('has', k); if (k === 'a/b') { Set.prototype.has = f; this.add('a'); } return R(f, this, [k]); }; }; put(); globalThis.__reset = put;`],
  // Keys that are not strings, from a swapped toLowerCase.
  ['toLowerCase gives numbers', `String.prototype.toLowerCase = function () { __log('lower'); return this.length; };`],
  // A return on the iterators' chain, read when the loop throws.
  ['iterator return', `Object.defineProperty(Object.prototype, 'return', { configurable: true, get() { __log('return'); return undefined; } });`],
  // Numbered keys on the prototypes, with setters that log.
  ['numbered setters', `for (const P of [Array.prototype, Object.prototype]) for (const k of ['0', '1', '2']) Object.defineProperty(P, k, { configurable: true, get() { __log('get', k); }, set(v) { __log('set', k, v); } });`],
  // slice read through a getter.
  ['slice getter', `const f = String.prototype.slice; Object.defineProperty(String.prototype, 'slice', { configurable: true, get() { __log('get slice'); return f; } });`],
];
const EARLY_ONLY = [
  // Swapped for other engine functions of the same name before load: the probes refuse them; both run with them.
  ['indexOf is Array indexOf', `String.prototype.indexOf = Array.prototype.indexOf;`],
  ['slice is Array slice', `String.prototype.slice = Array.prototype.slice;`],
  ['slice is typed array slice', `String.prototype.slice = Object.getPrototypeOf(Uint8Array.prototype).slice;`],
  ['has is Map has', `Set.prototype.has = Map.prototype.has;`],
  ['values is Array values', `Set.prototype.values = Set.prototype[Symbol.iterator] = Array.prototype.values; Object.defineProperty(Set.prototype, 'length', { configurable: true, get() { __log('length'); return this.size; } }); Object.defineProperty(Set.prototype, '0', { configurable: true, get() { __log('0'); return 'a/b'; } }); Object.defineProperty(Set.prototype, '1', { configurable: true, get() { __log('1'); return 'a'; } });`],
  ['next is Map iterator next', `const P = Object.getPrototypeOf(new Set().values()); P.next = Object.getPrototypeOf(new Map().values()).next;`],
  // globalThis taken away or made to throw before load: the file still loads, as main's did.
  ['globalThis gone', `delete G.globalThis;`],
  ['globalThis getter throws', `Object.defineProperty(G, 'globalThis', { configurable: true, get() { throw new Error('no'); } });`],
  // Stand-in String, Symbol and Array globals before load, holding the engine's functions, while the real ones are
  // logged: the real prototypes are the ones guarded.
  ['stand-in String, real indexOf logged', `const SP = String.prototype, i = SP.indexOf, s = SP.slice; G.String = function String(x) { return '' + x; }; G.String.prototype = { indexOf: i, slice: s }; SP.indexOf = function (...a) { __log('indexOf', String(this), ...a); return R(i, this, a); };`],
  ['stand-in String, real slice logged', `const SP = String.prototype, i = SP.indexOf, s = SP.slice; G.String = function String(x) { return '' + x; }; G.String.prototype = { indexOf: i, slice: s }; SP.slice = function (...a) { __log('slice', ...a); return R(s, this, a); };`],
  ['stand-in Symbol, real iterator logged', `const real = Symbol.iterator, fake = Symbol('iterator'), SP = Set.prototype, f = SP[real]; SP[fake] = SP.values; G.Symbol = { iterator: fake }; SP[real] = function () { __log('iter'); return R(f, this, []); };`],
  ['stand-in Symbol on every prototype', `const real = Symbol.iterator, fake = Symbol('iterator'), SP = Set.prototype, f = SP[real]; SP[fake] = SP.values; Array.prototype[fake] = Array.prototype.values; G.Symbol = { iterator: fake }; SP[real] = function () { __log('iter'); return R(f, this, []); };`],
  ['stand-in Array, values is Array values', `const AV = Array.prototype.values; Set.prototype.values = Set.prototype[Symbol.iterator] = AV; Object.defineProperty(Set.prototype, 'length', { configurable: true, get() { __log('length'); return this.size; } }); Object.defineProperty(Set.prototype, '0', { configurable: true, get() { __log('0'); return 'a/b'; } }); G.Array = {};`],
  // Engine functions from another realm (node:vm) put in before load: another realm's getPrototypeOf, which boxes '' with
  // that realm's String.prototype, while this realm's indexOf is logged; and another realm's Array values as the Set's,
  // with length and numbered getters on Object.prototype that answer for a Set.
  ['other realm getPrototypeOf, indexOf logged', `const vm = process.getBuiltinModule('node:vm'); Object.getPrototypeOf = vm.runInNewContext('Object.getPrototypeOf'); const i = String.prototype.indexOf; String.prototype.indexOf = function (...a) { __log('indexOf', ...a); return R(i, this, a); };`],
  ['other realm getPrototypeOf, slice logged', `const vm = process.getBuiltinModule('node:vm'); Object.getPrototypeOf = vm.runInNewContext('Object.getPrototypeOf'); const s = String.prototype.slice; String.prototype.slice = function (...a) { __log('slice', ...a); return R(s, this, a); };`],
  ['other realm Array values as the Set values', `const vm = process.getBuiltinModule('node:vm'), AV = vm.runInNewContext('Array.prototype.values'), S = Set; Set.prototype.values = Set.prototype[Symbol.iterator] = AV; const at = (o, k) => { let n = 0; for (const v of S.prototype.keys.call(o)) if (n++ === k) return v; }; const put = (o, k, v) => Object.defineProperty(o, k, { value: v, writable: true, enumerable: true, configurable: true }); Object.defineProperty(Object.prototype, 'length', { configurable: true, get() { if (!(this instanceof S)) return undefined; __log('length'); return this.size; }, set(v) { put(this, 'length', v); } }); for (const k of [0, 1, 2]) Object.defineProperty(Object.prototype, String(k), { configurable: true, get() { if (!(this instanceof S)) return undefined; __log(String(k)); return at(this, k); }, set(v) { put(this, String(k), v); } });`],
  // Helpers gone or throwing before load: the file still loads.
  ['hasOwn gone', `delete Object.hasOwn;`],
  ['hasOwn throws', `Object.hasOwn = () => { throw new Error('no'); };`],
  ['Reflect.apply throws', `Reflect.apply = () => { throw new Error('no'); };`],
  ['getOwnPropertyDescriptor getter throws', `Object.defineProperty(Object, 'getOwnPropertyDescriptor', { configurable: true, get() { throw new Error('no'); } });`],
  ['Object getter throws', `Object.defineProperty(globalThis, 'Object', { configurable: true, get() { throw new Error('no'); } });`],
  ['Symbol gone', `delete globalThis.Symbol;`],
  ['toString throws', `Function.prototype.toString = () => { throw new Error('no'); };`],
];

export default async ({ errors }) => {
  const say = (what) => errors.push(`export paths folder linear: ${what}`);
  const { assertExportPaths, isExportPath, exportPathKey } = await import(PATHS);

  // 300 names 4,000 folders deep, each in its own top folder, and one more name that is a folder of the last: the
  // error is main's, and each run takes under 1.5 s (main took about 6.5 s each).
  const deep = [];
  for (let i = 0; i < 300; i++) deep.push(`p${i}/${'a/'.repeat(4000)}x.html`);
  let t = performance.now();
  const got = outcome(() => assertExportPaths(deep));
  const okMs = performance.now() - t;
  if (!got.ok) say(`300 deep names: ${got.throws}`);
  const clash = [...deep, `p299/${'a/'.repeat(2000)}a`];
  t = performance.now();
  const err = outcome(() => assertExportPaths(clash));
  const errMs = performance.now() - t;
  const want = `Error: Export file also used as a folder: p299/${'a/'.repeat(2000)}a`;
  if (err.throws !== want) say(`a folder that is a file: ${String(err.throws ?? 'no error').slice(0, 80)}`);
  if (okMs > 1500 || errMs > 1500) say(`300 names 4,000 folders deep took ${Math.round(okMs)} ms and ${Math.round(errMs)} ms (over 1,500)`);
  // One name 40,000 folders deep, and 20,000 names one folder each under one folder that is also a file.
  const one = [`${'b/'.repeat(40000)}y.html`], wide = ['top'];
  for (let i = 0; i < 20000; i++) wide.push(`top/f${i}.html`);
  if (!isDeepStrictEqual(outcome(() => assertExportPaths(one)), { ok: true })) say('one name 40,000 folders deep is refused');
  if (outcome(() => assertExportPaths(wide)).throws !== 'Error: Export file also used as a folder: top') say('20,000 names under a file: not main\'s error');

  // 3,000 drawn lists of made-up names from a few letters, '/', '.', '%2F', '%41', ' ' and an upper-case letter: every
  // answer or error is main's.
  let seed = 12345;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const PARTS = ['a', 'b', 'A', '/', '/', '/', '.', 'x.html', '%2F', '%41', ' ', 'c', '//', 'é', 'é'];
  let differ = 0;
  for (let k = 0; k < 3000; k++) {
    const names = [];
    for (let n = 1 + rnd(6); n > 0; n--) {
      if (names.length && rnd(3) === 0) { const s = names[rnd(names.length)], cut = s.lastIndexOf('/'); names.push(cut > 0 && rnd(2) ? s.slice(0, cut) : `${s}/${PARTS[rnd(3)]}`); continue; }
      let s = '';
      for (let m = 1 + rnd(7); m > 0; m--) s += PARTS[rnd(PARTS.length)];
      names.push(s);
    }
    const a = outcome(() => assertExportPaths(names)), b = outcome(() => oldAssert(names, isExportPath, exportPathKey));
    if (!isDeepStrictEqual(a, b) && differ++ < 5) say(`${JSON.stringify(names)}: ${JSON.stringify(a)}, main ${JSON.stringify(b)}`);
  }
  // A names list that is not an array: a Set and a one-pass iterator are read once, as main read them.
  const once = function* () { yield 'g/h.html'; yield 'g'; };
  if (!isDeepStrictEqual(outcome(() => assertExportPaths(once())), outcome(() => oldAssert(once(), isExportPath, exportPathKey)))) say('a one-pass iterator: not main\'s answer');
  if (!isDeepStrictEqual(outcome(() => assertExportPaths(new Set(['s/t', 's']))), outcome(() => oldAssert(new Set(['s/t', 's']), isExportPath, exportPathKey)))) say('a Set of names: not main\'s answer');

  // The swaps, in child processes, after load and (all of them, and the early-only ones) before it.
  const cases = [...CHILD.map(([n, s]) => [`${n}, after load`, s, false]), ...CHILD.map(([n, s]) => [`${n}, before load`, s, true]),
    ...EARLY_ONLY.map(([n, s]) => [`${n}, before load`, s, true])];
  for (const [name, setup, early] of cases) {
    let out;
    try { out = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', child(setup, early)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); }
    catch (e) { say(`${name}: the child failed: ${String(e.stderr || e.message).split('\n').find((l) => /Error/.test(l)) ?? e.message}`); continue; }
    out.forEach(([mine, main], i) => { if (!isDeepStrictEqual(mine, main)) say(`${name}, ${JSON.stringify(LISTS[i])}: ${JSON.stringify(mine).slice(0, 200)}; main ${JSON.stringify(main).slice(0, 200)}`); });
  }
};
