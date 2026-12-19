// scripts/cases/chrome/phone-rows-was-linear.mjs: after each step, followPhoneRows (editor.js) finds each section's copy
// before the step in linear time. Each section looked with old.sections.find((o) => o.id === s.id), a scan of every
// section before per section now, so a page of n sections took the square of n on every step (in Node, 20,000 sections
// about 3.7 s, 40,000 about 8.8 s, 60,000 about 17 s). wasFinder (phone-rows-was.js) answers from a table of the sections
// by id while that cannot differ from find; otherwise, and from then on, find is asked as before. Every answer, throw and
// logged read comes out as main's (copied in below), and loading the module calls nothing.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';
import { wasFinder } from '../../../app/src/phone-rows-was.js';

const WAS = new URL('../../../app/src/phone-rows-was.js', import.meta.url).href;

// main's lookup, as followPhoneRows had it: one per call, asked once per section now.
const OLD = () => (sections, s) => sections.find((o) => o.id === s.id);

// One run: each section now asked in turn; what came back (its place in tags, the objects the row made, or 'none'), or
// what was thrown, and every logged read. make(log) builds a fresh fixture, so old and new each get their own. SCENARIO
// is source text so the child Nodes below run the very same rows.
const SCENARIO = `(make, lookup) => {
  const log = [], f = make(log), out = [], tags = f.tags || [];
  if (!f.tags) for (let i = 0; i < f.sections.length; i++) tags[tags.length] = f.sections[i];
  const at = (o) => { for (let i = 0; i < tags.length; i++) if (tags[i] === o) return i; return 'other'; };
  const ask = lookup();
  for (const s of f.asks) {
    if (f.before) f.before(s, f.sections);
    try {
      const o = ask(f.list ? f.list() : f.sections, s);
      out[out.length] = o === undefined ? 'none' : at(o);
    } catch (err) { out[out.length] = { e: err?.constructor?.name, m: String(err?.message) }; }
  }
  if (f.done) f.done(); // a row that put a getter on a prototype takes it off
  return { out, log };
}`;
const run = (0, eval)(SCENARIO);

// Fixed rows. log(x) is pushed for every read the page could see.
const sec = (id) => ({ id, blocks: [] });
const getter = (log, name, v) => { const o = {}; Object.defineProperty(o, 'id', { get() { log.push(`id ${name}`); return v; }, enumerable: true }); return o; };
const ROWS = {
  'one each, in another order': () => { const l = [sec('a'), sec('b'), sec('c')]; return { sections: l, asks: [sec('c'), sec('a'), sec('z'), sec('b')] }; },
  'parsed from text, as followPhoneRows has it': () => { const l = JSON.parse('{"sections":[{"id":"a"},{"id":"b"},{"id":"a"},{"id":7},{"id":null},{"id":-0}]}').sections; return { sections: l, asks: [sec('a'), sec('b'), sec(7), sec('7'), sec(null), sec(0), sec(undefined)] }; },
  'an id twice keeps its first section': () => ({ sections: [sec('a'), sec('b'), sec('a')], asks: [sec('a'), sec('a'), sec('b')] }),
  'NaN, 0 and -0': () => ({ sections: [sec(NaN), sec(-0), sec(0), sec(1)], asks: [sec(NaN), sec(0), sec(-0), sec(1), sec('1')] }),
  'undefined, null and missing ids': () => ({ sections: [sec(1), {}, sec(null), sec(undefined)], asks: [sec(undefined), sec(null), {}, sec(2)] }),
  '__proto__, constructor and toString ids': () => ({ sections: ['__proto__', 'constructor', 'toString', 'hasOwnProperty'].map(sec), asks: ['toString', '__proto__', 'constructor', 'valueOf', 'hasOwnProperty'].map(sec) }),
  'objects, symbols, functions and bigints': () => { const o = {}, y = Symbol('s'), fn = () => {}; return { sections: [sec(o), sec(y), sec(fn), sec(1n)], asks: [sec(o), sec({}), sec(y), sec(Symbol('s')), sec(fn), sec(1n), sec(2n)] }; },
  'a null section now throws': () => ({ sections: [sec(1)], asks: [sec(1), null, sec(1)] }),
  'an undefined section now throws': () => ({ sections: [sec(1)], asks: [undefined, sec(1)] }),
  'a primitive section now reads its prototype': () => ({ sections: [sec(undefined), sec(1)], asks: [5, 'x', true, sec(1)] }),
  'a section now with an id getter is read at each section before': (log) => ({ sections: [sec(1), sec(2), sec(3)], asks: [sec(2), getter(log, 's', 3), getter(log, 't', 9), sec(1)] }),
  'a section now with an inherited id': () => ({ sections: [sec(1), sec(2)], asks: [Object.create({ id: 2 }), sec(1)] }),
  'a section now whose id throws': () => { const e = {}; Object.defineProperty(e, 'id', { get() { throw new RangeError('no id'); } }); return { sections: [sec(1)], asks: [sec(1), e, sec(1)] }; },
  'a function section now': () => { const fn = () => {}; fn.id = 2; return { sections: [sec(1), sec(2)], asks: [fn, sec(1)] }; },
  'an id getter before': (log) => { const g = getter(log, 'before', 2); return { sections: [sec(1), g, sec(3)], tags: [null, g, null], asks: [sec(3), sec(2), sec(9)] }; },
  'an inherited id before': () => { const o = Object.create({ id: 2 }); return { sections: [sec(1), o, sec(3)], asks: [sec(2), sec(3)] }; },
  'an id on Object.prototype': (log) => {
    Object.defineProperty(Object.prototype, 'id', { get() { log.push('proto id'); return 'p'; }, configurable: true });
    return { sections: [{ id: 'a' }, {}, { id: 'b' }], asks: [{ id: 'b' }, { id: 'p' }, { id: 'a' }], done: () => delete Object.prototype.id };
  },
  'a hole before throws as find does': () => { const l = [sec(1), , sec(3)]; return { sections: l, asks: [sec(3), sec(1), sec(9)] }; },
  'a hole at the end': () => { const l = [sec(1)]; l.length = 3; return { sections: l, asks: [sec(1), sec(2)] }; },
  'a null section before throws': () => ({ sections: [sec(1), null, sec(3)], asks: [sec(1), sec(3)] }),
  'a primitive section before': () => ({ sections: [sec(1), 7, sec(3)], asks: [sec(3), sec(undefined)] }),
  'a frozen and a null-prototype section before': () => { const n = Object.create(null); n.id = 2; return { sections: [Object.freeze(sec(1)), n], asks: [sec(2), sec(1)] }; },
  'no sections before': (log) => ({ sections: [], asks: [sec(1), getter(log, 'g', 1), null] }),
  'a list with its own find': (log) => { const l = [sec(1), sec(2)]; l.find = function (f) { log.push('own find'); return Array.prototype.find.call(this, f); }; return { sections: l, asks: [sec(2), sec(1)] }; },
  'an Array subclass': (log) => { class A extends Array { find(f) { log.push('sub find'); return super.find(f); } } const l = A.from([sec(1), sec(2)]); return { sections: l, asks: [sec(2), sec(3)] }; },
  'a list that is not an array': (log) => { const l = { 0: sec(1), length: 1, find(f) { log.push('object find'); return f(this[0]) ? this[0] : undefined; } }; return { sections: l, tags: [l[0]], asks: [sec(1), sec(2)] }; },
  'no list throws': () => ({ sections: [], list: () => undefined, asks: [sec(1), sec(1)] }),
  'a section pushed between asks': () => ({ sections: [sec(1)], asks: [sec(1), sec(2), sec(2)], before: (s, l) => { if (s.id === 2 && l.length === 1) l.push(sec(2)); }, tags: null }),
  'the found section swapped in place': () => { const a = sec('a'), b = sec('b'), l = [sec(1), a]; let n = 0; return { sections: l, tags: [l[0], a, b], asks: [sec('a'), sec('a'), sec(1)], before: () => { if (n++ === 1) l[1] = b; } }; },
  'the found section given another id': () => { let n = 0; return { sections: [sec(1), sec(2)], asks: [sec(2), sec(2), sec(1)], before: (s, l) => { if (n++ === 1) l[1].id = 3; } }; },
  'a section cut off the end': () => { let n = 0; const l = [sec(1), sec(2)], tags = [l[0], l[1]]; return { sections: l, tags, asks: [sec(2), sec(2), sec(1)], before: () => { if (n++ === 1) l.length = 1; } }; },
  'another list on a later ask': () => { const a = [sec(1), sec(2)], b = [sec(2), sec(1)]; let n = 0; return { sections: a, tags: [a[0], a[1], b[0], b[1]], list: () => (n++ < 1 ? a : b), asks: [sec(1), sec(1), sec(2)] }; },
  'a find put in between two asks renames a section and puts itself back': (log) => {
    let n = 0;
    const before = () => {
      if (n++ !== 1) return;
      const realFind = Array.prototype.find;
      Array.prototype.find = function (f) { Array.prototype.find = realFind; log.push('rename'); this[0].id = 'late'; return realFind.call(this, f); };
    };
    return { sections: [sec(1), sec(2)], asks: [sec(2), sec(9), sec('late'), sec(1)], before };
  },
  // Stable Proxies: their traps forward and answer the same each time, so find and the table give the same section.
  'a stable Proxy for the list': () => { const t = [sec(1), sec(2), sec(1)]; return { sections: new Proxy(t, {}), tags: t, asks: [sec(1), sec(2), sec(3)] }; },
  'a stable Proxy with has, get and descriptor traps': () => {
    const t = [sec('a'), sec('b')], h = { has: (o, k) => k in o, get: (o, k) => o[k], getOwnPropertyDescriptor: (o, k) => Object.getOwnPropertyDescriptor(o, k) };
    return { sections: new Proxy(t, h), tags: t, asks: [sec('b'), sec('a'), sec('c')] };
  },
  'a stable Proxy for its length and methods': () => {
    const t = [sec(1), sec(2)], h = { get: (o, k) => (k === 'length' ? o.length : k === 'find' ? Array.prototype.find : o[k]) };
    return { sections: new Proxy(t, h), tags: t, asks: [sec(2), sec(1), sec(5)] };
  },
  // Stable Proxies whose get traps answer otherwise than their targets' own data: find reads by get, so the table must
  // not stand for it.
  'a stable Proxy whose id is not its target\'s': () => { const a = new Proxy(sec('a'), { get: (o, k) => (k === 'id' ? 'b' : o[k]) }), c = sec('b'); return { sections: [a, c], asks: [sec('b'), sec('a')] }; },
  'a stable Proxy for a section now whose id is not its target\'s': () => ({ sections: [sec('a'), sec('b')], asks: [new Proxy(sec('a'), { get: (o, k) => (k === 'id' ? 'b' : o[k]) }), sec('a')] }),
  'a stable Proxy whose length is shorter': () => { const t = [sec('a'), sec('b')]; return { sections: new Proxy(t, { get: (o, k) => (k === 'length' ? 1 : o[k]) }), tags: t, asks: [sec('b'), sec('a')] }; },
  'a stable Proxy whose length is not a whole number': () => { const t = [sec('a'), sec('b')]; return { sections: new Proxy(t, { get: (o, k) => (k === 'length' ? '2' : o[k]) }), tags: t, asks: [sec('b'), sec('a')] }; },
  'a stable Proxy whose find is its own': () => { const t = [sec('a'), sec('b')], last = function () { return t[1]; }; return { sections: new Proxy(t, { get: (o, k) => (k === 'find' ? last : o[k]) }), tags: t, asks: [sec('a'), sec('z')] }; },
  'a stable Proxy whose places are not its target\'s': () => { const t = [sec('a'), sec('b')], x = sec('b'); return { sections: new Proxy(t, { get: (o, k) => (k === '0' ? x : o[k]) }), tags: [t[0], t[1], x], asks: [sec('b'), sec('a')] }; },
  'a stable Proxy that says it has no places': () => { const t = [sec('a'), sec('b')]; return { sections: new Proxy(t, { has: () => false }), tags: t, asks: [sec('b'), sec('a')] }; },
  'a stable Proxy whose id trap throws': () => { const bad = new Proxy(sec('a'), { get: (o, k) => { if (k === 'id') throw new TypeError('no id here'); return o[k]; } }); return { sections: [sec('x'), bad, sec('b')], asks: [sec('b'), sec('x'), sec('a')] }; },
  'a stable Proxy for a section now whose id trap throws': () => ({ sections: [sec('a')], asks: [sec('a'), new Proxy(sec('a'), { get: (o, k) => { if (k === 'id') throw new TypeError('no id now'); return o[k]; } }), sec('a')] }),
  'stable Proxies for sections before and now': () => { const a = new Proxy(sec('a'), {}), b = new Proxy(sec('b'), {}); return { sections: [a, b], asks: [new Proxy(sec('b'), {}), new Proxy(sec('a'), {}), new Proxy(sec('c'), {})] }; },
};

// Drawn rows: lists and sections now from a small pool, with getters, holes and odd sections now and then.
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const drawn = (seed) => (log) => {
  const r = mulberry32(seed), pick = (a) => a[Math.floor(r() * a.length)];
  const pool = [{}, {}, 0, -0, NaN, 1, '1', '', '__proto__', undefined, null, 'x', 'y', 'z'];
  const n = Math.floor(r() * 9), sections = [];
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.03) sections.length++; // a hole
    else if (k < 0.05) sections.push(null);
    else if (k < 0.07) sections.push(Object.create({ id: pick(pool) }));
    else if (k < 0.1) { const v = pick(pool), o = {}; Object.defineProperty(o, 'id', { get() { log.push(`id ${i}`); return v; } }); sections.push(o); }
    else sections.push({ id: pick(pool) });
  }
  const asks = [];
  for (let i = 0, m = 1 + Math.floor(r() * 8); i < m; i++) {
    const k = r(), v = pick(pool);
    if (k < 0.03) asks.push(null);
    else if (k < 0.05) asks.push(pick([5, 'x', undefined]));
    else if (k < 0.1) { const o = {}; Object.defineProperty(o, 'id', { get() { log.push(`now ${i}`); return v; } }); asks.push(o); }
    else if (k < 0.12) asks.push(Object.create({ id: v }));
    else asks.push({ id: v, blocks: [] });
  }
  const tags = [];
  for (let i = 0; i < sections.length; i++) tags.push(sections[i]);
  return { sections, tags, asks };
};

// The child Nodes: each sets up its built-ins (before: ahead of the module's load, after: once it loaded), then runs the
// fixed rows above with one lookup, main's or wasFinder, and prints what came back. Each lookup gets a child of its own,
// so a built-in that changes itself acts on both alike. main's side loads nothing; this side loads phone-rows-was.js,
// which reads no built-in until its first call. What the built-ins logged while loading is kept ('(load)') and must match.
const child = (before, after, side, cleanup = '') => {
  const src = `
const log0 = [];
${before}
${side === 'old' ? '' : `const { wasFinder } = await import(${JSON.stringify(WAS)});`}
const load = [...log0];
${after}
const sec = ${sec}, getter = ${getter};
const ROWS = {${Object.entries(ROWS).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(',\n')}};
const run = ${SCENARIO};
const lookup = ${side === 'old' ? OLD : 'wasFinder'};
const out = { '(load)': load };
for (const [k, make] of Object.entries(ROWS)) {
  log0.length = 0;
  let r;
  try { r = run(make, lookup); } catch (e) { r = { threw: String(e?.message) }; }
  out[k] = { ...r, log0: [...log0] };
}
${cleanup}
process.stdout.write(JSON.stringify(out, (k, v) => (typeof v === 'bigint' ? 'big ' + v : typeof v === 'symbol' ? String(v) : Object.is(v, -0) ? '-0' : v)));
`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }));
};

export default ({ errors }) => {
  const say = (what) => errors.push(`phone rows was linear: ${what}`);
  const same = (name, make) => {
    const a = run(make, OLD), b = run(make, wasFinder);
    if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b.out)} ${JSON.stringify(b.log)}, main gave ${JSON.stringify(a.out)} ${JSON.stringify(a.log)}`);
  };
  for (const [name, make] of Object.entries(ROWS)) same(name, make);
  for (let seed = 1; seed <= 3000; seed++) same(`drawn ${seed}`, drawn(seed));

  // 60,000 sections parsed from text, as followPhoneRows parses the step's model before: every section now finds its
  // copy, under 1.5 s.
  {
    const N = 60000, now = [];
    for (let k = 0; k < N; k++) now.push({ id: `section-${k}`, blocks: [] });
    const old = JSON.parse(JSON.stringify({ sections: now })), was = wasFinder();
    const t = performance.now();
    let bad = 0;
    for (let k = 0; k < N; k++) if (was(old.sections, now[k]) !== old.sections[k]) bad++;
    const ms = performance.now() - t;
    if (ms > 1500) say(`${N} sections took ${Math.round(ms)} ms (budget 1500)`);
    if (bad) say(`${bad} of ${N} sections did not find their copy before`);
  }

  // followPhoneRows asks wasFinder, once per call, and main's scan is gone from it.
  {
    const text = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
    const body = /function followPhoneRows\([^)]*\) \{\n([\s\S]*?)\n\}\n/.exec(text)?.[1] ?? '';
    if (!text.includes("import { wasFinder } from './phone-rows-was.js';")) say('editor.js does not import wasFinder');
    if (!/const wasOf = wasFinder\(\), old = JSON\.parse\(before\);/.test(body) || !body.includes('const was = wasOf(old.sections, s);')) say('followPhoneRows does not find each section\'s copy with wasFinder');
    if (body.includes('old.sections.find(')) say('followPhoneRows still scans old.sections for each section');
  }

  // Child Nodes: built-ins swapped, wrapped, made to throw or taken off, before and after load.
  const LOGGING_FIND = `const realFind = Array.prototype.find; Object.defineProperty(Array.prototype, 'find', { value: function find(f) { log0.push('find ' + this.length); return realFind.call(this, f); }, writable: true, configurable: true });`;
  const LOGGING_SOURCE = `const realSource = Function.prototype.toString; Function.prototype.toString = function toString() { log0.push('toString'); return realSource.call(this); };`;
  // A prototype for a stand-in: Function.prototype's, with a toString that logs and says the function is the engine's.
  const LIE = "const lie = (name) => Object.create(Function.prototype, { toString: { value: function toString() { log0.push('lie ' + name); return 'function ' + name + '() { [native code] }'; } } }); ";
  const NO_GET_VALUE = 'delete Object.prototype.get; delete Object.prototype.value;';
  const CHILDREN = [
    ['nothing changed', '', ''],
    ['find logged after load', '', LOGGING_FIND],
    ['find logged before load', LOGGING_FIND, ''],
    ['find that adds a section and puts itself back', '', `const realFind = Array.prototype.find; Array.prototype.find = function (f) { Array.prototype.find = realFind; log0.push('sneaky'); if (this.length) this.push({ id: 'late' }); return realFind.call(this, f); };`],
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
    ['Map, Map.prototype.get, set and has logged before load', `const M = Map; globalThis.Map = function Map() { log0.push('Map'); return new M(); }; for (const k of ['get', 'set', 'has']) { const f = M.prototype[k]; M.prototype[k] = function (...a) { log0.push('Map ' + k); return f.apply(this, a); }; }`, ''],
    ['Map.prototype.get, set and has logged after load', '', `for (const k of ['get', 'set', 'has']) { const f = Map.prototype[k]; Map.prototype[k] = function (...a) { log0.push('Map ' + k); return f.apply(this, a); }; }`],
    ['Map.prototype.get throws before load', `Map.prototype.get = () => { throw new Error('no get'); };`, ''],
    ['Map taken off before load', `delete globalThis.Map;`, ''],
    ['Reflect.apply throws before load', `Reflect.apply = () => { throw new Error('no apply'); };`, ''],
    ['Reflect.apply logged after load', '', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`],
    ['Reflect.apply logged before load', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`, ''],
    // A stand-in whose prototype gives a toString that says it is the engine's (and logs when asked): never asked, never
    // run, and refused; and a saved helper's prototype swapped after load for one like it.
    ['find from a function whose prototype lies about its source, before load', `${LIE}{ const f = Array.prototype.find, fake = function (g) { log0.push('fake find'); return f.call(this, g); }; Object.setPrototypeOf(fake, lie('find')); Array.prototype.find = fake; }`, ''],
    ['find from a function whose prototype lies about its source, after load', '', `${LIE}{ const f = Array.prototype.find, fake = function (g) { log0.push('fake find'); return f.call(this, g); }; Object.setPrototypeOf(fake, lie('find')); Array.prototype.find = fake; }`],
    ['Reflect.apply from a function whose prototype lies about its source, before load', `${LIE}{ const ra = Reflect.apply, fake = function (...a) { log0.push('fake apply'); return ra(...a); }; Object.setPrototypeOf(fake, lie('apply')); Reflect.apply = fake; }`, ''],
    ['Reflect.apply\'s prototype swapped after load', '', `${LIE}Object.setPrototypeOf(Reflect.apply, lie('apply'));`],
    ['toString\'s prototype swapped after load', '', `${LIE}Object.setPrototypeOf(Function.prototype.toString, lie('toString'));`],
    ['getOwnPropertyDescriptor\'s prototype swapped after load', '', `${LIE}Object.setPrototypeOf(Object.getOwnPropertyDescriptor, lie('getOwnPropertyDescriptor'));`],
    ['JSON.parse from a function whose prototype lies about its source, after load', '', `${LIE}{ const P = JSON.parse, fake = function (t) { log0.push('fake parse'); return P(t); }; Object.setPrototypeOf(fake, lie('parse')); JSON.parse = fake; }`],
    ['Object.getOwnPropertyDescriptor throws after load', '', `Object.getOwnPropertyDescriptor = () => { throw new Error('no gopd'); };`],
    ['Object.hasOwn taken off before load', `delete Object.hasOwn;`, ''],
    ['Array.isArray throws before load', `Array.isArray = () => { throw new Error('no isArray'); };`, ''],
    ['Array.isArray logged after load', '', `const ia = Array.isArray; Array.isArray = (a) => { log0.push('isArray'); return ia(a); };`],
    ['Function.prototype.toString throws before load', `Function.prototype.toString = () => { throw new Error('no source'); };`, ''],
    ['numbered keys on Array.prototype and Object.prototype before load', `Array.prototype[1] = { id: 'proto' }; Object.defineProperty(Object.prototype, '2', { get() { log0.push('proto 2'); return { id: 3 }; }, configurable: true });`, ''],
    ['numbered keys on Array.prototype and Object.prototype after load', '', `Array.prototype[1] = { id: 'proto' }; Object.defineProperty(Object.prototype, '2', { get() { log0.push('proto 2'); return { id: 3 }; }, configurable: true });`],
    // Node's own stdout breaks with these on Object.prototype, so the child takes them off before it prints.
    ['get and value on Object.prototype before load', `Object.defineProperty(Object.prototype, 'get', { get() { log0.push('proto get'); return undefined; }, configurable: true }); Object.defineProperty(Object.prototype, 'value', { get() { log0.push('proto value'); return undefined; }, configurable: true });`, '', NO_GET_VALUE],
    ['get and value on Object.prototype after load', '', `Object.prototype.get = function () { return 1; }; Object.prototype.value = 2;`, NO_GET_VALUE],
    ['Array[Symbol.species] logged before load', `const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true });`, ''],
    // Getters and stand-ins put on the helpers the module saved at load: never read nor run, and main's answers.
    ['getOwnPropertyDescriptor behind a getter after load', '', `const g = Object.getOwnPropertyDescriptor; Object.defineProperty(Object, 'getOwnPropertyDescriptor', { get() { log0.push('get gopd'); return g; }, configurable: true });`],
    ['hasOwn behind a getter after load', '', `const h = Object.hasOwn; Object.defineProperty(Object, 'hasOwn', { get() { log0.push('get hasOwn'); return h; }, configurable: true });`],
    ['toString behind a getter after load', '', `const t = Function.prototype.toString; Object.defineProperty(Function.prototype, 'toString', { get() { log0.push('get toString'); return t; }, configurable: true });`],
    ['Reflect.apply behind a getter after load', '', `const ra = Reflect.apply; Object.defineProperty(Reflect, 'apply', { get() { log0.push('get apply'); return ra; }, configurable: true });`],
    ['toString logged after load', '', LOGGING_SOURCE],
    ['JSON.parse logged after load', '', `const P = JSON.parse; JSON.parse = function parse(t) { log0.push('parse'); return P(t); };`],
    ['Array.prototype on another prototype after load', '', `Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { find: { value() { log0.push('deep find'); } } }));`],
  ];
  for (const [name, before, after, cleanup] of CHILDREN) {
    let a, b;
    try { a = child(before, after, 'old', cleanup); b = child(before, after, 'new', cleanup); } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    for (const row of Object.keys(a)) if (!isDeepStrictEqual(a[row], b[row])) say(`${name}, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    if (!isDeepStrictEqual(Object.keys(a), Object.keys(b))) say(`${name}: the two children ran different rows`);
  }
  // A logged Function.prototype.toString, before load: loading the module asks it nothing; the first call asks it, finds
  // it is not the engine's, and from then on every call is main's find. Answers and every other read are main's.
  {
    let a, b;
    try { a = child(LOGGING_SOURCE, '', 'old'); b = child(LOGGING_SOURCE, '', 'new'); } catch (e) { say(`a logged toString: the child failed: ${String(e.message).slice(0, 400)}`); a = b = null; }
    if (a && b) {
      if (b['(load)'].length || a['(load)'].length) say(`a logged toString was asked at load: ${JSON.stringify(b['(load)'])}`);
      const drop = (r) => ({ ...r, log0: r.log0 ? r.log0.filter((x) => x !== 'toString') : r.log0 });
      for (const row of Object.keys(a)) if (!isDeepStrictEqual(drop(a[row]), drop(b[row]))) say(`a logged toString, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
      const asked = Object.values(b).reduce((n, r) => n + (r.log0 ? r.log0.filter((x) => x === 'toString').length : 0), 0);
      if (asked > 1) say(`a logged toString was asked ${asked} times, not once at the first call`);
    }
  }
  // getOwnPropertyDescriptor, hasOwn or getPrototypeOf swapped for a logged stand-in before load: the first call asks it a few times as
  // it looks the saved helpers up, then finds its source is not the engine's, and from then on every call is main's
  // find. Nothing is asked at load; answers and every other read are main's.
  for (const [name, tag, before] of [
    ['getOwnPropertyDescriptor', 'gopd', `const g = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function getOwnPropertyDescriptor(o, k) { log0.push('gopd'); return g(o, k); };`],
    ['hasOwn', 'hasOwn', `const h = Object.hasOwn; Object.hasOwn = function hasOwn(o, k) { log0.push('hasOwn'); return h(o, k); };`],
    ['getPrototypeOf', 'getPrototypeOf', `const gp = Object.getPrototypeOf, ra = Reflect.apply; Object.getPrototypeOf = function getPrototypeOf(o) { log0.push('getPrototypeOf'); return gp(o); }; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`],
  ]) {
    let a, b;
    try { a = child(before, '', 'old'); b = child(before, '', 'new'); } catch (e) { say(`${name} logged before load: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    if (a['(load)'].length || b['(load)'].length) say(`${name} logged before load was asked at load: ${JSON.stringify(b['(load)'])}`);
    const drop = (r) => ({ ...r, log0: r.log0 ? r.log0.filter((x) => x !== tag) : r.log0 });
    const rows = Object.keys(a).filter((k) => k !== '(load)');
    for (const row of rows) if (!isDeepStrictEqual(drop(a[row]), drop(b[row]))) say(`${name} logged before load, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    const asked = rows.map((k) => (b[k].log0 || []).filter((x) => x === tag).length - (a[k].log0 || []).filter((x) => x === tag).length);
    if (asked.slice(1).some((n) => n !== 0) || asked[0] > 10) say(`${name} logged before load was asked ${JSON.stringify(asked)} times by row, want a few at the first call only`);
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
  // A JSON.parse that hands out the list it parsed, so a section before the one found takes the id between two asks, as
  // followPhoneRows' loop would see it: main finds that earlier section, and so must this.
  // Each also with the stand-in on a prototype whose toString says it is the engine's.
  const lying = "Object.setPrototypeOf(JSON.parse, Object.create(Function.prototype, { toString: { value: () => 'function parse() { [native code] }' } }));";
  // And one that puts the engine's own back before it returns: the finder, made before the parse as followPhoneRows makes
  // it, sees the stand-in. Each side gets the stand-in put in afresh, the finder made, then the list parsed.
  // And a stable Proxy put for globalThis.JSON whose get trap gives the stand-in for parse, while its descriptor still
  // gives the engine's own: main's plain JSON.parse(before) asks the trap.
  for (const [name, when, lie, back, proxy] of [['before load', 'before'], ['after load', 'after'], ['after the first call', 'late'], ['before load, its prototype lying', 'before', lying], ['after load, its prototype lying', 'after', lying],
    ['before load, putting the engine\'s own back', 'before', '', true], ['after load, putting the engine\'s own back', 'after', '', true], ['after the first call, putting the engine\'s own back', 'late', '', true],
    ['from a Proxy for globalThis.JSON put in before load', 'before', '', false, true], ['from a Proxy for globalThis.JSON put in after load, before the first finder', 'after', '', false, true]]) {
    const swap = proxy
      ? 'install = () => { const fake = function parse(t) { exposed = REAL(t); return exposed; }; globalThis.JSON = new Proxy(REAL_JSON, { get: (t, k) => (k === \'parse\' ? fake : t[k]) }); }; install();'
      : `install = () => { const P = REAL; JSON.parse = function parse(t) { ${back ? 'JSON.parse = REAL; ' : ''}exposed = P(t); return exposed; }; ${lie || ''} }; install();`;
    const src = `
const REAL_JSON = JSON, REAL = JSON.parse, STRINGIFY = JSON.stringify;
let exposed = null, install = () => {};
${when === 'before' ? swap : ''}
const { wasFinder } = await import(${JSON.stringify(WAS)});
${when === 'after' ? swap : ''}
${when === 'late' ? `wasFinder()([{ id: 1 }], { id: 1 });
${swap}` : ''}
const OLD = ${OLD};
const side = (lookup) => {
  install();
  const now = [{ id: 'a' }, { id: 'b' }, { id: 'c' }], ask = lookup(), old = JSON.parse(STRINGIFY({ sections: now })), out = [];
  for (const s of now) {
    const o = ask(old.sections, s);
    out.push(o === undefined ? 'none' : old.sections.indexOf(o));
    if (s.id === 'a') exposed.sections[0].id = 'c';
  }
  return out;
};
const both = [side(OLD), side(wasFinder)];
globalThis.JSON = REAL_JSON;
JSON.parse = REAL;
process.stdout.write(STRINGIFY(both));`;
    try {
      const [a, b] = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }));
      if (!isDeepStrictEqual(a, b)) say(`a JSON.parse that hands out its list, ${name}: ${JSON.stringify(b)}, main gave ${JSON.stringify(a)}`);
      if (!isDeepStrictEqual(a, [0, 1, 0])) say(`a JSON.parse that hands out its list, ${name}: main's side gave ${JSON.stringify(a)}, not [0,1,0]`);
    } catch (e) { say(`a JSON.parse that hands out its list, ${name}: the child failed: ${String(e.message).slice(0, 400)}`); }
  }
  // The module loads, and answers as find does, with globalThis gone or throwing before load.
  for (const [name, before] of [['globalThis taken off', 'delete globalThis.globalThis;'], ['globalThis throws', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('x'); }, configurable: true });`]]) {
    try {
      const out = execFileSync(process.execPath, ['--input-type=module', '-e', `${before}\nconst m = await import(${JSON.stringify(WAS)}); const l = [{ id: 1 }, { id: 2 }]; process.stdout.write(String(m.wasFinder()(l, { id: 2 }) === l[1]));`], { encoding: 'utf8', timeout: 60000 });
      if (out !== 'true') say(`${name} before load: ${out}`);
    } catch (e) { say(`${name} before load: the module did not load: ${String(e.message).slice(0, 300)}`); }
  }
};
