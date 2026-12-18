// A copied block gets the id it is given; each child in it gets that id with its place after it,
// so no id in the copy matches its source's or another copy's (S3.json children).
export function renewIds(block, id) {
  block.id = id;
  delete block.locked; // a copy comes unlocked (block-lock.js)
  (block.children || []).forEach((c, n) => renewIds(c, `${id}-${n}`));
  return block;
}

// A copied section (Duplicate Section, a Saved section, one from Other Pages, Copy to Page) gets a new id, its blocks new
// ids, and a free Anchor Link: 'about' on a page that has it becomes 'about-2', then 'about-3', so #about still reaches
// the first section and the page never has two elements with one id (anchorClash, link-suggest.js).
const renewSection = (section, newId) => {
  section.id = newId();
  delete section.locked; // a copy comes unlocked (section-lock.js)
  for (const b of section.blocks || []) renewIds(b, `yui_copy_${newId()}`);
};
function freeAnchor(section, sections) {
  if (section.anchor) {
    const taken = new Set(sections.map((s) => s.anchor).filter(Boolean));
    if (taken.has(section.anchor)) {
      let n = 2;
      while (taken.has(`${section.anchor}-${n}`)) n++;
      section.anchor = `${section.anchor}-${n}`;
    }
  }
}
export function copySectionIds(section, sections, newId) {
  renewSection(section, newId);
  freeAnchor(section, sections);
  return section;
}

// The built-ins freeAnchor and the copy around it call, and those sectionCopies calls in its place, as found when this
// file loads: each a data property holding a function whose own text names it and reads [native code]. Every global is
// read from globalThis as a data property, not by its bare name, and only plain loops and indexes read them, so no
// changed method or getter runs on the way, and a script's let Map = undefined cannot stop the file loading: anything
// that throws here leaves found false, and every copy then goes main's way. Read as they are, unchecked: globalThis,
// Object, Object.getOwnPropertyDescriptor and Object.hasOwn, which reach the rest. What this cannot tell from in one
// realm, before the file loads: another native of the same name put in its place (TypedArray's map on Array's), one of
// those four, Function.prototype.toString or Reflect.apply changed to lie, or a getter put at one of those four.
let found = false, GLOBAL, own, hasOwn, getPrototypeOf, apply, fnText, json, ARRAY, BOOLEAN, SET, MAP, OBJECT, ARRAY_PROTO,
  OBJECT_PROTO, SPECIES, species, NATIVES = [];
// The text an engine gives its own function, its white space runs made one space (Firefox and Safari break it over
// lines), or '' when Function.prototype.toString is not its own.
const said = (f) => {
  let t, out = '', gap = false;
  try { t = apply(fnText, f, []); } catch { return ''; }
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === ' ' || c === '\n' || c === '\t' || c === '\r') gap = true;
    else { if (gap) out += ' '; out += c; gap = false; }
  }
  return out;
};
const nativeNamed = (f, name) => typeof f === 'function' && said(fnText) === 'function toString() { [native code] }'
  && said(f) === `function ${name}() { [native code] }`;
const valueOf = (on, key) => {
  if (on === null || (typeof on !== 'object' && typeof on !== 'function')) return undefined;
  const d = own(on, key);
  return d && hasOwn(d, 'value') ? d.value : undefined;
};
try {
  const g = (GLOBAL = globalThis), O = Object; // the one read of globalThis: the checks after load use GLOBAL
  own = O.getOwnPropertyDescriptor;
  hasOwn = O.hasOwn;
  OBJECT = valueOf(g, 'Object');
  getPrototypeOf = valueOf(OBJECT, 'getPrototypeOf');
  const defineProperty = valueOf(OBJECT, 'defineProperty'), FUNCTION = valueOf(g, 'Function'), SYMBOL = valueOf(g, 'Symbol');
  apply = valueOf(valueOf(g, 'Reflect'), 'apply');
  fnText = valueOf(valueOf(FUNCTION, 'prototype'), 'toString');
  const ITER = valueOf(SYMBOL, 'iterator'), TAG = valueOf(SYMBOL, 'toStringTag');
  SPECIES = valueOf(SYMBOL, 'species');
  ARRAY = valueOf(g, 'Array'); BOOLEAN = valueOf(g, 'Boolean'); SET = valueOf(g, 'Set'); MAP = valueOf(g, 'Map');
  json = valueOf(g, 'JSON');
  ARRAY_PROTO = valueOf(ARRAY, 'prototype'); OBJECT_PROTO = valueOf(OBJECT, 'prototype');
  const SET_PROTO = valueOf(SET, 'prototype'), MAP_PROTO = valueOf(MAP, 'prototype');
  const values = valueOf(ARRAY_PROTO, ITER);
  const ok = O === OBJECT && typeof apply === 'function' && typeof getPrototypeOf === 'function' && typeof ITER === 'symbol'
    && typeof SPECIES === 'symbol' && typeof TAG === 'symbol' && nativeNamed(OBJECT, 'Object') && nativeNamed(apply, 'apply')
    && nativeNamed(getPrototypeOf, 'getPrototypeOf') && nativeNamed(defineProperty, 'defineProperty') && nativeNamed(values, 'values')
    && !!json && typeof json === 'object' && valueOf(json, TAG) === 'JSON';
  const ITERATOR = ok ? getPrototypeOf(apply(values, [], [])) : null;
  NATIVES = [
    [ARRAY_PROTO, 'map', 'map'], [ARRAY_PROTO, 'filter', 'filter'], [ARRAY_PROTO, 'push', 'push'], [ARRAY_PROTO, ITER, 'values'],
    [ITERATOR, 'next', 'next'], [ARRAY_PROTO, 'constructor', 'Array'], [g, 'Array', 'Array'], [g, 'Boolean', 'Boolean'],
    [g, 'Set', 'Set'], [g, 'Map', 'Map'], [g, 'Object', 'Object'], [SET_PROTO, 'add', 'add'], [SET_PROTO, 'has', 'has'],
    [MAP_PROTO, 'get', 'get'], [MAP_PROTO, 'set', 'set'], [json, 'parse', 'parse'], [json, 'stringify', 'stringify'],
  ];
  let all = ok;
  for (let i = 0; i < NATIVES.length; i++) {
    const row = NATIVES[i], v = valueOf(row[0], row[1]);
    if (!nativeNamed(v, row[2])) all = false;
    // A row's fourth place is defined, not set: setting it would ask a prototype's [3], which code outside could hold.
    // The descriptor has no prototype, so no inherited get or set is read from it.
    if (ok) defineProperty(row, 3, { __proto__: null, value: v, writable: true, enumerable: true, configurable: true });
  }
  const sd = ok ? own(ARRAY, SPECIES) : undefined;
  species = sd && hasOwn(sd, 'get') ? sd.get : undefined;
  found = all && nativeNamed(species, 'get [Symbol.species]');
} catch { found = false; }
// The prototype chains a section and the list read through: Array.prototype on Object.prototype, then nothing.
const chains = () => getPrototypeOf(ARRAY_PROTO) === OBJECT_PROTO && getPrototypeOf(OBJECT_PROTO) === null;
// The bare names main's walk and this file call (a script's let Boolean or let JSON shadows the global for them, while
// globalThis.Boolean stays the engine's): each must still be the one found. Read only once globalThis holds each as the
// data property found, so no getter there runs; a name not yet set throws, and is not taken.
const names = () => {
  try { return Boolean === BOOLEAN && JSON === json && Set === SET && Map === MAP && Array === ARRAY && Object === OBJECT; } catch { return false; }
};
if (found && !names()) found = false;
// Whether those built-ins, the JSON object and the bare names are still the ones found, the chains are as they were,
// and no prototype gives a section an Anchor Link: then the walk below calls nothing main's walk would not, and skips
// no call it makes.
const pristine = () => {
  if (!found || valueOf(GLOBAL, 'JSON') !== json) return false;
  for (let i = 0; i < NATIVES.length; i++) {
    const row = NATIVES[i];
    if (valueOf(row[0], row[1]) !== row[3]) return false;
  }
  if (!chains() || !names()) return false;
  const d = own(ARRAY, SPECIES);
  return !!d && hasOwn(d, 'get') && d.get === species && !own(OBJECT_PROTO, 'anchor') && !own(ARRAY_PROTO, 'anchor');
};
// Whether putting a value at index at of a list asks a prototype, which would hand code outside the list.
const hooked = (at) => { const k = `${at}`; return !chains() || !!(own(OBJECT_PROTO, k) || own(ARRAY_PROTO, k)); };

// A deep copy of sections (as JSON reads them), each copied as copySectionIds(s, sections, newId) copies it and then put on
// sections, in order: the new list. Each copy read every copy before it for the taken Anchor Links, and 'about' walked
// from about-2 again, so many sections took the square of their count. The taken links are now one Set that only grows,
// and each link's next number is kept: every lower about-n was taken when it was passed and stays taken, so the walk
// goes on there and picks the same link.
// That holds only while no code outside holds a copy or the list, since it could change an earlier link. So each place
// where code outside could be handed one (or where main calls a built-in the new walk does not) is checked just before
// it, with nothing run in between: a hook that removes itself afterwards is still seen. JSON and the list's iterator
// before the copy; push before each section; the section itself before newId first runs (a number, text or true, or
// an object without its own id and blocks, which an inherited setter or getter would be handed, as no real section is);
// the built-ins and an inherited Anchor Link before the link is read; the index push will set before it does. From the
// first place that fails, each section is walked as main walks it, and main's code makes the same calls it made.
export function sectionCopies(list, newId) {
  const sections = [];
  let fast = pristine(), taken = null, next = null;
  list = JSON.parse(JSON.stringify(list)); // JSON.parse is read before stringify runs any toJSON or getter
  if (fast && !pristine()) fast = false; // before for...of asks for the list's iterator
  const copy = (s) => {
    if (fast && (s === null || typeof s !== 'object' || !hasOwn(s, 'id') || !hasOwn(s, 'blocks'))) fast = false;
    renewSection(s, newId);
    if (fast && !pristine()) fast = false;
    if (!fast) freeAnchor(s, sections);
    else {
      if (!taken) { taken = new Set(); next = new Map(); }
      // Only a string, number or boolean is ever taken: JSON gives every object anew.
      if (s.anchor) {
        if (taken.has(s.anchor)) {
          const base = `${s.anchor}`;
          let n = next.get(base) ?? 2;
          while (taken.has(`${base}-${n}`)) n++;
          next.set(base, n + 1);
          s.anchor = `${base}-${n}`;
        }
        taken.add(s.anchor);
      }
    }
    if (fast && hooked(sections.length)) fast = false; // push hands the list to that hook next
    return s;
  };
  for (const s of list) {
    if (fast && !pristine()) fast = false; // push is read next, before the copy is made, as main reads it
    sections.push(copy(s));
  }
  return sections;
}
