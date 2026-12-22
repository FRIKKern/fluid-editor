// A2: after an edit a section's blocks follow the phone rows, top to bottom, then left to right
// (parity/findings/CAP-ORDER.json). A pair that overlaps on desktop with the same z follows them too, though blocks
// with the same z paint in DOM order, so the other one shows on top after: a Cmd+D copy at B's z over B, moved ahead of
// it by the phone rows at the next desktop move, both runs (CAP-A2SAMEZ.json, ours as built kept the pair, 0 of 2).
// Read in a section made here (Add Blank), so only there; a saved page's sections can't be read (0005), and there a
// desktop overlap still holds the pair, as before: ours, not read. A pair that overlaps on the phone with the same z
// keeps its order, in every section: ours, not read.
const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const holdsIn = (names) => (x, y) => names.some((name) => {
  const L = x.layout[name], R = y.layout[name];
  return !!L && !!R && L.z === R.z && overlaps(L.area, R.area);
});
const phoneRank = (b) => b.layout.mobile?.area ?? [Infinity, Infinity];

// Held pairs don't sort on their own: take the first block by phone rows among those with no
// block held ahead of them still to come. The order that results never swaps a held pair, and a
// chain of held blocks stays in order even when its two ends don't overlap.
// made: the section was made here (its phoneFollows is set, true or false), where a desktop overlap holds nothing;
// read while it still follows, inferred once it stops.
// It is a topological sort: a held pair is an edge from the block that comes first to the other, and each turn takes, of
// the blocks with no edge left into them, the first by phone rows (by place among equals). The pairs are found once, by
// a sweep down each layout's rows, and the turns read a heap, so a section of 800 blocks no longer reads every pair of
// blocks each turn (about 2.4 s; it grew with the cube of the blocks): the time follows the blocks and the pairs whose
// rows meet. Blocks the sweep cannot read without running code (a getter, a prototype that is not Object's, an area not
// four numbers, a phone row that is NaN) or array methods that are not the language's take the old walk, as does
// anything that would throw there.
export function phoneOrder(blocks, made = false) {
  const names = made ? ['mobile'] : ['desktop', 'mobile'];
  const left = [...blocks];
  return heapOrder(left, names) ?? walkOrder(left, names);
}

// The old walk: each turn reads every block against the ones before it.
function walkOrder(left, names) {
  const held = holdsIn(names), out = [];
  while (left.length) {
    const free = left.filter((b, k) => !left.slice(0, k).some((o) => held(o, b)));
    const next = free.reduce((best, b) => {
      const p = phoneRank(best), q = phoneRank(b);
      return q[0] < p[0] || (q[0] === p[0] && q[1] < p[1]) ? b : best;
    });
    out.push(next);
    left.splice(left.indexOf(next), 1);
  }
  return out;
}

// The language's own functions, read once without running code, to see at each call that the old walk would run no
// other: a getter or a replaced method of Array.prototype, Array or its species takes the old walk instead. The new
// code calls none but push and sort (checked too), and no iterator.
const { getOwnPropertyDescriptor: ownOf, getPrototypeOf: protoOf, hasOwn, getOwnPropertyNames: namesOf, create } = Object;
const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]), FUNCTION_PROTO = protoOf(ownOf);
const dataOf = (o, key) => { const d = o == null ? undefined : ownOf(o, key); return d && hasOwn(d, 'value') ? d.value : undefined; };
const ARRAY_C = dataOf(ARRAY_PROTO, 'constructor'), IS_ARRAY = dataOf(ARRAY_C, 'isArray');
// Symbol and globalThis are read inside try/catch, so a missing or throwing one leaves isNative false (the old walk) and the
// file loads.
const SPECIES = (() => { try { return Symbol.species; } catch { return undefined; } })();
const SPECIES_GET = (() => { const d = ARRAY_C == null ? undefined : ownOf(ARRAY_C, SPECIES); return d && !hasOwn(d, 'value') ? d.get : undefined; })();
const toText = dataOf(FUNCTION_PROTO, 'toString'), apply = (() => { try { return dataOf(dataOf(globalThis, 'Reflect'), 'apply'); } catch { return undefined; } })();
// A function the engine made: its own name, and its text the engine's for a built-in (V8's on one line; Firefox's and
// Safari's on three).
const isNative = (f, name) => {
  if (typeof f !== 'function' || typeof toText !== 'function' || typeof apply !== 'function' || dataOf(f, 'name') !== name) return false;
  try {
    const t = apply(toText, f, []);
    return t === `function ${name}() { [native code] }` || t === `function ${name}() {\n    [native code]\n}`;
  } catch { return false; }
};
const METHODS = ['filter', 'slice', 'some', 'reduce', 'splice', 'indexOf', 'push', 'sort'];
// Kept by name on an object with no prototype, so no setter on a number key of Array.prototype or Object.prototype runs.
const NATIVE = create(null);
for (let k = 0; k < METHODS.length; k++) { const m = METHODS[k], f = dataOf(ARRAY_PROTO, m); NATIVE[m] = isNative(f, m) ? f : null; }
// Whether o has an own array index (a key '0' to '4294967294'): the new code writes its own arrays by index and by push,
// which would run a setter there, or read a value there through a hole.
const hasIndex = (o) => {
  const keys = namesOf(o);
  for (let k = 0; k < keys.length; k++) { const key = keys[k]; if (`${+key >>> 0}` === key && key !== '4294967295') return true; }
  return false;
};
const builtinsAsLoaded = () => {
  if (!isNative(ARRAY_C, 'Array') || !isNative(IS_ARRAY, 'isArray') || !isNative(SPECIES_GET, 'get [Symbol.species]')) return false;
  const c = ownOf(ARRAY_PROTO, 'constructor'), sp = ownOf(ARRAY_C, SPECIES);
  if (!c || !hasOwn(c, 'value') || c.value !== ARRAY_C || !sp || hasOwn(sp, 'value') || sp.get !== SPECIES_GET) return false;
  for (let k = 0; k < METHODS.length; k++) {
    const m = METHODS[k], d = ownOf(ARRAY_PROTO, m);
    if (!NATIVE[m] || !d || !hasOwn(d, 'value') || d.value !== NATIVE[m]) return false;
  }
  // Array.prototype's own length is left alone: an index once put on it and taken away leaves it at 1, and the new code
  // never reads it.
  // No prototype in between, whose index keys the checks above would not see.
  return protoOf(ARRAY_PROTO) === OBJECT_PROTO && protoOf(OBJECT_PROTO) === null && !hasIndex(ARRAY_PROTO) && !hasIndex(OBJECT_PROTO);
};
// o[key] when reading it runs no code: an own value, or none on an object whose prototype is Object's (without that key)
// or null. NO otherwise.
const NO = create(null); // a mark no value read from a block can be (not a Symbol, so a missing Symbol leaves the file loading)
const plain = (o) => o !== null && typeof o === 'object' && !IS_ARRAY(o) && (protoOf(o) === OBJECT_PROTO || protoOf(o) === null);
const valueOf = (o, key) => {
  const d = ownOf(o, key);
  if (d) return hasOwn(d, 'value') ? d.value : NO;
  const p = protoOf(o);
  if (p === null) return undefined;
  if (p !== OBJECT_PROTO) return NO;
  const e = ownOf(OBJECT_PROTO, key);
  return !e ? undefined : hasOwn(e, 'value') ? e.value : NO;
};
// A layout as { z, area } when it is a plain object with an area of four own numbers; null when it is falsy (it holds
// nothing); NO for anything else.
const layoutOf = (layout, name) => {
  const L = valueOf(layout, name);
  if (L === NO) return NO;
  if (!L) return null;
  if (!plain(L)) return NO;
  const z = valueOf(L, 'z'), a = valueOf(L, 'area');
  if (z === NO || a === NO || !IS_ARRAY(a) || protoOf(a) !== ARRAY_PROTO) return NO;
  const area = [];
  for (let k = 0; k < 4; k++) {
    const d = ownOf(a, k);
    if (!d || !hasOwn(d, 'value') || typeof d.value !== 'number') return NO;
    area[k] = d.value;
  }
  return { z, area };
};

// phoneOrder by a sweep and a heap, or null where the old walk has to run.
function heapOrder(left, names) {
  if (!builtinsAsLoaded()) return null;
  const n = left.length, lays = [], rank = [], next = [], into = [];
  for (let k = 0; k < names.length; k++) lays[k] = [];
  const mobile = names.length - 1; // names ends with 'mobile'
  for (let i = 0; i < n; i++) {
    const b = left[i];
    if (!plain(b)) return null;
    const layout = valueOf(b, 'layout');
    if (layout === NO || !plain(layout)) return null;
    for (let k = 0; k < names.length; k++) { const l = layoutOf(layout, names[k]); if (l === NO) return null; lays[k][i] = l; }
    // phoneRank: the phone area's first two numbers, [Infinity, Infinity] with no phone layout. A falsy phone layout
    // that is not null or undefined, and a NaN, take the old walk (its reduce keeps no order with a NaN).
    const m = valueOf(layout, 'mobile');
    if (m == null) rank[i] = [Infinity, Infinity];
    else if (!m) return null;
    else {
      const a = lays[mobile][i].area;
      if (a[0] !== a[0] || a[1] !== a[1]) return null;
      rank[i] = a;
    }
    next[i] = [];
    into[i] = 0;
  }
  // The held pairs, as edges from the first of the two to the other: per layout, the blocks taken by their top row, each
  // read against the ones above whose bottom is still below its top. A pair held on both layouts is two edges, both taken
  // away when its first block is out. A top or bottom that is NaN overlaps nothing.
  for (let k = 0; k < lays.length; k++) {
    const lay = lays[k], order = [];
    for (let i = 0; i < n; i++) { const l = lay[i]; if (l && l.area[0] === l.area[0] && l.area[2] === l.area[2]) order.push(i); }
    order.sort((p, q) => lay[p].area[0] - lay[q].area[0] || p - q);
    let open = [];
    for (let t = 0; t < order.length; t++) {
      const j = order[t], B = lay[j].area, still = [];
      for (let u = 0; u < open.length; u++) {
        const i = open[u], A = lay[i].area;
        if (!(A[2] > B[0])) continue; // no block from here down starts above its bottom
        still.push(i);
        if (lay[i].z === lay[j].z && overlaps(A, B)) { if (i < j) { next[i].push(j); into[j]++; } else { next[j].push(i); into[i]++; } }
      }
      still.push(j);
      open = still;
    }
  }
  // The blocks with no edge left into them, first by phone rows, then by place.
  const before = (p, q) => {
    const a = rank[p], b = rank[q];
    return a[0] < b[0] || (!(b[0] < a[0]) && (a[1] < b[1] || (!(b[1] < a[1]) && p < q)));
  };
  const heap = [];
  const add = (i) => {
    let k = heap.length;
    heap.push(i);
    while (k > 0) {
      const up = (k - 1) >> 1;
      if (!before(heap[k], heap[up])) break;
      const x = heap[k]; heap[k] = heap[up]; heap[up] = x;
      k = up;
    }
  };
  const take = () => {
    const top = heap[0], size = heap.length - 1;
    heap[0] = heap[size];
    heap.length = size;
    for (let k = 0; ;) {
      const l = 2 * k + 1, r = l + 1;
      let m = k;
      if (l < size && before(heap[l], heap[m])) m = l;
      if (r < size && before(heap[r], heap[m])) m = r;
      if (m === k) break;
      const x = heap[k]; heap[k] = heap[m]; heap[m] = x;
      k = m;
    }
    return top;
  };
  for (let i = 0; i < n; i++) if (!into[i]) add(i);
  const out = [];
  while (heap.length) {
    const i = take(), after = next[i];
    out.push(left[i]);
    for (let u = 0; u < after.length; u++) if (!--into[after[u]]) add(after[u]);
  }
  return out;
}

// After the first phone edit, put a taller block ahead of shorter ones it overlaps.
// Work from the phone rows so a whole chain can change order (CAP-A2CORPUS1STEPS
// s5, s6). At the same start the taller block also leads (CAP-A2CORPUS2 p1).
// Keep the paint order of overlapping blocks at the same z.
export function resizedAhead(blocks, was) {
  const edited = blocks.filter((b) => { const o = was.find((x) => x.id === b.id); return o && o.layout.mobile.area.join() !== b.layout.mobile.area.join(); });
  if (edited.length !== 1) return null;
  const out = [];
  const height = (a) => a[2] - a[0];
  for (const b of phoneOrder(blocks, true)) {
    const { area, z } = b.layout.mobile;
    let at = out.length;
    for (let k = out.length - 1; k >= 0; k--) {
      const other = out[k].layout.mobile;
      if (!overlaps(area, other.area)) continue;
      if (z === other.z) break;
      if (height(area) > height(other.area)) at = k;
    }
    out.splice(at, 0, b);
  }
  return out;
}

// A new block on a phone (parity/findings/CAP-NEWORDER*.json). `blocks` are in phone order; returns
// the place the new block takes. Only blocks that start at its place compare by size: same size, it goes after that block and what sits inside it; inside bigger
// ones, right after the smallest; around smaller ones, before the first. Anything else goes after
// the blocks at or above its place. When it lands lower, by the frame's scroll (CAP-T14LAND.json): a block that holds
// the new one counts as bigger even if it starts above, which fits those reads and is inferred.
export function newBlockSlot(blocks, w, h, place = [1, 2]) {
  const key = (a) => a[0] * 100 + a[1];
  const size = (b) => { const a = b.layout.desktop.area; return [a[3] - a[1], a[2] - a[0]]; };
  const here = (b) => key(b.layout.desktop.area) === key(place);
  const fits = (b, W, H) => { const [x, y] = size(b); return x <= W && y <= H && (x < W || y < H); };
  const same = blocks.flatMap((b, k) => { const [x, y] = size(b); return here(b) && x === w && y === h ? [k] : []; });
  if (same.length) {
    let k = same.at(-1) + 1;
    while (k < blocks.length && here(blocks[k]) && fits(blocks[k], w, h)) k++;
    return k;
  }
  const holds = (a) => a[1] === place[1] && a[0] <= place[0] && a[2] >= place[0] + h && a[3] >= place[1] + w;
  const bigger = blocks.flatMap((b, k) => { const [x, y] = size(b); return holds(b.layout.desktop.area) ? [[x * y, k]] : []; });
  if (bigger.length) return bigger.reduce((best, c) => (c[0] < best[0] ? c : best))[1] + 1;
  const inside = blocks.findIndex((b) => here(b) && fits(b, w, h));
  if (inside >= 0) return inside;
  return blocks.reduce((last, b, k) => (key(b.layout.desktop.area) <= key(place) ? k + 1 : last), 0);
}

// A new block on a phone stopped by overlap from a phone resize, with the overlap still there: it goes before the first
// smaller block it contains, and otherwise last, below every block, moving none (CAP-A2ROUND1 b1, b4; CAP-A2ROUND2 f1).
// The Line one row down inside the new Button counts too (CAP-A2STOPMOVE5 u3, both runs).
// A phone stopped by a hand move, overlap or not, or whose overlap was deleted, keeps the size rule (CAP-A2ROUND1 a2; CAP-A2ROUND2 f2, f4, m1, m2).
export function stoppedSlot(blocks, w, h, place = [1, 2]) {
  const [row, col] = place;
  const k = blocks.findIndex((b) => {
    const [top, left, bottom, right] = b.layout.desktop.area;
    return top >= row && left >= col && bottom <= row + h && right <= col + w && (bottom - top < h || right - left < w);
  });
  return k >= 0 ? k : blocks.length;
}

// How a section built here sets its phone order again (CAP-DESKMOVE*, CAP-NEWORDER*, CAP-CYCLE*,
// CAP-TURNTEST*). Inferred from those reads. A smaller block with at least 80% of its area inside a
// bigger one (read between 75 and 83%) belongs to the first of the smallest such blocks, and comes
// right after it with the others it holds. Blocks taken in that order, top first, then left first,
// each go after the last block they share columns with, and past blocks to their left that they
// share none with. If the old stack starts at phone row 1 with a block one row high, the order turns
// so that block lands last: it goes last, then first on the next edit, whichever block was edited.
const stackOf = (blocks) => [...blocks].sort((p, q) => p.layout.mobile.area[0] - q.layout.mobile.area[0] || p.layout.mobile.area[1] - q.layout.mobile.area[1]);
const startsOneRow = (b) => b.layout.mobile.area[0] === 1 && b.layout.mobile.area[2] === 2;
const shareColumns = (A, B) => A[3] > B[1] && B[3] > A[1];
const boxArea = (A) => (A[3] - A[1]) * (A[2] - A[0]);
const inside = (a, b, box) => {
  const A = box(a), B = box(b);
  const w = Math.min(A[3], B[3]) - Math.max(A[1], B[1]), h = Math.min(A[2], B[2]) - Math.max(A[0], B[0]);
  return w > 0 && h > 0 && boxArea(A) < boxArea(B) && w * h >= 0.8 * boxArea(A);
};
// hosts:start
// desktopOrder's holders, read once. main asked host(b), a filter of the whole stack, for every block, and for every block
// it placed asked host(x) of every block again to find the ones it holds: a stack of n blocks took the cube of n (in Node,
// 200 blocks about 90 ms, 400 about 0.9 s, 800 about 7.9 s, on each desktop edit of a section whose phone follows it).
// hostOrder reads each block's box once, finds each holder once (the same first of the smallest, by the same sums) and
// places the blocks from those, which is the square of n. It is used only while main's walk could run no code but its
// own: then every host(x) gives the same block each time it is asked, and the placing comes out the same.
//
// Nothing is called at load. Ten values are saved there as plain reads: globalThis, and off it Object, Object's
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf and getOwnPropertyNames, Function.prototype, its
// toString and Reflect.apply (read off globalThis, so a script's let Object or let Reflect cannot stand in for them). The
// rest is read at the first call. First, before any saved helper meets an object the page can reach, each is asked of
// null-prototype literals and our own functions only, and toString, asked as a method of a null-prototype arrow of ours,
// must give its text and throw on a null-prototype object: a stand-in from another prototype (String.prototype.trim,
// Iterator.prototype.toArray) fails there with no lookup outside those literals, so no Symbol.toPrimitive, next or other
// getter of the page's runs. Once Reflect.apply's source is read, it must add on an arrow of ours, and toString through
// it must throw on ' a ' and then on 1. Each global the kit takes (Object, Function, Reflect, Array, Symbol, Math, Map)
// must be its own data on globalThis and agree with a plain read, made only after the descriptor shows data. Every saved
// helper must still sit where it was read, as its own data, before any is read plainly or called. toString and
// Reflect.apply are asked as methods only while each sits right on the saved Function.prototype with no toString of its
// own; every other source is asked of the saved toString by the saved Reflect.apply, so no toString on a function or its
// prototype is read: the helpers, Array.isArray, Array.prototype's filter, reduce, forEach and push, Array's
// Symbol.species getter, Math.min and Math.max, Map with its get and set must read as native and sit right on the saved
// Function.prototype (another realm's do not). filter, reduce, forEach and push are then asked of null-prototype objects
// ({ __proto__: null, ... } literals, so nothing is called to make them) with primitive values: the iterator helpers and
// the typed arrays' methods of those names throw there before any lookup. min, max and Map get a probe each. Anything
// odd, or a throw, gives no kit: main's walk runs, as before.
//
// At each call, after the sort (which may run the page's code) and right before the holders are read, it checks that
// main's walk could run none: Array.prototype's filter, reduce, forEach, push and constructor and Array's species getter
// are still the ones read, as own data (the getter as Array's own); neither Array.prototype nor Object.prototype has a
// numbered key (push would run a setter there), and Object.prototype has no Proxy trap name or descriptor field; Math is
// globalThis's own data, the name Math in this file gives it (no script's let Math), and its min and max are the ones
// read; the areas, when given, are a Map right on Map.prototype with no get of its own while Map.prototype's own get is
// the one read; the sorted list is an array right on Array.prototype with no constructor or filter of its own, its
// length and every place its own data (no holes); and each block is an object whose id (when there are areas), layout,
// desktop and area are own data agreeing with a plain read, the box it reads four own numbers. Otherwise, or on any
// throw, main's walk runs from the start, and it is exactly main's code. The placing recurses as main's does; a nest
// deeper than 200 blocks goes to main's walk as well.
//
// What this cannot see: a getter put on one of the ten values saved at load, before load, runs once then; a
// getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf or getOwnPropertyNames swapped before load for a
// function of the page's (a logging wrapper, say) is called at the first call, by the probes on the null-prototype
// literals and as the saved helpers are looked up, before it is refused (a toString swapped so is called three times: the
// two probes and its own source; a Reflect.apply swapped so is never called); a toString swapped before load for a
// wrapper that lies, giving the engine's text for the functions it vouches for (itself among them), is not refused: it is
// asked for every source at the first call (24 times), and whatever it vouches for is trusted, so a Reflect.apply
// stand-in it vouches for is trusted too and called at the first call (31 times) and, with areas, once per block on
// every call after; an async built-in (Array.fromAsync, say) put in place of a saved helper before load returns a
// promise at the first call's probes, which then refuse it, but a rejected promise is left that nothing handles (the
// page sees an unhandledrejection; answers are main's); a let globalThis declared by a script before load is what is
// saved; and a Proxy as a block, a layout, an area, the areas, Math or a prototype: its traps run on other reads than
// main's, and fewer of them.
let G_H = null, GOPD_H = null, HAS_H = null, PROTO_OF_H = null, SET_PROTO_OF_H = null, NAMES_H = null, FN_PROTO_H = null, SOURCE_H = null, APPLY_H = null;
let OBJECT_H = null;
try {
  G_H = globalThis;
  OBJECT_H = G_H.Object;
  GOPD_H = OBJECT_H.getOwnPropertyDescriptor; HAS_H = OBJECT_H.hasOwn; PROTO_OF_H = OBJECT_H.getPrototypeOf; SET_PROTO_OF_H = OBJECT_H.setPrototypeOf;
  NAMES_H = OBJECT_H.getOwnPropertyNames; FN_PROTO_H = G_H.Function.prototype; SOURCE_H = FN_PROTO_H.toString; APPLY_H = G_H.Reflect.apply;
} catch {}

let HOST_KIT = null, HOST_READ = false;
function hostKit() {
  try {
    const G = G_H, gopd = GOPD_H, has = HAS_H, source = SOURCE_H, apply = APPLY_H, protoOf = PROTO_OF_H, setProtoOf = SET_PROTO_OF_H, names = NAMES_H, FN_PROTO = FN_PROTO_H;
    if (G === null || (typeof G !== 'object' && typeof G !== 'function') || typeof gopd !== 'function' || typeof has !== 'function'
      || typeof source !== 'function' || typeof apply !== 'function' || typeof protoOf !== 'function' || typeof setProtoOf !== 'function'
      || typeof names !== 'function' || typeof FN_PROTO !== 'function') return null;
    // Null-prototype literals and our own functions only, before any saved helper meets an object the page can reach.
    const p = { __proto__: null, a: 1 }, q = { __proto__: p }, r = { __proto__: null };
    if (has(p, 'a') !== true || has(p, 'b') !== false || has(q, 'a') !== false) return null;
    if (protoOf(p) !== null || protoOf(q) !== p || setProtoOf(r, p) !== r || protoOf(r) !== p || setProtoOf(r, null) !== r || protoOf(r) !== null) return null;
    const pd = gopd(p, 'a');
    if (gopd(p, 'b') !== undefined || gopd(q, 'a') !== undefined || pd === null || typeof pd !== 'object' || has(pd, 'value') !== true || pd.value !== 1) return null;
    const nk = names({ __proto__: null, 7: 0, x: 0 });
    if (nk === null || typeof nk !== 'object' || has(nk, 'length') !== true || nk.length !== 2 || nk[0] !== '7' || nk[1] !== 'x' || names(q).length !== 0) return null;
    // toString as a method s of a null-prototype arrow of ours must give its text, and of a null-prototype object must
    // throw. Reflect.apply is not called before its own source is read below.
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
      return d && has(d, 'value') ? d.value : undefined;
    };
    // A global as its own data and as a plain read, when the two agree; the plain read only after the descriptor shows data.
    const both = (o, k) => { const v = own(o, k); return v !== undefined && o[k] === v ? v : undefined; };
    const OBJECT = both(G, 'Object');
    if (both(both(G, 'Function'), 'prototype') !== FN_PROTO || own(FN_PROTO, 'toString') !== source || own(OBJECT, 'getPrototypeOf') !== protoOf) return null;
    // toString and Reflect.apply asked as methods only while each sits right on the saved Function.prototype with no
    // toString of its own, so the read finds the saved toString, checked above.
    const sourceOf = (f) => (typeof f === 'function' && protoOf(f) === FN_PROTO && gopd(f, 'toString') === undefined ? f.toString() : '');
    if (bare(sourceOf(source)) !== 'functiontoString(){[nativecode]}' || bare(sourceOf(apply)) !== 'functionapply(){[nativecode]}') return null;
    if (apply((x, y) => x + y, undefined, { __proto__: null, length: 2, 0: 2, 1: 3 }) !== 5) return null;
    let threw1 = false, threw2 = false;
    try { apply(source, ' a ', []); } catch { threw1 = true; }
    if (!threw1) return null;
    try { apply(source, 1, []); } catch { threw2 = true; }
    if (!threw2) return null;
    // From here every source is asked of the saved toString by the saved Reflect.apply.
    const native = (f, name) => typeof f === 'function' && protoOf(f) === FN_PROTO && bare(apply(source, f, [])) === `function${name}(){[nativecode]}`;
    if (!native(protoOf, 'getPrototypeOf') || !native(setProtoOf, 'setPrototypeOf') || !native(gopd, 'getOwnPropertyDescriptor') || !native(has, 'hasOwn')
      || !native(names, 'getOwnPropertyNames')) return null;
    const REFLECT = both(G, 'Reflect');
    if (own(OBJECT, 'getOwnPropertyDescriptor') !== gopd || own(OBJECT, 'hasOwn') !== has || own(OBJECT, 'setPrototypeOf') !== setProtoOf
      || own(OBJECT, 'getOwnPropertyNames') !== names || own(REFLECT, 'apply') !== apply) return null;
    const ARRAY = both(G, 'Array'), SYMBOL = both(G, 'Symbol'), MATH = both(G, 'Math'), MAP = both(G, 'Map'), isArray = own(ARRAY, 'isArray');
    if (!native(ARRAY, 'Array') || !native(SYMBOL, 'Symbol') || !native(MAP, 'Map') || !native(isArray, 'isArray') || MATH === null || typeof MATH !== 'object') return null;
    const OBJECT_PROTO = protoOf({}), ARRAY_PROTO = protoOf([]);
    if (!OBJECT_PROTO || !ARRAY_PROTO || protoOf(OBJECT_PROTO) !== null || protoOf(ARRAY_PROTO) !== OBJECT_PROTO || OBJECT_PROTO === ARRAY_PROTO
      || own(ARRAY, 'prototype') !== ARRAY_PROTO || own(ARRAY_PROTO, 'constructor') !== ARRAY || protoOf(FN_PROTO) !== OBJECT_PROTO) return null;
    const SPECIES = own(SYMBOL, 'species'), sd = typeof SPECIES === 'symbol' ? gopd(ARRAY, SPECIES) : undefined;
    const speciesGet = sd && !has(sd, 'value') && has(sd, 'get') ? sd.get : undefined;
    if (!(native(speciesGet, 'get[Symbol.species]') || native(speciesGet, '[Symbol.species]'))) return null;
    const filter = own(ARRAY_PROTO, 'filter'), reduce = own(ARRAY_PROTO, 'reduce'), forEach = own(ARRAY_PROTO, 'forEach'), push = own(ARRAY_PROTO, 'push');
    const min = own(MATH, 'min'), max = own(MATH, 'max'), MAP_PROTO = own(MAP, 'prototype'), get = own(MAP_PROTO, 'get'), set = own(MAP_PROTO, 'set');
    if (!native(filter, 'filter') || !native(reduce, 'reduce') || !native(forEach, 'forEach') || !native(push, 'push') || !native(min, 'min') || !native(max, 'max')
      || !native(get, 'get') || !native(set, 'set') || !MAP_PROTO || protoOf(MAP_PROTO) !== OBJECT_PROTO) return null;
    // Array's methods on null-prototype objects with primitive values: Array's answers; the iterator helpers' and the
    // typed arrays' throw.
    const list = () => ({ __proto__: null, length: 3, 0: 1, 1: 2, 2: 3 });
    const f = apply(filter, list(), [(x) => x > 1]);
    if (!isArray(f) || protoOf(f) !== ARRAY_PROTO || own(f, 'length') !== 2 || own(f, 0) !== 2 || own(f, 1) !== 3) return null;
    if (apply(reduce, list(), [(a, x) => a + x, 10]) !== 16 || apply(reduce, list(), [(a, x) => a * x]) !== 6) return null;
    let sum = 0;
    if (apply(forEach, list(), [(x, i) => { sum += x * (i + 1); }]) !== undefined || sum !== 14) return null;
    const pl = list();
    if (apply(push, pl, ['x']) !== 4 || pl[3] !== 'x' || pl.length !== 4) return null;
    // min and max on numbers, NaN and -0 among them.
    if (min(3, 1, 2) !== 1 || max(1, 3, 2) !== 3 || min(1, NaN) === min(1, NaN) || 1 / min(0, -0) !== -Infinity || 1 / max(-0, 0) !== Infinity || min() !== Infinity) return null;
    // A Map of ours, with get on keys in and out, NaN among them.
    const m = new MAP();
    if (protoOf(m) !== MAP_PROTO || apply(set, m, ['a', 1]) !== m || apply(set, m, [NaN, 2]) !== m) return null;
    if (apply(get, m, ['a']) !== 1 || apply(get, m, [NaN]) !== 2 || apply(get, m, ['b']) !== undefined) return null;
    return { G, gopd, has, protoOf, names, apply, isArray, ARRAY, ARRAY_PROTO, OBJECT_PROTO, SPECIES, speciesGet, filter, reduce, forEach, push, MATH, min, max, MAP_PROTO, get };
  } catch {
    return null;
  }
}

// A Proxy's handler takes any trap it lacks from its prototype, and the engine reads a trap's descriptor answer by these
// fields: one of them on Object.prototype would make a plain handler {} act on main's reads and these differently.
const HOST_HANDLER_KEYS = ['get', 'set', 'has', 'getOwnPropertyDescriptor', 'getPrototypeOf', 'setPrototypeOf', 'isExtensible', 'preventExtensions',
  'defineProperty', 'deleteProperty', 'ownKeys', 'apply', 'construct', 'value', 'writable', 'enumerable', 'configurable'];
const HOST_NO = {};
const HOST_DEEP = 200;

// tops for desktopOrder (the blocks with no holder, each followed by the ones it holds, in sorted order), or null where
// main's walk has to run.
function hostOrder(sorted, areas) {
  let K;
  try {
    if (!HOST_READ) { HOST_READ = true; HOST_KIT = hostKit(); }
    K = HOST_KIT;
  } catch { return null; }
  if (!K) return null;
  try {
    const { gopd, has, protoOf, apply, min, max } = K;
    const data = (o, k, v) => { const d = gopd(o, k); return !!d && has(d, 'value') && d.value === v; };
    // An own data value agreeing with a plain read, else HOST_NO; o must be an object.
    const read = (o, k) => {
      if (o === null || typeof o !== 'object') return HOST_NO;
      const d = gopd(o, k);
      if (!d || !has(d, 'value')) return HOST_NO;
      const v = o[k];
      return v === d.value || (v !== v && d.value !== d.value) ? v : HOST_NO;
    };
    const numbered = (o) => {
      const keys = K.names(o);
      for (let i = 0, n = keys.length; i < n; i++) { const key = keys[i]; if (typeof key === 'string' && `${+key >>> 0}` === key && key !== '4294967295') return true; }
      return false;
    };
    const AP = K.ARRAY_PROTO, OP = K.OBJECT_PROTO;
    if (!data(AP, 'filter', K.filter) || !data(AP, 'reduce', K.reduce) || !data(AP, 'forEach', K.forEach) || !data(AP, 'push', K.push)
      || !data(AP, 'constructor', K.ARRAY)) return null;
    const sd = gopd(K.ARRAY, K.SPECIES);
    if (!sd || has(sd, 'value') || !has(sd, 'get') || sd.get !== K.speciesGet) return null;
    if (protoOf(AP) !== OP || protoOf(OP) !== null || numbered(AP) || numbered(OP)) return null;
    for (let i = 0; i < HOST_HANDLER_KEYS.length; i++) if (has(OP, HOST_HANDLER_KEYS[i])) return null;
    if (!data(K.G, 'Math', K.MATH) || !data(K.MATH, 'min', min) || !data(K.MATH, 'max', max)) return null;
    // The name Math as main's inside reads it: no script's let Math in its place.
    if (Math !== K.MATH) return null;
    const mapped = areas !== null && areas !== undefined;
    if (mapped && (typeof areas !== 'object' || protoOf(areas) !== K.MAP_PROTO || gopd(areas, 'get') !== undefined || !data(K.MAP_PROTO, 'get', K.get))) return null;
    if (!K.isArray(sorted) || protoOf(sorted) !== AP || gopd(sorted, 'constructor') !== undefined || gopd(sorted, 'filter') !== undefined) return null;
    const n = read(sorted, 'length');
    if (typeof n !== 'number' || n >>> 0 !== n) return null;
    // Each block's box, read as main's box reads it: four own numbers.
    const at = [], x0 = [], x1 = [], x2 = [], x3 = [], area = [];
    for (let i = 0; i < n; i++) {
      const b = read(sorted, i);
      if (b === HOST_NO || b === null || typeof b !== 'object') return null;
      let A;
      if (mapped) {
        const id = read(b, 'id');
        if (id === HOST_NO) return null;
        A = apply(K.get, areas, [id]);
      }
      if (A === undefined || A === null) {
        const L = read(b, 'layout'), D = L === HOST_NO ? HOST_NO : read(L, 'desktop');
        A = D === HOST_NO ? HOST_NO : read(D, 'area');
        if (A === HOST_NO) return null;
      }
      if (A === null || typeof A !== 'object') return null;
      const a0 = read(A, 0), a1 = read(A, 1), a2 = read(A, 2), a3 = read(A, 3);
      if (typeof a0 !== 'number' || typeof a1 !== 'number' || typeof a2 !== 'number' || typeof a3 !== 'number') return null;
      at[i] = b; x0[i] = a0; x1[i] = a1; x2[i] = a2; x3[i] = a3; area[i] = (a3 - a1) * (a2 - a0);
    }
    // host(b): of the blocks b sits inside (main's inside, by the same sums), the first of the smallest, in sorted order.
    const first = [], host = [], kids = [];
    for (let i = 0; i < n; i++) {
      let j = 0;
      while (at[j] !== at[i]) j++;
      first[i] = j;
      let best = -1;
      for (let o = 0; o < n; o++) {
        const w = min(x3[i], x3[o]) - max(x1[i], x1[o]), h = min(x2[i], x2[o]) - max(x0[i], x0[o]);
        if (w > 0 && h > 0 && area[i] < area[o] && w * h >= 0.8 * area[i] && (best < 0 || area[o] < area[best])) best = o;
      }
      host[i] = best;
    }
    // The ones each block holds, in sorted order, kept under its first place: main matched host(x) === b by the block.
    for (let i = 0; i < n; i++) {
      if (host[i] < 0) continue;
      const f = first[host[i]], list = kids[f] ?? (kids[f] = []);
      list[list.length] = i;
    }
    const tops = [];
    let deep = false;
    const place = (i, depth) => {
      if (depth > HOST_DEEP) { deep = true; return; }
      tops[tops.length] = at[i];
      const list = kids[first[i]];
      if (list) for (let k = 0; k < list.length && !deep; k++) place(list[k], depth + 1);
    };
    for (let i = 0; i < n && !deep; i++) if (host[i] < 0) place(i, 0);
    return deep ? null : tops;
  } catch {
    return null;
  }
}
// hosts:end

// areas: the desktop areas to order by, by block id (followDesktopEdit's from); the blocks' own otherwise.
function desktopOrder(stack, areas = null, moved = null) {
  const box = (b) => areas?.get(b.id) ?? b.layout.desktop.area;
  // On a stopped phone the moved block joins its row last. The column pass below
  // can take it past a disjoint neighbour, but not one it partially covers (u5).
  const column = (b) => b === moved ? Infinity : box(b)[1];
  const sorted = [...stack].sort((p, q) => box(p)[0] - box(q)[0] || column(p) - column(q));
  // Each holder read once (hostOrder, above) while that cannot differ from main's walk; else main's walk.
  let tops = hostOrder(sorted, areas);
  if (tops === null) {
    // The first of the smallest blocks this one sits inside.
    const host = (b) => sorted.filter((o) => inside(b, o, box)).reduce((best, o) => (!best || boxArea(box(o)) < boxArea(box(best)) ? o : best), null);
    tops = [];
    const place = (b) => {
      tops.push(b);
      sorted.filter((x) => host(x) === b).forEach(place);
    };
    sorted.filter((b) => !host(b)).forEach(place);
  }
  const out = [];
  for (const b of tops) {
    let at = out.reduce((far, o, k) => (shareColumns(box(o), box(b)) ? k + 1 : far), 0);
    while (at < out.length && box(out[at])[1] < box(b)[1] && !shareColumns(box(out[at]), box(b))) at++;
    out.splice(at, 0, b);
  }
  return out;
}

// CAP-A2STOPMOVE5: one desktop move on a phone stopped by a resize overlap.
// Lift the block out, then put it after both its desktop predecessor and all overlapping
// phone rows. Desktop row ties take the moved block last before containment and column placement.
export function stoppedMove(s, same) {
  const edits = same.filter(([b, o]) => b.layout.desktop.area.join() !== o.layout.desktop.area.join());
  if (edits.length !== 1) return false;
  const [[moved, old]] = edits, a = moved.layout.desktop.area, was = old.layout.desktop.area;
  if (a[2] - a[0] !== was[2] - was[0] || a[3] - a[1] !== was[3] - was[1]) return false;

  const rest = stackOf(s.blocks.filter((b) => b !== moved));
  // The overlapping blocks themselves stay put (CAP-DESKMOVE5 t3, CAP-A2EDITS2 o1/o2, CAP-A2ROUND1 b2).
  if (rest.some((b) => overlaps(b.layout.mobile.area, moved.layout.mobile.area))) return false;
  const [top, left, bottom, right] = moved.layout.mobile.area, h = bottom - top;
  const shift = (b, dy) => {
    const p = b.layout.mobile.area;
    b.layout.mobile.area = [p[0] + dy, p[1], p[2] + dy, p[3]];
  };
  for (const b of rest) if (b.layout.mobile.area[0] >= bottom) shift(b, -h);
  const order = desktopOrder([...rest, moved], null, moved), prev = order[order.indexOf(moved) - 1];
  const last = rest.findLastIndex((b) => {
    const p = b.layout.mobile.area;
    return b === prev || rest.some((o) => o !== b && o.layout.mobile.area[0] < p[2] && p[0] < o.layout.mobile.area[2]);
  });
  const row = Math.max(1, ...rest.slice(0, last + 1).map((b) => b.layout.mobile.area[2]));
  moved.layout.mobile.area = [row, left, row + h, right];
  for (const b of rest.slice(last + 1)) shift(b, h);
  s.rows.mobile = Math.max(s.rows.mobile, ...s.blocks.map((b) => b.layout.mobile.area[2] - 1));
  return true;
}

const turned = (order, first) => {
  if (!first || !startsOneRow(first)) return order;
  const k = order.indexOf(first);
  return [...order.slice(k + 1), ...order.slice(0, k + 1)];
};
// Each block keeps its height and the gap above it. A new block has no gap.
function layStack(s, old, order) {
  const gap = new Map();
  let end = 1, row = 1, changed = false;
  for (const b of old) { gap.set(b, b.layout.mobile.area[0] - end); end = b.layout.mobile.area[2]; }
  for (const b of order) {
    const a = b.layout.mobile.area, at = row + (gap.get(b) ?? 0), h = a[2] - a[0];
    if (a[0] !== at) changed = true;
    b.layout.mobile.area = [at, a[1], at + h, a[3]];
    row = at + h;
  }
  s.rows.mobile = Math.max(s.rows.mobile, row - 1);
  return changed;
}

// Any desktop move or resize, of one block or a group. Returns true if a block moved on the phone.
// from: blocks whose desktop areas set the order in place of the ones now (a Scrolling block's step, editor.js setScrolling).
export function followDesktopEdit(s, from = null) {
  const old = stackOf(s.blocks);
  return layStack(s, old, turned(desktopOrder(old, from && new Map(from.map((b) => [b.id, b.layout.desktop.area]))), old[0]));
}

// A new block in such a section; it isn't in s.blocks yet. It comes last in the old stack, so it
// goes behind blocks at its own place with no holder, then the same rule runs.
export function followNewBlock(s, block) {
  const old = stackOf(s.blocks);
  return layStack(s, old, turned(desktopOrder([...old, block]), old[0]));
}

// A saved section carries no phoneFollows (ours: one can't be read on the oracle, 0005). Whether its phone is automatic or
// arranged by hand is answered once, at the first edit that could change the answer, from how it was before that edit, and
// stored in that step (settlePhone). phoneByHand: true is by hand. phoneAuto is automatic, and holds the phone's order and
// gaps as last left here: if they are others at a later edit, an older editor moved the phone, and it is by hand.
//
// The signs that someone arranged a phone, on old pages too: what is written for the phone alone. A key is phone-only by its
// name, at any depth of a block (designMobile, a stack child's sizeM, a stack's or an animation's phone), and so is anything
// on the phone's layout but the place, z and alignment every block has (hidden, sticky, unpinned). A new phone-only field
// that this does not see fails scripts/cases/chrome/phone-only-fields.mjs.
export const phoneKeyed = (key, value) => value != null && value !== false && (/Mobile$|^sizeM$|PhoneGone$/.test(key) || (key === 'phone' && typeof value === 'object'));
const PLACE = ['area', 'z', 'justify', 'align'];
export function phoneValues(o, out = []) {
  for (const [key, value] of Object.entries(o ?? {})) {
    if (phoneKeyed(key, value)) out.push([key, value]);
    else if (key === 'layout') out.push(...Object.entries(value?.mobile ?? {}).filter(([k, v]) => v && !PLACE.includes(k)));
    else if (value && typeof value === 'object') phoneValues(value, out);
  }
  return out;
}
const sectionValues = (s) => Object.entries(s).filter(([k, v]) => k !== 'blocks' && k !== 'phoneFollows' && k !== 'phoneAuto' && v != null && v !== false && /^phone|Mobile$/.test(k));
const heldIn = (b) => !!b.locked || !!b.children?.some(heldIn);
const handSet = (b) => heldIn(b) || !!b.layout.desktop.hidden || phoneValues(b).length > 0;

// Whether a desktop edit may place a block on this phone now: full width, no overlap, nothing locked and none of the signs.
function canFollow(s) {
  if (s.locked || sectionValues(s).length || !s.blocks.every((b) => b.layout?.mobile?.area && b.layout.desktop?.area && !handSet(b))) return false;
  let end = 1;
  return stackOf(s.blocks).every((b) => {
    const [top, left, bottom, right] = b.layout.mobile.area, ok = top >= end && left === 2 && right === 10;
    end = bottom;
    return ok;
  });
}
// Each block's place among the z values of one layout: another stacking order on the phone is a sign too.
const layers = (s, name) => { const all = [...new Set(s.blocks.map((b) => b.layout[name].z || 0))].sort((p, q) => p - q); return s.blocks.map((b) => all.indexOf(b.layout[name].z || 0)).join(); };
// The phone is exactly the stack followDesktopEdit's order gives for the desktop: also no gap and no spare rows (a blank
// section has two rows, one more than a Line fills). The turn of a one-row block is left out.
export function savedStack(s) {
  if (s.phoneFollows != null || !canFollow(s)) return false;
  const stack = stackOf(s.blocks), rows = stack.reduce((n, b) => n + b.layout.mobile.area[2] - b.layout.mobile.area[0], 0);
  return rows === (stack.at(-1)?.layout.mobile.area[2] ?? 1) - 1 && s.rows.mobile <= Math.max(2, rows)
    && layers(s, 'desktop') === layers(s, 'mobile') && desktopOrder(stack).every((b, k) => b === stack[k]);
}
const phoneIds = (s) => stackOf(s.blocks).map((b) => b.id).join('\n');
// The phone's order and the gap above each block, short: one number.
function phoneKey(s) {
  let h = 5381, end = 1;
  for (const { id, layout: { mobile: { area: [top, , bottom] } } } of stackOf(s.blocks)) {
    for (const c of `${id} ${top - end}\n`) h = (h * 33 + c.codePointAt(0)) >>> 0;
    end = bottom;
  }
  return h.toString(36);
}
const savedAuto = (s) => s.phoneFollows == null && !s.phoneByHand && (s.phoneAuto != null ? s.phoneAuto === phoneKey(s) : savedStack(s));
// A new block takes its place on this saved phone; on any other it goes below the rest and moves none.
export const takesPlace = (s) => savedAuto(s) && canFollow(s);
const content = (b) => JSON.stringify({ ...b, layout: null });
const byHand = (s) => { s.phoneByHand = true; delete s.phoneAuto; };
// All that savedAuto reads, and the phone's layout whole. An edit that leaves it alone leaves the answer alone.
const answered = (s) => JSON.stringify([!!s.locked, s.rows.mobile, sectionValues(s), s.blocks.map((b) => [b.id, b.layout?.desktop?.area, b.layout?.desktop?.z, b.layout?.mobile, !!b.layout?.desktop && handSet(b)])]);

// Stores the answer for a section an edit changed: was is the section before it, view the one edited in.
export function settlePhone(s, was, view) {
  if (s.phoneFollows != null || s.phoneByHand || answered(s) === answered(was)) return;
  if (!savedAuto(was) || (view === 'mobile' && arrangedOnPhone(s, was))) byHand(s);
  else s.phoneAuto = phoneKey(s);
}
// Whether an edit in the phone view arranged the phone: it wrote something for the phone alone, or changed places, sizes,
// layers or rows there and no block's content. Content that changed may have grown its block and pushed the others; then
// only another order or other columns count. A block added or taken away arranges nothing.
function arrangedOnPhone(s, was) {
  const old = new Map(was.blocks.map((b) => [b.id, b])), text = JSON.stringify;
  if (s.blocks.length !== was.blocks.length || !s.blocks.every((b) => old.has(b.id))) return false;
  const differ = (part) => s.blocks.some((b) => text(part(b)) !== text(part(old.get(b.id))));
  if (text(sectionValues(s)) !== text(sectionValues(was)) || differ((b) => phoneValues(b))) return true;
  const grown = differ(content);
  if (!differ((b) => b.layout.mobile)) return !grown && s.rows.mobile !== was.rows.mobile;
  return !grown || phoneIds(s) !== phoneIds(was) || differ((b) => [b.layout.mobile.area[1], b.layout.mobile.area[3]]);
}
// Rows remapped with no undo step (editor.js normalize) are no edit: the section keeps the answer it had. It is stored only
// where the rows would now give another, or where phoneAuto holds the order and gaps from before.
export function carryAnswer(s, was) {
  if (s.phoneFollows != null || s.phoneByHand) return;
  const auto = savedAuto(was);
  if (s.phoneAuto == null && auto === savedStack(s)) return;
  if (auto) s.phoneAuto = phoneKey(s); else byHand(s);
}
// An undo inside an open text edit puts a section's fields back by hand: an answer it did not have goes too.
export function unsettle(s, was) { for (const k of ['phoneByHand', 'phoneAuto']) if (!(k in was)) delete s[k]; }
// Split and Merge (section-split.js): the part split off, and a merged section, stay by hand if what they came from was.
export function keepByHand(to, ...from) {
  if (from.every((s) => (s.phoneFollows == null ? savedAuto(s) : s.phoneFollows))) return;
  if (to.phoneFollows == null) byHand(to);
  else if (to.phoneFollows) { to.phoneFollows = false; to.phoneStop = 'move'; }
}

// A desktop edit of a saved section that is automatic: the blocks added, or moved or resized so that the rule's order is
// another one, go where that order puts them, each after the one before it there. The others keep their order, also where
// the rule would change it. picked: the ids selected, so a block the edit only pushed isn't taken for a moved one, nor are
// several that were refitted with none of them selected. isNew: whether an added block is a new one, or came from another
// section; a copy keeps the place Duplicate or Paste gave it (CAP-COPYPASTE.json). Content that changed (it may have grown
// its block), or a block taken away, places nothing. Each block keeps its height, and a gap a deleted block left closes.
// Returns true if a block moved on the phone.
export function followSaved(s, was, picked, isNew) {
  if (s.phoneAuto == null || !canFollow(was)) return false;
  const old = new Map(was.blocks.map((b) => [b.id, b]));
  const added = s.blocks.filter((b) => !old.has(b.id)), kept = s.blocks.filter((b) => old.has(b.id));
  if (kept.length !== was.blocks.length || added.some((b) => !isNew(b) || b.layout.mobile.hidden) || kept.some((b) => handSet(b) || content(b) !== content(old.get(b.id)))) return false;
  const moved = kept.filter((b) => b.layout.desktop.area.join() !== old.get(b.id).layout.desktop.area.join());
  const own = moved.filter((b) => picked.includes(b.id));
  const placed = new Set(added.length ? added : own.length || moved.length > 1 ? own : moved);
  const now = new Map(kept.map((b) => [b.id, b])), before = stackOf(was.blocks), stack = before.map((b) => now.get(b.id));
  const rule = desktopOrder([...stack, ...added]);
  if (!placed.size || (!added.length && desktopOrder(before).every((b, k) => b.id === rule[k].id))) return false;
  const order = stack.filter((b) => !placed.has(b));
  rule.forEach((b, k) => { if (placed.has(b)) order.splice(k && order.indexOf(rule[k - 1]) + 1, 0, b); });
  let row = 1, changed = false;
  for (const b of order) {
    const [top, left, bottom, right] = b.layout.mobile.area;
    if (top !== row) changed = true;
    b.layout.mobile.area = [row, left, row + bottom - top, right];
    row += bottom - top;
  }
  s.rows.mobile = Math.max(was.rows.mobile, row - 1);
  s.phoneAuto = phoneKey(s);
  return changed;
}

// Whether blocks that were there before an edit changed places with each other on the phone, for the note that says so.
export function phoneSwapped(s, was) {
  const ids = (a, b) => { const there = new Set(b.blocks.map((x) => x.id)); return stackOf(a.blocks).map((x) => x.id).filter((id) => there.has(id)); };
  const before = ids(was, s);
  return ids(s, was).some((id, k) => id !== before[k]);
}
// Restack from Desktop is offered on a phone that stopped following, never in a locked section; a saved one only with
// nothing locked in it.
export const canRestack = (s) => !s.locked && (s.phoneFollows === false || (!!s.phoneByHand && !s.blocks.some(heldIn)));

// A block taken away: each block below it moves up by the rows the gone block held above that block's top which no
// other block covers, so no higher than where the gone one started, and the gaps above the rest stay. With no
// overlap that is its height. A tall block over it keeps those rows (CAP-A2ROUND2 f2 and f3).
// Rows are counted once per gone block, not once per block below it: a block below starts under every row it
// counts, so it never covers one of them itself, and the rows no block covers are the same for each.
export function closeUp(s, gone) {
  for (const g of [...gone].sort((p, q) => q[0] - p[0])) {
    const was = s.blocks.map((b) => b.layout.mobile.area), free = freeRows(was, g);
    s.blocks.forEach((b, k) => {
      const a = was[k];
      if (a[0] <= g[0]) return;
      const up = free(Math.min(g[2], a[0]));
      b.layout.mobile.area = [a[0] - up, a[1], a[2] - up, a[3]];
    });
  }
}

// free(end): how many rows from g's top up to end no area in `was` covers. Whole rows (the grid's) are counted from the
// covered runs, merged in order, so time and memory follow the blocks, not how far down the rows go; any other row
// number walks the rows as before.
function freeRows(was, g) {
  const whole = (v) => Number.isSafeInteger(v);
  if (!whole(g[0]) || !whole(g[2]) || !was.every((o) => whole(o[0]) && whole(o[2]))) {
    return (end) => {
      let up = 0;
      for (let row = g[0]; row < end; row++) if (!was.some((o) => o[0] <= row && row < o[2])) up++;
      return up;
    };
  }
  let low = g[0];
  for (const o of was) if (o[0] > low) low = o[0];
  const top = Math.min(g[2], low), cut = [];
  for (const o of was) {
    const lo = Math.max(o[0], g[0]), hi = Math.min(o[2], top);
    if (lo < hi) cut.push([lo, hi]);
  }
  cut.sort((p, q) => p[0] - q[0]);
  // Covered runs from[i] to to[i], and the rows the runs before run i cover.
  const from = [], to = [], before = [];
  let covered = 0;
  for (const [lo, hi] of cut) {
    const k = to.length - 1;
    if (k >= 0 && lo <= to[k]) { if (hi > to[k]) { covered += hi - to[k]; to[k] = hi; } } else { from.push(lo); to.push(hi); before.push(covered); covered += hi - lo; }
  }
  return (end) => {
    end = Math.min(end, top);
    if (!(end > g[0])) return 0;
    let a = 0, b = from.length;
    while (a < b) { const m = (a + b) >> 1; if (from[m] < end) a = m + 1; else b = m; }
    return end - g[0] - (a === 0 ? 0 : before[a - 1] + (Math.min(to[a - 1], end) - from[a - 1]));
  };
}

// Blocks that overlap on the phone: from then on it no longer follows the desktop (CAP-A2EDITS2 o, CAP-A2ROUND1 b).
// Every pair was read, and every block copied the rest of the list, so a phone stack with no overlap (the usual answer,
// read after each phone edit) took the square of its blocks: 20,000 took about 1 s, 40,000 about 5 s. sweepOverlaps
// answers in n log n (n log² n where areas are turned round on the rows); the old walk runs where it cannot.
export function phoneOverlaps(s) {
  const all = s.blocks;
  const swept = sweepOverlaps(all);
  if (swept !== null) return swept;
  return all.some((b, k) => all.slice(k + 1).some((o) => overlaps(b.layout.mobile.area, o.layout.mobile.area)));
}

// The built-ins the sweep reads with or stands in for, taken at load inside try/catch, globalThis included, from own data
// properties (a descriptor's value or get read only when it is its own), or null. Nothing is called here but
// getOwnPropertyDescriptor, hasOwn and getPrototypeOf, which the lines above call at load too: Function.prototype.toString
// and every probe wait for the first call (sweepReady). The prototypes come from engine literals ({}, [], '').
const SWEEP = (() => {
  try {
    const GLOBAL = globalThis, GOPD = Object.getOwnPropertyDescriptor, HAS_OWN = Object.hasOwn;
    if (typeof GOPD !== 'function' || typeof HAS_OWN !== 'function') return null;
    const own = (o, k) => { if (o == null) return undefined; const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d.value : undefined; };
    const OBJECT = own(GLOBAL, 'Object'), REFLECT = own(GLOBAL, 'Reflect'), SYMBOL = own(GLOBAL, 'Symbol');
    if (typeof OBJECT !== 'function' || own(OBJECT, 'getOwnPropertyDescriptor') !== GOPD || own(OBJECT, 'hasOwn') !== HAS_OWN) return null;
    const PROTO_OF = own(OBJECT, 'getPrototypeOf'), APPLY = own(REFLECT, 'apply'), SPECIES = own(SYMBOL, 'species');
    if (typeof PROTO_OF !== 'function' || typeof APPLY !== 'function' || typeof SPECIES !== 'symbol') return null;
    const OBJECT_PROTO = PROTO_OF({}), ARRAY_PROTO = PROTO_OF([]), STRING_PROTO = PROTO_OF(''), FUNCTION_PROTO = PROTO_OF(GOPD);
    if (!OBJECT_PROTO || PROTO_OF(OBJECT_PROTO) !== null || PROTO_OF(ARRAY_PROTO) !== OBJECT_PROTO || PROTO_OF(STRING_PROTO) !== OBJECT_PROTO
      || PROTO_OF(FUNCTION_PROTO) !== OBJECT_PROTO || own(OBJECT, 'prototype') !== OBJECT_PROTO) return null;
    const ARRAY = own(ARRAY_PROTO, 'constructor'), IS_ARRAY = own(ARRAY, 'isArray');
    const sp = ARRAY == null ? undefined : GOPD(ARRAY, SPECIES), SPECIES_GET = sp && HAS_OWN(sp, 'get') ? sp.get : undefined;
    const F64 = own(GLOBAL, 'Float64Array'), I32 = own(GLOBAL, 'Int32Array');
    if (own(GLOBAL, 'Array') !== ARRAY || own(ARRAY, 'prototype') !== ARRAY_PROTO || typeof SPECIES_GET !== 'function'
      || typeof F64 !== 'function' || typeof I32 !== 'function') return null;
    return { GOPD, HAS_OWN, PROTO_OF, APPLY, IS_ARRAY, ARRAY, ARRAY_PROTO, OBJECT_PROTO, SPECIES, SPECIES_GET, F64, I32,
      SOME: NATIVE.some, SLICE: NATIVE.slice };
  } catch { return null; }
})();
// undefined until the first call checks SWEEP, then true or false for good (false too when those checks throw). A call
// whose reads throw (a revoked Proxy, say) takes the old walk for that call alone.
let sweepOn = SWEEP === null ? false : undefined;

// The first call's checks, run once: each function must read as the engine's own (isNative above, with the toString read at
// load; some and slice were read so at load, in NATIVE) and pass a probe of two distinct values. The species key must be
// the one slice reads: slice on an array whose constructor is a prototype-less object with a getter at that key. The
// species getter is only read, never run. The typed arrays must be this realm's: Float64Array and Int32Array of one
// %TypedArray%, chained to this Object.prototype, with no number key or length of their own on their prototypes.
function sweepReady(K) {
  const { GOPD, HAS_OWN, PROTO_OF, APPLY, IS_ARRAY } = K;
  if (!K.SOME || !K.SLICE || !isNative(GOPD, 'getOwnPropertyDescriptor') || !isNative(HAS_OWN, 'hasOwn') || !isNative(PROTO_OF, 'getPrototypeOf')
    || !isNative(APPLY, 'apply') || !isNative(K.ARRAY, 'Array') || !isNative(IS_ARRAY, 'isArray') || !isNative(K.SPECIES_GET, 'get [Symbol.species]')
    || !isNative(K.F64, 'Float64Array') || !isNative(K.I32, 'Int32Array')) return false;
  const value = (o, k) => { const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d.value : undefined; };
  if (value({ v: 1 }, 'v') !== 1 || value({ v: 2 }, 'v') !== 2 || GOPD({}, 'v') !== undefined || !HAS_OWN({ v: 1 }, 'v') || HAS_OWN({}, 'v')
    || PROTO_OF([]) !== K.ARRAY_PROTO || PROTO_OF({ __proto__: null }) !== null
    || IS_ARRAY([1, 2]) !== true || IS_ARRAY({ length: 2, 0: 1, 1: 2 }) !== false
    || APPLY(K.SOME, [1, 2], [(x) => x === 2]) !== true || APPLY(K.SOME, [1, 3], [(x) => x === 2]) !== false) return false;
  const c = GOPD(K.ARRAY_PROTO, 'constructor');
  if (!c || !HAS_OWN(c, 'value') || c.value !== K.ARRAY) return false; // so the probe's own constructor is set without a setter
  let read = 0;
  const C = { __proto__: null, get [K.SPECIES]() { read++; return undefined; } }, probe = [1, 2, 3];
  probe.constructor = C;
  const cut = APPLY(K.SLICE, probe, [1]);
  if (read !== 1 || !IS_ARRAY(cut) || PROTO_OF(cut) !== K.ARRAY_PROTO || value(cut, 'length') !== 2 || value(cut, 0) !== 2 || value(cut, 1) !== 3) return false;
  const F64_PROTO = value(K.F64, 'prototype'), I32_PROTO = value(K.I32, 'prototype'), TA = PROTO_OF(K.F64);
  if (!F64_PROTO || !I32_PROTO || typeof TA !== 'function' || PROTO_OF(K.I32) !== TA || PROTO_OF(TA) !== PROTO_OF(GOPD)) return false;
  const TA_PROTO = value(TA, 'prototype');
  if (!TA_PROTO || PROTO_OF(F64_PROTO) !== TA_PROTO || PROTO_OF(I32_PROTO) !== TA_PROTO || PROTO_OF(TA_PROTO) !== K.OBJECT_PROTO) return false;
  const keyed = (p, len) => GOPD(p, '0') || GOPD(p, '1') || (len && GOPD(p, 'length'));
  if (keyed(F64_PROTO, true) || keyed(I32_PROTO, true) || keyed(TA_PROTO, false)) return false;
  const len = GOPD(TA_PROTO, 'length');
  if (!len || HAS_OWN(len, 'value') || !HAS_OWN(len, 'get')) return false;
  const f = new K.F64(2), g = new K.I32(2);
  f[0] = 1.5; f[1] = -2; g[0] = 3; g[1] = -4;
  return PROTO_OF(f) === F64_PROTO && PROTO_OF(g) === I32_PROTO && f[0] === 1.5 && f[1] === -2 && g[0] === 3 && g[1] === -4;
}

// Whether blocks hold two whose phone areas overlap, as the old walk answers; null where the old walk has to run: a
// built-in it calls is not the one read at load (some, slice, Array.prototype.constructor, Array's species getter), the
// list is not a plain array of this realm (or has a hole or its own some, slice or constructor), a block, its layout, its
// phone layout or its area is not an own data value (a getter, or read through a prototype) or reads otherwise than its
// descriptor says (a Proxy), or an area is not four own numbers. An area with a NaN overlaps nothing, as < has it.
// Getters and the page's code never run here; a Proxy's traps do, so a Proxy whose traps answer differently from call to
// call can still see the two ways apart. The old walk, which reads the blocks again, runs outside the try.
function sweepOverlaps(all) {
  if (sweepOn === false) return null;
  const K = SWEEP;
  if (sweepOn === undefined) {
    try { sweepOn = sweepReady(K); } catch { sweepOn = false; }
  }
  if (!sweepOn) return null;
  try {
    const { GOPD, HAS_OWN, PROTO_OF } = K;
    const data = (o, k) => { const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d : null; };
    // An own data value that reads the same as its descriptor says (NaN as NaN), or NO.
    const field = (o, k) => {
      if (o === null || typeof o !== 'object') return NO;
      const d = data(o, k);
      if (!d) return NO;
      const v = d.value, w = o[k];
      return v === w || (v !== v && w !== w) ? v : NO;
    };
    // The old walk would call these and no others.
    const some = data(K.ARRAY_PROTO, 'some'), slice = data(K.ARRAY_PROTO, 'slice'), ctor = data(K.ARRAY_PROTO, 'constructor'), sp = GOPD(K.ARRAY, K.SPECIES);
    if (!some || some.value !== K.SOME || !slice || slice.value !== K.SLICE || !ctor || ctor.value !== K.ARRAY
      || !sp || !HAS_OWN(sp, 'get') || sp.get !== K.SPECIES_GET || PROTO_OF(K.ARRAY_PROTO) !== K.OBJECT_PROTO) return null;
    if (!K.IS_ARRAY(all) || PROTO_OF(all) !== K.ARRAY_PROTO || GOPD(all, 'some') || GOPD(all, 'slice') || GOPD(all, 'constructor')) return null;
    // As plain reads too, as the old walk reads them (a Proxy over the list may answer otherwise).
    if (all.some !== K.SOME || all.slice !== K.SLICE || all.constructor !== K.ARRAY) return null;
    const n = field(all, 'length'); // the list's length and blocks, too, must read as their descriptors say (a Proxy)
    if (n === NO || typeof n !== 'number' || n >>> 0 !== n) return null; // a whole number from 0 to 2³² - 1, as an array's
    const R0 = new K.F64(n), C1 = new K.F64(n), R2 = new K.F64(n), C3 = new K.F64(n);
    let m = 0;
    for (let i = 0; i < n; i++) {
      const b = field(all, i);
      if (b === NO || !(i in all)) return null; // some and slice ask whether each place is there
      const layout = field(b, 'layout'), mobile = layout === NO ? NO : field(layout, 'mobile'), a = mobile === NO ? NO : field(mobile, 'area');
      if (a === NO || !K.IS_ARRAY(a)) return null;
      const r0 = field(a, 0), c1 = field(a, 1), r2 = field(a, 2), c3 = field(a, 3);
      if (typeof r0 !== 'number' || typeof c1 !== 'number' || typeof r2 !== 'number' || typeof c3 !== 'number') return null;
      if (r0 !== r0 || c1 !== c1 || r2 !== r2 || c3 !== c3) continue;
      R0[m] = r0; C1[m] = c1; R2[m] = r2; C3[m] = c3; m++;
    }
    return sweep(K, m, R0, C1, R2, C3);
  } catch {
    return null;
  }
}

// m areas, rows R0 to R2 and columns C1 to C3, none NaN: whether two meet as overlaps has it (a[0] < b[2], b[0] < a[2],
// a[1] < b[3], b[1] < a[3]). Each pair is read once, at the later of the two by top row, then bottom, so an area with no
// height goes before the ones that start where it does.
// - The later one starts before it ends (or has no height): it is read against the earlier ones whose bottom is still
//   below its top, kept as they come (one that does not start before it ends is never kept: none after it can meet it
//   on the rows). Of those, the largest right edge among the ones whose left edge is left of its right edge is read from a
//   tree of maxima with one place per area in the order of the left edges. The columns' two tests are exactly overlaps'
//   own, so an area turned round, with no width, or both, is read like any other there.
// - The later one is turned round on the rows (its bottom above its top): the earlier one must also have a top above
//   this bottom, which the keeping above does not test, so these are read after (turnedRows).
function sweep(K, m, R0, C1, R2, C3) {
  if (m < 2) return false;
  const byTop = sortIds(K, idsTo(K, m), m, (x, y) => R0[x] < R0[y] || (R0[x] === R0[y] && R2[x] < R2[y]));
  const byBottom = sortIds(K, idsTo(K, m), m, (x, y) => R2[x] < R2[y]);
  const byLeft = sortIds(K, idsTo(K, m), m, (x, y) => C1[x] < C1[y]);
  const lefts = new K.F64(m), slot = new K.I32(m);
  for (let t = 0; t < m; t++) { const i = byLeft[t]; lefts[t] = C1[i]; slot[i] = t; }
  let size = 1;
  while (size < m) size *= 2;
  const tree = new K.F64(2 * size);
  for (let k = 0; k < 2 * size; k++) tree[k] = -Infinity;
  const put = (k, v) => { k += size; tree[k] = v; for (k >>= 1; k >= 1; k >>= 1) tree[k] = tree[2 * k] > tree[2 * k + 1] ? tree[2 * k] : tree[2 * k + 1]; };
  // The largest value at places 0 to e - 1.
  const most = (e) => {
    let best = -Infinity;
    for (let lo = size, hi = e + size; lo < hi; lo >>= 1, hi >>= 1) {
      if (lo & 1) { if (tree[lo] > best) best = tree[lo]; lo++; }
      if (hi & 1) { hi--; if (tree[hi] > best) best = tree[hi]; }
    }
    return best;
  };
  let q = 0, flipped = 0;
  for (let t = 0; t < m; t++) {
    const i = byTop[t], top = R0[i];
    // Those whose bottom is not below this top meet none from here down (their tops are not below it).
    while (q < m && R2[byBottom[q]] <= top) put(slot[byBottom[q++]], -Infinity);
    if (R2[i] < top) { flipped++; continue; }
    const k = lo(lefts, m, C3[i]);
    if (k > 0 && most(k) > C1[i]) return true;
    if (top < R2[i]) put(slot[i], C3[i]);
  }
  return flipped > 0 && turnedRows(K, m, R0, C1, R2, C3);
}

// How many of the m sorted values are below v.
function lo(sorted, m, v) {
  let a = 0, b = m;
  while (a < b) { const mid = (a + b) >> 1; if (sorted[mid] < v) a = mid + 1; else b = mid; }
  return a;
}

// Whether an area b turned round on the rows (R2 < R0) meets another one a: a[0] < b[2], b[0] < a[2], a[1] < b[3] and
// b[1] < a[3]. (Two turned round on the rows never meet: a[0] < b[2] < b[0] < a[2] < a[0].) Read by divide and conquer
// in n log² n: every area is a point at its top and every turned one a question at its bottom, in that order (a question
// before a point at the same place, for a[0] < b[2]); each half's points answer the other half's questions taken from
// the highest b[0] down, the points with a[2] above it put in a tree of maxima of a[3] by a[1], read below b[3].
function turnedRows(K, m, R0, C1, R2, C3) {
  // Events: i for area i's point, -1 - i for its question.
  let e = 0;
  for (let i = 0; i < m; i++) if (R2[i] < R0[i]) e++;
  const ev = new K.I32(m + e), at = (x) => (x >= 0 ? R0[x] : R2[-1 - x]);
  let n = 0;
  for (let i = 0; i < m; i++) { ev[n++] = i; if (R2[i] < R0[i]) ev[n++] = -1 - i; }
  const order = sortIds(K, ev, n, (x, y) => at(x) < at(y) || (at(x) === at(y) && x < 0 && y >= 0));
  const byLeft = sortIds(K, idsTo(K, m), m, (x, y) => C1[x] < C1[y]);
  const lefts = new K.F64(m), place = new K.I32(m);
  for (let t = 0; t < m; t++) { lefts[t] = C1[byLeft[t]]; place[byLeft[t]] = t + 1; }
  const tree = new K.F64(m + 1);
  for (let k = 0; k <= m; k++) tree[k] = -Infinity;
  const raise = (k, v) => { for (; k <= m; k += k & -k) if (tree[k] < v) tree[k] = v; };
  const clear = (k) => { for (; k <= m; k += k & -k) tree[k] = -Infinity; };
  const most = (k) => { let best = -Infinity; for (; k > 0; k -= k & -k) if (tree[k] > best) best = tree[k]; return best; };
  const solve = (from, to) => {
    if (to - from < 2) return false;
    const mid = (from + to) >> 1;
    if (solve(from, mid) || solve(mid, to)) return true;
    let a = 0, b = 0;
    for (let t = from; t < mid; t++) if (order[t] >= 0) a++;
    for (let t = mid; t < to; t++) if (order[t] < 0) b++;
    if (!a || !b) return false;
    const pts = new K.I32(a), qs = new K.I32(b);
    a = 0; b = 0;
    for (let t = from; t < mid; t++) if (order[t] >= 0) pts[a++] = order[t];
    for (let t = mid; t < to; t++) if (order[t] < 0) qs[b++] = -1 - order[t];
    const P = sortIds(K, pts, a, (x, y) => R2[x] > R2[y]), Q = sortIds(K, qs, b, (x, y) => R0[x] > R0[y]);
    let p = 0, found = false;
    for (let t = 0; t < b && !found; t++) {
      const j = Q[t];
      while (p < a && R2[P[p]] > R0[j]) { raise(place[P[p]], C3[P[p]]); p++; }
      const k = lo(lefts, m, C3[j]);
      if (k > 0 && most(k) > C1[j]) found = true;
    }
    for (let t = 0; t < p; t++) clear(place[P[t]]);
    return found;
  };
  return solve(0, n);
}

// 0 to m - 1, in a new Int32Array.
function idsTo(K, m) {
  const a = new K.I32(m);
  for (let i = 0; i < m; i++) a[i] = i;
  return a;
}

// The first n of ids in a new Int32Array, ordered by less (stable), by a merge sort into typed arrays (no array method is
// called).
function sortIds(K, ids, n, less) {
  let a = new K.I32(n), b = new K.I32(n);
  for (let i = 0; i < n; i++) a[i] = ids[i];
  for (let w = 1; w < n; w *= 2) {
    for (let from = 0; from < n; from += 2 * w) {
      const mid = from + w < n ? from + w : n, to = from + 2 * w < n ? from + 2 * w : n;
      let x = from, y = mid, o = from;
      while (x < mid && y < to) b[o++] = less(a[y], a[x]) ? a[y++] : a[x++];
      while (x < mid) b[o++] = a[x++];
      while (y < to) b[o++] = a[y++];
    }
    const t = a; a = b; b = t;
  }
  return a;
}

// Restack from Desktop (ours, not read on the oracle): a phone moved by hand lays out again from the desktop. Every block
// shown on the phone goes full width (columns 2 to 10, render.js COLS.mobile 8) in the order followDesktopEdit takes, each
// keeping its phone height, one under the other with no gaps; the phone rows become what that stack needs and the section
// follows desktop edits again. Blocks hidden on the phone keep their place. A saved section stays without phoneFollows.
export function restackFromDesktop(s) {
  const old = stackOf(s.blocks.filter((b) => !b.layout.mobile.hidden));
  const saved = s.phoneFollows == null, order = desktopOrder(old);
  let row = 1;
  for (const b of saved ? order : turned(order, old[0])) {
    const a = b.layout.mobile.area, h = a[2] - a[0];
    b.layout.mobile.area = [row, 2, row + h, 10];
    row += h;
  }
  s.rows.mobile = Math.max(1, row - 1);
  if (saved) s.phoneAuto = phoneKey(s); else s.phoneFollows = true;
  delete s.phoneByHand;
  delete s.phoneEdited;
  delete s.phoneStop;
}
