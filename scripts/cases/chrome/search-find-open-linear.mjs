// scripts/cases/chrome/search-find-open-linear.mjs: when a published page's search clears its marks, an accordion it
// opened is put back (bindSearchFind, search-find.js) in linear time. save kept the list's open items in was and the
// put-back asked was.includes(li) for each item, a scan of the open ones per item: 50,000 items all open took about
// 0.4 s, 100,000 about 1.7 s, 200,000 about 4.5 s (in Node). keepOpen answers each from a Set of was while that cannot
// differ from includes; otherwise includes is asked as before. Every answer, throw and logged call comes out as main's
// (main's save is copied in below). The helpers sit inside bindSearchFind, between its keep-open comments, so the page
// script carries them and nothing more runs when the module loads; this file reads them from there.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';
import { bindSearchFind, SEARCH_FIND_SCRIPT } from '../../../app/src/search-find.js';

const FILE = new URL('../../../app/src/search-find.js', import.meta.url);
const FIND = FILE.href;
const BLOCK_OF = (text) => { const a = text.indexOf('  // keep-open:start'), b = text.indexOf('  // keep-open:end'); return a >= 0 && b > a ? text.slice(a, b) : ''; };
const BLOCK = BLOCK_OF(readFileSync(FILE, 'utf8'));
const LOAD = (block) => new Function(`${block}\nreturn { searchOpenKit, keepOpen };`)();

// main's save for an accordion list, as it was before this change.
const OLD = `(ul, itemsOf, setOpen) => { const was = itemsOf(ul).filter((li) => li.hasAttribute('data-is-open')); return () => { for (const li of itemsOf(ul)) setOpen(li, was.includes(li)); }; }`;
// The new save: keepOpen with one kit for the page, read at its first save.
const NEW = `(() => { let k; const kitOf = () => (k === undefined ? (k = H.searchOpenKit()) : k); return (ul, itemsOf, setOpen) => H.keepOpen(ul, itemsOf, setOpen, kitOf); })`;

// One run: each list saved in turn, then put back last first (as clear does), with the row's between hook in the middle.
// What came back (or was thrown), every logged call, and each item's open state at the end. setOpen and itemsOf are
// bindSearchFind's. SCENARIO is source text so the child Nodes below run the very same rows.
const SCENARIO = `(make, side) => {
  const log = [], f = make(log), out = [], puts = [];
  const setOpen = (li, on) => {
    if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
    li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
  };
  const itemsOf = (ul) => [...ul.children].filter((li) => li.matches('.accordion-item'));
  const save = side();
  const said = (e) => ({ e: e?.constructor?.name, m: String(e?.message) });
  for (const ul of f.uls) { try { puts.push(save(ul, itemsOf, setOpen)); out.push('saved'); } catch (e) { out.push(said(e)); } }
  f.between?.();
  for (const put of puts.reverse()) { try { put(); out.push('put'); } catch (e) { out.push(said(e)); } }
  f.done?.();
  return { out, log, states: (f.items || []).map((li) => li.state) };
}`;
const run = (0, eval)(SCENARIO);

// An accordion item: each call it gets is logged. kind 'other' is a child that is no item; on.set runs at each setAttribute.
const item = (log, name, open, on = {}) => {
  const at = new Map(open ? [['data-is-open', 'true']] : []), t = { setAttribute: (k, v) => log.push(`${name} target ${k}=${v}`) };
  return {
    matches(q) { log.push(`${name} matches ${q}`); on.matches?.(); return on.kind !== 'other'; },
    hasAttribute(k) { log.push(`${name} has ${k}`); on.has?.(); return at.has(k); },
    setAttribute(k, v) { log.push(`${name} set ${k}=${v}`); at.set(k, String(v)); on.set?.(); },
    removeAttribute(k) { log.push(`${name} remove ${k}`); at.delete(k); },
    querySelector(q) { log.push(`${name} find ${q}`); return on.bare ? null : t; },
    get state() { return at.has('data-is-open'); },
  };
};
const items = (log, n, open, on) => Array.from({ length: n }, (_, i) => item(log, `i${i}`, open(i), on?.(i)));
const list = (kids) => ({ children: kids });
const logged = (log, name, o) => new Proxy(o, {
  get(t, k, r) { log.push(`${name} get ${String(k)}`); return Reflect.get(t, k, r); },
  has(t, k) { log.push(`${name} has ${String(k)}`); return Reflect.has(t, k); },
  getOwnPropertyDescriptor(t, k) { log.push(`${name} gopd ${String(k)}`); return Reflect.getOwnPropertyDescriptor(t, k); },
  ownKeys(t) { log.push(`${name} keys`); return Reflect.ownKeys(t); },
});

// Fixed rows, none of which changes a built-in (those run in the child Nodes only).
const ROWS = {
  'all open': (log) => { const k = items(log, 5, () => true); return { uls: [list(k)], items: k, between: () => { for (const li of k) li.removeAttribute('data-is-open'); } }; },
  'none open, opened by the search': (log) => { const k = items(log, 4, () => false); return { uls: [list(k)], items: k, between: () => { k[2].setAttribute('data-is-open', 'true'); } }; },
  'some open, some shut': (log) => { const k = items(log, 7, (i) => i % 3 === 0); return { uls: [list(k)], items: k, between: () => { k[1].setAttribute('data-is-open', 'true'); k[0].removeAttribute('data-is-open'); } }; },
  'children that are no items': (log) => { const k = items(log, 6, (i) => i < 4, (i) => (i % 2 ? { kind: 'other' } : {})); return { uls: [list(k)], items: k }; },
  'an item twice among the children': (log) => { const k = items(log, 3, (i) => i === 1); return { uls: [list([k[0], k[1], k[2], k[1], k[0]])], items: k }; },
  'an item with no title': (log) => { const k = items(log, 3, (i) => i !== 1, (i) => ({ bare: i === 0 })); return { uls: [list(k)], items: k }; },
  'no children': () => ({ uls: [list([])], items: [] }),
  'an item added before the put-back': (log) => { const k = items(log, 3, () => true), ul = list([...k]); const late = item(log, 'late', true); return { uls: [ul], items: [...k, late], between: () => { ul.children.push(late); } }; },
  'an item taken out before the put-back': (log) => { const k = items(log, 4, () => true), ul = list([...k]); return { uls: [ul], items: k, between: () => { ul.children.splice(1, 1); } }; },
  'items moved before the put-back': (log) => { const k = items(log, 5, (i) => i < 3), ul = list([...k]); return { uls: [ul], items: k, between: () => { ul.children.reverse(); } }; },
  'an item added while the put-back runs': (log) => {
    const ul = list([]), late = item(log, 'late', false);
    const k = items(log, 3, () => true, (i) => (i === 0 ? { set: () => { if (!ul.children.includes(late)) ul.children.push(late); } } : {}));
    ul.children.push(...k);
    return { uls: [ul], items: [...k, late] };
  },
  'an item that throws at has': (log) => { const k = items(log, 3, () => true, (i) => (i === 1 ? { has: () => { throw new RangeError('no has'); } } : {})); return { uls: [list(k)], items: k }; },
  'an item that throws at set': (log) => { let n = 0; const k = items(log, 4, () => true, (i) => (i === 2 ? { set: () => { if (n++) throw new TypeError('no set'); } } : {})); return { uls: [list(k)], items: k }; },
  'a list with no children throws': () => ({ uls: [{}], items: [] }),
  'children that throw': () => { const ul = {}; Object.defineProperty(ul, 'children', { get() { throw new SyntaxError('no children'); } }); return { uls: [ul], items: [] }; },
  'children behind a getter, read each time': (log) => { const k = items(log, 3, (i) => i !== 0), ul = {}; Object.defineProperty(ul, 'children', { get() { log.push('children'); return k; } }); return { uls: [ul], items: k }; },
  'a null child throws': (log) => { const k = items(log, 2, () => true); return { uls: [list([k[0], null, k[1]])], items: k }; },
  'a stable Proxy as the children': (log) => { const k = items(log, 4, (i) => i % 2 === 0); return { uls: [list(logged(log, 'kids', k))], items: k }; },
  'a stable Proxy as the list': (log) => { const k = items(log, 3, () => true); return { uls: [logged(log, 'ul', list(k))], items: k }; },
  'stable Proxies as the items': (log) => { const k = items(log, 4, (i) => i !== 2).map((li, i) => logged(log, `p${i}`, li)); return { uls: [list(k)], items: k }; },
  'a Proxy item and its target both children': (log) => { const k = items(log, 2, () => true), p = logged(log, 'p', k[0]); return { uls: [list([k[0], p, k[1]])], items: [...k, p] }; },
  'children from an iterator of their own': (log) => { const k = items(log, 3, (i) => i !== 1); return { uls: [list({ *[Symbol.iterator]() { log.push('iterate'); yield* k; } })], items: k }; },
  'two lists, put back last first': (log) => { const a = items(log, 3, (i) => i === 0), b = items(log, 3, (i) => i !== 0); return { uls: [list(a), list(b)], items: [...a, ...b], between: () => { for (const li of [...a, ...b]) li.setAttribute('data-is-open', 'true'); } }; },
  'one list saved twice': (log) => { const k = items(log, 3, (i) => i === 2), ul = list(k); return { uls: [ul, ul], items: k }; },
  'a state that changes between the filters': (log) => { const k = items(log, 3, () => false, (i) => (i === 0 ? { matches: () => k[1].setAttribute('data-is-open', 'true') } : {})); return { uls: [list(k)], items: k }; },
};

// Drawn rows: lists from a small pool of items, some no items, some twice, Proxies and throws now and then, changes before
// and during the put-back.
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const drawn = (seed) => (log) => {
  const r = mulberry32(seed), pool = [], uls = [];
  for (let i = 0, n = 1 + Math.floor(r() * 7); i < n; i++) {
    const k = r(), on = { kind: k < 0.1 ? 'other' : undefined, bare: r() < 0.1 };
    if (k > 0.97) on.set = () => { throw new Error(`set ${i}`); };
    let li = item(log, `d${i}`, r() < 0.6, on);
    if (r() < 0.1) li = logged(log, `p${i}`, li);
    pool.push(li);
  }
  for (let u = 0, m = 1 + Math.floor(r() * 2); u < m; u++) {
    const kids = [];
    for (let i = 0, n = Math.floor(r() * 8); i < n; i++) kids.push(r() < 0.03 ? null : pool[Math.floor(r() * pool.length)]);
    uls.push(list(r() < 0.1 ? logged(log, `kids${u}`, kids) : kids));
  }
  const between = () => {
    for (const ul of uls) { const c = Array.isArray(ul.children) ? ul.children : null; if (c && r() < 0.3) c.push(pool[Math.floor(r() * pool.length)]); if (c && r() < 0.2) c.reverse(); }
    for (const li of pool) if (r() < 0.3) { try { li.setAttribute('data-is-open', 'true'); } catch {} }
  };
  return { uls, items: pool, between };
};

// The child Nodes: each sets up its built-ins (before: ahead of the module's load, after: once it loaded, both ahead of
// the first save, which is when the kit is read), then runs the fixed rows above and the row given (extra, source text)
// with one save, main's or keepOpen, and prints what came back. Each side gets a child of its own, so a built-in that
// changes itself acts on both alike. Both load search-find.js, as the page does.
const child = (before, after, side, extra = '') => {
  const src = `
const log0 = [], OUT = process.stdout, WRITE = OUT.write.bind(OUT);
${before}
const H = (() => { ${BLOCK}\nreturn { searchOpenKit, keepOpen }; })();
await import(${JSON.stringify(FIND)});
const load = [...log0];
${after}
const item = ${item}, items = ${items}, list = ${list}, logged = ${logged}, mulberry32 = ${mulberry32}, drawn = ${drawn};
const ROWS = {${Object.entries(ROWS).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(',\n')}${extra ? `,\n'extra': ${extra}` : ''}};
for (let s = 1; s <= 60; s++) ROWS['drawn ' + s] = drawn(s);
const run = ${SCENARIO};
const side = ${side === 'old' ? `() => ${OLD}` : NEW};
const out = { '(load)': load };
for (const [k, make] of Object.entries(ROWS)) {
  log0.length = 0;
  let r;
  try { r = run(make, side); } catch (e) { r = { threw: String(e?.message) }; }
  out[k] = { ...r, log0: [...log0] };
}
WRITE(JSON.stringify(out));
`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }));
};

export default ({ errors }) => {
  const say = (what) => errors.push(`search find open linear: ${what}`);
  if (!BLOCK) { say('search-find.js has no keep-open block'); return; }
  if (!String(bindSearchFind).includes(BLOCK)) say('the keep-open block is not inside bindSearchFind');
  if (!SEARCH_FIND_SCRIPT.includes(BLOCK)) say('SEARCH_FIND_SCRIPT does not carry the keep-open block');
  try { new Function(SEARCH_FIND_SCRIPT); } catch (e) { say(`SEARCH_FIND_SCRIPT does not parse: ${e.message}`); }
  const H = LOAD(BLOCK);
  if (!H.searchOpenKit()) say('the built-ins read at the first save were refused in plain Node');
  const oldSide = () => (0, eval)(OLD);
  const newSide = () => { let k; const kitOf = () => (k === undefined ? (k = H.searchOpenKit()) : k); return (ul, itemsOf, setOpen) => H.keepOpen(ul, itemsOf, setOpen, kitOf); };
  const noKit = () => (ul, itemsOf, setOpen) => H.keepOpen(ul, itemsOf, setOpen, () => null);
  const same = (name, make) => {
    const a = run(make, oldSide), b = run(make, newSide), c = run(make, noKit);
    if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b)}, main gave ${JSON.stringify(a)}`);
    if (!isDeepStrictEqual(a, c)) say(`${name} with no kit: ${JSON.stringify(c)}, main gave ${JSON.stringify(a)}`);
  };
  for (const [name, make] of Object.entries(ROWS)) same(name, make);
  for (let seed = 1; seed <= 3000; seed++) same(`drawn ${seed}`, drawn(seed));

  // 200,000 items, all open, the search's own item shut again: the put-back must take under 1.5 s (main: about 4.5 s)
  // and leave each item as main does.
  {
    const N = 200000, mk = () => {
      const kids = [];
      for (let i = 0; i < N; i++) { const at = new Set(['data-is-open']); kids.push({ at, matches: () => true, hasAttribute: (k) => at.has(k), setAttribute: (k) => at.add(k), removeAttribute: (k) => at.delete(k), querySelector: () => null }); }
      return { children: kids };
    };
    const ul = mk(), itemsOf = (u) => [...u.children].filter((li) => li.matches('.accordion-item'));
    const setOpen = (li, on) => { if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open'); };
    const put = newSide()(ul, itemsOf, setOpen);
    ul.children[7].removeAttribute('data-is-open');
    const late = { at: new Set(['data-is-open']), matches: () => true, setAttribute() {}, removeAttribute() { this.at.delete('data-is-open'); }, querySelector: () => null };
    ul.children.push(late);
    const t = performance.now();
    put();
    const ms = performance.now() - t;
    if (ms > 1500) say(`putting back ${N} open items took ${Math.round(ms)} ms (budget 1500)`);
    if (!ul.children[7].at.has('data-is-open') || late.at.has('data-is-open') || !ul.children.slice(0, N).every((li) => li.at.has('data-is-open'))) say(`the ${N} items were not put back as they were`);
  }

  // Child Nodes: built-ins swapped, logged, made to throw or taken off, before load, after load, and while a save or a
  // put-back runs (from an item's own calls).
  const LOG_INCLUDES = `const realIncludes = Array.prototype.includes; Array.prototype.includes = function includes(x) { log0.push('includes ' + this.length); return realIncludes.call(this, x); };`;
  const ONE = (hook) => `(log) => { let n = 0; const k = items(log, 5, (i) => i !== 3, (i) => (i === 1 ? ${hook} : {})); return { uls: [list(k)], items: k }; }`;
  const CHILDREN = [
    ['nothing changed', '', ''],
    ['includes logged before load', LOG_INCLUDES, ''],
    ['includes logged after load', '', LOG_INCLUDES],
    ['includes logged between save and put-back', '', '', `(log) => { const k = items(log, 4, (i) => i % 2 === 0); return { uls: [list(k)], items: k, between: () => { ${LOG_INCLUDES} } }; }`],
    ['includes logged by an item while the put-back runs', '', '', ONE(`{ set: () => { if (!n++) { ${LOG_INCLUDES} } } }`)],
    ['includes that puts itself back, swapped in by an item', '', '', ONE(`{ set: () => { if (!n++) { const real = Array.prototype.includes; Array.prototype.includes = function (x) { Array.prototype.includes = real; log0.push('sneaky ' + this.length); this.push(this[0]); return real.call(this, x); }; } } }`)],
    ['includes swapped and put back inside one set', '', '', ONE(`{ set: () => { const real = Array.prototype.includes; Array.prototype.includes = () => { throw new Error('x'); }; Array.prototype.includes = real; } }`)],
    ['includes behind a getter after load', '', `const real = Array.prototype.includes; Object.defineProperty(Array.prototype, 'includes', { get() { log0.push('get includes'); return real; }, configurable: true });`],
    ['includes taken off after load', '', `delete Array.prototype.includes;`],
    ['includes on Object.prototype only', '', `const real = Array.prototype.includes; delete Array.prototype.includes; Object.prototype.includes = function (x) { log0.push('object includes'); return real.call(this, x); };`],
    ['includes that always says true', `Array.prototype.includes = function includes() { return true; };`, ''],
    ['filter logged before load', `const real = Array.prototype.filter; Array.prototype.filter = function filter(f) { log0.push('filter ' + this.length); return real.call(this, f); };`, ''],
    ['filter swapped by an item while a save runs', '', '', ONE(`{ has: () => { if (!n++) { const real = Array.prototype.filter; Array.prototype.filter = function (f) { log0.push('filter'); return real.call(this, f); }; } } }`)],
    ['filter swapped by an item between the filters', '', '', ONE(`{ matches: () => { if (!n++) { const real = Array.prototype.filter; Array.prototype.filter = function (f) { log0.push('late filter'); const out = real.call(this, f); out.includes = (x) => { log0.push('own includes'); return true; }; return out; }; } } }`)],
    ['Array[Symbol.species] logged before load', `const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true });`, ''],
    ['Array[Symbol.species] a logging subclass, set by an item between the filters', '', '',
      ONE(`{ matches: () => { if (!n++) { const A = Array; class S extends A { includes(x) { log0.push('S includes ' + this.length); return super.includes(x); } } Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return S; }, configurable: true }); } } }`)],
    ['Array[Symbol.species] a Proxy-making class, set by the children getter', '', '',
      `(log) => { const k = items(log, 4, (i) => i !== 0), ul = {}; let n = 0; Object.defineProperty(ul, 'children', { get() { if (!n++) { const A = Array; Object.defineProperty(A, Symbol.species, { get() { return function P(len) { return new Proxy(new A(len), { get(t, key, r) { log0.push('P get ' + String(key)); return Reflect.get(t, key, r); }, has(t, key) { log0.push('P has ' + String(key)); return Reflect.has(t, key); } }); }; }, configurable: true }); } return k; } }); return { uls: [ul], items: k }; }`],
    ['Array.prototype.constructor swapped by the children getter', '', '',
      `(log) => { const k = items(log, 3, () => true), ul = {}; let n = 0; Object.defineProperty(ul, 'children', { get() { if (!n++) { const A = Array; class C extends A { includes(x) { log0.push('C includes'); return super.includes(x); } } A.prototype.constructor = C; } return k; } }); return { uls: [ul], items: k }; }`],
    ['Array.prototype.constructor behind a getter before load', `const A = Array; Object.defineProperty(Array.prototype, 'constructor', { get() { log0.push('constructor'); return A; }, configurable: true });`, ''],
    ['numbered keys on Array.prototype and Object.prototype', '', `Array.prototype[3] = 'proto'; Object.defineProperty(Object.prototype, '4', { get() { log0.push('proto 4'); return 'x'; }, configurable: true });`],
    ['a length on Object.prototype after load', '', `Object.defineProperty(Object.prototype, 'length', { get() { log0.push('proto length'); return 0; }, configurable: true });`],
    ['Set logged before load', `const S = Set; globalThis.Set = class extends S { constructor(...a) { log0.push('Set'); super(...a); } };`, ''],
    ['Set.prototype add and has logged after load', '', `for (const k of ['add', 'has']) { const f = Set.prototype[k]; Set.prototype[k] = function (...a) { log0.push('Set ' + k); return f.apply(this, a); }; }`],
    ['Set.prototype.has that lies before load', `Set.prototype.has = function has() { return true; };`, ''],
    ['Set taken off before load', `delete globalThis.Set;`, ''],
    ['Reflect.apply logged before load', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`, ''],
    ['Reflect.apply logged after load', '', `const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); };`],

    ['Object.getOwnPropertyDescriptor throws after load', '', `Object.getOwnPropertyDescriptor = () => { throw new Error('no gopd'); };`],
    ['Object.hasOwn taken off before load', `delete Object.hasOwn;`, ''],
    ['Object.getPrototypeOf from another realm before load', `const vm = await import('node:vm'); Object.getPrototypeOf = vm.runInNewContext('Object.getPrototypeOf');`, ''],
    ['includes and filter from another realm before load', `const vm = await import('node:vm'); Array.prototype.includes = vm.runInNewContext('Array.prototype.includes'); Array.prototype.filter = vm.runInNewContext('Array.prototype.filter');`, ''],
    ['the typed arrays’ includes as Array includes before load', `Array.prototype.includes = Object.getPrototypeOf(Uint8Array.prototype).includes;`, ''],
    ['Symbol taken off before load', `delete globalThis.Symbol;`, ''],
    ['Function.prototype.toString throws after load', '', `Function.prototype.toString = () => { throw new Error('no source'); };`],
    ['Function.prototype.toString logged after load', '', `const real = Function.prototype.toString; Function.prototype.toString = function toString() { log0.push('toString ' + real.call(this).slice(0, 40)); return real.call(this); };`],
    ['Function.prototype.toString behind a getter after load', '', `const real = Function.prototype.toString; Object.defineProperty(Function.prototype, 'toString', { get() { log0.push('get toString'); return real; }, configurable: true });`],
    ['Object.getOwnPropertyDescriptor logged after load', '', `const g = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function getOwnPropertyDescriptor(o, k) { log0.push('gopd'); return g(o, k); };`],
    ['Object.getOwnPropertyDescriptor behind a getter after load', '', `const g = Object.getOwnPropertyDescriptor; Object.defineProperty(Object, 'getOwnPropertyDescriptor', { get() { log0.push('get gopd'); return g; }, configurable: true });`],
    ['Object.hasOwn and getPrototypeOf logged after load', '', `const h = Object.hasOwn, gp = Object.getPrototypeOf; Object.hasOwn = function hasOwn(o, k) { log0.push('hasOwn'); return h(o, k); }; Object.getPrototypeOf = function getPrototypeOf(o) { log0.push('getPrototypeOf'); return gp(o); };`],
    ['Object, Function and Reflect behind getters after load', '', `for (const k of ['Object', 'Function', 'Reflect']) { const v = globalThis[k]; Object.defineProperty(globalThis, k, { get() { log0.push('get ' + k); return v; }, configurable: true }); }`],
    ['Reflect behind a throwing getter after load', '', `Object.defineProperty(globalThis, 'Reflect', { get() { throw new Error('no Reflect'); }, configurable: true });`],
    ['toString on a built-in of its own after load', '', `const real = Function.prototype.toString; Object.defineProperty(Array.prototype.includes, 'toString', { value() { log0.push('own toString'); return real.call(this); }, configurable: true });`],
    ['a toString getter on a built-in of its own after load', '', `const real = Function.prototype.toString; Object.defineProperty(Array.prototype.includes, 'toString', { get() { log0.push('own get toString'); return real; }, configurable: true });`],
    ['getOwnPropertyDescriptor on a prototype with a toString getter after load', '', `const real = Function.prototype.toString; const P = Object.create(Function.prototype); let n = 0; Object.defineProperty(P, 'toString', { get() { log0.push('inherited toString'); return n++ % 2 ? function () { return 'function getOwnPropertyDescriptor() { [native code] }'; } : real; }, configurable: true }); Object.setPrototypeOf(Object.getOwnPropertyDescriptor, P);`],
    ['Function.prototype.toString on a prototype with a toString getter after load', '', `const real = Function.prototype.toString; const P = Object.create(Function.prototype); let n = 0; Object.defineProperty(P, 'toString', { get() { log0.push('inherited toString'); return n++ % 2 ? function () { return 'function toString() { [native code] }'; } : real; }, configurable: true }); Object.setPrototypeOf(real, P);`],
    ['Reflect.apply on a prototype with a toString getter after load', '', `const real = Function.prototype.toString; const P = Object.create(Function.prototype); let n = 0; Object.defineProperty(P, 'toString', { get() { log0.push('inherited toString'); return n++ % 2 ? function () { return 'function apply() { [native code] }'; } : real; }, configurable: true }); Object.setPrototypeOf(Reflect.apply, P);`],
    ['a page Set on a prototype with a toString getter after load', '', `const real = Function.prototype.toString; const P = Object.create(Function.prototype); let n = 0; Object.defineProperty(P, 'toString', { get() { log0.push('inherited toString'); return n++ % 2 ? function () { return 'function Set() { [native code] }'; } : real; }, configurable: true }); const S = Set; const F = function Set(...a) { log0.push('page Set'); return Reflect.construct(S, a, new.target || F); }; F.prototype = S.prototype; Object.setPrototypeOf(F, P); globalThis.Set = F;`],
    ['a page includes on a prototype with a toString getter after load', '', `const real = Function.prototype.toString; const P = Object.create(Function.prototype); let n = 0; Object.defineProperty(P, 'toString', { get() { log0.push('inherited toString'); return n++ % 2 ? function () { return 'function includes() { [native code] }'; } : real; }, configurable: true }); const inc = Array.prototype.includes; const F = function (x) { log0.push('page includes'); return inc.call(this, x); }; Object.setPrototypeOf(F, P); Array.prototype.includes = F;`],
    ['globalThis taken off before load', `delete globalThis.globalThis;`, ''],
    ['globalThis behind a throwing getter before load', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no globalThis'); }, configurable: true });`, ''],
  ];
  // Put in before bindSearchFind runs, a logging toString, getOwnPropertyDescriptor or getPrototypeOf is still called at the first save
  // (the trade-off the comments in search-find.js name): those calls are the only difference, and every answer, throw and
  // other call is main's.
  CHILDREN.push(['Object.getOwnPropertyDescriptor logged before load', `const g = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function getOwnPropertyDescriptor(o, k) { log0.push('gopd'); return g(o, k); };`, '', '', 'gopd']);
  CHILDREN.push(['Object.getPrototypeOf logged before load', `const gp = Object.getPrototypeOf; Object.getPrototypeOf = function getPrototypeOf(o) { log0.push('getPrototypeOf'); return gp(o); };`, '', '', 'getPrototypeOf']);
  CHILDREN.push(['Function.prototype.toString logged before load', `const real = Function.prototype.toString; Function.prototype.toString = function toString() { log0.push('toString'); return real.call(this); };`, '', '', 'toString']);
  for (const [name, before, after, extra, allowed] of CHILDREN) {
    let a, b;
    try { a = child(before, after, 'old', extra); b = child(before, after, 'new', extra); } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    if (allowed) {
      const calls = (side) => Object.entries(side).filter(([k]) => k !== '(load)').reduce((n, [, r]) => n + (r.log0 || []).filter((l) => l === allowed).length, 0);
      if (calls(a) !== 0 || calls(b) === 0) say(`${name}: ${allowed} was called ${calls(a)} times on main's side and ${calls(b)} on this one, not 0 and some`);
      for (const side of [a, b]) for (const [k, row] of Object.entries(side)) if (k !== '(load)' && row.log0) row.log0 = row.log0.filter((l) => l !== allowed);
    }
    for (const row of Object.keys(a)) if (!isDeepStrictEqual(a[row], b[row])) say(`${name}, ${row}: ${JSON.stringify(b[row]).slice(0, 600)}, main gave ${JSON.stringify(a[row]).slice(0, 600)}`);
    if (!isDeepStrictEqual(Object.keys(a), Object.keys(b))) say(`${name}: the two children ran different rows`);
  }

  // Loading search-find.js asks Function.prototype.toString of nothing new: with it logged before load, the calls are on
  // bindSearchFind and the page-script functions main stringifies, never on a built-in (the kit waits for the first save).
  try {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', `const real = Function.prototype.toString, seen = [];
Function.prototype.toString = function toString() { const s = real.call(this); seen.push([this.name, /\\{\\s*\\[native code\\]\\s*\\}$/.test(s)]); return s; };
await import(${JSON.stringify(FIND)});
process.stdout.write(JSON.stringify(seen));`], { encoding: 'utf8', timeout: 60000 });
    const seen = JSON.parse(out);
    if (seen.some(([, nat]) => nat)) say(`loading search-find.js asked the source of built-ins: ${JSON.stringify(seen)}`);
    if (seen.filter(([n]) => n === 'bindSearchFind').length !== 1) say(`loading search-find.js asked bindSearchFind's source ${seen.filter(([n]) => n === 'bindSearchFind').length} times, not once as main does`);
  } catch (e) { say(`the load child failed: ${String(e.message).slice(0, 300)}`); }
};
