// scripts/cases/chrome/section-thumbs-linear.mjs: the Sections list's pictures (section-thumbs.js fill) find each box's
// section in linear time. Each box asked m.sections.find((x) => x.id === slot.closest('.so-row')?.dataset.sid), a scan of
// every section per box with the row's closest() and dataset read again at each step: n sections took the square of n at
// each draw of the list. sectionFind (section-thumb-find.js) answers from a table of the sections by id while that cannot
// differ from find; otherwise, and from then on, find is asked as before. Every answer, throw and logged read comes out as
// main's (copied in below). Node has no DOM, so a small stand-in DOM is used; its closest and dataset are handed in as the
// browser's own (sectionFindKit's dom), or, in the child Nodes below, made to read as native before load.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { sectionFind, sectionFindKit } from '../../../app/src/section-thumb-find.js';

const FIND = new URL('../../../app/src/section-thumb-find.js', import.meta.url).href;
const THUMBS = new URL('../../../app/src/section-thumbs.js', import.meta.url).href;

// main's lookup, as it was before this change (inside fill).
const OLD = () => (list, slot) => list.find((x) => x.id === slot.closest('.so-row')?.dataset.sid);

// The stand-in DOM, as source text so the child Nodes run the very same one. El.prototype.closest and the dataset getter
// stand for the browser's own: they run no page code and read only the tree.
const DOM = `(() => {
  class El {
    constructor(cls, parent = null, data = {}) { this.cls = cls; this.parent = parent; this.data = data; }
  }
  const closest = function closest(sel) { const c = sel.slice(1); for (let e = this; e; e = e.parent) if (e.cls === c) return e; return null; };
  const dataset = function dataset() { return this.data; };
  Object.defineProperty(El.prototype, 'closest', { value: closest, writable: true, configurable: true });
  Object.defineProperty(El.prototype, 'dataset', { get: dataset, configurable: true });
  const row = (sid) => new El('so-row', null, sid === undefined ? {} : { sid });
  const box = (sid) => new El('so-thumb', row(sid));
  return { El, closest, dataset, row, box };
})()`;
const dom = (0, eval)(DOM);

// One run: each box asked in turn; what came back (the section's place, 'none' or 'other'), or what was thrown, and
// every logged read. make(log, dom) builds a fresh fixture, so old and new each get their own.
const SCENARIO = `(make, lookup, kit, dom) => {
  const log = [], f = make(log, dom), out = [];
  const pick = lookup(kit);
  for (const slot of f.boxes) {
    if (f.before) f.before(slot, f);
    const list = f.list;
    try {
      const s = pick(list, slot);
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
// point; this side loads section-thumb-find.js and reads its kit, handed the stand-in DOM's closest and dataset. What the
// built-ins logged while loading is kept ('(load)') and must match too.
const child = (before, after, side, extra = '') => {
  const src = `
const log0 = [];
const dom = ${DOM};
${before}
${side === 'old' ? 'const kit = null, plainKit = null;' : `const { sectionFind, sectionFindKit } = await import(${JSON.stringify(FIND)});\nconst kit = sectionFindKit({ closest: dom.closest, dataset: dom.dataset });`}
const load = [...log0];
${side === 'old' ? '' : 'const plainKit = sectionFindKit();'}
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

// fill itself, in a child where the stand-in DOM stands as Element and HTMLElement, with its closest and dataset made to
// read as native before load (Function.prototype.toString says so for those two only), so sectionFindKit() takes them.
// With n sections and a box for each, every box gets main's section (its key, from main's hash) and the draw is timed.
const FILL = (n, mode) => `
const dom = ${DOM};
${mode === 'native' ? `{
  const real = Function.prototype.toString;
  const said = new Map([[dom.closest, 'function closest() { [native code] }'], [dom.dataset, 'function get dataset() { [native code] }']]);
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
const { bindSectionThumbs } = await import(${JSON.stringify(THUMBS)});
const { sectionFindKit } = await import(${JSON.stringify(FIND)});
const sections = Array.from({ length: ${n} }, (_, i) => ({ id: 's' + i, blocks: [] }));
const m = { sections, siteStyles: null };
const boxes = sections.map((s, i) => dom.box(s.id + (i % 997 === 5 ? 'x' : ''))).reverse();
const el = { querySelectorAll: () => boxes };
const { fill } = bindSectionThumbs({ model: () => m, view: () => null });
const t0 = performance.now();
fill(el);
const ms = performance.now() - t0;
const hash = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
let wrong = 0;
for (const b of boxes) { const s = sections.find((x) => x.id === b.parent.data.sid); const want = s ? String(hash('null\\n' + JSON.stringify(s))) : undefined; if (b.data.key !== want) wrong++; }
process.stdout.write(JSON.stringify({ ms, wrong, kit: sectionFindKit() !== null }));
`;
const fillRun = (n, mode) => {
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', FILL(n, mode)], { encoding: 'utf8', timeout: 120000 });
  if (r.status !== 0) return { failed: `${r.status} ${r.signal ?? ''} ${(r.stderr || '').slice(0, 400)}` };
  return JSON.parse(r.stdout);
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
    const list = Array.from({ length: 500 }, (_, i) => sec('s' + i)), pick = sectionFind(k);
    for (let i = 0; i < 500; i++) if (pick(list, d.box('s' + (499 - i))) !== list[499 - i]) { say(`table answer ${i} wrong`); break; }
    if (asks !== 500) say(`closest asked ${asks} times for 500 boxes, want 500`);
  }

  // Linear budget: main's lookup against the table on the same boxes.
  {
    const n = 40000, list = Array.from({ length: n }, (_, i) => sec('s' + i)), boxes = list.map((s) => dom.box(s.id)).reverse();
    const pick = sectionFind(kit);
    const t0 = performance.now();
    let ok = true;
    for (let i = 0; i < n; i++) if (pick(list, boxes[i]) !== list[n - 1 - i]) ok = false;
    const ms = performance.now() - t0;
    if (!ok) say('40,000 boxes: a wrong section');
    if (ms > 1500) say(`40,000 boxes took ${ms.toFixed(0)} ms (budget 1500)`);
  }

  // fill on 60,000 sections: with the browser's closest and dataset (stood in), linear and main's answer for every box.
  {
    const r = fillRun(60000, 'native');
    if (r.failed) say(`fill child failed: ${r.failed}`);
    else {
      if (!r.kit) say('fill child: sectionFindKit() refused the stand-in natives');
      if (r.wrong) say(`fill: ${r.wrong} boxes got another key than main's`);
      if (r.ms > 3000) say(`fill on 60,000 sections took ${r.ms.toFixed(0)} ms (budget 3000)`);
    }
    // With no DOM to trust, fill still answers as main (small n: find per box).
    const p = fillRun(1500, 'plain');
    if (p.failed) say(`plain fill child failed: ${p.failed}`);
    else if (p.kit || p.wrong) say(`plain fill: kit ${p.kit}, ${p.wrong} wrong keys`);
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
    // A toString put in before load is the one built-in the kit must call to check it: once, as it refuses it.
    if (name === 'toString logged before load') {
      if (!isDeepStrictEqual(rest['(load)'], ['Function.prototype.toString'])) say(`${name}: load logged ${JSON.stringify(rest['(load)'])}`);
      old['(load)'] = rest['(load)'];
    }
    for (const k of Object.keys(old)) if (!isDeepStrictEqual(old[k], rest[k])) say(`${name}, ${k}: ${JSON.stringify(rest[k])}, main gave ${JSON.stringify(old[k])}`);
  }
};
