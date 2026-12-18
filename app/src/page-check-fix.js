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
// with rows times blocks. A model and plan of plain data are now read once into maps of each id's first section and block.
// Anything that could run page code, or tell the two apart, takes the old finds: see plainPlan below.
// Built-ins as they were at load, each read by its descriptor so no getter runs and nothing is called but these Object
// functions. Object is the one bare name read (a descriptor needs it), and it must be globalThis's own data Object.
// Array.prototype[Symbol.iterator] must be the intrinsic values a strict arguments object holds as its own, so a patch
// made before load is seen too. Nothing is written to an array here at load.
const G = globalThis, OBJ = Object;
const GOPD = OBJ.getOwnPropertyDescriptor, HAS_OWN = OBJ.hasOwn, PROTO = OBJ.getPrototypeOf, SYMBOLS = OBJ.getOwnPropertySymbols;
const ownData = (o, k) => { const d = o == null ? undefined : GOPD(o, k); return d && HAS_OWN(d, 'value') ? d.value : undefined; };
const SAFE = (() => {
  if (typeof GOPD !== 'function' || typeof HAS_OWN !== 'function' || typeof PROTO !== 'function' || typeof SYMBOLS !== 'function') return null;
  if (ownData(G, 'Object') !== OBJ) return null;
  const REFLECT = ownData(G, 'Reflect'), ARRAY = ownData(G, 'Array'), SET = ownData(G, 'Set'), MAP = ownData(G, 'Map'), SYMBOL = ownData(G, 'Symbol');
  const APPLY = ownData(REFLECT, 'apply'), KEYS = ownData(REFLECT, 'ownKeys'), IS_ARRAY = ownData(ARRAY, 'isArray');
  if (typeof APPLY !== 'function' || typeof KEYS !== 'function' || typeof IS_ARRAY !== 'function' || typeof SET !== 'function' || typeof MAP !== 'function') return null;
  const ARGS = (function () { return arguments; })(), syms = SYMBOLS(ARGS);
  if (syms.length !== 1) return null;
  const ITER = syms[0], VALUES = ownData(ARGS, ITER), SPECIES = ownData(SYMBOL, 'species'), REPLACE = ownData(SYMBOL, 'replace');
  if (typeof VALUES !== 'function' || typeof SPECIES !== 'symbol' || typeof REPLACE !== 'symbol') return null;
  const ARRAY_PROTO = PROTO([]), OBJECT_PROTO = PROTO({}), STRING_PROTO = PROTO(''), REGEXP_PROTO = PROTO(/a/);
  const ITER_PROTO = PROTO(APPLY(VALUES, [], [])), SET_PROTO = ownData(SET, 'prototype'), MAP_PROTO = ownData(MAP, 'prototype');
  if (!SET_PROTO || !MAP_PROTO || ownData(ARRAY_PROTO, ITER) !== VALUES || ownData(ARRAY_PROTO, 'constructor') !== ARRAY) return null;
  // [object, key, its descriptor at load]: what the old finds, and the rest of each step, read through a prototype. The
  // first are functions held as data; Array's species and the RegExp flags are getters (a flag this engine lacks, absent).
  const at = (o, k) => [o, k, GOPD(o, k)];
  const data = [at(G, 'String'), at(G, 'Set'), at(G, 'Map'), at(ARRAY_PROTO, 'find'), at(ARRAY_PROTO, 'flatMap'),
    at(ARRAY_PROTO, ITER), at(ARRAY, 'isArray'), at(ITER_PROTO, 'next'), at(STRING_PROTO, 'slice'),
    at(STRING_PROTO, 'replace'), at(SET_PROTO, 'add'), at(MAP_PROTO, 'get'), at(MAP_PROTO, 'set'), at(MAP_PROTO, 'has'),
    at(REGEXP_PROTO, 'exec'), at(REGEXP_PROTO, REPLACE), at(ARRAY_PROTO, 'constructor')];
  const getters = [at(ARRAY, SPECIES), at(REGEXP_PROTO, 'flags'), at(REGEXP_PROTO, 'hasIndices'), at(REGEXP_PROTO, 'global'),
    at(REGEXP_PROTO, 'ignoreCase'), at(REGEXP_PROTO, 'multiline'), at(REGEXP_PROTO, 'dotAll'), at(REGEXP_PROTO, 'unicode'),
    at(REGEXP_PROTO, 'unicodeSets'), at(REGEXP_PROTO, 'sticky')];
  for (let i = 0; i < data.length; i++) { const d = data[i][2]; if (!d || !HAS_OWN(d, 'value') || typeof d.value !== 'function') return null; }
  for (let i = 0; i < getters.length; i++) { const d = getters[i][2]; if (d ? HAS_OWN(d, 'value') || typeof d.get !== 'function' : i < 2) return null; }
  const keep = [data, getters];
  return { ARRAY_PROTO, OBJECT_PROTO, KEYS, IS_ARRAY, keep };
})();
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
  const keys = SAFE.KEYS(o);
  for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (typeof k === 'string' && `${k >>> 0}` === k && k !== '4294967295') return false; }
  return true;
};
function pristine() {
  if (!SAFE) return false;
  for (let j = 0; j < 2; j++) {
    const keep = SAFE.keep[j];
    for (let i = 0; i < keep.length; i++) if (!sameDesc(GOPD(keep[i][0], keep[i][1]), keep[i][2])) return false;
  }
  if (PROTO(SAFE.ARRAY_PROTO) !== SAFE.OBJECT_PROTO || PROTO(SAFE.OBJECT_PROTO) !== null) return false;
  for (let i = 0; i < READ.length; i++) if (GOPD(SAFE.OBJECT_PROTO, READ[i])) return false;
  return noIndexKeys(SAFE.ARRAY_PROTO) && noIndexKeys(SAFE.OBJECT_PROTO);
}
// field: a plain object's own data value at k, undefined when it has no own k, NO when k is an accessor.
const NO = {};
const plainObject = (o) => typeof o === 'object' && o !== null && (PROTO(o) === SAFE.OBJECT_PROTO || PROTO(o) === null);
const field = (o, k) => { const d = GOPD(o, k); return !d ? undefined : HAS_OWN(d, 'value') ? d.value : NO; };
// What `v || []` finds over as a plain array's items: [] for a falsy primitive; null for anything that is not a plain
// array (a subclass, a hole, an accessor item, any own key but its items and length) or not falsy.
function listOf(v) {
  if (!v && typeof v !== 'function' && (typeof v !== 'object' || v === null)) return [];
  if (!SAFE.IS_ARRAY(v) || PROTO(v) !== SAFE.ARRAY_PROTO) return null;
  const n = field(v, 'length');
  if (typeof n !== 'number' || SAFE.KEYS(v).length !== n + 1) return null;
  const out = [];
  for (let i = 0; i < n; i++) { const d = GOPD(v, i); if (!d || !HAS_OWN(d, 'value')) return null; out[i] = d.value; }
  return out;
}
const dataOnly = (o, keys) => { for (let i = 0; i < keys.length; i++) if (field(o, keys[i]) === NO) return false; return true; };
const BLOCK = ['id', 'type', 'textHtml', 'html', 'children'], ROW = ['sid', 'bid', 'index', 'to', 'from'];
// A block or stack child as the old find read it: a plain object, every name read on it an own value or not there.
const blockOk = (b) => plainObject(b) && dataOnly(b, BLOCK);

// The sections, and each section's blocks with their stacks' children in the order the old flatMap laid them out, or null
// so the old finds run. Null when anything there could run page code or be told apart (a getter, a hole, a class
// instance, a primitive or null in a list, a list that is not a plain array, a changed built-in, a row's to that is an
// object: its toString would run in the middle of a step) and when the model is not a plain object.
function plainPlan(model, plan) {
  if (!pristine()) return null;
  const rows = listOf(plan);
  if (!rows) return null;
  for (let i = 0; i < rows.length; i++) {
    const p = rows[i];
    if (!plainObject(p) || !dataOnly(p, ROW)) return null;
    const to = field(p, 'to');
    if (to !== null && (typeof to === 'object' || typeof to === 'function')) return null;
  }
  if (model != null && !plainObject(model)) return null;
  const sv = model == null ? undefined : field(model, 'sections'), secs = sv === NO ? null : listOf(sv);
  if (!secs) return null;
  const flat = [];
  for (let i = 0; i < secs.length; i++) {
    const s = secs[i];
    if (!plainObject(s) || !dataOnly(s, ['id', 'blocks'])) return null;
    const blocks = listOf(field(s, 'blocks'));
    if (!blocks) return null;
    const list = [];
    for (let j = 0; j < blocks.length; j++) {
      const b = blocks[j];
      if (!blockOk(b)) return null;
      const kids = listOf(field(b, 'children'));
      if (!kids) return null;
      list[list.length] = b;
      for (let c = 0; c < kids.length; c++) { if (!blockOk(kids[c])) return null; list[list.length] = kids[c]; }
    }
    flat[i] = list;
  }
  return { secs, flat };
}
// The place of the first of list whose id is === id, from a map built on the first ask. A NaN id is left out of the map
// (=== never meets it); -0 and 0 meet, as with ===.
function firstAt(list) {
  let map = null;
  return (id) => {
    if (!map) {
      map = new Map();
      for (let i = 0; i < list.length; i++) { const k = field(list[i], 'id'); if (k === k && !map.has(k)) map.set(k, i); }
    }
    return map.get(id);
  };
}

// Applies a plan to the model's Text blocks (a stack's blocks too). Gives the ids of the sections it changed.
export function applyHeadingFixes(model, plan) {
  const changed = new Set();
  const fast = plainPlan(model, plan), secAt = fast && firstAt(fast.secs), blockAt = [];
  for (const p of plan || []) {
    let s, b;
    if (fast) {
      const k = fast.secs.length ? secAt(field(p, 'sid')) : undefined;
      s = k === undefined ? undefined : fast.secs[k];
      if (k !== undefined && !blockAt[k]) blockAt[k] = firstAt(fast.flat[k]);
      const j = k === undefined ? undefined : blockAt[k](field(p, 'bid'));
      b = j === undefined ? undefined : fast.flat[k][j];
    } else {
      s = (model?.sections || []).find((x) => x.id === p.sid);
      b = (s?.blocks || []).flatMap((x) => [x, ...(x.children || [])]).find((x) => x.id === p.bid);
    }
    if (!b || b.type !== 'text' || b.textHtml != null || typeof b.html !== 'string') continue;
    const next = fixHeadingHtml(b.html, p.index, p.to, p.from);
    if (next !== b.html) { b.html = next; changed.add(s.id); }
  }
  return [...changed];
}
