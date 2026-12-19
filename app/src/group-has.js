// Group membership for groupZ and groupZSwap (editor.js, ours): each block of the section asked ids.includes(o.id), and
// groupZSwap asked members.includes(L) of each layout it walked, a scan of the whole group per block. groupZ runs on
// every group toolbar placement (placeGroupToolbar), four filters over the section, so a section of n blocks with all of
// them picked took the square of n each time (in Node, 5,000 blocks about 83 ms, 10,000 about 364 ms, 20,000 about
// 1,054 ms). hasId(list) gives (o) => list.includes(o.id), and hasItem(list) gives (x) => list.includes(x), each with
// the same answers and throws, from a Set of the list made at its first call; make one per groupZ or groupZSwap call.
//
// Nothing is called at load. Eight values are saved there as plain reads: globalThis, and off it Object's
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf and setPrototypeOf, Function.prototype, its toString and Reflect.apply
// (read off globalThis, so a script's let Object or let Reflect cannot stand in for them). The rest is read at the first
// call. First, before any saved helper meets an object the page can reach, each is asked of null-prototype literals and
// our own functions only (hasOwn, getPrototypeOf, setPrototypeOf, getOwnPropertyDescriptor), and toString, asked as a
// method of a null-prototype arrow of ours, must give its text and throw on a null-prototype object: a stand-in from
// another prototype (String.prototype.trim, Iterator.prototype.toArray) fails there with no lookup outside those
// literals, so no Symbol.toPrimitive, next or other getter of the page's runs. Once Reflect.apply's source is read, it
// must add on an arrow of ours, and toString through it must throw on ' a ' and 1.
// Each global the kit takes (Object, Function, Reflect, Array, Set) must be its own data on globalThis and agree with a
// plain read, made only after the descriptor shows data. Every saved helper must still sit where it was read, as its
// own data, before any is read plainly or called. toString and Reflect.apply are asked as methods (f.toString()) only
// while each sits right on the saved Function.prototype with no toString of its own; every other source is then asked
// of the saved toString by the saved Reflect.apply, so no toString on a function or its prototype is read or run:
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf, Array.isArray, Array.prototype.includes, Set and its add and has
// must read as native and sit right on the saved Function.prototype (another realm's do not). includes is then asked
// of null-prototype objects ({ __proto__: null, ... }, a literal, so nothing is called to make them) with primitive
// keys: String.prototype.includes and %TypedArray%.prototype.includes throw there before any lookup, and no user code
// can run. Set is asked of two Sets with different keys, NaN and -0 among them. Anything odd, or a throw, gives no kit:
// every call then asks includes, as before. Every descriptor's value is read only when it is the descriptor's own.
//
// A call uses the Set only while, short of the limits below, that cannot differ from includes: Array.prototype's own includes is still the one read
// at the first call (a data property, so no getter runs); the list is an array right on Array.prototype with no
// includes of its own, which gives that includes on a plain read; its length (a whole number) and each place (its own
// data, agreeing with a plain read, no holes) are as when the Set was made; Object.prototype holds no Proxy trap name
// and no descriptor field (get, value ...), which a Proxy's plain handler would take as its own; and for hasId, o is an
// object whose id is its own data and agrees with a plain read (so reading it runs no code, and the order of main's
// reads, list.includes then o.id, cannot be seen). Otherwise, or on any throw, list.includes(o.id) or list.includes(x)
// is asked exactly as main asks it, and throws what it throws, and from then on every call of that one asks includes.
// Symbol.species plays no part: includes never makes an array.
//
// What this cannot see: a getter put on one of the eight values saved at load, before load, runs once then; a
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf or setPrototypeOf swapped before load for a function of the page's
// (a logging wrapper, say) is called at the first call, by the probes on the null-prototype literals and as the saved
// helpers are looked up, before it is refused (a Reflect.apply swapped so is never called); a toString swapped before
// load for a logging wrapper that gives the engine's text is called three times at the first call and refused, but one
// that also answers 'function toString() { [native code] }' for itself is asked for every source (fifteen times at the
// first call), is not refused, and every stand-in it says is native is trusted, so the Set can then answer otherwise
// than includes; a let globalThis declared by a script before load is what is saved; a
// Proxy whose traps log or change their answers (their traps run on other reads than main's, and more of them); and a
// list changed in place, at the same length, between two calls. groupZ's and groupZSwap's lists are made fresh by their
// callers ([sel.bid, ...sel.more]) or inside the call (members), and nothing changes them while the call runs.

let G0 = null, GOPD0 = null, HAS0 = null, SOURCE0 = null, APPLY0 = null, PROTO_OF0 = null, SET_PROTO_OF0 = null, FN_PROTO0 = null;
try {
  G0 = globalThis;
  const O = G0.Object;
  GOPD0 = O.getOwnPropertyDescriptor; HAS0 = O.hasOwn; PROTO_OF0 = O.getPrototypeOf; SET_PROTO_OF0 = O.setPrototypeOf;
  FN_PROTO0 = G0.Function.prototype; SOURCE0 = FN_PROTO0.toString; APPLY0 = G0.Reflect.apply;
} catch {}

let KIT = null, READ = false;
function hasKit() {
  try {
    const G = G0, gopd = GOPD0, hasOwn = HAS0, source = SOURCE0, apply = APPLY0, protoOf = PROTO_OF0, setProtoOf = SET_PROTO_OF0, FN_PROTO = FN_PROTO0;
    if (G === null || (typeof G !== 'object' && typeof G !== 'function') || typeof gopd !== 'function' || typeof hasOwn !== 'function'
      || typeof source !== 'function' || typeof apply !== 'function' || typeof protoOf !== 'function' || typeof setProtoOf !== 'function'
      || typeof FN_PROTO !== 'function') return null;
    // Before any of them meets an object the page can reach, each saved helper is asked of null-prototype literals and
    // our own functions only, so a stand-in from another prototype (one that reads Symbol.toPrimitive, next, a toString
    // ...) finds nothing to look up there and fails, running no code of the page's.
    const p = { __proto__: null, a: 1 }, q = { __proto__: p }, r = { __proto__: null };
    if (hasOwn(p, 'a') !== true || hasOwn(p, 'b') !== false || hasOwn(q, 'a') !== false) return null;
    if (protoOf(p) !== null || protoOf(q) !== p || setProtoOf(r, p) !== r || protoOf(r) !== p || setProtoOf(r, null) !== r || protoOf(r) !== null) return null;
    const pd = gopd(p, 'a');
    if (gopd(p, 'b') !== undefined || gopd(q, 'a') !== undefined || pd === null || typeof pd !== 'object' || hasOwn(pd, 'value') !== true || pd.value !== 1) return null;
    // toString, as a method s of a null-prototype arrow of ours, must give its text, and as s of a null-prototype object
    // must throw: String.prototype.trim, Iterator.prototype.toArray and the like throw on the arrow (it holds no
    // Symbol.toPrimitive, toString, valueOf or next, and has no prototype), with no lookup outside it. Reflect.apply is
    // not called before its own source is read below.
    const arrow = () => {};
    if (setProtoOf(arrow, null) !== arrow || protoOf(arrow) !== null) return null;
    arrow.s = source;
    if (arrow.s() !== '() => {}') return null;
    let threw = false;
    try { ({ __proto__: null, s: source }).s(); } catch { threw = true; }
    if (!threw) return null;
    const bare = (s) => {
      if (typeof s !== 'string') return '';
      let out = '';
      for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
      return out;
    };
    const own = (o, k) => {
      if (o === null || (typeof o !== 'object' && typeof o !== 'function')) return undefined;
      const d = gopd(o, k);
      return d && hasOwn(d, 'value') ? d.value : undefined;
    };
    // A global as its own data and as a plain read, when the two agree; the plain read only after the descriptor shows data.
    const both = (o, k) => { const v = own(o, k); return v !== undefined && o[k] === v ? v : undefined; };
    const OBJECT = both(G, 'Object');
    if (both(both(G, 'Function'), 'prototype') !== FN_PROTO || own(FN_PROTO, 'toString') !== source
      || own(OBJECT, 'getPrototypeOf') !== protoOf) return null;
    // toString and Reflect.apply asked as methods only while each sits right on the saved Function.prototype with no
    // toString of its own, so the read finds the saved toString, checked above.
    const sourceOf = (f) => typeof f === 'function' && protoOf(f) === FN_PROTO && gopd(f, 'toString') === undefined ? f.toString() : '';
    if (bare(sourceOf(source)) !== 'functiontoString(){[nativecode]}' || bare(sourceOf(apply)) !== 'functionapply(){[nativecode]}') return null;
    // Reflect.apply on a null-prototype arrow of ours with null-prototype argument lists, so a String, JSON.stringify or
    // Object.defineProperty in its place finds nothing to look up; toString through it must throw on ' a ' and 1.
    const sum = (x, y) => x + y, noArgs = { __proto__: null, length: 0 };
    if (setProtoOf(sum, null) !== sum || protoOf(sum) !== null || apply(sum, undefined, { __proto__: null, length: 2, 0: 2, 1: 3 }) !== 5) return null;
    for (const t of [' a ', 1]) {
      let threw2 = false;
      try { apply(source, t, noArgs); } catch { threw2 = true; }
      if (!threw2) return null;
    }
    // From here every source is asked of the saved toString by the saved Reflect.apply, and must sit on the saved
    // Function.prototype (this realm's).
    const native = (f, name) => typeof f === 'function' && protoOf(f) === FN_PROTO && bare(apply(source, f, [])) === `function${name}(){[nativecode]}`;
    if (!native(protoOf, 'getPrototypeOf') || !native(setProtoOf, 'setPrototypeOf') || !native(gopd, 'getOwnPropertyDescriptor') || !native(hasOwn, 'hasOwn')) return null;
    const REFLECT = both(G, 'Reflect');
    if (own(OBJECT, 'getOwnPropertyDescriptor') !== gopd || own(OBJECT, 'hasOwn') !== hasOwn || own(OBJECT, 'setPrototypeOf') !== setProtoOf || own(REFLECT, 'apply') !== apply) return null;
    const ARRAY = both(G, 'Array'), SET = both(G, 'Set'), isArray = own(ARRAY, 'isArray');
    if (!native(isArray, 'isArray') || !native(SET, 'Set')) return null;
    const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]);
    if (!OBJECT_PROTO || !ARRAY_PROTO || protoOf(OBJECT_PROTO) !== null || protoOf(ARRAY_PROTO) !== OBJECT_PROTO || OBJECT_PROTO === ARRAY_PROTO
      || own(ARRAY, 'prototype') !== ARRAY_PROTO || protoOf(FN_PROTO) !== OBJECT_PROTO) return null;
    const SET_PROTO = own(SET, 'prototype'), includes = own(ARRAY_PROTO, 'includes');
    const add = own(SET_PROTO, 'add'), has = own(SET_PROTO, 'has');
    if (!native(includes, 'includes') || !native(add, 'add') || !native(has, 'has') || !SET_PROTO || protoOf(SET_PROTO) !== OBJECT_PROTO) return null;
    // includes on null-prototype objects with primitive keys: Array's answers; String's and the typed arrays' throw.
    const t = { __proto__: null, length: 4, 0: 'a', 1: NaN, 2: -0, 3: 1 }, none = { __proto__: null, length: 0 };
    if (apply(includes, t, [NaN]) !== true || apply(includes, t, [0]) !== true || apply(includes, t, ['1']) !== false
      || apply(includes, t, ['a']) !== true || apply(includes, t, [undefined]) !== false || apply(includes, none, [undefined]) !== false) return null;
    if (isArray([]) !== true || isArray(t) !== false) return null;
    // Set on two Sets with different keys.
    const s1 = new SET(), s2 = new SET();
    if (protoOf(s1) !== SET_PROTO || apply(add, s1, ['a']) !== s1 || apply(add, s1, [NaN]) !== s1 || apply(add, s2, [-0]) !== s2) return null;
    if (apply(has, s1, ['a']) !== true || apply(has, s1, [NaN]) !== true || apply(has, s1, [0]) !== false || apply(has, s2, [0]) !== true
      || apply(has, s2, ['a']) !== false || apply(has, s2, [NaN]) !== false) return null;
    return { gopd, hasOwn, protoOf, isArray, apply, includes, SET, add, has, ARRAY_PROTO, OBJECT_PROTO };
  } catch {
    return null;
  }
}

// A Proxy's handler takes any trap it lacks from its prototype, and the engine reads a trap's descriptor answer by these
// fields: one of them on Object.prototype would make a plain handler {} act on main's reads and the Set's differently.
const HANDLER_KEYS = ['get', 'set', 'has', 'getOwnPropertyDescriptor', 'getPrototypeOf', 'setPrototypeOf', 'isExtensible', 'preventExtensions',
  'defineProperty', 'deleteProperty', 'ownKeys', 'apply', 'construct', 'value', 'writable', 'enumerable', 'configurable'];

// SameValueZero, as includes compares: a descriptor's value and a plain read of the same key must agree.
const agree = (a, b) => a === b || (a !== a && b !== b);

// The Set behind one list: ask(x) gives list.includes(x) from it, or NONE when the Set may not stand for includes.
const NONE = {};
function setOf(list) {
  let kit = null, set = null, n = -1;
  try {
    if (!READ) { READ = true; KIT = hasKit(); }
    kit = KIT;
  } catch { kit = null; }
  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };
  const read = (o, k) => { const d = data(o, k); if (!d) return NONE; const v = o[k]; return agree(d.value, v) ? v : NONE; };
  const lengthOf = () => { const len = read(list, 'length'); return typeof len === 'number' && len >>> 0 === len ? len : NONE; };
  const plain = () => {
    const f = data(kit.ARRAY_PROTO, 'includes');
    if (!f || f.value !== kit.includes) return false;
    for (let i = 0; i < HANDLER_KEYS.length; i++) if (kit.hasOwn(kit.OBJECT_PROTO, HANDLER_KEYS[i])) return false;
    return kit.isArray(list) && kit.protoOf(list) === kit.ARRAY_PROTO && !kit.hasOwn(list, 'includes') && list.includes === kit.includes;
  };
  const build = () => {
    const len = lengthOf(), s = new kit.SET();
    if (len === NONE) return null;
    for (let i = 0; i < len; i++) {
      const v = read(list, i);
      if (v === NONE) return null;
      kit.apply(kit.add, s, [v]);
    }
    n = len;
    return s;
  };
  return {
    // Whether a call may use the Set; checked before anything of the caller's is read.
    ready() {
      if (!kit) return false;
      if (!plain()) return false;
      if (!set) { set = build(); if (!set) return false; }
      return lengthOf() === n;
    },
    ask: (x) => kit.apply(kit.has, set, [x]),
    // An own data id that agrees with a plain read, else NONE.
    idOf(o) { return o !== null && typeof o === 'object' ? read(o, 'id') : NONE; },
  };
}

// (o) => list.includes(o.id) for one groupZ or groupZSwap call: the same answers, the same throws, the same reads.
export function hasId(list) {
  let fast = true;
  const s = setOf(list);
  return (o) => {
    if (fast) {
      try {
        if (s.ready()) {
          const k = s.idOf(o);
          if (k !== NONE) return s.ask(k);
        }
      } catch {}
      fast = false;
    }
    return list.includes(o.id);
  };
}

// (x) => list.includes(x) for one groupZSwap call: the same answers, the same throws, the same reads.
export function hasItem(list) {
  let fast = true;
  const s = setOf(list);
  return (x) => {
    if (fast) {
      try {
        if (s.ready()) return s.ask(x);
      } catch {}
      fast = false;
    }
    return list.includes(x);
  };
}
