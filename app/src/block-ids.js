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
// file loads: each a data property holding a function whose own text names it and reads [native code]. Only plain loops
// and indexes read them here, so no changed method runs on the way. What this cannot tell from in one realm, before the
// file loads: another native of the same name put in its place (TypedArray's map on Array's), or a
// Function.prototype.toString, Object.getOwnPropertyDescriptor or Object.hasOwn changed to lie.
const { getOwnPropertyDescriptor: own, getPrototypeOf, hasOwn } = Object, { apply } = Reflect;
const fnText = Function.prototype.toString;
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
const valueOf = (on, key) => { const d = on && own(on, key); return d && hasOwn(d, 'value') ? d.value : undefined; };
const values = valueOf(Array.prototype, Symbol.iterator);
const ITERATOR = nativeNamed(values, 'values') ? getPrototypeOf(apply(values, [], [])) : null;
const json = valueOf(globalThis, 'JSON'), JSON_OK = !!json && typeof json === 'object' && valueOf(json, Symbol.toStringTag) === 'JSON';
const NATIVES = [
  [Array.prototype, 'map', 'map'], [Array.prototype, 'filter', 'filter'], [Array.prototype, 'push', 'push'],
  [Array.prototype, Symbol.iterator, 'values'], [ITERATOR, 'next', 'next'], [Array.prototype, 'constructor', 'Array'],
  [globalThis, 'Array', 'Array'], [globalThis, 'Boolean', 'Boolean'], [globalThis, 'Set', 'Set'], [globalThis, 'Map', 'Map'],
  [Set.prototype, 'add', 'add'], [Set.prototype, 'has', 'has'], [Map.prototype, 'get', 'get'], [Map.prototype, 'set', 'set'],
  [JSON_OK ? json : null, 'parse', 'parse'], [JSON_OK ? json : null, 'stringify', 'stringify'],
];
let found = JSON_OK;
for (let i = 0; i < NATIVES.length; i++) {
  const row = NATIVES[i], v = valueOf(row[0], row[1]);
  if (nativeNamed(v, row[2])) row[3] = v; else found = false;
}
const speciesDesc = own(Array, Symbol.species), species = speciesDesc && hasOwn(speciesDesc, 'get') ? speciesDesc.get : undefined;
if (!nativeNamed(species, 'get [Symbol.species]')) found = false;
// What a section reads or writes that a prototype could answer: then code outside would be handed the copy.
const INHERITED = ['id', 'blocks', 'anchor'];
// Whether those built-ins are still the ones found, the JSON a copy uses is the one found, no section's id, blocks or
// Anchor Link would come from a prototype, and putting the next section at index at sets no prototype's property: then
// no code outside is handed a copy or the list, and nothing but the result tells sectionCopies from a loop of
// copySectionIds.
const pristine = (at) => {
  if (!found || valueOf(globalThis, 'JSON') !== json) return false;
  for (let i = 0; i < NATIVES.length; i++) {
    const row = NATIVES[i];
    if (valueOf(row[0], row[1]) !== row[3]) return false;
  }
  for (let i = 0; i < INHERITED.length; i++) if (own(Object.prototype, INHERITED[i]) || own(Array.prototype, INHERITED[i])) return false;
  const index = `${at}`;
  if (own(Object.prototype, index) || own(Array.prototype, index)) return false;
  const d = own(Array, Symbol.species);
  return !!d && hasOwn(d, 'get') && d.get === species;
};

// A deep copy of sections (as JSON reads them), each copied as copySectionIds(s, sections, newId) copies it and then put on
// sections, in order: the new list. Each copy read every copy before it for the taken Anchor Links, and 'about' walked
// from about-2 again, so many sections took the square of their count. The taken links are now one Set that only grows
// (newId never reaches the fresh copies, and JSON gives no copy twice), and each link's next number is kept: every lower
// about-n was taken when it was passed and stays taken, so the walk goes on there and picks the same link. Every section
// from the first one where a built-in that walk or the copy calls was changed, a prototype would answer for a section
// (newId may do either), or a section is not an object, is walked as before, so no call it makes is skipped and none is
// added.
export function sectionCopies(list, newId) {
  const sections = [];
  list = JSON.parse(JSON.stringify(list));
  let fast = true, taken = null, next = null;
  const copy = (s) => {
    renewSection(s, newId);
    // A section that is not an object (a number, text or true has no copy to keep) goes the old way from here on.
    if (fast && (s === null || typeof s !== 'object' || !pristine(sections.length))) fast = false;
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
    return s;
  };
  // push is read before the copy is made, as sections.push(copySectionIds(...)) reads it.
  for (const s of list) sections.push(copy(s));
  return sections;
}
