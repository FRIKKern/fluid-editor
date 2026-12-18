// Check Page's heading Fix (ours, not read on the oracle): a 'Skipped heading level (H2 then H4)' row's Fix makes that
// heading one level below the one before it (the H4 an H3), a 'More than one H1' row's Fix makes that H1 an H2. Only the
// tag changes, as picking Heading 3 in the text bar would: the words, links, marks and attributes inside stay, and Site
// Styles draws the new level. Only a Text's own words are fixed; a heading elsewhere (a Markdown block, a Scrolling
// block's words) is only opened. Each Fix, and Fix all, is one undo step (page-check.js, editor.js).

const SKIPPED = /^Skipped heading level \(H([1-6]) then H([1-6])\)$/;

// The level a heading row's heading has and the level it should have, as { from, to }; any other row null.
export function headingFixOf(row) {
  const what = String(row?.what ?? '');
  if (what === 'More than one H1') return { from: 1, to: 2 };
  const m = SKIPPED.exec(what);
  return m && +m[2] > +m[1] + 1 ? { from: +m[2], to: +m[1] + 1 } : null;
}

// html with its index-th heading (h1-h6, in document order, counted from 0) made an h<to>, everything inside and its
// attributes kept. With from, only a heading that is still an h<from> changes. Anything else gives html back as it is.
export function fixHeadingHtml(html, index, to, from = null) {
  const s = String(html ?? '');
  const tag = /<(\/?)h([1-6])(?=[\s/>])/gi;
  let seen = -1, depth = 0, level = 0, start = -1;
  for (let m = tag.exec(s); m; m = tag.exec(s)) {
    if (start < 0) {
      if (m[1] || ++seen !== index) continue;
      if (from != null && +m[2] !== from) return s;
      start = m.index; level = +m[2]; depth = 1;
      continue;
    }
    if (+m[2] !== level) continue;
    depth += m[1] ? -1 : 1;
    if (depth) continue;
    const head = s.slice(start).replace(/^<h[1-6]/i, `<h${to}`);
    const close = m.index - start;
    return s.slice(0, start) + head.slice(0, close) + `</h${to}` + head.slice(close + 4);
  }
  return s;
}

// Every fixable heading row as { sid, bid, index, to }, in page order: what Fix all changes as one step.
export function fixAllPlan(rows) {
  const out = [];
  for (const r of rows || []) {
    const f = r?.bid && r.heading != null && headingFixOf(r);
    if (f) out.push({ sid: r.sid, bid: r.bid, index: r.heading, from: f.from, to: f.to });
  }
  return out;
}

// Fix all used to find each row's section and block with a find over every section and every block, so its time grew
// with rows times blocks. With a plan and model of plain data each section and each section's blocks are now read once,
// on the first row that asks, into maps of each id's first place; anything that could run page code, or tell the two
// apart, takes the old finds, from that row on. See lookups below.
// Built-ins as they were at load, read by their descriptors, inside a try so nothing here can stop the import. Object is
// the one bare name read (a descriptor needs it) and must be globalThis's own data Object; a getter for it on globalThis,
// or on its own functions, would run here. Nothing else is called at load but those functions and the intrinsic
// Array.prototype.values a strict arguments object holds as its own (so a changed Array.prototype[Symbol.iterator], even
// one changed before load, is seen). Nothing is written to an array at load.
const SAFE = (() => {
  try {
    const G = globalThis, OBJ = Object;
    const GOPD = OBJ.getOwnPropertyDescriptor, HAS_OWN = OBJ.hasOwn, PROTO = OBJ.getPrototypeOf;
    const NAMES = OBJ.getOwnPropertyNames, SYMBOLS = OBJ.getOwnPropertySymbols;
    if (typeof GOPD !== 'function' || typeof HAS_OWN !== 'function' || typeof PROTO !== 'function' || typeof NAMES !== 'function' || typeof SYMBOLS !== 'function') return null;
    const ownData = (o, k) => { const d = o == null ? undefined : GOPD(o, k); return d && HAS_OWN(d, 'value') ? d.value : undefined; };
    if (ownData(G, 'Object') !== OBJ) return null;
    const ARRAY = ownData(G, 'Array'), SET = ownData(G, 'Set'), MAP = ownData(G, 'Map'), SYMBOL = ownData(G, 'Symbol'), STRING = ownData(G, 'String');
    const IS_ARRAY = ownData(ARRAY, 'isArray');
    if (typeof IS_ARRAY !== 'function' || typeof SET !== 'function' || typeof MAP !== 'function' || typeof STRING !== 'function') return null;
    const ARGS = (function () { return arguments; })(), syms = SYMBOLS(ARGS);
    if (syms.length !== 1) return null;
    const ITER = syms[0], VALUES = ownData(ARGS, ITER), SPECIES = ownData(SYMBOL, 'species'), REPLACE = ownData(SYMBOL, 'replace');
    if (typeof VALUES !== 'function' || typeof SPECIES !== 'symbol' || typeof REPLACE !== 'symbol') return null;
    const ARRAY_PROTO = PROTO([]), OBJECT_PROTO = PROTO({}), STRING_PROTO = PROTO(''), REGEXP_PROTO = PROTO(/a/);
    const ITER_PROTO = PROTO(ARGS[ITER]()), SET_PROTO = ownData(SET, 'prototype'), MAP_PROTO = ownData(MAP, 'prototype');
    if (!SET_PROTO || !MAP_PROTO || ownData(ARRAY_PROTO, ITER) !== VALUES || ownData(ARRAY_PROTO, 'constructor') !== ARRAY) return null;
    // [object, key, its descriptor at load]: what the old finds, and the rest of each step, read through a prototype.
    // The first are functions held as data; Array's species and the RegExp flags are getters (a flag this engine
    // lacks, absent).
    const at = (o, k) => [o, k, GOPD(o, k)];
    const data = [at(G, 'String'), at(G, 'Set'), at(ARRAY_PROTO, 'find'), at(ARRAY_PROTO, 'flatMap'), at(ARRAY_PROTO, ITER),
      at(ARRAY, 'isArray'), at(ITER_PROTO, 'next'), at(STRING_PROTO, 'slice'), at(STRING_PROTO, 'replace'), at(SET_PROTO, 'add'),
      at(MAP_PROTO, 'get'), at(MAP_PROTO, 'set'), at(MAP_PROTO, 'has'), at(REGEXP_PROTO, 'exec'), at(REGEXP_PROTO, REPLACE),
      at(ARRAY_PROTO, 'constructor')];
    const getters = [at(ARRAY, SPECIES), at(REGEXP_PROTO, 'flags'), at(REGEXP_PROTO, 'hasIndices'), at(REGEXP_PROTO, 'global'),
      at(REGEXP_PROTO, 'ignoreCase'), at(REGEXP_PROTO, 'multiline'), at(REGEXP_PROTO, 'dotAll'), at(REGEXP_PROTO, 'unicode'),
      at(REGEXP_PROTO, 'unicodeSets'), at(REGEXP_PROTO, 'sticky')];
    for (let i = 0; i < data.length; i++) { const d = data[i][2]; if (!d || !HAS_OWN(d, 'value') || typeof d.value !== 'function') return null; }
    for (let i = 0; i < getters.length; i++) {
      const d = getters[i][2];
      if (d ? HAS_OWN(d, 'value') || !HAS_OWN(d, 'get') || typeof d.get !== 'function' : i < 2) return null;
    }
    return { GOPD, HAS_OWN, PROTO, NAMES, SYMBOLS, IS_ARRAY, MAP, SET, STRING, ARRAY_PROTO, OBJECT_PROTO, keep: [data, getters] };
  } catch {
    return null;
  }
})();
const GOPD = SAFE ? SAFE.GOPD : null, HAS_OWN = SAFE ? SAFE.HAS_OWN : null, PROTO = SAFE ? SAFE.PROTO : null;
// The names read on the model, a section, a block, a stack's child or a plan row: none may come from Object.prototype.
const READ = ['sections', 'blocks', 'children', 'id', 'type', 'textHtml', 'html', 'sid', 'bid', 'index', 'to', 'from'];
// Two descriptors alike: each field read only when the descriptor holds it, so no Object.prototype getter runs.
const DESC = ['value', 'get', 'set', 'writable'];
const sameDesc = (a, b) => {
  if (!a || !b) return a === b;
  for (let i = 0; i < DESC.length; i++) {
    const k = DESC[i], h = HAS_OWN(a, k);
    if (h !== HAS_OWN(b, k) || (h && a[k] !== b[k])) return false;
  }
  return true;
};
const noIndexKeys = (o) => {
  const keys = SAFE.NAMES(o);
  for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (`${k >>> 0}` === k && k !== '4294967295') return false; }
  return true;
};
// The bare names String and Set the rest of each step reads must be the global ones: a script's let String or let Set
// would be read in their place. Read only once globalThis holds them as data, so no getter runs; a let not yet set
// throws, and that is a no.
const bareNames = () => { try { return String === SAFE.STRING && Set === SAFE.SET; } catch { return false; } };
function pristine() {
  if (!SAFE) return false;
  for (let j = 0; j < 2; j++) {
    const keep = SAFE.keep[j];
    for (let i = 0; i < keep.length; i++) if (!sameDesc(GOPD(keep[i][0], keep[i][1]), keep[i][2])) return false;
  }
  if (PROTO(SAFE.ARRAY_PROTO) !== SAFE.OBJECT_PROTO || PROTO(SAFE.OBJECT_PROTO) !== null) return false;
  for (let i = 0; i < READ.length; i++) if (GOPD(SAFE.OBJECT_PROTO, READ[i])) return false;
  return bareNames() && noIndexKeys(SAFE.ARRAY_PROTO) && noIndexKeys(SAFE.OBJECT_PROTO);
}
// field: a plain object's own data value at k, undefined when it has no own k, NO when k is an accessor.
const NO = {};
const plainObject = (o) => typeof o === 'object' && o !== null && (PROTO(o) === SAFE.OBJECT_PROTO || PROTO(o) === null);
const field = (o, k) => { const d = GOPD(o, k); return !d ? undefined : HAS_OWN(d, 'value') ? d.value : NO; };
const falsy = (v) => !v && typeof v !== 'function' && (typeof v !== 'object' || v === null);
// A plain array's items, or null: not a subclass, no hole, no accessor item, no own key but its items and length.
function itemsOf(v) {
  if (!SAFE.IS_ARRAY(v) || PROTO(v) !== SAFE.ARRAY_PROTO) return null;
  const n = field(v, 'length');
  if (typeof n !== 'number' || SAFE.NAMES(v).length + SAFE.SYMBOLS(v).length !== n + 1) return null;
  const out = [];
  for (let i = 0; i < n; i++) { const d = GOPD(v, i); if (!d || !HAS_OWN(d, 'value')) return null; out[i] = d.value; }
  return out;
}
// What `v || []` finds over: [] for a falsy primitive, a plain array's items, else null.
const listOf = (v) => (falsy(v) ? [] : itemsOf(v));
const dataOnly = (o, keys) => { for (let i = 0; i < keys.length; i++) if (field(o, keys[i]) === NO) return false; return true; };
const BLOCK = ['id', 'type', 'textHtml', 'html', 'children'], ROW = ['sid', 'bid', 'index', 'to', 'from'];
// A block or stack child as the old find read it: a plain object, every name read on it an own value or not there.
const blockOk = (b) => plainObject(b) && dataOnly(b, BLOCK);
// A map of each list item's id to its first place, NaN left out (=== never meets it); -0 and 0 meet, as with ===.
// Gives true when k was new.
const putFirst = (map, k, v) => { if (k !== k || map.has(k)) return false; map.set(k, v); return true; };

// The row lookups for a plan of plain rows, or null so the old finds run for every row: with no rows (the old finds then
// read nothing), a changed built-in, a row that is not a plain object of own values, or a row whose to is an object (its
// toString would run in the middle of a step). look(p) gives { s, b } as the old finds would, or NO, from which row on
// the old finds run: when the model, a section or a block list is not plain data (a getter, a hole, a class instance, a
// null or primitive item, a list that is not a plain array). Nothing here runs page code, so stopping at any row is safe.
// Each list is read once in all, however many sections or stacks share it: the sections; each blocks list, into each
// id's first block and each children list's first stack; each children list, into each id's first child, and for each
// id the children lists that hold it. A block is then the first of the blocks' own match and each holding list's first
// child, placed by its first stack (a stack's children come right after it, as the old flatMap laid them out): found by
// walking the shorter of the blocks list's stacks (in order) and the id's holding lists, once per blocks list and id.
// The maps keyed by a list itself are what keep a shared list from being read twice; no other set of seen lists is kept.
function lookups(model, plan) {
  if (!pristine()) return null;
  const rows = listOf(plan);
  if (!rows || !rows.length) return null;
  for (let i = 0; i < rows.length; i++) {
    const p = rows[i];
    if (!plainObject(p) || !dataOnly(p, ROW)) return null;
    const to = field(p, 'to');
    if (to !== null && (typeof to === 'object' || typeof to === 'function')) return null;
  }
  const MAP = SAFE.MAP;
  let secs = null, secAt = null, dead = false;
  const lists = new MAP(), kidsOf = new MAP(), holders = new MAP();
  const sections = () => {
    if (model != null && !plainObject(model)) return false;
    const sv = model == null ? undefined : field(model, 'sections');
    secs = sv === NO ? null : listOf(sv);
    if (!secs) return false;
    secAt = new MAP();
    for (let i = 0; i < secs.length; i++) {
      if (!plainObject(secs[i]) || !dataOnly(secs[i], ['id', 'blocks'])) return false;
      putFirst(secAt, field(secs[i], 'id'), i);
    }
    return true;
  };
  // A children list as { items, at } (each id's first child), or null when it is not plain.
  const kids = (c) => {
    if (kidsOf.has(c)) return kidsOf.get(c);
    const items = itemsOf(c);
    let out = items && { items, at: new MAP() };
    const ids = [];
    for (let i = 0; out && i < items.length; i++) {
      if (!blockOk(items[i])) { out = null; break; }
      const id = field(items[i], 'id');
      if (putFirst(out.at, id, i)) ids[ids.length] = id;
    }
    kidsOf.set(c, out);
    for (let i = 0; out && i < ids.length; i++) { const h = holders.get(ids[i]); if (h) h[h.length] = out; else holders.set(ids[i], [out]); }
    return out;
  };
  // A blocks list as { blocks, at, stack, stacks, memo }: each id's first block, each children list's first stack, those
  // children lists in the order of their first stacks, and each id asked already with its block. Null when not plain.
  const blocksOf = (bv) => {
    if (lists.has(bv)) return lists.get(bv);
    const blocks = itemsOf(bv);
    let out = blocks && { blocks, at: new MAP(), stack: new MAP(), stacks: [], memo: new MAP() };
    for (let j = 0; out && j < blocks.length; j++) {
      const b = blocks[j];
      if (!blockOk(b)) { out = null; break; }
      const c = field(b, 'children');
      putFirst(out.at, field(b, 'id'), j);
      if (falsy(c)) continue;
      const k = kids(c);
      if (!k) { out = null; break; }
      if (!out.stack.has(k)) { out.stack.set(k, j); out.stacks[out.stacks.length] = k; }
    }
    lists.set(bv, out);
    return out;
  };
  return (p) => {
    if (dead || (!secs && !sections())) { dead = true; return NO; }
    const k = secs.length ? secAt.get(field(p, 'sid')) : undefined;
    if (k === undefined) return { s: undefined, b: undefined };
    const s = secs[k], bv = field(s, 'blocks');
    if (falsy(bv)) return { s, b: undefined };
    const got = blocksOf(bv);
    if (!got) { dead = true; return NO; }
    const id = field(p, 'bid');
    if (got.memo.has(id)) return { s, b: got.memo.get(id) };
    const j = got.at.get(id), hs = holders.get(id), sts = got.stacks;
    let at = j === undefined ? Infinity : j, b = j === undefined ? undefined : got.blocks[j];
    // A child comes after its stack, so it wins only from a stack before the block that matched.
    if (hs && hs.length < sts.length) {
      for (let i = 0; i < hs.length; i++) {
        const st = got.stack.get(hs[i]);
        if (st !== undefined && st < at) { at = st; b = hs[i].items[hs[i].at.get(id)]; }
      }
    } else if (hs) {
      for (let i = 0; i < sts.length; i++) { // in order of first stack: the first that holds the id is the earliest
        const st = got.stack.get(sts[i]);
        if (st >= at) break;
        if (sts[i].at.has(id)) { b = sts[i].items[sts[i].at.get(id)]; break; }
      }
    }
    got.memo.set(id, b);
    return { s, b };
  };
}

// Applies a plan to the model's Text blocks (a stack's blocks too). Gives the ids of the sections it changed.
export function applyHeadingFixes(model, plan) {
  const changed = new Set();
  let look = lookups(model, plan);
  for (const p of plan || []) {
    let s, b, got = look ? look(p) : NO;
    if (got !== NO) ({ s, b } = got);
    else {
      look = null;
      s = (model?.sections || []).find((x) => x.id === p.sid);
      b = (s?.blocks || []).flatMap((x) => [x, ...(x.children || [])]).find((x) => x.id === p.bid);
    }
    if (!b || b.type !== 'text' || b.textHtml != null || typeof b.html !== 'string') continue;
    const next = fixHeadingHtml(b.html, p.index, p.to, p.from);
    if (next !== b.html) { b.html = next; changed.add(s.id); }
  }
  return [...changed];
}
