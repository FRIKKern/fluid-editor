// Each section's copy before a step, for followPhoneRows (editor.js, ours): the step's model before it is parsed once, and
// each section now looked for its copy with old.sections.find((o) => o.id === s.id), a scan of every section before per
// section now. followPhoneRows runs after each step (commit, a Scrolling step, an item closed, a text step), so a page of
// n sections took the square of n on every step (in Node, 20,000 sections about 3.7 s, 40,000 about 8.8 s, 60,000 about
// 17 s). wasFinder() gives was(sections, s), which answers as that find does, from a table of the sections by id made at
// its first call; make one per followPhoneRows call.
//
// The built-ins the table leans on are read at the first call, never at load: Function.prototype.toString, then Object's
// getOwnPropertyDescriptor, hasOwn and getPrototypeOf, Array.isArray, Reflect.apply, Array's find and Map with its get,
// set and has. Each must have a native source, checked (with Function.prototype.toString, asked as a method) before it
// is first called; Object.prototype and Array.prototype are read off {} and [] and must sit as the engine has them
// (Array's right on Object's, Object's last); find must answer on two plain arrays (the typed arrays' find of any realm
// throws there) and Map on two Maps with different keys. Anything odd, or a throw, gives no kit: every call then asks
// find, as before. Every descriptor's value or get is read only when it is the descriptor's own.
//
// was(sections, s) uses the table only while that cannot differ from find: Array.prototype's own find is still the one
// read at the first call and sections has none of its own; sections is a plain array with no holes, each section an
// object whose id is its own data, as long as when the table was made; and s is an object whose id is its own data (find
// reads it once per section before; a data id gives the same value each time); and Object.prototype holds no Proxy trap
// name and no descriptor field (get, value ...), which a Proxy's plain handler would take as its own. The table keeps
// each id's first section (NaN left out, as === never matched it); the section found must still be at its place with
// that id. Otherwise, or on any throw, find is asked exactly as before, and from then on every call asks find: the table
// is never used again.
//
// What this cannot see: a helper read at the first call swapped before then for one that lies, or whose source is made
// to read as native; a Proxy standing for the list, a section or s (its traps run on descriptor reads, not main's gets,
// though a trap that answers the same each time gives the same section); and sections changed in place, at the same
// length, so a section before the found one, or one where none was found, now has the id. followPhoneRows' list is
// parsed from text just before, so it is plain data, and nothing changes its ids.

let KIT, READ = false;
function wasKit() {
  try {
    const G = globalThis;
    // Function.prototype.toString first, asked as a method (f.toString(), no Reflect.apply or call), and every other
    // helper's source checked with it before that helper is first called, so a stand-in is never run.
    const source = G.Function.prototype.toString;
    const bare = (s) => {
      if (typeof s !== 'string') return '';
      let out = '';
      for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
      return out;
    };
    const native = (f, name) => typeof f === 'function' && f.toString === source && bare(f.toString()) === `function${name}(){[nativecode]}`;
    if (typeof source !== 'function' || !native(source, 'toString')) return null;
    const GOPD0 = G.Object.getOwnPropertyDescriptor, HAS0 = G.Object.hasOwn;
    if (!native(GOPD0, 'getOwnPropertyDescriptor') || !native(HAS0, 'hasOwn')) return null;
    const own = (o, k) => { const d = o == null ? undefined : GOPD0(o, k); return d && HAS0(d, 'value') ? d.value : undefined; };
    const OBJECT = own(G, 'Object'), REFLECT = own(G, 'Reflect'), MAP = own(G, 'Map'), isArray = own(own(G, 'Array'), 'isArray');
    const gopd = own(OBJECT, 'getOwnPropertyDescriptor'), hasOwn = own(OBJECT, 'hasOwn'), protoOf = own(OBJECT, 'getPrototypeOf');
    const apply = own(REFLECT, 'apply');
    if (gopd !== GOPD0 || hasOwn !== HAS0 || !native(protoOf, 'getPrototypeOf') || !native(apply, 'apply') || !native(isArray, 'isArray') || !native(MAP, 'Map')) return null;
    const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]);
    if (!OBJECT_PROTO || !ARRAY_PROTO || protoOf(OBJECT_PROTO) !== null || protoOf(ARRAY_PROTO) !== OBJECT_PROTO || OBJECT_PROTO === ARRAY_PROTO) return null;
    const FN_PROTO = protoOf(protoOf);
    if (protoOf(FN_PROTO) !== OBJECT_PROTO || own(FN_PROTO, 'toString') !== source) return null;
    const MAP_PROTO = own(MAP, 'prototype'), find = own(ARRAY_PROTO, 'find');
    const get = own(MAP_PROTO, 'get'), set = own(MAP_PROTO, 'set'), has = own(MAP_PROTO, 'has');
    if (!native(find, 'find') || !native(get, 'get') || !native(set, 'set') || !native(has, 'has') || !MAP_PROTO || protoOf(MAP_PROTO) !== OBJECT_PROTO) return null;
    // find on two plain arrays; Map on two Maps with different keys.
    if (isArray([]) !== true || isArray({}) !== false || apply(find, [5, 6], [(x) => x > 5]) !== 6 || apply(find, [7, 8, 9], [(x) => x === 7]) !== 7 || apply(find, [1], [(x) => x > 1]) !== undefined) return null;
    const a = {}, b = {}, m1 = new MAP(), m2 = new MAP();
    if (protoOf(m1) !== MAP_PROTO || apply(set, m1, [a, 1]) !== m1 || apply(set, m2, [b, 2]) !== m2) return null;
    if (apply(get, m1, [a]) !== 1 || apply(get, m1, [b]) !== undefined || apply(get, m2, [b]) !== 2 || apply(get, m2, [a]) !== undefined
      || apply(has, m1, [a]) !== true || apply(has, m1, [b]) !== false || apply(has, m2, [b]) !== true || apply(has, m2, [a]) !== false) return null;
    return { gopd, hasOwn, protoOf, isArray, apply, find, MAP, get, set, has, ARRAY_PROTO, OBJECT_PROTO };
  } catch {
    return null;
  }
}

// A Proxy's handler takes any trap it lacks from its prototype, and the engine reads a trap's descriptor answer by these
// fields: one of them on Object.prototype would make a plain handler {} act on main's reads and the table's differently.
const HANDLER_KEYS = ['get', 'set', 'has', 'getOwnPropertyDescriptor', 'getPrototypeOf', 'setPrototypeOf', 'isExtensible', 'preventExtensions',
  'defineProperty', 'deleteProperty', 'ownKeys', 'apply', 'construct', 'value', 'writable', 'enumerable', 'configurable'];

// was(sections, s) for one followPhoneRows call: sections.find((o) => o.id === s.id), the same answer, the same throws.
export function wasFinder() {
  let fast = true, kit = null, list = null, table = null, n = 0;
  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };
  const plain = (sections) => {
    const f = data(kit.ARRAY_PROTO, 'find');
    if (!f || f.value !== kit.find) return false;
    for (let i = 0; i < HANDLER_KEYS.length; i++) if (kit.hasOwn(kit.OBJECT_PROTO, HANDLER_KEYS[i])) return false;
    return kit.isArray(sections) && kit.protoOf(sections) === kit.ARRAY_PROTO && !kit.hasOwn(sections, 'find');
  };
  // Each id's first section, by its place; null when a hole, a section that is not an object or an id that is not its own
  // data could make find answer otherwise.
  const build = (sections) => {
    const len = data(sections, 'length').value, m = new kit.MAP();
    for (let i = 0; i < len; i++) {
      const at = data(sections, i), o = at && at.value;
      if (!at || o === null || typeof o !== 'object') return null;
      const d = data(o, 'id');
      if (!d) return null;
      const k = d.value;
      if (k === k && !kit.apply(kit.has, m, [k])) kit.apply(kit.set, m, [k, i]);
    }
    n = len;
    return m;
  };
  return (sections, s) => {
    if (fast) {
      try {
        if (!READ) { READ = true; KIT = wasKit(); }
        kit = KIT;
        if (kit && s !== null && typeof s === 'object' && plain(sections)) {
          const sd = data(s, 'id');
          if (sd) {
            if (!table || list !== sections) { list = sections; table = build(sections); }
            if (table && data(sections, 'length').value === n) {
              const t = sd.value, i = kit.apply(kit.get, table, [t]);
              if (i === undefined) return undefined;
              const at = data(sections, i), o = at && at.value, d = o !== null && typeof o === 'object' ? data(o, 'id') : null;
              if (d && d.value === t) return o;
            }
          }
        }
      } catch {}
      fast = false;
    }
    return sections.find((o) => o.id === s.id);
  };
}
