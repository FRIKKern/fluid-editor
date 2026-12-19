// Each section's copy before a step, for followPhoneRows (editor.js, ours): the step's model before it is parsed once, and
// each section now looked for its copy with old.sections.find((o) => o.id === s.id), a scan of every section before per
// section now. followPhoneRows runs after each step (commit, a Scrolling step, an item closed, a text step), so a page of
// n sections took the square of n on every step (in Node, 20,000 sections about 3.7 s, 40,000 about 8.8 s, 60,000 about
// 17 s). wasFinder() gives was(sections, s), which answers as that find does, from a table of the sections by id made at
// its first call; make one per followPhoneRows call, before it parses the step's model before.
//
// Nothing is called at load. Seven values are saved there as plain reads: globalThis, Object.getOwnPropertyDescriptor,
// Object.hasOwn, Object.getPrototypeOf, Function.prototype, its toString and Reflect.apply. The rest is read at the first call, each built-in the
// table leans on as its own data property with the saved getOwnPropertyDescriptor and hasOwn, so a getter put on one
// after load is never run, and a stand-in put in after load is told by its value and never called: first the saved
// ones (with getPrototypeOf and Function.prototype) must still sit where they were read; then the saved toString and
// Reflect.apply, asked as methods (f.toString()) only while each sits right on the saved Function.prototype, must read
// as native; then every other source is asked of the saved toString by the saved Reflect.apply (so no toString on a
// function or its prototype is read): getOwnPropertyDescriptor, hasOwn, getPrototypeOf, Array.isArray, Array's find,
// Map with its get, set and has, and JSON.parse must read as native too. Object.prototype and
// Array.prototype are read off {} and [] and must sit as the engine has them (Array's right on Object's, Object's
// last); find must answer on two plain arrays (the typed arrays' find of any realm throws there) and Map on two Maps
// with different keys. Anything odd, or a throw, gives no kit: every call then asks find, as before. Every
// descriptor's value or get is read only when it is the descriptor's own.
//
// was(sections, s) uses the table only while that cannot differ from find: Array.prototype's own find is still the one
// read at the first call, and sections has none of its own and gives that find on a plain read; the global JSON.parse is
// the one read then, both when the finder was made (just before followPhoneRows parses its list) and at the call (so
// that list is held by followPhoneRows alone); sections is an array
// right on Array.prototype whose length, each place (i in sections, its own data, a plain read) and each section's id
// (its own data and a plain read) agree, with no holes, as long as when the table was made; s is an object whose id is
// its own data and agrees with a plain read; and Object.prototype holds no Proxy trap name and no descriptor field
// (get, value ...), which a Proxy's plain handler would take as its own. A stable Proxy's get and has traps are so
// asked as well as its descriptor, and must agree. The table keeps each id's first section (NaN left out, as === never
// matched it); the section found must still be at its place with that id. Otherwise, or on any throw (a trap's among
// them), find is asked exactly as before, and throws what it throws, and from then on every call asks find.
//
// What this cannot see: a getter put on one of the seven values saved at load, before load, runs once then; a
// getOwnPropertyDescriptor, hasOwn or getPrototypeOf swapped before load is called at the first call, as the saved
// helpers are looked up, before it is refused, and one that lies, or whose source is made to read as native, is used (a toString or
// Reflect.apply swapped before load is never called: the first is asked once, of itself, and refused); a Proxy whose traps log or change their answers
// (their traps run on other reads than main's, and more of them); and sections changed in place, at the same length, by
// code holding the list, so a section before the found one, or one where none was found, now has the id.
// followPhoneRows' list is parsed from text just before, by the engine's own JSON.parse, and nothing changes its ids.

// The five helpers the first call starts from, Function.prototype and the global object, saved at load as plain reads
// (nothing is called here, and nothing that fails stops the module loading). At the first call each must still be its
// own data property with that same value, read with the saved getOwnPropertyDescriptor and hasOwn, so a getter or a
// stand-in put in after load is never read or run; and each must have a native source, asked of the saved toString.
let G0 = null, GOPD0 = null, HAS0 = null, SOURCE0 = null, APPLY0 = null, PROTO_OF0 = null, FN_PROTO0 = null;
try {
  G0 = globalThis; GOPD0 = Object.getOwnPropertyDescriptor; HAS0 = Object.hasOwn; PROTO_OF0 = Object.getPrototypeOf;
  FN_PROTO0 = Function.prototype; SOURCE0 = FN_PROTO0.toString; APPLY0 = Reflect.apply;
} catch {}

let KIT, READ = false;
function wasKit() {
  try {
    const G = G0, gopd = GOPD0, hasOwn = HAS0, source = SOURCE0, apply = APPLY0, protoOf = PROTO_OF0, FN_PROTO = FN_PROTO0;
    if (G === null || typeof gopd !== 'function' || typeof hasOwn !== 'function' || typeof source !== 'function' || typeof apply !== 'function'
      || typeof protoOf !== 'function' || FN_PROTO === null || typeof FN_PROTO !== 'function') return null;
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
    // A global, or JSON.parse, as its own data and as a plain read (a Proxy's get trap, where main's code reads it so),
    // when the two agree; else undefined. The plain read comes only after the descriptor shows data.
    const both = (o, k) => { const v = own(o, k); return v !== undefined && o[k] === v ? v : undefined; };
    // Function.prototype and its toString, and getPrototypeOf, still the saved ones, as their own data, before any is
    // read plainly or called.
    const OBJECT = both(G, 'Object');
    if (both(both(G, 'Function'), 'prototype') !== FN_PROTO || own(FN_PROTO, 'toString') !== source
      || own(OBJECT, 'getPrototypeOf') !== protoOf) return null;
    // toString and Reflect.apply asked as methods (f.toString()), only while each sits right on the saved
    // Function.prototype with no toString of its own, so the read finds the saved toString, checked above; no prototype
    // put under either can answer for it.
    const sourceOf = (f) => typeof f === 'function' && protoOf(f) === FN_PROTO && gopd(f, 'toString') === undefined ? f.toString() : '';
    if (bare(sourceOf(source)) !== 'functiontoString(){[nativecode]}' || bare(sourceOf(apply)) !== 'functionapply(){[nativecode]}') return null;
    // From here on every source is asked of the saved toString by the saved Reflect.apply: no toString of the function's
    // own or on its prototype is read or run.
    const native = (f, name) => typeof f === 'function' && bare(apply(source, f, [])) === `function${name}(){[nativecode]}`;
    if (!native(protoOf, 'getPrototypeOf') || !native(gopd, 'getOwnPropertyDescriptor') || !native(hasOwn, 'hasOwn')) return null;
    // The other saved ones still where they were read at load.
    const REFLECT = both(G, 'Reflect'), MAP = both(G, 'Map'), JSON_ = both(G, 'JSON');
    if (own(OBJECT, 'getOwnPropertyDescriptor') !== gopd || own(OBJECT, 'hasOwn') !== hasOwn || own(REFLECT, 'apply') !== apply) return null;
    const isArray = own(both(G, 'Array'), 'isArray'), parse = both(JSON_, 'parse');
    if (!native(isArray, 'isArray') || !native(MAP, 'Map') || !native(parse, 'parse')) return null;
    const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]);
    if (!OBJECT_PROTO || !ARRAY_PROTO || protoOf(OBJECT_PROTO) !== null || protoOf(ARRAY_PROTO) !== OBJECT_PROTO || OBJECT_PROTO === ARRAY_PROTO) return null;
    if (protoOf(FN_PROTO) !== OBJECT_PROTO || protoOf(protoOf) !== FN_PROTO || protoOf(source) !== FN_PROTO || protoOf(apply) !== FN_PROTO) return null;
    const MAP_PROTO = own(MAP, 'prototype'), find = own(ARRAY_PROTO, 'find');
    const get = own(MAP_PROTO, 'get'), set = own(MAP_PROTO, 'set'), has = own(MAP_PROTO, 'has');
    if (!native(find, 'find') || !native(get, 'get') || !native(set, 'set') || !native(has, 'has') || !MAP_PROTO || protoOf(MAP_PROTO) !== OBJECT_PROTO) return null;
    // find on two plain arrays; Map on two Maps with different keys.
    if (isArray([]) !== true || isArray({}) !== false || apply(find, [5, 6], [(x) => x > 5]) !== 6 || apply(find, [7, 8, 9], [(x) => x === 7]) !== 7 || apply(find, [1], [(x) => x > 1]) !== undefined) return null;
    const a = {}, b = {}, m1 = new MAP(), m2 = new MAP();
    if (protoOf(m1) !== MAP_PROTO || apply(set, m1, [a, 1]) !== m1 || apply(set, m2, [b, 2]) !== m2) return null;
    if (apply(get, m1, [a]) !== 1 || apply(get, m1, [b]) !== undefined || apply(get, m2, [b]) !== 2 || apply(get, m2, [a]) !== undefined
      || apply(has, m1, [a]) !== true || apply(has, m1, [b]) !== false || apply(has, m2, [b]) !== true || apply(has, m2, [a]) !== false) return null;
    return { G, gopd, hasOwn, protoOf, isArray, apply, find, MAP, get, set, has, JSON: JSON_, parse, ARRAY_PROTO, OBJECT_PROTO };
  } catch {
    return null;
  }
}

// A Proxy's handler takes any trap it lacks from its prototype, and the engine reads a trap's descriptor answer by these
// fields: one of them on Object.prototype would make a plain handler {} act on main's reads and the table's differently.
const HANDLER_KEYS = ['get', 'set', 'has', 'getOwnPropertyDescriptor', 'getPrototypeOf', 'setPrototypeOf', 'isExtensible', 'preventExtensions',
  'defineProperty', 'deleteProperty', 'ownKeys', 'apply', 'construct', 'value', 'writable', 'enumerable', 'configurable'];

// === as find has it, with NaN equal to NaN: a descriptor's value and a plain read of the same key must agree.
const agree = (a, b) => a === b || (a !== a && b !== b);

// was(sections, s) for one followPhoneRows call: sections.find((o) => o.id === s.id), the same answer, the same throws.
export function wasFinder() {
  let fast = true, kit = null, list = null, table = null, n = 0;
  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };
  // o[k] as its own data and as a plain read (a Proxy's get trap), when the two agree; else NONE.
  const NONE = {};
  const read = (o, k) => { const d = data(o, k); if (!d) return NONE; const v = o[k]; return agree(d.value, v) ? v : NONE; };
  const lengthOf = (sections) => { const len = read(sections, 'length'); return typeof len === 'number' && len >>> 0 === len ? len : NONE; };
  // The global JSON.parse is the engine's own one read at the first call. Asked when the finder is made, before the caller
  // parses its list (a stand-in there could keep the list and put the engine's own back before it returns), and again at
  // each call, so the list parsed is held by the caller alone and nothing else can change its sections between two calls.
  // Its own data and plain reads must agree: a stable Proxy put for globalThis.JSON answers main's plain JSON.parse by its
  // get trap, not its descriptor.
  const parseOwn = () => {
    const j = data(kit.G, 'JSON'), p = j && j.value === kit.JSON ? data(kit.JSON, 'parse') : null;
    return !!p && p.value === kit.parse && kit.G.JSON === kit.JSON && kit.JSON.parse === kit.parse;
  };
  try {
    if (!READ) { READ = true; KIT = wasKit(); }
    kit = KIT;
    fast = !!kit && parseOwn();
  } catch { fast = false; }
  const plain = (sections) => {
    const f = data(kit.ARRAY_PROTO, 'find');
    if (!f || f.value !== kit.find) return false;
    for (let i = 0; i < HANDLER_KEYS.length; i++) if (kit.hasOwn(kit.OBJECT_PROTO, HANDLER_KEYS[i])) return false;
    if (!parseOwn()) return false;
    return kit.isArray(sections) && kit.protoOf(sections) === kit.ARRAY_PROTO && !kit.hasOwn(sections, 'find') && sections.find === kit.find;
  };
  // A section and its id as find reads them: it there (i in sections), its own data, an object, and its id its own data,
  // each agreeing with a plain read; else NONE.
  const idAt = (sections, i) => {
    if (!(i in sections)) return NONE;
    const o = read(sections, i);
    if (o === NONE || o === null || typeof o !== 'object') return NONE;
    const k = read(o, 'id');
    return k === NONE ? NONE : { o, k };
  };
  // Each id's first section, by its place; null when anything could make find answer otherwise.
  const build = (sections) => {
    const len = lengthOf(sections), m = new kit.MAP();
    if (len === NONE) return null;
    for (let i = 0; i < len; i++) {
      const at = idAt(sections, i);
      if (at === NONE) return null;
      const k = at.k;
      if (k === k && !kit.apply(kit.has, m, [k])) kit.apply(kit.set, m, [k, i]);
    }
    n = len;
    return m;
  };
  return (sections, s) => {
    if (fast) {
      try {
        if (s !== null && typeof s === 'object' && plain(sections)) {
          const t = read(s, 'id');
          if (t !== NONE) {
            if (!table || list !== sections) { list = sections; table = build(sections); }
            if (table && lengthOf(sections) === n) {
              const i = kit.apply(kit.get, table, [t]);
              if (i === undefined) return undefined;
              const at = idAt(sections, i);
              if (at !== NONE && at.k === t) return at.o;
            }
          }
        }
      } catch {}
      // Anything odd, or a throw (a Proxy's trap among them): find, as main asks it, which throws what it throws.
      fast = false;
    }
    return sections.find((o) => o.id === s.id);
  };
}
