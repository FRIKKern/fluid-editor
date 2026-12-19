// An edit's blocks paired with the ones before it, for the phone stack (editor.js phoneFollowsMove, ours): each
// block now with its copy before the edit, by id, and the phone places of the blocks the edit took away. phoneFollowsMove
// looked each block's id up in the whole list before the edit, and each old block's in the whole list now, so a step on
// a big section took time with its blocks squared (20,000 blocks about 0.9 s, 40,000 about 3.7 s, on every step).
// It runs on each step that changes a section built here (commit, followPhoneRows): a move, a resize, a removal.
// followPairs reads each list once into a table and gives what those two lines gave.

// The built-ins the table stands for, read once here as data properties. If any read throws or comes back odd, READY
// stays false and every call goes main's way: the two lines as phoneFollowsMove had them.
// What this cannot see: a helper read here (globalThis, Object.getOwnPropertyDescriptor, Object.hasOwn,
// Object.getPrototypeOf, Object.getOwnPropertyNames, Object.create, Array.isArray, Reflect.apply,
// Function.prototype.toString) swapped before this file loaded for one that lies; an Array find, some, filter or flatMap,
// or Array's species getter, swapped in before then whose source is made to read as the engine's own and that acts as it
// on two values; a Proxy
// standing for a section, its list of blocks or a block (its traps run on different reads than main's).
let READY = false, GOPD = null, HAS_OWN = null, PROTO_OF = null, CREATE = null, NAMES = null, IS_ARRAY = null,
  ARRAY = null, ARRAY_PROTO = null, OBJECT_PROTO = null, SPECIES = null, SPECIES_GET = null, NATIVES = null;
try {
  const GLOBAL = globalThis;
  const GOPD0 = Object.getOwnPropertyDescriptor, HAS0 = Object.hasOwn;
  const ownValue = (o, k) => {
    if (o === null || (typeof o !== 'object' && typeof o !== 'function')) return undefined;
    const d = GOPD0(o, k);
    return d && HAS0(d, 'value') ? d.value : undefined;
  };
  const OBJECT = ownValue(GLOBAL, 'Object');
  const gopd = ownValue(OBJECT, 'getOwnPropertyDescriptor'), hasOwn = ownValue(OBJECT, 'hasOwn');
  const protoOf = ownValue(OBJECT, 'getPrototypeOf'), create = ownValue(OBJECT, 'create'), names = ownValue(OBJECT, 'getOwnPropertyNames');
  const apply = ownValue(ownValue(GLOBAL, 'Reflect'), 'apply');
  if (typeof OBJECT === 'function' && gopd === GOPD0 && hasOwn === HAS0 && typeof gopd === 'function' && typeof hasOwn === 'function'
    && typeof protoOf === 'function' && typeof create === 'function' && typeof names === 'function' && typeof apply === 'function') {
    // The prototypes come from the engine's own literals, and each must sit on Object's.
    const objectProto = protoOf({}), arrayProto = protoOf([]), stringProto = protoOf('');
    const array = ownValue(arrayProto, 'constructor'), isArray = ownValue(array, 'isArray');
    const species = ownValue(ownValue(GLOBAL, 'Symbol'), 'species');
    const sd = typeof species === 'symbol' && typeof array === 'function' ? gopd(array, species) : undefined;
    const speciesGet = sd && hasOwn(sd, 'get') && typeof sd.get === 'function' ? sd.get : null;
    const source = ownValue(protoOf(gopd), 'toString');
    // The engine's own function: its source reads 'function name() { [native code] }', white space aside (the species
    // getter's reads 'function get [Symbol.species]() { [native code] }').
    const native = (f, name) => {
      if (typeof f !== 'function' || typeof source !== 'function') return false;
      const src = apply(source, f, []);
      if (typeof src !== 'string') return false;
      let bare = '';
      for (let i = 0; i < src.length; i++) if (!(src[i] === ' ' || src[i] === '\n' || src[i] === '\t' || src[i] === '\r')) bare += src[i];
      return bare === `function${name}(){[nativecode]}`;
    };
    const find = ownValue(arrayProto, 'find'), some = ownValue(arrayProto, 'some');
    const filter = ownValue(arrayProto, 'filter'), flatMap = ownValue(arrayProto, 'flatMap');
    if (objectProto && protoOf(objectProto) === null && protoOf(arrayProto) === objectProto && protoOf(stringProto) === objectProto
      && ownValue(array, 'prototype') === arrayProto && typeof isArray === 'function' && native(speciesGet, 'get[Symbol.species]')
      && native(find, 'find') && native(some, 'some') && native(filter, 'filter') && native(flatMap, 'flatMap')) {
      // Each asked of a plain array of two values, so a typed arrays' method (whose source reads the same) throws here.
      const a = {}, b = {}, two = [a, b];
      const found = apply(find, two, [(x) => x === b]), none = apply(find, two, [() => false]);
      const any = apply(some, two, [(x) => x === b]), no = apply(some, two, [() => false]);
      const kept = apply(filter, two, [(x) => x === b]), flat = apply(flatMap, two, [(x) => (x === a ? [[x, b]] : [])]);
      const table = create(null);
      if (found === b && none === undefined && any === true && no === false
        && isArray(two) === true && isArray({}) === false && isArray(kept) && protoOf(kept) === arrayProto
        && ownValue(kept, 'length') === 1 && ownValue(kept, 0) === b
        && isArray(flat) && ownValue(flat, 'length') === 1 && isArray(ownValue(flat, 0)) && ownValue(ownValue(flat, 0), 0) === a
        && ownValue(ownValue(flat, 0), 1) === b && apply(speciesGet, array, []) === array && protoOf(table) === null) {
        GOPD = gopd; HAS_OWN = hasOwn; PROTO_OF = protoOf; CREATE = create; NAMES = names; IS_ARRAY = isArray;
        ARRAY = array; ARRAY_PROTO = arrayProto; OBJECT_PROTO = objectProto; SPECIES = species; SPECIES_GET = speciesGet;
        NATIVES = { find, some, filter, flatMap };
        READY = true;
      }
    }
  }
} catch { READY = false; }

// The methods main's two lines ask of the lists, by name, and the one each list's constructor is asked for.
const METHODS = ['find', 'some', 'filter', 'flatMap'];
// A key made only of digits, as an array index is; longer ones are counted too, to be safe.
const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
const hasIndex = (o) => { const ks = NAMES(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
const dataOf = (o, k) => { const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d : null; };
// The engine's own methods, constructor and species still where main's lines find them, and no numbered key on the
// prototypes (a setter there would run on the table's writes, and a value would fill a hole).
const pristine = () => {
  if (PROTO_OF(ARRAY_PROTO) !== OBJECT_PROTO || PROTO_OF(OBJECT_PROTO) !== null || hasIndex(ARRAY_PROTO) || hasIndex(OBJECT_PROTO)) return false;
  for (let i = 0; i < METHODS.length; i++) { const d = dataOf(ARRAY_PROTO, METHODS[i]); if (!d || d.value !== NATIVES[METHODS[i]]) return false; }
  const c = dataOf(ARRAY_PROTO, 'constructor'), sd = GOPD(ARRAY, SPECIES);
  return !!c && c.value === ARRAY && !!sd && HAS_OWN(sd, 'get') && sd.get === SPECIES_GET;
};
// A list main's lines read as plain data: an array on Array.prototype with none of those methods or a constructor of its
// own, no holes, each block an object whose id is its own string. Its blocks and ids, or null.
const plainList = (holder) => {
  const at = dataOf(holder, 'blocks');
  if (!at) return null;
  const list = at.value;
  if (!IS_ARRAY(list) || PROTO_OF(list) !== ARRAY_PROTO || GOPD(list, 'constructor')) return null;
  for (let i = 0; i < METHODS.length; i++) if (GOPD(list, METHODS[i])) return null;
  const n = dataOf(list, 'length').value, els = [], ids = [];
  for (let k = 0; k < n; k++) {
    const d = dataOf(list, k);
    if (!d) return null;
    const b = d.value;
    if (b === null || typeof b !== 'object') return null;
    const id = dataOf(b, 'id');
    if (!id || typeof id.value !== 'string') return null;
    els[k] = b; ids[k] = id.value;
  }
  return { els, ids };
};

// { same, gone } as phoneFollowsMove read them from section s now and was before: same, [block, its copy before] for each
// block now that was there, in s's order (the first copy when ids repeat); gone, the phone area of each block before
// whose id is not on s now, in was's order. On plain data the tables give these; anything else goes main's way.
// The guard, the tables and every lookup run inside one try: a throw anywhere there (a helper read at load that throws
// on a later call) gives null, and the call goes main's way. None of it runs code of the page's, so nothing is read
// twice. The phone areas are read after, outside the try, so a getter there runs once, as in main.
const tablePairs = (s, was) => {
  try {
    if (!READY || !pristine()) return null;
    const now = plainList(s), old = now && plainList(was);
    if (!now || !old) return null;
    const before = CREATE(null), here = CREATE(null);
    for (let k = 0; k < old.ids.length; k++) if (!(old.ids[k] in before)) before[old.ids[k]] = old.els[k];
    for (let k = 0; k < now.ids.length; k++) here[now.ids[k]] = true;
    const same = [], left = [];
    for (let k = 0; k < now.ids.length; k++) {
      const id = now.ids[k];
      if (id in before) same[same.length] = [now.els[k], before[id]];
    }
    for (let k = 0; k < old.ids.length; k++) if (!(old.ids[k] in here)) left[left.length] = old.els[k];
    return { same, left };
  } catch { return null; }
};
export function followPairs(s, was) {
  const t = tablePairs(s, was);
  if (!t) {
    // main's way, the two lines as they were, each read as main read it; once here, the call never goes back to a table.
    const same = s.blocks.flatMap((b) => { const o = was.blocks.find((x) => x.id === b.id); return o ? [[b, o]] : []; });
    const gone = was.blocks.filter((o) => !s.blocks.some((b) => b.id === o.id)).map((o) => o.layout.mobile.area);
    return { same, gone };
  }
  return { same: t.same, gone: t.left.map((o) => o.layout.mobile.area) };
}
