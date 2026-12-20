// Group membership for groupZ and groupZSwap (editor.js, ours): each block of the section asked ids.includes(o.id), and
// groupZSwap asked members.includes(L) of each layout it walked, a scan of the whole group per block. groupZ runs on
// every group toolbar placement (placeGroupToolbar), four filters over the section, so a section of n blocks with all of
// them picked took the square of n each time (in Node, 5,000 blocks about 83 ms, 10,000 about 364 ms, 20,000 about
// 1,054 ms). The Layers panel (layerRows, editor.js) asked picked.includes(b.id) for every row, so with all n blocks of
// a section picked each Layers draw took the square of n too (in Node, 20,000 rows about 177 ms and 40,000 about 680 ms; see hasPickedId below). hasId(list) gives
// (o) => list.includes(o.id), and hasItem(list) gives (x) => list.includes(x), each with the same answers and throws,
// from a Set of the list made at its first call; make one per groupZ or groupZSwap call.
//
// Nothing is called at load. Eight values are saved there as plain reads: globalThis, and off it Object's
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf and setPrototypeOf, Function.prototype, its toString and Reflect.apply
// (read off globalThis, so a script's let Object or let Reflect cannot stand in for them). The rest is read at the first
// call. First, before any saved helper meets an object the page can reach, each is tried by what it does on objects and
// functions of ours with no prototype only, in this order: getPrototypeOf, then setPrototypeOf, on null-prototype
// literals; Reflect.apply on functions of ours whose prototype setPrototypeOf has taken away, with null-prototype
// argument lists ({ __proto__: null, length: 0 }), so String, JSON.stringify or Object.defineProperty in its place finds
// no Symbol.toPrimitive, toJSON or value getter of the page's; toString, by Reflect.apply, on a null-prototype arrow of
// ours must give its text and throw on ' a ', then 1, then a null-prototype object, so String.prototype.trim or
// Iterator.prototype.toArray in its place reaches no Symbol.toPrimitive or next getter; then hasOwn and
// getOwnPropertyDescriptor. No array is walked by an iterator there.
// Each global the kit takes (Object, Function, Reflect, Array, Set) must be its own data on globalThis and agree with a
// plain read, made only after the descriptor shows data. Every saved helper must still sit where it was read, as its
// own data, before any is read plainly. Every source is asked of the saved toString by the saved Reflect.apply, never
// by a read of f.toString, and only of a function right on the saved Function.prototype with no toString of its own, so
// no toString on a function or its prototype is read or run: toString and Reflect.apply themselves, then
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf, Array.isArray, Array.prototype.includes, Set and its add and has
// must read as native and sit right on the saved Function.prototype (another realm's do not). includes is then asked
// of null-prototype objects ({ __proto__: null, ... }, a literal, so nothing is called to make them) with primitive
// keys: String.prototype.includes and %TypedArray%.prototype.includes throw there before any lookup, and no user code
// can run. Set is asked of two Sets with different keys, NaN and -0 among them. Anything odd, or a throw, gives no kit:
// every call then asks includes, as before. Every descriptor's value is read only when it is the descriptor's own.
//
// hasId and hasItem use the Set only while, short of the limits below, that cannot differ from includes: Array.prototype's own includes is still the one read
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
// helpers are looked up, before it is refused, and so is a Reflect.apply swapped so (it is tried before its source is
// read); a built-in that works later, such as Array.fromAsync, put in a helper's place before load can leave a promise
// that is rejected after the call, unhandled; a toString swapped before load for a logging wrapper that gives the
// engine's text is called five times at the first call and refused, but one that also answers
// 'function toString() { [native code] }' for itself is asked for every source (fifteen times at the first call), is
// not refused, and every stand-in it says is native is trusted, so the Set can then answer otherwise than includes; a
// let globalThis declared by a script before load is what is saved; a Proxy put in the place of Object, Reflect or
// Function, the holders the helpers are read off: put there before load, its get trap runs at load as the helpers are
// read (Object 4 times, Reflect once, Function once), and its traps run again at the first call; put there after load,
// none runs at load, but the first call still reads all three holders, so at that call Object's
// getOwnPropertyDescriptor trap runs 5 times, Reflect's twice, and Function's once with its get trap once (the same
// counts for one put there before load). A trap that keeps state or changes anything there (Array.prototype.includes,
// say) runs code main never runs and can change what a call gives, and a Proxy that passes every read through to its
// target passes the holder checks; a list or block that is a
// Proxy whose traps log or change their answers (their traps run on other reads than main's, and more of them); and a
// list changed in place, at the same length, between two calls. groupZ's, groupZSwap's and layerRows' lists are made
// fresh by their callers or inside the call ([sel.bid, ...sel.more], members, picked), and nothing changes them while
// the call runs.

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
    // Before any of them meets an object the page can reach, each saved helper is tried on objects and functions of
    // ours with no prototype only, so a stand-in from another prototype (one that reads Symbol.toPrimitive, toJSON,
    // value, next, a toString ...) finds nothing to look up there and fails, running no code of the page's. No array
    // is walked by an iterator here: a page's Array.prototype[Symbol.iterator] never runs.
    // getPrototypeOf first, then setPrototypeOf, on null-prototype literals.
    const p = { __proto__: null, a: 1 }, q = { __proto__: p }, r = { __proto__: null };
    if (protoOf(p) !== null || protoOf(q) !== p) return null;
    if (setProtoOf(r, p) !== r || protoOf(r) !== p || setProtoOf(r, null) !== r || protoOf(r) !== null) return null;
    // Reflect.apply on functions of ours whose prototype is taken away, with null-prototype argument lists: String,
    // JSON.stringify or Object.defineProperty in its place finds nothing of the page's to read and gives no 5;
    // Function.prototype.apply, called so, throws.
    const self = function () { return this; }, sum = (x, y) => x + y, noArgs = { __proto__: null, length: 0 };
    if (setProtoOf(self, null) !== self || protoOf(self) !== null || setProtoOf(sum, null) !== sum || protoOf(sum) !== null) return null;
    if (apply(self, 5, noArgs) !== 5 || apply(sum, undefined, { __proto__: null, length: 2, 0: 2, 1: 3 }) !== 5) return null;
    // toString, by Reflect.apply, on a null-prototype arrow of ours must give its text, and must throw on ' a ', then
    // 1, then a null-prototype object: String.prototype.trim, Iterator.prototype.toArray and the like give no text
    // there (the arrow holds no Symbol.toPrimitive, toString, valueOf or next, and has no prototype).
    const arrow = () => {};
    if (setProtoOf(arrow, null) !== arrow || protoOf(arrow) !== null || apply(source, arrow, noArgs) !== '() => {}') return null;
    const throwsOn = (t) => { try { apply(source, t, noArgs); } catch { return true; } return false; };
    if (!throwsOn(' a ') || !throwsOn(1) || !throwsOn({ __proto__: null })) return null;
    // hasOwn and getOwnPropertyDescriptor on null-prototype literals.
    if (hasOwn(p, 'a') !== true || hasOwn(p, 'b') !== false || hasOwn(q, 'a') !== false) return null;
    const pd = gopd(p, 'a');
    if (gopd(p, 'b') !== undefined || gopd(q, 'a') !== undefined || pd === null || typeof pd !== 'object' || hasOwn(pd, 'value') !== true || pd.value !== 1) return null;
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
      || own(OBJECT, 'getPrototypeOf') !== protoOf || own(OBJECT, 'setPrototypeOf') !== setProtoOf || own(both(G, 'Reflect'), 'apply') !== apply) return null;
    // From here every source is asked of the saved toString by the saved Reflect.apply, never by a read of f.toString,
    // and only of a function right on the saved Function.prototype (this realm's) with no toString of its own.
    const native = (f, name) => typeof f === 'function' && protoOf(f) === FN_PROTO && !hasOwn(f, 'toString')
      && bare(apply(source, f, noArgs)) === `function${name}(){[nativecode]}`;
    if (!native(source, 'toString') || !native(apply, 'apply')) return null;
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

function getKit() {
  if (!READ) { READ = true; KIT = hasKit(); }
  return KIT;
}

// layerRows creates a dense array literal and keeps it private. Until a replacement includes gets to see
// that array, nothing can change it. Check the method before reading o.id, just as picked.includes(o.id)
// does. The id read can run arbitrary code or throw, so do it exactly once, outside the fallback catch.
// This avoids probing each block's id descriptor and revalidating the private list on every row.
export function hasPickedId(picked, ask) {
  let kit = getKit(), set;
  return (o) => {
    if (kit) {
      try {
        const d = kit.gopd(kit.ARRAY_PROTO, 'includes');
        if (!d || !kit.hasOwn(d, 'value') || d.value !== kit.includes) kit = null;
        else if (!set) {
          set = new kit.SET();
          for (let i = 0; i < picked.length; i++) kit.apply(kit.add, set, [picked[i]]);
        }
      } catch { kit = null; }
    }
    return kit ? kit.apply(kit.has, set, [o.id]) : ask(o);
  };
}

// The Set behind one list: ask(x) gives list.includes(x) from it, or NONE when the Set may not stand for includes.
const NONE = {};
function setOf(list) {
  const kit = getKit();
  let set = null, n = -1;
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

// (o) => list.includes(o.id) for one groupZ or groupZSwap call: the same answers, the same throws, the same
// reads, in main's order (list.includes before o.id: an id getter is never run on the Set's way). ask, when given, is the
// caller's own (o) => picked.includes(o.id), asked in place of list.includes(o.id), so a throw from it says what main's
// said ('picked.includes is not a function', not 'list.includes ...').
export function hasId(list, ask) {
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
    return ask ? ask(o) : list.includes(o.id);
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
