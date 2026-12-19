// Which Loop an IntersectionObserver entry is about (ours, not read on the oracle), for startPageMotion's observer: a Loop
// rests while its block is off screen. The observer's first call brings an entry for every Loop on the page, and each
// entry looked for its Loop with loops.find((x) => x.el === e.target), a scan of every Loop per entry: a page of n Loops
// took the square of n when it opened (in Node, 20,000 Loops about 0.35 s, 40,000 about 1.2 s, 60,000 about 2.8 s; a
// browser's e.target is a getter, read at every step of the scan). loopSeen(loops, kit) gives loopOf(e), which answers
// as that find does, from a table of the Loops by block made at its first call. Both functions run in the exported file too (animations.js MOTION_SCRIPT), so they import nothing
// and read nothing from outside.
//
// loopSeenKit() reads, once, the built-ins the table leans on (globalThis read inside the try, so a globalThis taken off
// or behind a throwing getter only leaves the table off, and the module still loads): Object's getPrototypeOf,
// getOwnPropertyDescriptor, hasOwn and getOwnPropertyNames, Array.isArray, Reflect.apply, Function.prototype.toString,
// Array's find, Map with its get, set and has, and IntersectionObserverEntry's target getter when there is one. Each
// must have a native source, checked (with Function.prototype.toString, asked as a method) before it is first called. Object.prototype,
// Array.prototype and String.prototype are read off {}, [] and '' and must sit as the engine has them (Array's and String's right on Object's, Object's last, so another realm's getPrototypeOf is refused); find
// must answer on two plain arrays (the typed arrays' find of any realm throws there) and Map on two Maps with different
// keys; Array.prototype, Object.prototype and Map.prototype must hold no numbered key, Map.prototype no length. Anything
// odd, or a throw, gives null: every entry then asks find, as before.
//
// loopOf(e) uses the table only while that cannot differ from find: Array.prototype's own find is still the one read at
// load and loops has none of its own; loops is a plain array with no holes, each Loop an object with its own data el,
// as long as when the table was made; and e.target is an own data property of e, or e sits right on the
// IntersectionObserverEntry.prototype read at load and its target is still that getter (the browser's own, which reads
// the entry's block and runs no code). Then e.target gives the same block on each read, so one read stands for the
// find's many. The table keeps each block's first Loop (NaN left out, as === never matched it); the Loop found must
// still be at its place with that el. Otherwise, or on any throw, find is asked exactly as before, and from then on
// every entry asks find: the table is never used again.
//
// What this cannot see: a helper read at load swapped before then for one that lies, or whose source is made to read as
// native; an entry that is a Proxy (its descriptor reads are new); and loops changed in place, at the same length, so a
// Loop before the found one, or one where none was found, now has the block. startPageMotion's loops is its own and is
// not changed after the observer starts.

export function loopSeenKit() {
  try {
    const G = globalThis;
    // Function.prototype.toString first, asked as a method (f.toString(), no Reflect.apply or call), and every other
    // helper's source checked with it before that helper is first called, so a stand-in put in before load is never run.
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
    const names = own(OBJECT, 'getOwnPropertyNames'), apply = own(REFLECT, 'apply');
    if (gopd !== GOPD0 || hasOwn !== HAS0 || !native(protoOf, 'getPrototypeOf') || !native(names, 'getOwnPropertyNames') || !native(apply, 'apply')
      || !native(isArray, 'isArray') || !native(MAP, 'Map')) return null;
    const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]), STRING_PROTO = protoOf('');
    if (!OBJECT_PROTO || !ARRAY_PROTO || !STRING_PROTO || protoOf(OBJECT_PROTO) !== null || protoOf(ARRAY_PROTO) !== OBJECT_PROTO
      || protoOf(STRING_PROTO) !== OBJECT_PROTO || OBJECT_PROTO === ARRAY_PROTO || OBJECT_PROTO === STRING_PROTO) return null;
    const FN_PROTO = protoOf(protoOf);
    if (protoOf(FN_PROTO) !== OBJECT_PROTO || own(FN_PROTO, 'toString') !== source) return null;
    const MAP_PROTO = own(MAP, 'prototype'), find = own(ARRAY_PROTO, 'find');
    const get = own(MAP_PROTO, 'get'), set = own(MAP_PROTO, 'set'), has = own(MAP_PROTO, 'has');
    if (!native(find, 'find') || !native(get, 'get') || !native(set, 'set') || !native(has, 'has') || !MAP_PROTO || protoOf(MAP_PROTO) !== OBJECT_PROTO) return null;
    const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
    const numbered = (o) => { const ks = names(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
    if (numbered(ARRAY_PROTO) || numbered(OBJECT_PROTO) || numbered(MAP_PROTO) || hasOwn(MAP_PROTO, 'length') || hasOwn(OBJECT_PROTO, 'length')) return null;
    // find on two plain arrays; Map on two Maps with different keys.
    if (isArray([]) !== true || isArray({}) !== false || apply(find, [5, 6], [(x) => x > 5]) !== 6 || apply(find, [7, 8, 9], [(x) => x === 7]) !== 7 || apply(find, [1], [(x) => x > 1]) !== undefined) return null;
    const a = {}, b = {}, m1 = new MAP(), m2 = new MAP();
    if (protoOf(m1) !== MAP_PROTO || apply(set, m1, [a, 1]) !== m1 || apply(set, m2, [b, 2]) !== m2) return null;
    if (apply(get, m1, [a]) !== 1 || apply(get, m1, [b]) !== undefined || apply(get, m2, [b]) !== 2 || apply(get, m2, [a]) !== undefined
      || apply(has, m1, [a]) !== true || apply(has, m1, [b]) !== false || apply(has, m2, [b]) !== true || apply(has, m2, [a]) !== false) return null;
    // The browser's IntersectionObserverEntry, when there is one: its target getter (the descriptor's own get), the engine's own.
    let ENTRY_PROTO = null, TARGET = null;
    const IOE = own(G, 'IntersectionObserverEntry'), ioeProto = typeof IOE === 'function' ? own(IOE, 'prototype') : undefined;
    const td = ioeProto && typeof ioeProto === 'object' ? gopd(ioeProto, 'target') : undefined;
    const tget = td && !hasOwn(td, 'value') && hasOwn(td, 'get') ? own(td, 'get') : undefined;
    if (tget && protoOf(ioeProto) === OBJECT_PROTO && (native(tget, 'gettarget') || native(tget, 'target'))) { ENTRY_PROTO = ioeProto; TARGET = tget; }
    return { gopd, hasOwn, protoOf, isArray, apply, find, MAP, get, set, has, ARRAY_PROTO, ENTRY_PROTO, TARGET };
  } catch {
    return null;
  }
}

// loopOf(e) for one observer: loops.find((x) => x.el === e.target), the same answer, the same throws.
export function loopSeen(loops, kit) {
  let fast = !!kit, table = null, n = 0;
  const NONE = {};
  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };
  // e.target, when reading it runs no code and gives the same block each time; else NONE.
  const targetOf = (e) => {
    if (e === null || (typeof e !== 'object' && typeof e !== 'function')) return NONE;
    const d = kit.gopd(e, 'target');
    if (d) return kit.hasOwn(d, 'value') ? d.value : NONE;
    if (!kit.ENTRY_PROTO || kit.protoOf(e) !== kit.ENTRY_PROTO) return NONE;
    const g = kit.gopd(kit.ENTRY_PROTO, 'target'); // its own get, never one inherited from Object.prototype
    return g && !kit.hasOwn(g, 'value') && kit.hasOwn(g, 'get') && kit.gopd(g, 'get').value === kit.TARGET ? kit.apply(kit.TARGET, e, []) : NONE;
  };
  const plain = () => {
    const f = data(kit.ARRAY_PROTO, 'find');
    return !!f && f.value === kit.find && kit.isArray(loops) && kit.protoOf(loops) === kit.ARRAY_PROTO && !kit.hasOwn(loops, 'find');
  };
  // Each block's first Loop, by its place in loops; null when a hole, a Loop that is not an object or an el that is not
  // its own data could make find answer otherwise.
  const build = () => {
    const len = data(loops, 'length').value, m = new kit.MAP();
    for (let i = 0; i < len; i++) {
      const at = data(loops, i), l = at && at.value;
      if (!at || l === null || typeof l !== 'object') return null;
      const ed = data(l, 'el');
      if (!ed) return null;
      const k = ed.value;
      if (k === k && !kit.apply(kit.has, m, [k])) kit.apply(kit.set, m, [k, i]);
    }
    n = len;
    return m;
  };
  return (e) => {
    if (fast) {
      try {
        const t = targetOf(e);
        if (t !== NONE && plain()) {
          if (!table) table = build();
          if (table && data(loops, 'length').value === n) {
            const i = kit.apply(kit.get, table, [t]);
            if (i === undefined) return undefined;
            const at = data(loops, i), l = at && at.value, ed = l !== null && typeof l === 'object' ? data(l, 'el') : null;
            if (ed && ed.value === t) return l;
          }
        }
      } catch {}
      fast = false;
    }
    return loops.find((x) => x.el === e.target);
  };
}

// The two functions above as the exported page runs them, with its kit read once: their source written out as text here,
// so MOTION_SCRIPT (animations.js) adds them with no call at load (no String(), no .map). The case
// scripts/cases/chrome/anim-loop-seen-linear.mjs holds it to their source.
export const LOOP_SEEN_SCRIPT = "function loopSeenKit() {\n  try {\n    const G = globalThis;\n    // Function.prototype.toString first, asked as a method (f.toString(), no Reflect.apply or call), and every other\n    // helper's source checked with it before that helper is first called, so a stand-in put in before load is never run.\n    const source = G.Function.prototype.toString;\n    const bare = (s) => {\n      if (typeof s !== 'string') return '';\n      let out = '';\n      for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\\n' || s[i] === '\\t' || s[i] === '\\r')) out += s[i];\n      return out;\n    };\n    const native = (f, name) => typeof f === 'function' && f.toString === source && bare(f.toString()) === `function${name}(){[nativecode]}`;\n    if (typeof source !== 'function' || !native(source, 'toString')) return null;\n    const GOPD0 = G.Object.getOwnPropertyDescriptor, HAS0 = G.Object.hasOwn;\n    if (!native(GOPD0, 'getOwnPropertyDescriptor') || !native(HAS0, 'hasOwn')) return null;\n    const own = (o, k) => { const d = o == null ? undefined : GOPD0(o, k); return d && HAS0(d, 'value') ? d.value : undefined; };\n    const OBJECT = own(G, 'Object'), REFLECT = own(G, 'Reflect'), MAP = own(G, 'Map'), isArray = own(own(G, 'Array'), 'isArray');\n    const gopd = own(OBJECT, 'getOwnPropertyDescriptor'), hasOwn = own(OBJECT, 'hasOwn'), protoOf = own(OBJECT, 'getPrototypeOf');\n    const names = own(OBJECT, 'getOwnPropertyNames'), apply = own(REFLECT, 'apply');\n    if (gopd !== GOPD0 || hasOwn !== HAS0 || !native(protoOf, 'getPrototypeOf') || !native(names, 'getOwnPropertyNames') || !native(apply, 'apply')\n      || !native(isArray, 'isArray') || !native(MAP, 'Map')) return null;\n    const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]), STRING_PROTO = protoOf('');\n    if (!OBJECT_PROTO || !ARRAY_PROTO || !STRING_PROTO || protoOf(OBJECT_PROTO) !== null || protoOf(ARRAY_PROTO) !== OBJECT_PROTO\n      || protoOf(STRING_PROTO) !== OBJECT_PROTO || OBJECT_PROTO === ARRAY_PROTO || OBJECT_PROTO === STRING_PROTO) return null;\n    const FN_PROTO = protoOf(protoOf);\n    if (protoOf(FN_PROTO) !== OBJECT_PROTO || own(FN_PROTO, 'toString') !== source) return null;\n    const MAP_PROTO = own(MAP, 'prototype'), find = own(ARRAY_PROTO, 'find');\n    const get = own(MAP_PROTO, 'get'), set = own(MAP_PROTO, 'set'), has = own(MAP_PROTO, 'has');\n    if (!native(find, 'find') || !native(get, 'get') || !native(set, 'set') || !native(has, 'has') || !MAP_PROTO || protoOf(MAP_PROTO) !== OBJECT_PROTO) return null;\n    const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };\n    const numbered = (o) => { const ks = names(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };\n    if (numbered(ARRAY_PROTO) || numbered(OBJECT_PROTO) || numbered(MAP_PROTO) || hasOwn(MAP_PROTO, 'length') || hasOwn(OBJECT_PROTO, 'length')) return null;\n    // find on two plain arrays; Map on two Maps with different keys.\n    if (isArray([]) !== true || isArray({}) !== false || apply(find, [5, 6], [(x) => x > 5]) !== 6 || apply(find, [7, 8, 9], [(x) => x === 7]) !== 7 || apply(find, [1], [(x) => x > 1]) !== undefined) return null;\n    const a = {}, b = {}, m1 = new MAP(), m2 = new MAP();\n    if (protoOf(m1) !== MAP_PROTO || apply(set, m1, [a, 1]) !== m1 || apply(set, m2, [b, 2]) !== m2) return null;\n    if (apply(get, m1, [a]) !== 1 || apply(get, m1, [b]) !== undefined || apply(get, m2, [b]) !== 2 || apply(get, m2, [a]) !== undefined\n      || apply(has, m1, [a]) !== true || apply(has, m1, [b]) !== false || apply(has, m2, [b]) !== true || apply(has, m2, [a]) !== false) return null;\n    // The browser's IntersectionObserverEntry, when there is one: its target getter (the descriptor's own get), the engine's own.\n    let ENTRY_PROTO = null, TARGET = null;\n    const IOE = own(G, 'IntersectionObserverEntry'), ioeProto = typeof IOE === 'function' ? own(IOE, 'prototype') : undefined;\n    const td = ioeProto && typeof ioeProto === 'object' ? gopd(ioeProto, 'target') : undefined;\n    const tget = td && !hasOwn(td, 'value') && hasOwn(td, 'get') ? own(td, 'get') : undefined;\n    if (tget && protoOf(ioeProto) === OBJECT_PROTO && (native(tget, 'gettarget') || native(tget, 'target'))) { ENTRY_PROTO = ioeProto; TARGET = tget; }\n    return { gopd, hasOwn, protoOf, isArray, apply, find, MAP, get, set, has, ARRAY_PROTO, ENTRY_PROTO, TARGET };\n  } catch {\n    return null;\n  }\n}\nfunction loopSeen(loops, kit) {\n  let fast = !!kit, table = null, n = 0;\n  const NONE = {};\n  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };\n  // e.target, when reading it runs no code and gives the same block each time; else NONE.\n  const targetOf = (e) => {\n    if (e === null || (typeof e !== 'object' && typeof e !== 'function')) return NONE;\n    const d = kit.gopd(e, 'target');\n    if (d) return kit.hasOwn(d, 'value') ? d.value : NONE;\n    if (!kit.ENTRY_PROTO || kit.protoOf(e) !== kit.ENTRY_PROTO) return NONE;\n    const g = kit.gopd(kit.ENTRY_PROTO, 'target'); // its own get, never one inherited from Object.prototype\n    return g && !kit.hasOwn(g, 'value') && kit.hasOwn(g, 'get') && kit.gopd(g, 'get').value === kit.TARGET ? kit.apply(kit.TARGET, e, []) : NONE;\n  };\n  const plain = () => {\n    const f = data(kit.ARRAY_PROTO, 'find');\n    return !!f && f.value === kit.find && kit.isArray(loops) && kit.protoOf(loops) === kit.ARRAY_PROTO && !kit.hasOwn(loops, 'find');\n  };\n  // Each block's first Loop, by its place in loops; null when a hole, a Loop that is not an object or an el that is not\n  // its own data could make find answer otherwise.\n  const build = () => {\n    const len = data(loops, 'length').value, m = new kit.MAP();\n    for (let i = 0; i < len; i++) {\n      const at = data(loops, i), l = at && at.value;\n      if (!at || l === null || typeof l !== 'object') return null;\n      const ed = data(l, 'el');\n      if (!ed) return null;\n      const k = ed.value;\n      if (k === k && !kit.apply(kit.has, m, [k])) kit.apply(kit.set, m, [k, i]);\n    }\n    n = len;\n    return m;\n  };\n  return (e) => {\n    if (fast) {\n      try {\n        const t = targetOf(e);\n        if (t !== NONE && plain()) {\n          if (!table) table = build();\n          if (table && data(loops, 'length').value === n) {\n            const i = kit.apply(kit.get, table, [t]);\n            if (i === undefined) return undefined;\n            const at = data(loops, i), l = at && at.value, ed = l !== null && typeof l === 'object' ? data(l, 'el') : null;\n            if (ed && ed.value === t) return l;\n          }\n        }\n      } catch {}\n      fast = false;\n    }\n    return loops.find((x) => x.el === e.target);\n  };\n}\nconst LOOP_KIT = loopSeenKit();";
