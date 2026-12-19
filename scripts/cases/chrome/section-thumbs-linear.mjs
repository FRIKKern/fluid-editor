// scripts/cases/chrome/section-thumbs-linear.mjs: the Sections list's pictures (section-thumbs.js fill) find each box's
// section in linear time. Each box asked m.sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid), a scan of
// every section per box with the row's closest() and dataset read again at each step: n sections took the square of n at
// each draw of the list. sectionFind (section-thumb-find.js) answers from a table of the sections by id while that cannot
// differ from find, and makes the table again whenever code may have run since; otherwise find is asked as before. Every
// answer, throw and logged read comes out as main's (copied in below), closest is asked as often as main asks it whenever
// find answers, fill gives each box main's picture key even when a section's toJSON or getter changes the sections, and
// loading the modules calls no built-in main's did not. Node has no DOM, so a small stand-in DOM is used; its closest and dataset are handed in as the
// browser's own (sectionFindKit's dom), or, in the child Nodes below, made to read as native before load.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { sectionFind, sectionFindKit } from '../../../app/src/section-thumb-find.js';

const FIND = new URL('../../../app/src/section-thumb-find.js', import.meta.url).href;
const THUMBS = new URL('../../../app/src/section-thumbs.js', import.meta.url).href;

// main's lookup, as it was before this change (inside fill), in sectionFind's shape (begin, ran and touched do nothing).
const OLD = () => ({ pick: (list, slot) => list.find((x) => x.id === slot.closest('.so-row')?.dataset.sid), begin() {}, ran() {}, touched() {} });

// The stand-in DOM, as source text so the child Nodes run the very same one. El.prototype.closest and the dataset getter
// stand for the browser's own: they run no page code and read only the tree. calls.closest counts closest's calls.
const DOM = `(() => {
  const calls = { closest: 0 };
  class El {
    constructor(cls, parent = null, data = {}) { this.cls = cls; this.parent = parent; this.data = data; }
  }
  const closest = function closest(sel) { calls.closest++; const c = sel.slice(1); for (let e = this; e; e = e.parent) if (e.cls === c) return e; return null; };
  const dataset = function dataset() { return this.data; };
  Object.defineProperty(El.prototype, 'closest', { value: closest, writable: true, configurable: true });
  Object.defineProperty(El.prototype, 'dataset', { get: dataset, configurable: true });
  const row = (sid) => new El('so-row', null, sid === undefined ? {} : { sid });
  const box = (sid) => new El('so-thumb', row(sid));
  return { El, closest, dataset, row, box, calls };
})()`;
const dom = (0, eval)(DOM);

// One run: each box asked in turn; what came back (the section's place, 'none' or 'other'), or what was thrown, and
// every logged read. make(log, dom) builds a fresh fixture, so old and new each get their own.
const SCENARIO = `(make, lookup, kit, dom) => {
  const log = [], f = make(log, dom), out = [];
  const find = lookup(kit);
  find.begin({ boxes: f.boxes });
  for (const slot of f.boxes) {
    if (f.before) { f.before(slot, f); find.touched(); } // the row's own edits between two boxes: code ran
    const list = f.list;
    try {
      const s = find.pick(list, slot);
      if (s) find.ran(s, slot);
      out.push(s === undefined ? 'none' : (() => { const i = Array.isArray(list) ? list.indexOf(s) : -1; return i >= 0 ? i : 'other'; })());
    } catch (err) { out.push({ e: err?.constructor?.name, m: String(err?.message) }); }
  }
  f.done?.();
  return { out, log };
}`;
const run = (0, eval)(SCENARIO);

const sec = (id) => ({ id });
const idGetter = (log, name, v) => { const o = {}; Object.defineProperty(o, 'id', { get() { log.push(`id ${name}`); return v; }, enumerable: true }); return o; };
const ROWS = {
  'one each': (log, d) => ({ list: ['a', 'b', 'c'].map(sec), boxes: ['c', 'a', 'zz', 'b'].map(d.box) }),
  'an id twice keeps its first section': (log, d) => ({ list: [sec('a'), sec('b'), sec('a')], boxes: [d.box('a'), d.box('b')] }),
  'a box with no row and a row with no sid': (log, d) => ({ list: [sec('a'), sec(undefined), sec('b')], boxes: [new d.El('so-thumb'), d.box(undefined), d.box('b')] }),
  'no undefined id: a box with no row finds none': (log, d) => ({ list: [sec('a')], boxes: [new d.El('so-thumb'), d.box(undefined)] }),
  'NaN, 0, -0, null and numbers': (log, d) => ({ list: [sec(NaN), sec(0), sec(-0), sec(null), sec(1), sec('1'), sec('NaN')], boxes: ['NaN', '0', '1', 'null', '-0'].map(d.box) }),
  '__proto__, constructor and toString ids': (log, d) => ({ list: ['__proto__', 'constructor', 'toString', 'hasOwnProperty'].map(sec), boxes: ['toString', '__proto__', 'constructor', 'valueOf', 'hasOwnProperty'].map(d.box) }),
  'symbols, objects and functions as ids': (log, d) => ({ list: [sec(Symbol('a')), sec({}), sec(() => {}), sec('a')], boxes: [d.box('a'), d.box('b')] }),
  'no sections: closest is never asked': (log, d) => { const b = d.box('a'); b.closest = function (s) { log.push('own closest'); return d.El.prototype.closest.call(this, s); }; return { list: [], boxes: [b, null, {}, 5] }; },
  'a box with its own closest': (log, d) => { const b = d.box('b'); b.closest = function (s) { log.push('own closest'); return d.El.prototype.closest.call(this, s); }; return { list: ['a', 'b', 'c'].map(sec), boxes: [d.box('c'), b, d.box('a')] }; },
  'a row with its own dataset': (log, d) => { const b = d.box('b'); Object.defineProperty(b.parent, 'dataset', { get() { log.push('own dataset'); return { sid: 'b' }; } }); return { list: ['a', 'b', 'c'].map(sec), boxes: [b, d.box('a')] }; },
  'a sid behind a getter': (log, d) => { const b = d.box(); Object.defineProperty(b.parent.data, 'sid', { get() { log.push('sid'); return 'c'; } }); return { list: ['a', 'b', 'c'].map(sec), boxes: [d.box('a'), b, d.box('b')] }; },
  'a sid inherited as data': (log, d) => { const b = d.box(); b.parent.data = Object.create({ sid: 'b' }); return { list: ['a', 'b'].map(sec), boxes: [b, d.box('a')] }; },
  'a sid inherited from a getter': (log, d) => { const b = d.box(); b.parent.data = Object.create(Object.defineProperty({}, 'sid', { get() { log.push('inherited sid'); return 'b'; } })); return { list: ['a', 'b'].map(sec), boxes: [b] }; },
  'a dataset that is not an object': (log, d) => { const b = d.box(); b.parent.data = 'xy'; const c = d.box(); c.parent.data = null; return { list: ['a', 'b'].map(sec), boxes: [d.box('b'), b, c, d.box('a')] }; },
  'a null box, a plain object box and a primitive box throw': (log, d) => ({ list: ['a'].map(sec), boxes: [d.box('a'), null, {}, 5, undefined, d.box('a')] }),
  'an id behind a getter': (log, d) => ({ list: [sec('a'), idGetter(log, 'g', 'b'), sec('c')], boxes: [d.box('c'), d.box('b'), d.box('zz')] }),
  'an id behind a getter, found first': (log, d) => ({ list: [sec('a'), idGetter(log, 'g', 'b')], boxes: [d.box('a'), d.box('a')] }),
  'an inherited id': (log, d) => ({ list: [sec('a'), Object.create({ id: 'b' }), sec('c')], boxes: [d.box('b'), d.box('c')] }),
  'an id that throws': (log, d) => { const s = {}; Object.defineProperty(s, 'id', { get() { throw new RangeError('no id'); } }); return { list: [sec('a'), s], boxes: [d.box('a'), d.box('b'), d.box('a')] }; },
  'a hole in sections throws as find does': (log, d) => ({ list: [sec('a'), , sec('c')], boxes: [d.box('a'), d.box('c'), d.box('zz')] }), // eslint-disable-line no-sparse-arrays
  'a hole at the end': (log, d) => { const list = [sec('a')]; list.length = 3; return { list, boxes: [d.box('a'), d.box('b')] }; },
  'a null section throws': (log, d) => ({ list: [sec('a'), null, sec('c')], boxes: [d.box('a'), d.box('c')] }),
  'a primitive section': (log, d) => ({ list: [sec('a'), 'b', sec('c')], boxes: [d.box('c'), d.box('a')] }),
  'sections with their own find': (log, d) => { const list = ['a', 'b'].map(sec); list.find = function (f) { log.push('own find'); return Array.prototype.find.call(this, f); }; return { list, boxes: [d.box('b'), d.box('a')] }; },
  'an Array subclass': (log, d) => { class A extends Array { find(f) { log.push('sub find'); return super.find(f); } } return { list: A.from(['a', 'b'].map(sec)), boxes: [d.box('b'), d.box('c')] }; },
  'sections that are not an array': (log, d) => ({ list: { length: 1, 0: sec('a'), find: (f) => { log.push('obj find'); return f(sec('a')) ? 'x' : undefined; } }, boxes: [d.box('a')] }),
  'sections undefined throws': (log, d) => ({ list: undefined, boxes: [d.box('a'), d.box('b')] }),
  'a section pushed after the first box': (log, d) => ({ list: [sec('a')], boxes: [d.box('a'), d.box('b'), d.box('b')], before: (b, f) => { if (b.parent.data.sid === 'b' && f.list.length === 1) f.list.push(sec('b')); } }),
  'the found section swapped in place': (log, d) => { let n = 0; return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('b'), d.box('a')], before: (b, f) => { if (n++ === 1) f.list[1] = sec('c'); } }; },
  'the found section given another id': (log, d) => { let n = 0; return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('b'), d.box('a')], before: (b, f) => { if (n++ === 1) f.list[1].id = 'z'; } }; },
  'a section cut off the end': (log, d) => { let n = 0; return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('b'), d.box('a')], before: (b, f) => { if (n++ === 1) f.list.length = 1; } }; },
  'all sections cut': (log, d) => { let n = 0; return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('b'), d.box('a')], before: (b, f) => { if (n++ === 1) f.list.length = 0; } }; },
  'another sections array between two boxes': (log, d) => { let n = 0; return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('a'), d.box('b')], before: (b, f) => { if (n++ === 1) f.list = [sec('b'), sec('a')]; } }; },
  'another sections array whose found place still holds the id': (log, d) => { let n = 0; return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('b'), d.box('a')], before: (b, f) => { if (n++ === 1) f.list = [sec('b'), sec('b')]; } }; },
  'a row moved to another sid between two boxes': (log, d) => { const b = d.box('a'); let n = 0; return { list: ['a', 'b'].map(sec), boxes: [b, b, b], before: () => { if (n++ === 1) b.parent.data.sid = 'b'; } }; },
  'a frozen and a null-prototype section': (log, d) => { const o = Object.create(null); o.id = 'b'; return { list: [Object.freeze(sec('a')), o], boxes: [d.box('b'), d.box('a')] }; },
  'a box nested deeper, and a row inside a row': (log, d) => { const outer = d.row('a'), inner = new d.El('so-row', outer, { sid: 'b' }); return { list: ['a', 'b'].map(sec), boxes: [new d.El('so-thumb', new d.El('x', inner)), new d.El('so-thumb', new d.El('y', outer))] }; },
  'a box on a page-made prototype with a JS closest': (log, d) => { const P = Object.create(d.El.prototype); P.closest = function (s) { log.push('page closest'); return d.El.prototype.closest.call(this, s); }; const b = d.box('b'); Object.setPrototypeOf(b, P); return { list: ['a', 'b'].map(sec), boxes: [b, d.box('a')] }; },
  'a row on a prototype with a JS dataset': (log, d) => { const P = Object.create(d.El.prototype); Object.defineProperty(P, 'dataset', { get() { log.push('page dataset'); return this.data; } }); const b = d.box('b'); Object.setPrototypeOf(b.parent, P); return { list: ['a', 'b'].map(sec), boxes: [b] }; },
  'a bare box made off the prototype': (log, d) => ({ list: ['a'].map(sec), boxes: [Object.create(d.El.prototype), d.box('a')] }),
};

// Drawn rows: sections and boxes from a small pool, with getters, holes and odd boxes now and then.
const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const drawn = (seed) => (log, d) => {
  const r = mulberry32(seed), pick = (a) => a[Math.floor(r() * a.length)];
  const pool = ['a', 'b', 'c', 'd', '', '0', 'NaN', '__proto__', undefined, null, 0, NaN];
  const n = Math.floor(r() * 8), list = [];
  for (let i = 0; i < n; i++) {
    const k = r();
    if (k < 0.03) list.length++;
    else if (k < 0.05) list.push(null);
    else if (k < 0.08) { const v = pick(pool), s = {}; Object.defineProperty(s, 'id', { get() { log.push(`id ${i}`); return v; } }); list.push(s); }
    else if (k < 0.1) list.push(Object.create({ id: pick(pool) }));
    else list.push({ id: pick(pool) });
  }
  const sids = ['a', 'b', 'c', 'd', '', '0', 'NaN', '__proto__', undefined, 'zz'];
  const boxes = [];
  for (let i = 0, m = 1 + Math.floor(r() * 8); i < m; i++) {
    const k = r();
    if (k < 0.03) boxes.push(null);
    else if (k < 0.05) boxes.push(new d.El('so-thumb'));
    else if (k < 0.08) { const b = d.box('x'); const v = pick(sids); Object.defineProperty(b.parent.data, 'sid', { get() { log.push(`sid ${i}`); return v; } }); boxes.push(b); }
    else if (k < 0.1) { const b = d.box(pick(sids)); b.closest = function (s) { log.push(`closest ${i}`); return d.El.prototype.closest.call(this, s); }; boxes.push(b); }
    else boxes.push(d.box(pick(sids)));
  }
  return { list, boxes };
};

// The child Nodes: each sets up its built-ins (before: ahead of the module's load, after: once it loaded), then runs the
// fixed rows above (and extra, a row's source) with one lookup, main's or sectionFind, and prints what came back. Each
// lookup gets a child of its own, so a built-in that changes itself acts on both alike. main's side loads nothing at that
// point; this side loads section-thumb-find.js, which must call nothing ('(load)', what the built-ins logged while
// loading, must match main's as it is), then reads its kit, handed the stand-in DOM's closest and dataset.
const child = (before, after, side, extra = '') => {
  const src = `
const log0 = [];
const dom = ${DOM};
${before}
${side === 'old' ? '' : `const { sectionFind, sectionFindKit } = await import(${JSON.stringify(FIND)});`}
const load = [...log0];
${side === 'old' ? 'const kit = null, plainKit = null;' : 'const kit = sectionFindKit({ closest: dom.closest, dataset: dom.dataset }), plainKit = sectionFindKit();'}
${after}
const sec = ${sec}, idGetter = ${idGetter};
const ROWS = {${Object.entries(ROWS).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(',\n')}${extra ? `,\n'extra': ${extra}` : ''}};
const run = ${SCENARIO};
const lookup = ${side === 'old' ? OLD : 'sectionFind'};
const out = { '(load)': load, '(kit)': [kit === null ? 'none' : 'kit', plainKit === null ? 'none' : 'kit'] };
for (const [k, make] of Object.entries(ROWS)) {
  log0.length = 0;
  let r;
  try { r = run(make, lookup, kit, dom); } catch (e) { r = { threw: String(e?.message) }; }
  out[k] = { ...r, log0: [...log0] };
}
process.stdout.write(JSON.stringify(out, (k, v) => (typeof v === 'bigint' ? 'big ' + v : typeof v === 'symbol' ? String(v) : Object.is(v, -0) ? '-0' : v)));
`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 });
  if (r.status !== 0) return { failed: `${r.status} ${r.signal ?? ''} ${(r.stderr || '').slice(0, 400)}` };
  return JSON.parse(r.stdout);
};

// Built-ins put in place in a child: before is source run ahead of the module's load, after once it loaded.
const wrap = (path, name) => `{ const o = ${path}, f = o[${JSON.stringify(name)}]; Object.defineProperty(o, ${JSON.stringify(name)}, { value: function (...a) { log0.push(${JSON.stringify(`${path}.${name}`)}); return Reflect.apply(f, this, a); }, writable: true, configurable: true }); }`;
const CHILDREN = [
  ['plain', '', ''],
  ['find logged before load', wrap('Array.prototype', 'find'), ''],
  ['find logged after load', '', wrap('Array.prototype', 'find')],
  ['find behind a getter after load', '', `{ const f = Array.prototype.find; Object.defineProperty(Array.prototype, 'find', { get() { log0.push('get find'); return f; }, configurable: true }); }`],
  ['find removed after load', '', 'delete Array.prototype.find;'],
  ['toString logged before load', wrap('Function.prototype', 'toString'), ''],
  ['Map get, set and has logged before load', [wrap('Map.prototype', 'get'), wrap('Map.prototype', 'set'), wrap('Map.prototype', 'has')].join('\n'), ''],
  ['Map get, set and has logged after load', '', [wrap('Map.prototype', 'get'), wrap('Map.prototype', 'set'), wrap('Map.prototype', 'has')].join('\n')],
  ['Map removed before load', 'delete globalThis.Map;', ''],
  ['Reflect.apply logged before load', wrap('Reflect', 'apply'), ''],
  ['Reflect.apply logged after load', '', wrap('Reflect', 'apply')],
  ['descriptors and prototypes logged before load', [wrap('Object', 'getOwnPropertyDescriptor'), wrap('Object', 'getPrototypeOf'), wrap('Object', 'hasOwn'), wrap('Array', 'isArray')].join('\n'), ''],
  ['descriptors and prototypes logged after load', '', [wrap('Object', 'getOwnPropertyDescriptor'), wrap('Object', 'getPrototypeOf'), wrap('Object', 'hasOwn'), wrap('Array', 'isArray')].join('\n')],
  ['a get on Object.prototype', '', `Object.defineProperty(Object.prototype, 'get', { value: function () { log0.push('proto get'); return 'x'; }, configurable: true, writable: true });`],
  ['a get getter on Object.prototype', '', `Object.defineProperty(Object.prototype, 'get', { get() { log0.push('proto get read'); return undefined; }, configurable: true });`],
  ['the dataset getter put on Object.prototype as get, beside a row with its own data dataset', '', 'Object.prototype.get = dom.dataset;', `(log, d) => { const b = d.box('a'); Object.defineProperty(b.parent, 'dataset', { __proto__: null, value: { sid: 'b' }, writable: true, configurable: true }); return { list: ['a', 'b'].map(sec), boxes: [b, d.box('a')] }; }`],
  ['a sid getter on Object.prototype', '', `Object.defineProperty(Object.prototype, 'sid', { get() { log0.push('proto sid'); return 'b'; }, configurable: true });`],
  ['a sid on Object.prototype', '', `Object.prototype.sid = 'a';`],
  ['an id getter on Object.prototype', '', `Object.defineProperty(Object.prototype, 'id', { get() { log0.push('proto id'); return 'a'; }, configurable: true });`],
  ['numbered keys on Array.prototype', `Object.defineProperty(Array.prototype, '1', { get() { log0.push('proto 1'); return { id: 'b' }; }, configurable: true });`, ''],
  ['numbered keys on Array.prototype after load', '', `Object.defineProperty(Array.prototype, '1', { get() { log0.push('proto 1'); return { id: 'b' }; }, configurable: true });`],
  ['an Array species before load', `{ class S extends Array { constructor(...a) { super(...a); log0.push('species ' + this.length); } } Object.defineProperty(Array, Symbol.species, { get() { return S; }, configurable: true }); }`, ''],
  ['globalThis taken off', 'delete globalThis.globalThis;', ''],
  ['globalThis behind a throwing getter', `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no'); }, configurable: true });`, ''],
  ['a find put in between two boxes renames a section and puts itself back', '', '', `(log, d) => {
    let n = 0;
    const before = () => {
      if (n++ !== 1) return;
      const realFind = Array.prototype.find;
      Array.prototype.find = function (f) { Array.prototype.find = realFind; log.push('rename'); this[0].id = 'late'; return realFind.call(this, f); };
    };
    return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('zz'), d.box('late'), d.box('a')], before };
  }`],
  ['a closest put in between two boxes', '', '', `(log, d) => {
    let n = 0;
    const real = d.El.prototype.closest;
    const before = () => { if (n++ === 1) d.El.prototype.closest = function (s) { log.push('new closest'); return real.call(this, s); }; };
    return { list: [sec('a'), sec('b')], boxes: [d.box('b'), d.box('a'), d.box('b')], before, done: () => { d.El.prototype.closest = real; } };
  }`],
];

// fill itself, in a child. 'native': the stand-in DOM stands as Element and HTMLElement, its closest and dataset made to
// read as native before load (Function.prototype.toString says so for those two only), so sectionFindKit() takes them
// and the table is used. 'plain': no DOM to trust, so every box asks find: main's fill as it was. A fixture's source,
// (dom, log, m) => { sections, boxes, done }, builds the draw (done puts back what it changed, after fill); what each box was given (its key), what was logged and what
// was thrown come back, and the draw is timed. The two modes must give the same.
const FILL = (mode, fixture, sab = null) => `
const dom = ${DOM};
// A stand-in NodeList, as the browser's: a length getter, and Array.prototype.values as its iterator.
class NodeList { get length() { return 0; } }
Object.defineProperty(NodeList.prototype, Symbol.iterator, { value: Array.prototype.values, writable: true, configurable: true });
globalThis.NodeList = NodeList;
${mode === 'native' ? `{
  const real = Function.prototype.toString;
  const said = new Map([[dom.closest, 'function closest() { [native code] }'], [dom.dataset, 'function get dataset() { [native code] }'],
    [Object.getOwnPropertyDescriptor(NodeList.prototype, 'length').get, 'function get length() { [native code] }']]);
  const toString = function toString() { return this === toString ? 'function toString() { [native code] }' : said.has(this) ? said.get(this) : Reflect.apply(real, this, []); };
  Object.defineProperty(Function.prototype, 'toString', { value: toString, writable: true, configurable: true });
  class Element {}
  class HTMLElement extends Element {}
  Object.defineProperty(Element.prototype, 'closest', { value: dom.closest, writable: true, configurable: true });
  Object.defineProperty(HTMLElement.prototype, 'dataset', { get: dom.dataset, configurable: true });
  Object.setPrototypeOf(dom.El.prototype, HTMLElement.prototype);
  delete dom.El.prototype.closest; delete dom.El.prototype.dataset;
  globalThis.Element = Element; globalThis.HTMLElement = HTMLElement;
}` : ''}
globalThis.window = { requestIdleCallback() {} }; globalThis.requestIdleCallback = () => {};
let thumbsUrl = ${JSON.stringify(THUMBS)}, findUrl = ${JSON.stringify(FIND)};
${sab ? `{
  // A sabotaged copy: section-thumb-find.js with ${JSON.stringify(sab)} undone, and section-thumbs.js importing it.
  const { readFileSync } = await import('node:fs');
  const abs = (src, base) => src.replace(/from '(\\.\\/[\\w.-]+)'/g, (all, rel) => 'from ' + JSON.stringify(new URL(rel, base).href));
  let find = readFileSync(new URL(findUrl), 'utf8');
  for (const [a, b] of ${JSON.stringify(sab)}) { if (!find.includes(a)) throw new Error('sabotage text not found: ' + a); find = find.replace(a, b); }
  findUrl = 'data:text/javascript,' + encodeURIComponent(abs(find, findUrl));
  let thumbs = readFileSync(new URL(thumbsUrl), 'utf8').replace("from './section-thumb-find.js'", 'from ' + JSON.stringify(findUrl));
  thumbsUrl = 'data:text/javascript,' + encodeURIComponent(abs(thumbs, thumbsUrl));
}` : ''}
const { bindSectionThumbs } = await import(thumbsUrl);
const { sectionFindKit } = await import(findUrl);
const log = [], m = { sections: [], siteStyles: null };
const f = (${fixture})(dom, log, m);
m.sections = f.sections;
const el = { querySelectorAll: () => (f.query ? f.query() : f.boxes) }; // query: page code after the kit is read
const { fill } = bindSectionThumbs({ model: () => m, view: () => null });
let threw = null;
const t0 = performance.now();
try { fill(el); } catch (e) { threw = String(e?.message); }
const ms = performance.now() - t0;
f.done?.(); // a draw that changed built-ins puts them back
const keys = (f.keyBoxes ? f.keyBoxes() : f.boxes).map((b) => (b && b.data && typeof b.data === 'object' ? b.data.key ?? null : null));
process.stdout.write(JSON.stringify({ ms, keys, log, threw, kit: sectionFindKit() !== null }));
`;
const fillRun = (mode, fixture, sab) => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', FILL(mode, fixture, sab)], { encoding: 'utf8', timeout: 180000, maxBuffer: 1 << 28 });
  if (r.status !== 0) return { failed: `${r.status} ${r.signal ?? ''} ${(r.stderr || '').slice(0, 400)}` };
  return JSON.parse(r.stdout);
};
// Draws whose fill runs page code between two boxes (a section's toJSON or getter, a box's own dataset) that changes
// the sections, so a table made before it would be stale; and plain draws. Each runs in both modes and must match.
const FILLS = {
  'plain sections': `(dom) => { const sections = Array.from({ length: 300 }, (_, i) => ({ id: 's' + i, blocks: [{ type: 'text', html: '<p>' + i + '</p>' }] })); return { sections, boxes: sections.map((s, i) => dom.box(s.id + (i % 37 === 5 ? 'x' : ''))).reverse() }; }`,
  'a toJSON gives an earlier section the id of a later box': `(dom, log) => {
    const sections = Array.from({ length: 10 }, (_, i) => ({ id: 's' + i, blocks: [] }));
    sections[5].toJSON = function () { log.push('toJSON'); sections[1].id = 's8'; return { id: 's5' }; };
    return { sections, boxes: ['s5', 's8', 's1', 's9', 's0'].map(dom.box) };
  }`,
  'a getter deep in a block renames an earlier section': `(dom, log) => {
    const sections = Array.from({ length: 10 }, (_, i) => ({ id: 's' + i, blocks: [{ type: 'text' }] }));
    Object.defineProperty(sections[3].blocks[0], 'html', { get() { log.push('html'); sections[0].id = 's7'; return '<p>x</p>'; }, enumerable: true });
    return { sections, boxes: ['s3', 's7', 's0', 's7'].map(dom.box) };
  }`,
  'a toJSON adds a section and takes one off': `(dom, log) => {
    const sections = Array.from({ length: 6 }, (_, i) => ({ id: 's' + i }));
    sections[2].toJSON = function () { log.push('toJSON'); sections.push({ id: 'new' }); sections.shift(); return {}; };
    return { sections, boxes: ['s2', 'new', 's0', 's1', 's5'].map(dom.box) };
  }`,
  'a box whose own dataset renames an earlier section': `(dom, log, m) => {
    const sections = Array.from({ length: 6 }, (_, i) => ({ id: 's' + i }));
    const b = dom.box('s4'); let data = { };
    Object.defineProperty(b, 'dataset', { get() { log.push('box dataset'); sections[0].id = 's5'; return data; } });
    return { sections, boxes: [b, dom.box('s5'), dom.box('s0')] };
  }`,
  'a toJSON on Object.prototype': `(dom, log) => {
    Object.prototype.toJSON = function () { if (this && this.id === 's2') { log.push('proto toJSON'); m0.sections[0].id = 's3'; } return this; };
    const sections = Array.from({ length: 5 }, (_, i) => ({ id: 's' + i })), m0 = { sections };
    return { sections, boxes: ['s2', 's3', 's0'].map(dom.box) };
  }`,
  'a toJSON puts a toJSON on Object.prototype that renames section 0 at a later box': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i }));
    sections[2].toJSON = function () {
      log.push('own toJSON');
      Object.defineProperty(Object.prototype, 'toJSON', { value: function () { if (this.id === 's4') { log.push('proto toJSON'); sections[0].id = 's6'; } return { id: this.id }; }, writable: true, configurable: true });
      return { id: 's2' };
    };
    return { sections, boxes: ['s2', 's4', 's6', 's0'].map(dom.box), done: () => { delete Object.prototype.toJSON; } };
  }`,
  'an id getter puts in a Set.prototype.add that renames section 0 at a later box': `(dom, log) => {
    const sections = Array.from({ length: 6 }, (_, i) => ({ id: 's' + i }));
    let once = true;
    const realAdd = Set.prototype.add;
    Object.defineProperty(sections[3], 'id', { get() {
      if (once) {
        once = false; log.push('id getter');
        const add = Set.prototype.add;
        Set.prototype.add = function (k) { if (String(k).includes('"s2"')) { log.push('add renames'); sections[0].id = 's1'; } return add.call(this, k); };
      }
      return 's3';
    }, enumerable: true });
    return { sections, boxes: ['s3', 's2', 's1', 's0'].map(dom.box), done: () => { Set.prototype.add = realAdd; } };
  }`,
  'a getter on the second box puts a toJSON on Object.prototype that renames section 0 at a later box': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i })), boxes = [dom.box('s2'), null, dom.box('s6'), dom.box('s0')];
    let second = null;
    Object.defineProperty(boxes, 1, { get() {
      if (!second) {
        second = dom.box('s4'); log.push('box getter');
        Object.defineProperty(Object.prototype, 'toJSON', { value: function () { if (this.id === 's4') { log.push('proto toJSON'); sections[0].id = 's6'; } return { id: this.id }; }, writable: true, configurable: true });
      }
      return second;
    }, enumerable: true, configurable: true });
    return { sections, boxes, done: () => { delete Object.prototype.toJSON; } };
  }`,
  'a NodeList with its own getter at index 1 puts a toJSON on Object.prototype that renames section 0 at a later box': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i })), items = [dom.box('s2'), null, dom.box('s6'), dom.box('s0')];
    const boxes = Object.create(NodeList.prototype);
    for (const i of [0, 2, 3]) Object.defineProperty(boxes, i, { value: items[i], enumerable: true });
    Object.defineProperty(boxes, 'length', { value: 4 });
    Object.defineProperty(boxes, 1, { get() {
      if (!items[1]) {
        items[1] = dom.box('s4'); log.push('box getter');
        Object.defineProperty(Object.prototype, 'toJSON', { value: function () { if (this.id === 's4') { log.push('proto toJSON'); sections[0].id = 's6'; } return { id: this.id }; }, writable: true, configurable: true });
      }
      return items[1];
    }, enumerable: true, configurable: true });
    return { sections, boxes, keyBoxes: () => items, done: () => { delete Object.prototype.toJSON; } };
  }`,
  'a NodeList with a hole at index 1 and a getter on NodeList.prototype[1] puts a toJSON on Object.prototype': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i })), items = [dom.box('s2'), null, dom.box('s6'), dom.box('s0')];
    const boxes = Object.create(NodeList.prototype);
    for (const i of [0, 2, 3]) Object.defineProperty(boxes, i, { value: items[i], enumerable: true });
    Object.defineProperty(boxes, 'length', { value: 4 });
    Object.defineProperty(NodeList.prototype, 1, { get() {
      if (!items[1]) {
        items[1] = dom.box('s4'); log.push('proto box getter');
        Object.defineProperty(Object.prototype, 'toJSON', { value: function () { if (this.id === 's4') { log.push('proto toJSON'); sections[0].id = 's6'; } return { id: this.id }; }, writable: true, configurable: true });
      }
      return items[1];
    }, configurable: true });
    return { sections, boxes, keyBoxes: () => items, done: () => { delete Object.prototype.toJSON; delete NodeList.prototype[1]; } };
  }`,
  'a NodeList draw with a toJSON put in above Array.prototype that renames section 0 at a later box': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i, n: i, blocks: [] })), items = [dom.box('s2'), dom.box('s4'), dom.box('s6'), dom.box('s0')];
    const boxes = Object.create(NodeList.prototype);
    items.forEach((b, i) => Object.defineProperty(boxes, i, { value: b, enumerable: true }));
    Object.defineProperty(boxes, 'length', { value: 4 });
    const above = Object.create(Object.prototype);
    Object.defineProperty(above, 'toJSON', { value: function () { if (this === sections[4].blocks) { log.push('above toJSON'); sections[0].id = 's6'; } return 'b'; } });
    // Put in after the kit is read (a kit read with it there is null), as a page could between two draws.
    const query = () => { Object.setPrototypeOf(Array.prototype, above); return boxes; };
    return { sections, boxes, query, keyBoxes: () => items, done: () => { Object.setPrototypeOf(Array.prototype, Object.prototype); } };
  }`,
  'a top-level let JSON hides the global JSON, and its stringify renames section 0 at a later box': `(dom, log) => {
    const vm = process.getBuiltinModule('node:vm'), sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i }));
    const real = globalThis.JSON;
    globalThis.shadowJSON = { stringify(v, ...a) { if (v === sections[4]) { log.push('let JSON'); sections[0].id = 's6'; } return real.stringify(v, ...a); } };
    vm.runInThisContext('let JSON = globalThis.shadowJSON;');
    return { sections, boxes: ['s2', 's4', 's6', 's0'].map(dom.box), done: () => { vm.runInThisContext('JSON = globalThis.JSON;'); delete globalThis.shadowJSON; } };
  }`,
  'a boxed Number on Object.prototype with its own toPrimitive puts in a Set.prototype.add': `(dom, log) => {
    const sections = Array.from({ length: 6 }, (_, i) => ({ id: 's' + i })), realAdd = Set.prototype.add;
    const n = Object.setPrototypeOf(new Number(1), Object.prototype);
    let once = true;
    Object.defineProperty(n, Symbol.toPrimitive, { value: () => {
      if (once) { once = false; log.push('toPrimitive'); Set.prototype.add = function (k) { if (String(k).includes('"s2"')) { log.push('add renames'); sections[0].id = 's1'; } return realAdd.call(this, k); }; }
      return 1;
    } });
    sections[3].n = n;
    return { sections, boxes: ['s3', 's2', 's1', 's0'].map(dom.box), done: () => { Set.prototype.add = realAdd; } };
  }`,
  'a boxed String on Object.prototype with its own toPrimitive puts a toJSON on Object.prototype': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i }));
    const t = Object.setPrototypeOf(new String('x'), Object.prototype);
    let once = true;
    Object.defineProperty(t, Symbol.toPrimitive, { value: () => {
      if (once) { once = false; log.push('toPrimitive'); Object.defineProperty(Object.prototype, 'toJSON', { value: function () { if (this.id === 's4') { log.push('proto toJSON'); sections[0].id = 's6'; } return { id: this.id }; }, writable: true, configurable: true }); }
      return 'x';
    } });
    sections[2].t = t;
    return { sections, boxes: ['s2', 's4', 's6', 's0'].map(dom.box), done: () => { delete Object.prototype.toJSON; } };
  }`,
  'a boxed Number with no hooks of its own, and an Object.prototype.valueOf put in before the draw': `(dom, log) => {
    const sections = Array.from({ length: 6 }, (_, i) => ({ id: 's' + i })), realAdd = Set.prototype.add, realValueOf = Object.prototype.valueOf;
    let once = true;
    Object.prototype.valueOf = function () {
      if (once && Object.getPrototypeOf(this) === Object.prototype && this.n === undefined && !Object.keys(this).length) { once = false; log.push('valueOf'); Set.prototype.add = function (k) { if (String(k).includes('"s2"')) { log.push('add renames'); sections[0].id = 's1'; } return realAdd.call(this, k); }; }
      return Reflect.apply(realValueOf, this, []);
    };
    sections[3].n = Object.setPrototypeOf(new Number(1), Object.prototype);
    return { sections, boxes: ['s3', 's2', 's1', 's0'].map(dom.box), done: () => { Set.prototype.add = realAdd; Object.prototype.valueOf = realValueOf; } };
  }`,
  'sections with no id, and boxes with no sid': `(dom) => { const sections = Array.from({ length: 200 }, (_, i) => (i % 2 ? { blocks: [i] } : { id: 's' + i })); return { sections, boxes: Array.from({ length: 200 }, (_, i) => (i % 3 ? dom.box('s' + i) : dom.box(undefined))) }; }`,
  'an id behind a getter halfway': `(dom, log) => {
    const sections = Array.from({ length: 8 }, (_, i) => ({ id: 's' + i }));
    Object.defineProperty(sections[4], 'id', { get() { log.push('id 4'); return 's4'; }, enumerable: true });
    return { sections, boxes: ['s2', 's6', 's4', 'zz', 's0'].map(dom.box) };
  }`,
  'a hole and a box that throws': `(dom) => { const sections = [{ id: 'a' }, { id: 'b' }, , { id: 'c' }]; return { sections, boxes: [dom.box('b'), dom.box('c'), {}, dom.box('a')] }; }`,
  'no sections': `(dom) => ({ sections: [], boxes: [dom.box('a'), {}, null] })`,
};

export default ({ errors }) => {
  const say = (what) => errors.push(`section thumbs linear: ${what}`);
  const kit = sectionFindKit({ closest: dom.closest, dataset: dom.dataset });
  if (!kit) say('the built-ins read at load were refused in plain Node');
  if (sectionFindKit() !== null) say('with no DOM, sectionFindKit() should be null');
  if (sectionFindKit({ closest: 1, dataset: dom.dataset }) !== null) say('a closest that is not a function was taken');
  const same = (name, make) => {
    for (const k of [kit, null]) {
      const a = run(make, OLD, k, dom), b = run(make, sectionFind, k, dom);
      if (!isDeepStrictEqual(a, b)) say(`${name}${k ? '' : ' (no kit)'}: ${JSON.stringify(b.out)} ${JSON.stringify(b.log)}, main gave ${JSON.stringify(a.out)} ${JSON.stringify(a.log)}`);
    }
  };
  for (const [name, make] of Object.entries(ROWS)) same(name, make);
  for (let seed = 1; seed <= 3000; seed++) same(`drawn ${seed}`, drawn(seed));

  // The table is used: a plain list answers without reading any box's closest more than once.
  {
    let asks = 0;
    const d = (0, eval)(DOM), real = d.closest;
    const counted = function closest(s) { asks++; return real.call(this, s); };
    const k = sectionFindKit({ closest: counted, dataset: d.dataset });
    Object.defineProperty(d.El.prototype, 'closest', { value: counted, writable: true, configurable: true });
    const list = Array.from({ length: 500 }, (_, i) => sec('s' + i)), boxes = list.map((x) => d.box(x.id)).reverse(), find = sectionFind(k);
    find.begin({ boxes });
    for (let i = 0; i < 500; i++) { const s = find.pick(list, boxes[i]); if (s !== list[499 - i]) { say(`table answer ${i} wrong`); break; } find.ran(s, boxes[i]); }
    if (asks !== 500) say(`closest asked ${asks} times for 500 boxes, want 500`);
  }

  // Linear budget: main's lookup against the table on the same boxes.
  {
    const n = 40000, list = Array.from({ length: n }, (_, i) => sec('s' + i)), boxes = list.map((s) => dom.box(s.id)).reverse();
    const find = sectionFind(kit);
    const t0 = performance.now();
    let ok = true;
    find.begin({ boxes });
    for (let i = 0; i < n; i++) { const s = find.pick(list, boxes[i]); if (s !== list[n - 1 - i]) ok = false; find.ran(s, boxes[i]); }
    const ms = performance.now() - t0;
    if (!ok) say('40,000 boxes: a wrong section');
    if (ms > 1500) say(`40,000 boxes took ${ms.toFixed(0)} ms (budget 1500)`);
  }

  // fill on the draws above: the table's answers are main's, box by box, page code between two boxes included.
  for (const [name, fixture] of Object.entries(FILLS)) {
    const a = fillRun('plain', fixture), b = fillRun('native', fixture);
    if (a.failed || b.failed) { say(`fill ${name}: a child failed: ${a.failed || ''} ${b.failed || ''}`); continue; }
    if (a.kit || !b.kit) say(`fill ${name}: kit ${a.kit} plain, ${b.kit} native`);
    for (const k of ['keys', 'log', 'threw']) if (!isDeepStrictEqual(a[k], b[k])) say(`fill ${name}, ${k}: ${JSON.stringify(b[k]).slice(0, 300)}, main gave ${JSON.stringify(a[k]).slice(0, 300)}`);
  }
  // Each check is needed: with it undone, a draw that runs page code mid-draw is kept quiet, and the box after the page
  // code gets another key than main's. First the two draws that swap a built-in mid-draw (ran's or pick's quiet = false
  // undone), then a getter box (boxesOk) and boxed primitives (json).
  for (const [name, sab] of [
    ['a toJSON puts a toJSON on Object.prototype that renames section 0 at a later box', [['    if (!ok) { dirty = true; quiet = false; }', '    if (!ok) { dirty = true; }']]],
    ['an id getter puts in a Set.prototype.add that renames section 0 at a later box', [['      dirty = true; quiet = false; // find', '      dirty = true; // find']]],
    // boxesOk's per-box data check undone: a getter box is iterated as quiet.
    ['a getter on the second box puts a toJSON on Object.prototype that renames section 0 at a later box', [['if (d && !kit.hasOwn(d, \'value\')) return false; }', '}']]],
    // The same per-box data check undone, on the NodeList branch.
    ['a NodeList with its own getter at index 1 puts a toJSON on Object.prototype that renames section 0 at a later box', [['if (d && !kit.hasOwn(d, \'value\')) return false; }', '}']]],
    // begin's numbered-key check on NodeList.prototype undone.
    ['a NodeList with a hole at index 1 and a getter on NodeList.prototype[1] puts a toJSON on Object.prototype', [['\n        || (kit.NODELIST_PROTO && numbered(kit.NODELIST_PROTO))) return;', ') return;']]],
    // begin's check that Array.prototype and NodeList.prototype sit right on Object.prototype undone.
    ['a NodeList draw with a toJSON put in above Array.prototype that renames section 0 at a later box', [['if (kit.protoOf(kit.ARRAY_PROTO) !== kit.OBJECT_PROTO ||', 'if (false &&']]],
    // begin's check of the names JSON, String and Math undone.
    ['a top-level let JSON hides the global JSON, and its stringify renames section 0 at a later box', [['if (JSON !== kit.JSON || String !== kit.STRING || Math !== kit.MATH) return;', '']]],
    // json's boxed-primitive check undone: the boxed Number with no hooks of its own is stringified as quiet.
    ['a boxed Number with no hooks of its own, and an Object.prototype.valueOf put in before the draw', [["!== (arr ? '[object Array]' : '[object Object]')) return false;", "!== (arr ? '[object Array]' : '[object Object]')) {}"]]],
    // Both checks undone (each catches these alone): the own hook runs as quiet.
    ...['a boxed Number on Object.prototype with its own toPrimitive puts in a Set.prototype.add', 'a boxed String on Object.prototype with its own toPrimitive puts a toJSON on Object.prototype'].map((n) => [n, [
      ["!== (arr ? '[object Array]' : '[object Object]')) return false;", "!== (arr ? '[object Array]' : '[object Object]')) {}"],
      ['if (kit.gopd(v, kit.TOSTRINGTAG) || kit.gopd(v, kit.TOPRIM) ||', 'if (']]]),
  ]) {
    const a = fillRun('plain', FILLS[name]), b = fillRun('native', FILLS[name], sab);
    if (a.failed || b.failed) { say(`sabotaged fill ${name}: a child failed: ${a.failed || ''} ${b.failed || ''}`); continue; }
    if (!b.kit || isDeepStrictEqual(a.keys, b.keys)) say(`sabotaged fill ${name}: kept quiet after page code, and still gave main's keys (kit ${b.kit})`);
  }
  // Linear budget for fill: 60,000 sections with ids, and 60,000 with no id at all (boxes that find none, and boxes with no
  // sid, which find the first section with no id), each under 3 s.
  for (const [name, fixture] of [
    ['60,000 sections', `(dom) => { const sections = Array.from({ length: 60000 }, (_, i) => ({ id: 's' + i, blocks: [] })); return { sections, boxes: sections.map((s, i) => dom.box(s.id + (i % 997 === 5 ? 'x' : ''))).reverse() }; }`],
    ['60,000 sections with no id', `(dom) => { const sections = Array.from({ length: 60000 }, (_, i) => ({ blocks: [i] })); return { sections, boxes: Array.from({ length: 60000 }, (_, i) => (i % 1000 ? dom.box('s' + i) : dom.box(undefined))) }; }`],
  ]) {
    const r = fillRun('native', fixture);
    if (r.failed) { say(`fill ${name}: child failed: ${r.failed}`); continue; }
    if (!r.kit) say(`fill ${name}: sectionFindKit() refused the stand-in natives`);
    if (r.threw) say(`fill ${name}: threw ${r.threw}`);
    if (r.ms > 3000) say(`fill on ${name} took ${r.ms.toFixed(0)} ms (budget 3000)`);
    const keys = r.keys.filter((k) => k !== null).length, want = name.includes('no id') ? 60 : 60000 - 61;
    if (keys !== want) say(`fill ${name}: ${keys} boxes got a picture key, want ${want}`);
  }

  // closest is asked as often as main asks it when find answers (getters on the row, the sid or a section's id, holes):
  // the row asked for the table stands in for find's first ask.
  {
    const FALLS = {
      'a row with its own dataset': (log, d) => { const bs = ['c', 'b'].map(d.box); for (const b of bs) Object.defineProperty(b.parent, 'dataset', { get() { log.push('own dataset'); return { sid: 'c' }; } }); return { list: ['a', 'b', 'c'].map(sec), boxes: bs }; },
      'a sid behind a getter': (log, d) => { const b = d.box(); Object.defineProperty(b.parent.data, 'sid', { get() { log.push('sid'); return 'c'; } }); return { list: ['a', 'b', 'c'].map(sec), boxes: [b, b] }; },
      'a sid inherited from a getter': (log, d) => { const b = d.box(); b.parent.data = Object.create(Object.defineProperty({}, 'sid', { get() { log.push('inherited sid'); return 'b'; } })); return { list: ['a', 'b', 'c'].map(sec), boxes: [b] }; },
      'an id behind a getter, second': (log, d) => ({ list: [sec('a'), idGetter(log, 'g', 'b'), sec('c')], boxes: [d.box('c'), d.box('zz'), d.box('b')] }),
      'an id behind a getter, first': (log, d) => ({ list: [idGetter(log, 'g', 'a'), sec('b'), sec('c')], boxes: [d.box('c'), d.box('a')] }),
      'a hole second': (log, d) => ({ list: [sec('a'), , sec('c')], boxes: [d.box('zz'), d.box('a')] }), // eslint-disable-line no-sparse-arrays
      'an id that throws, third': (log, d) => { const s = {}; Object.defineProperty(s, 'id', { get() { throw new RangeError('no id'); } }); return { list: [sec('a'), sec('b'), s], boxes: [d.box('c'), d.box('c')] }; },
      'sections with their own find': (log, d) => { const list = ['a', 'b', 'c'].map(sec); list.find = function (f) { log.push('own find'); return Array.prototype.find.call(this, f); }; return { list, boxes: [d.box('c')] }; },
    };
    for (const [name, make] of Object.entries(FALLS)) {
      const counts = [OLD, sectionFind].map((lookup) => { const d = (0, eval)(DOM), k = sectionFindKit({ closest: d.closest, dataset: d.dataset }); const r = run(make, lookup, k, d); return { calls: d.calls.closest, r }; });
      if (counts[0].calls !== counts[1].calls || !isDeepStrictEqual(counts[0].r, counts[1].r)) say(`closest count, ${name}: ${counts[1].calls} ${JSON.stringify(counts[1].r)}, main ${counts[0].calls} ${JSON.stringify(counts[0].r)}`);
    }
  }

  // Loading section-thumbs.js calls no built-in more than main's did: main's file ran nothing at load beyond its imports
  // (render.js and site-style-packs.js), so loading those two alone is main's count. Built-ins are counted from before
  // load; section-thumb-find.js alone counts none.
  {
    const counter = `const counts = {};
for (const [path, o, names] of [['Function.prototype', Function.prototype, ['toString']], ['Array.prototype', Array.prototype, ['find', 'values']], ['Object', Object, ['getOwnPropertyDescriptor', 'getPrototypeOf', 'hasOwn', 'getOwnPropertyNames']], ['Reflect', Reflect, ['apply']], ['Array', Array, ['isArray']], ['Map.prototype', Map.prototype, ['get', 'set', 'has']], ['JSON', JSON, ['stringify']]]) {
  for (const name of names) { const f = o[name], key = path + '.' + name; counts[key] = 0; Object.defineProperty(o, name, { value: function (...a) { counts[key]++; return f.apply(this, a); }, writable: true, configurable: true }); }
}
globalThis.window = { requestIdleCallback() {} };`;
    const load = (urls) => {
      const src = `${counter}\n${urls.map((u) => `await import(${JSON.stringify(u)});`).join('\n')}\nconst seen = { ...counts };\nprocess.stdout.write(JSON.stringify(seen));`;
      const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 });
      return r.status === 0 ? JSON.parse(r.stdout) : { failed: (r.stderr || '').slice(0, 300) };
    };
    const head = load([THUMBS]), base = load([new URL('../../../app/src/render.js', import.meta.url).href, new URL('../../../app/src/site-style-packs.js', import.meta.url).href]);
    if (!isDeepStrictEqual(head, base)) say(`loading section-thumbs.js counted ${JSON.stringify(head)}, main's imports alone ${JSON.stringify(base)}`);
    const alone = load([FIND]);
    if (alone.failed || Object.values(alone).some((c) => c !== 0)) say(`loading section-thumb-find.js counted ${JSON.stringify(alone)}`);
  }

  // A JS closest or dataset on Element and HTMLElement (not the browser's own) is refused at load.
  {
    const src = `class Element {} class HTMLElement extends Element {}
Element.prototype.closest = function closest() { return null; };
Object.defineProperty(HTMLElement.prototype, 'dataset', { get() { return {}; }, configurable: true });
globalThis.Element = Element; globalThis.HTMLElement = HTMLElement;
const { sectionFindKit } = await import(${JSON.stringify(FIND)});
process.stdout.write(String(sectionFindKit() === null));`;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 });
    if (r.stdout !== 'true') say(`a page-made Element was taken as the browser's: ${r.stdout} ${(r.stderr || '').slice(0, 200)}`);
  }

  for (const [name, before, after, extra] of CHILDREN) {
    const a = child(before, after, 'old', extra), b = child(before, after, 'new', extra);
    if (a.failed || b.failed) { say(`${name}: a child failed: ${a.failed || ''} ${b.failed || ''}`); continue; }
    const { '(kit)': kits, ...rest } = b;
    if (name === 'plain' && kits[0] !== 'kit') say('plain child: no kit');
    if (kits[1] !== 'none') say(`${name}: sectionFindKit() with no DOM gave a kit`);
    const { '(kit)': _, ...old } = a;
    for (const k of Object.keys(old)) if (!isDeepStrictEqual(old[k], rest[k])) say(`${name}, ${k}: ${JSON.stringify(rest[k])}, main gave ${JSON.stringify(old[k])}`);
  }
};
