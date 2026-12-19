// Which section a Sections list picture box is about (ours, not read on the oracle), for section-thumbs.js fill: each
// box (.so-thumb) looked for its section with sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid), a scan
// of every section per box, with the row's closest() and dataset read again at every step of the scan. A list of n
// sections took the square of n at each draw of the list (in Node, with a small stand-in DOM: 4,000 sections about
// 0.16 s, 8,000 about 0.5 s, 16,000 about 1.6 s; with the table 60,000 take about 0.1 s). sectionFind(kit) gives
// pick(sections, slot), which answers as that find does, from a table of the sections by id made at its first call.
//
// sectionFindKit(dom) takes the built-ins loopSeenKit (anim-loop-seen.js) reads and checks at load, and adds the
// browser's own Element.prototype.closest and HTMLElement.prototype's dataset getter (the descriptor's own get, never
// one inherited from Object.prototype). Each must have a native source, checked with Function.prototype.toString
// (through Reflect.apply, both checked by loopSeenKit) before it is first called; neither is called at load (a toString
// put in before load is called once, by loopSeenKit's check that refuses it). No browser
// (Node), or anything odd: null, and every box asks find, as before. dom ({ closest, dataset }) is for the Node case
// file only: it hands in a stand-in DOM's two functions, so the table can be tried where there is no browser.
//
// pick(sections, slot) uses the table only while that cannot differ from find: Array.prototype's own find is still the
// one read at load and sections has none of its own; sections is a plain array with no holes, each section an object
// with its own data id, as long as when the table was made, and the same array each time; slot's closest (the first
// one up its chain) is that closest, as data; the row it gives (or null) has that dataset getter, found the same way;
// and that dataset's sid is a data property, its own or inherited (none at all: undefined). Then reading the box's sid
// runs no code and gives the same answer each time, so one read stands for the find's many. The table keeps each id's
// first section (NaN left out, as === never matched it); the section found must still be at its place with that id. No
// sections: undefined, with nothing read, as find calls nothing. Otherwise, or on any throw, find is asked exactly as
// before, and from then on every box asks find: the table is never used again.
//
// What this cannot see: a helper read at load swapped before then for one that lies, or whose source is made to read as
// native; a box, row, dataset or section that is a Proxy, or sits on one (its descriptor reads are new); and sections
// changed in place between two boxes, at the same length, so a section before the found one, or one where none was
// found, now has the id. fill makes a new pick at each draw, and nothing between two boxes changes the model's sections.
import { loopSeenKit } from './anim-loop-seen.js';

export function sectionFindKit(dom) {
  try {
    const base = loopSeenKit();
    if (!base) return null;
    const { gopd, hasOwn, protoOf, apply } = base;
    const own = (o, k) => { const d = o === null || (typeof o !== 'object' && typeof o !== 'function') ? undefined : gopd(o, k); return d && hasOwn(d, 'value') ? d.value : undefined; };
    let CLOSEST, DATASET;
    if (dom) {
      CLOSEST = own(dom, 'closest'); DATASET = own(dom, 'dataset');
      if (typeof CLOSEST !== 'function' || typeof DATASET !== 'function') return null;
    } else {
      // Function.prototype.toString as loopSeenKit checked it (its own, on the Function.prototype under getPrototypeOf).
      const source = own(protoOf(protoOf), 'toString');
      const bare = (s) => {
        if (typeof s !== 'string') return '';
        let out = '';
        for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
        return out;
      };
      const native = (f, name) => typeof f === 'function' && bare(apply(source, f, [])) === `function${name}(){[nativecode]}`;
      const G = globalThis;
      const EL = own(G, 'Element'), HTML = own(G, 'HTMLElement');
      const EP = typeof EL === 'function' ? own(EL, 'prototype') : undefined, HP = typeof HTML === 'function' ? own(HTML, 'prototype') : undefined;
      if (!EP || !HP || typeof EP !== 'object' || typeof HP !== 'object' || protoOf(HP) !== EP) return null;
      CLOSEST = own(EP, 'closest');
      const dd = gopd(HP, 'dataset');
      DATASET = dd && !hasOwn(dd, 'value') && hasOwn(dd, 'get') ? own(dd, 'get') : undefined;
      if (!native(CLOSEST, 'closest') || !(native(DATASET, 'getdataset') || native(DATASET, 'dataset'))) return null;
    }
    return { ...base, CLOSEST, DATASET };
  } catch {
    return null;
  }
}

// pick(sections, slot) for one draw of the list: sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid),
// the same answer, the same throws.
export function sectionFind(kit) {
  let fast = !!kit, table = null, of = null, n = 0;
  const NONE = {};
  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };
  const isObj = (o) => o !== null && (typeof o === 'object' || typeof o === 'function');
  // o's k as a Get would find it: the first descriptor up the chain (undefined: none).
  const lookup = (o, k) => { for (let p = o; p !== null; p = kit.protoOf(p)) { const d = kit.gopd(p, k); if (d) return d; } return undefined; };
  const isFn = (o, k, f) => { const d = lookup(o, k); return !!d && kit.hasOwn(d, 'value') && d.value === f; };
  const isGetter = (o, k, f) => { const d = lookup(o, k); return !!d && !kit.hasOwn(d, 'value') && kit.hasOwn(d, 'get') && kit.gopd(d, 'get').value === f; };
  // The box's sid, when reading it runs no code and gives the same answer each time; else NONE.
  const sidOf = (slot) => {
    if (!isObj(slot) || !isFn(slot, 'closest', kit.CLOSEST)) return NONE;
    const row = kit.apply(kit.CLOSEST, slot, ['.so-row']);
    if (row === null || row === undefined) return undefined;
    if (!isObj(row) || !isGetter(row, 'dataset', kit.DATASET)) return NONE;
    const set = kit.apply(kit.DATASET, row, []);
    if (!isObj(set)) return NONE;
    const d = lookup(set, 'sid');
    if (!d) return undefined;
    return kit.hasOwn(d, 'value') ? d.value : NONE;
  };
  const plain = (list) => {
    const f = data(kit.ARRAY_PROTO, 'find');
    return !!f && f.value === kit.find && kit.isArray(list) && kit.protoOf(list) === kit.ARRAY_PROTO && !kit.hasOwn(list, 'find');
  };
  // Each id's first section, by its place in sections; null when a hole, a section that is not an object or an id that
  // is not its own data could make find answer otherwise.
  const build = (list) => {
    const len = data(list, 'length').value, m = new kit.MAP();
    for (let i = 0; i < len; i++) {
      const at = data(list, i), s = at && at.value;
      if (!at || !isObj(s)) return null;
      const d = data(s, 'id');
      if (!d) return null;
      const k = d.value;
      if (k === k && !kit.apply(kit.has, m, [k])) kit.apply(kit.set, m, [k, i]);
    }
    n = len;
    return m;
  };
  return (list, slot) => {
    if (fast) {
      try {
        if (plain(list) && (of === null || of === list)) {
          const len = data(list, 'length').value;
          if (len === 0) return undefined;
          const sid = sidOf(slot);
          if (sid !== NONE) {
            if (!table) { table = build(list); of = list; }
            if (table && len === n) {
              const i = kit.apply(kit.get, table, [sid]);
              if (i === undefined) return undefined;
              const at = data(list, i), s = at && at.value, d = isObj(s) ? data(s, 'id') : null;
              if (d && d.value === sid) return s;
            }
          }
        }
      } catch {}
      fast = false;
    }
    return list.find((x) => x.id === slot.closest('.so-row')?.dataset.sid);
  };
}
