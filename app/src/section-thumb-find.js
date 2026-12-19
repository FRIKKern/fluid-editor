// Which section a Sections list picture box is about (ours, not read on the oracle), for section-thumbs.js fill: each
// box (.so-thumb) looked for its section with sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid), a scan
// of every section per box, with the row's closest() and dataset read again at every step of the scan. A list of n
// sections took the square of n at each draw of the list (in Node, with a small stand-in DOM: 4,000 sections about
// 0.16 s, 8,000 about 0.5 s, 16,000 about 1.6 s; with the table 60,000 take about 0.1 s). sectionFind(kit) gives
// { pick, begin, ran, touched }: pick(sections, slot) answers as that find does, from a table of the sections by id.
//
// sectionFindKit(dom) is read at the first draw of the list, never at load, so loading this module or section-thumbs.js
// calls nothing. It takes the built-ins loopSeenKit (anim-loop-seen.js) reads and checks, and adds the browser's own
// Element.prototype.closest and HTMLElement.prototype's dataset getter (the descriptor's own get, never one inherited
// from Object.prototype), and the built-ins fill runs between two boxes: JSON.stringify, String, String.prototype.charCodeAt,
// Math.imul, Set.prototype.add, Map.prototype.size, the array iterator, and (browser only) NodeList, DOMStringMap and
// the canvas calls that put a kept picture back. Each must have a native source, checked with Function.prototype.toString
// (through Reflect.apply, both checked by loopSeenKit) before it is first called. No browser (Node), or anything odd:
// null, and every box asks find, as before. dom ({ closest, dataset }) is for the Node case file only: it hands in a
// stand-in DOM's two functions, so the table can be tried where there is no browser.
//
// The table holds each id's first section, for the sections before the first one whose id find could not read without
// running code or throwing (a hole or section that reads as null or undefined, or an id behind a getter): an id is read
// as a Get would read it, own or inherited, and no id at all is undefined. It is made again whenever code may have run
// since it was made. pick uses it only while that cannot differ from find: Array.prototype's own find is still the one
// read with the kit, sections is a plain array with none of its own, and slot's closest is that closest (the first one
// up its chain, as data). Then closest is asked once, and the row's sid read when it has that dataset getter and the sid
// is data (own or inherited; none: undefined): reading it runs no code and gives the same answer each time, so one read
// stands for the find's many. An id found is the answer; none found, with every section read, is undefined. No sections:
// undefined, with nothing read, as find calls nothing. Otherwise find is asked exactly as before; when closest was
// already asked, its row stands in for the first step's (that step's id was read first, which runs no code), so find
// asks closest as often as before, and a throw from closest is thrown as find would throw it.
//
// begin({ model, boxes, live, cache, pending }) is told, once per draw, what fill touches between two boxes, and
// ran(section, slot) after each box that found a section. A box is quiet when none of that can run code: the found
// section is plain JSON data (plain objects and arrays, data properties only, no toJSON, no cycle, no boxed Number, String
// or Boolean, no own toPrimitive, valueOf or toString; Object.prototype and Array.prototype hold no toJSON, no numbered
// key and no toStringTag, NodeList.prototype no numbered key, both sit right on Object.prototype, and the names JSON,
// String, Math and document are the globals' own, not hidden by a top-level let), the box's dataset is that getter's
// and its key can be set without code, and every built-in above is still the one checked (boxes iterated by the array
// iterator, a whole-number length, each box of its own a data property, or a hole). A box that is not quiet, or one find answered,
// makes the table be made again before the next box: still linear while the boxes are quiet, and exact either way. Once
// a box is not quiet, the rest of that draw is not quiet either: page code that ran may have swapped a built-in begin
// checked, so from then on the table is made again before every box (exact, no longer linear).
// touched() says code ran (the case file's own edits between two boxes).
//
// What this cannot see: a helper swapped before the kit is read for one that lies, or whose source is made to read as
// native; and a box, row, dataset, section or sections array that is a Proxy, or sits on one (its descriptor reads are
// new); the old mutation events (DOMAttrModified, DOMSubtreeModified, DOMNodeInserted), which a browser that still
// has them fires, and runs page code on, when a box's dataset key is set or a picture appended; and a custom element's
// attributeChangedCallback for data-key (out of scope here: the boxes are the list's own <span class="so-thumb">).
import { loopSeenKit } from './anim-loop-seen.js';

export function sectionFindKit(dom) {
  try {
    const base = loopSeenKit();
    if (!base) return null;
    const { gopd, hasOwn, protoOf, apply, ARRAY_PROTO, MAP } = base;
    const isObj = (o) => o !== null && (typeof o === 'object' || typeof o === 'function');
    const own = (o, k) => { const d = isObj(o) ? gopd(o, k) : undefined; return d && hasOwn(d, 'value') ? d.value : undefined; };
    const acc = (o, k, which) => { const d = isObj(o) ? gopd(o, k) : undefined; return d && !hasOwn(d, 'value') && hasOwn(d, which) ? own(d, which) : undefined; };
    // Function.prototype.toString as loopSeenKit checked it (its own, on the Function.prototype under getPrototypeOf).
    const source = own(protoOf(protoOf), 'toString');
    const bare = (s) => {
      if (typeof s !== 'string') return '';
      let out = '';
      for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
      return out;
    };
    const native = (f, a, b) => {
      if (typeof f !== 'function') return false;
      const s = bare(apply(source, f, []));
      return s === `function${a}(){[nativecode]}` || (b !== undefined && s === `function${b}(){[nativecode]}`);
    };
    const G = globalThis;
    const OBJECT = own(G, 'Object'), names = own(OBJECT, 'getOwnPropertyNames'), OBJECT_PROTO = protoOf({});
    const JSON_ = own(G, 'JSON'), STRINGIFY = own(JSON_, 'stringify'), STRING = own(G, 'String'), STRING_PROTO = protoOf('');
    const CHARCODEAT = own(STRING_PROTO, 'charCodeAt'), MATH = own(G, 'Math'), IMUL = own(MATH, 'imul');
    const SET = own(G, 'Set'), SET_PROTO = own(SET, 'prototype'), ADD = own(SET_PROTO, 'add');
    const MAP_PROTO = own(MAP, 'prototype'), SIZE = acc(MAP_PROTO, 'size', 'get');
    const SYMBOL = own(G, 'Symbol'), ITERATOR = own(SYMBOL, 'iterator'), VALUES = own(ARRAY_PROTO, 'values');
    if (!native(names, 'getOwnPropertyNames') || !native(STRINGIFY, 'stringify') || !native(STRING, 'String') || !native(CHARCODEAT, 'charCodeAt')
      || !native(IMUL, 'imul') || !native(SET, 'Set') || !native(ADD, 'add') || !native(SIZE, 'getsize', 'size') || !native(SYMBOL, 'Symbol')
      || typeof ITERATOR !== 'symbol' || !native(VALUES, 'values') || own(ARRAY_PROTO, ITERATOR) !== VALUES
      || own(STRING, 'prototype') !== STRING_PROTO || protoOf(SET_PROTO) !== OBJECT_PROTO || !isObj(JSON_) || !isObj(MATH)) return null;
    const ITER_PROTO = protoOf(apply(VALUES, [], [])), NEXT = own(ITER_PROTO, 'next');
    const OBJ_TOSTRING = own(OBJECT_PROTO, 'toString'), TOSTRINGTAG = own(SYMBOL, 'toStringTag'), TOPRIM = own(SYMBOL, 'toPrimitive');
    if (!native(NEXT, 'next') || !native(OBJ_TOSTRING, 'toString') || typeof TOSTRINGTAG !== 'symbol' || typeof TOPRIM !== 'symbol') return null;
    let CLOSEST, DATASET, EP = null;
    if (dom) {
      CLOSEST = own(dom, 'closest'); DATASET = own(dom, 'dataset');
      if (typeof CLOSEST !== 'function' || typeof DATASET !== 'function') return null;
    } else {
      const EL = own(G, 'Element'), HTML = own(G, 'HTMLElement');
      const HP = typeof HTML === 'function' ? own(HTML, 'prototype') : undefined;
      EP = typeof EL === 'function' ? own(EL, 'prototype') : undefined;
      if (!isObj(EP) || !isObj(HP) || protoOf(HP) !== EP) return null;
      CLOSEST = own(EP, 'closest'); DATASET = acc(HP, 'dataset', 'get');
      if (!native(CLOSEST, 'closest') || !native(DATASET, 'getdataset', 'dataset')) return null;
    }
    // Browser only, each left out when missing or odd: boxes as querySelectorAll gives them, a dataset's named setter,
    // and the calls that put a kept picture back (section-thumbs.js canvasOf).
    let NODELIST_PROTO = null, NODELIST_LENGTH, STRINGMAP_PROTO = null, CANVAS = null;
    const NL = own(G, 'NodeList'), nlp = typeof NL === 'function' ? own(NL, 'prototype') : undefined, nlLength = acc(nlp, 'length', 'get');
    if (isObj(nlp) && native(nlLength, 'getlength', 'length') && own(nlp, ITERATOR) === VALUES) { NODELIST_PROTO = nlp; NODELIST_LENGTH = nlLength; }
    const SM = own(G, 'DOMStringMap'), smp = typeof SM === 'function' ? own(SM, 'prototype') : undefined;
    if (isObj(smp) && native(SM, 'DOMStringMap')) STRINGMAP_PROTO = smp;
    if (EP) {
      const docGet = acc(G, 'document', 'get'), DOC = own(G, 'Document'), DP = typeof DOC === 'function' ? own(DOC, 'prototype') : undefined;
      const CV = own(G, 'HTMLCanvasElement'), CP = typeof CV === 'function' ? own(CV, 'prototype') : undefined;
      const CX = own(G, 'CanvasRenderingContext2D'), XP = typeof CX === 'function' ? own(CX, 'prototype') : undefined;
      const create = own(DP, 'createElement'), width = acc(CP, 'width', 'set'), height = acc(CP, 'height', 'set');
      const context = own(CP, 'getContext'), draw = own(XP, 'drawImage'), append = own(EP, 'append');
      if (native(docGet, 'getdocument', 'document') && native(create, 'createElement') && native(width, 'setwidth', 'width') && native(height, 'setheight', 'height')
        && native(context, 'getContext') && native(draw, 'drawImage') && native(append, 'append')) CANVAS = { docGet, CP, XP, create, width, height, context, draw, append };
    }
    return { ...base, G, names, OBJECT_PROTO, JSON: JSON_, STRINGIFY, STRING, STRING_PROTO, CHARCODEAT, MATH, IMUL, SET_PROTO, ADD, MAP_PROTO, SIZE,
      ITERATOR, VALUES, ITER_PROTO, NEXT, OBJ_TOSTRING, TOSTRINGTAG, TOPRIM, CLOSEST, DATASET, NODELIST_PROTO, NODELIST_LENGTH, STRINGMAP_PROTO, CANVAS };
  } catch {
    return null;
  }
}

// For one draw of the list: pick(sections, slot) is sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid),
// the same answer, the same throws, the same calls.
export function sectionFind(kit) {
  let quiet = false, dirty = true, table = null, of = null, n = 0, stop = 0, cached = false;
  let row, rowSet = false, threw = false, thrown;
  const NONE = {};
  const isObj = (o) => o !== null && (typeof o === 'object' || typeof o === 'function');
  const data = (o, k) => { const d = kit.gopd(o, k); return d && kit.hasOwn(d, 'value') ? d : null; };
  // o's k as a Get would find it: the first descriptor up the chain (undefined: none). o may be a primitive.
  const lookup = (o, k) => { for (let p = o; p !== null; p = kit.protoOf(p)) { const d = kit.gopd(p, k); if (d) return d; } return undefined; };
  // What a Get of o's k gives when it runs no code; NONE when it would run a getter.
  const read = (o, k) => { const d = lookup(o, k); return d === undefined ? undefined : kit.hasOwn(d, 'value') ? d.value : NONE; };
  const isFn = (o, k, f) => { const d = lookup(o, k); return !!d && kit.hasOwn(d, 'value') && d.value === f; };
  const isAcc = (o, k, which, f) => { const d = lookup(o, k); return !!d && !kit.hasOwn(d, 'value') && kit.hasOwn(d, which) && kit.gopd(d, which).value === f; };
  const main = (list, slot) => list.find((x) => x.id === slot.closest('.so-row')?.dataset.sid);
  // As main, with closest's row already asked standing in for the first step's ask.
  const mainFrom = (list, slot, first) => { let once = true; return list.find((x) => x.id === (once ? (once = false, first) : slot.closest('.so-row'))?.dataset.sid); };
  const plain = (list) => {
    const f = data(kit.ARRAY_PROTO, 'find');
    return !!f && f.value === kit.find && kit.isArray(list) && kit.protoOf(list) === kit.ARRAY_PROTO && !kit.hasOwn(list, 'find');
  };
  // Each id's first section, up to stop: the first section find cannot read without code or a throw.
  const build = (list) => {
    const len = data(list, 'length').value, m = new kit.MAP();
    let i = 0;
    for (; i < len; i++) {
      const x = read(list, i);
      if (x === NONE || x === null || x === undefined) break;
      const id = read(x, 'id');
      if (id === NONE) break;
      if (id === id && !kit.apply(kit.has, m, [id])) kit.apply(kit.set, m, [id, i]);
    }
    table = m; of = list; n = len; stop = i; dirty = false;
  };
  const sidOf = (r) => {
    if (r === null || r === undefined) return undefined;
    if (!isObj(r) || !isAcc(r, 'dataset', 'get', kit.DATASET)) return NONE;
    const set = kit.apply(kit.DATASET, r, []);
    return set === null || set === undefined ? NONE : read(set, 'sid');
  };
  // { v } for the answer, or NONE to ask find (row set when closest was already asked, threw when it threw).
  const tryFast = (list, slot) => {
    if (!plain(list)) return NONE;
    const len = data(list, 'length').value;
    if (len === 0) return { v: undefined };
    if (dirty || !quiet || of !== list || len !== n) build(list);
    if (stop === 0 || !isObj(slot) || !isFn(slot, 'closest', kit.CLOSEST)) return NONE;
    try { row = kit.apply(kit.CLOSEST, slot, ['.so-row']); } catch (e) { threw = true; thrown = e; return NONE; }
    rowSet = true;
    const sid = sidOf(row);
    if (sid === NONE) return NONE;
    const i = kit.apply(kit.get, table, [sid]);
    if (i !== undefined) return { v: read(list, i) };
    return stop === len ? { v: undefined } : NONE;
  };
  const pick = (list, slot) => {
    if (kit) {
      let r = NONE;
      rowSet = false; threw = false; row = thrown = undefined;
      try { r = tryFast(list, slot); } catch { r = NONE; }
      if (r !== NONE) return r.v;
      dirty = true; quiet = false; // find may run page code, which may swap a built-in begin checked
      if (threw) throw thrown;
      if (rowSet) return mainFrom(list, slot, row);
    }
    return main(list, slot);
  };

  // Plain JSON data: JSON.stringify reads it without running code.
  const json = (v, depth, up) => {
    if (v === null || typeof v !== 'object') return typeof v !== 'bigint' && typeof v !== 'function';
    if (depth > 100) return false;
    for (let k = 0; k < depth; k++) if (up[k] === v) return false;
    up[depth] = v;
    const p = kit.protoOf(v), arr = kit.isArray(v);
    if (arr ? p !== kit.ARRAY_PROTO : p !== kit.OBJECT_PROTO && p !== null) return false;
    // No boxed Number, String or Boolean (stringify unboxes them, which may call toPrimitive, valueOf or toString), and
    // none of those three hooks of its own: the saved Object.prototype.toString, with no toStringTag it could read.
    if (kit.gopd(v, kit.TOSTRINGTAG) || kit.gopd(v, kit.TOPRIM) || kit.gopd(kit.OBJECT_PROTO, kit.TOSTRINGTAG) || kit.gopd(kit.ARRAY_PROTO, kit.TOSTRINGTAG)) return false;
    if (kit.apply(kit.OBJ_TOSTRING, v, []) !== (arr ? '[object Array]' : '[object Object]')) return false;
    const ks = kit.names(v);
    for (let k = 0; k < ks.length; k++) {
      const key = ks[k];
      if (key === 'toJSON' || key === 'valueOf' || key === 'toString') return false;
      const d = kit.gopd(v, key);
      if (!d || !kit.hasOwn(d, 'value')) return false;
      if (!(arr && key === 'length') && !json(d.value, depth + 1, up)) return false;
    }
    return true;
  };
  const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
  const numbered = (o) => { const ks = kit.names(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
  const sameData = (o, k, v) => { const d = isObj(o) ? data(o, k) : null; return !!d && d.value === v; };
  const mapOk = (m) => isObj(m) && kit.protoOf(m) === kit.MAP_PROTO && !kit.hasOwn(m, 'has') && !kit.hasOwn(m, 'get') && !kit.hasOwn(m, 'set') && !kit.hasOwn(m, 'size');
  const boxesOk = (b) => {
    if (!isObj(b) || !isFn(b, kit.ITERATOR, kit.VALUES) || !sameData(kit.ITER_PROTO, 'next', kit.NEXT)) return false;
    // Each box read as data: a whole-number length, and no box of its own behind a getter. A hole reads up the chain,
    // Array.prototype or NodeList.prototype, then Object.prototype: begin found each right on Object.prototype, and
    // none with a numbered key.
    const allData = (n) => {
      if (typeof n !== 'number' || !(n >= 0) || n % 1 !== 0) return false;
      for (let i = 0; i < n; i++) { const d = kit.gopd(b, i); if (d && !kit.hasOwn(d, 'value')) return false; }
      return true;
    };
    if (kit.isArray(b)) {
      const n = data(b, 'length');
      return kit.protoOf(b) === kit.ARRAY_PROTO && !!n && allData(n.value);
    }
    if (!kit.NODELIST_PROTO || kit.protoOf(b) !== kit.NODELIST_PROTO) return false;
    const d = lookup(b, 'length');
    if (!d) return false;
    if (kit.hasOwn(d, 'value')) return allData(d.value);
    return isAcc(b, 'length', 'get', kit.NODELIST_LENGTH) && allData(kit.apply(kit.NODELIST_LENGTH, b, []));
  };
  const canvasOk = () => {
    const c = kit.CANVAS;
    if (!c || !isAcc(kit.G, 'document', 'get', c.docGet)) return false;
    const doc = kit.apply(c.docGet, kit.G, []);
    return isObj(doc) && document === doc && isFn(doc, 'createElement', c.create) && isAcc(c.CP, 'width', 'set', c.width) && isAcc(c.CP, 'height', 'set', c.height)
      && isAcc(c.CP, 'dataset', 'get', kit.DATASET) && isFn(c.CP, 'getContext', c.context) && isFn(c.XP, 'drawImage', c.draw);
  };
  const begin = ({ model, boxes, live, cache, pending } = {}) => {
    quiet = false; dirty = true; cached = false;
    if (!kit) return;
    try {
      const G = kit.G;
      if (!sameData(G, 'JSON', kit.JSON) || !sameData(kit.JSON, 'stringify', kit.STRINGIFY) || !sameData(G, 'String', kit.STRING)
        || !sameData(kit.STRING_PROTO, 'charCodeAt', kit.CHARCODEAT) || !sameData(G, 'Math', kit.MATH) || !sameData(kit.MATH, 'imul', kit.IMUL)
        || !sameData(kit.SET_PROTO, 'add', kit.ADD) || !sameData(kit.MAP_PROTO, 'has', kit.has) || !sameData(kit.MAP_PROTO, 'get', kit.get)
        || !sameData(kit.MAP_PROTO, 'set', kit.set) || !isAcc(kit.MAP_PROTO, 'size', 'get', kit.SIZE)) return;
      // fill reads JSON, String and Math by name: a top-level let of the same name hides the global's own.
      if (JSON !== kit.JSON || String !== kit.STRING || Math !== kit.MATH) return;
      if (kit.protoOf(kit.ARRAY_PROTO) !== kit.OBJECT_PROTO || (kit.NODELIST_PROTO && kit.protoOf(kit.NODELIST_PROTO) !== kit.OBJECT_PROTO)) return;
      if (kit.gopd(kit.OBJECT_PROTO, 'toJSON') || kit.gopd(kit.ARRAY_PROTO, 'toJSON') || numbered(kit.OBJECT_PROTO) || numbered(kit.ARRAY_PROTO)
        || (kit.NODELIST_PROTO && numbered(kit.NODELIST_PROTO))) return;
      if (model !== undefined && (!isObj(model) || read(model, 'sections') === NONE)) return;
      if (boxes !== undefined && !boxesOk(boxes)) return;
      if (live !== undefined && !(isObj(live) && kit.protoOf(live) === kit.SET_PROTO && !kit.hasOwn(live, 'add'))) return;
      if ((cache !== undefined && !mapOk(cache)) || (pending !== undefined && !mapOk(pending))) return;
      cached = cache !== undefined && kit.apply(kit.SIZE, cache, []) > 0;
      if (cached && !canvasOk()) return;
      quiet = true;
    } catch {
      quiet = false;
    }
  };
  // The box's dataset key can be set without code: a DOMStringMap's named setter, or no setter up the chain.
  const keyOk = (slot) => {
    if (!isObj(slot) || !isAcc(slot, 'dataset', 'get', kit.DATASET)) return false;
    const set = kit.apply(kit.DATASET, slot, []);
    if (set === null || set === undefined) return true;
    if (isObj(set) && kit.STRINGMAP_PROTO && kit.protoOf(set) === kit.STRINGMAP_PROTO) return true;
    const d = lookup(set, 'key');
    return d === undefined || kit.hasOwn(d, 'value');
  };
  const ran = (s, slot) => {
    if (!kit || !quiet || dirty) return;
    let ok = false;
    try { ok = json(s, 0, []) && keyOk(slot) && (!cached || isFn(slot, 'append', kit.CANVAS.append)); } catch { ok = false; }
    if (!ok) { dirty = true; quiet = false; } // page code may run, and swap a built-in begin checked
  };
  const touched = () => { dirty = true; quiet = false; };
  return { pick, begin, ran, touched };
}
