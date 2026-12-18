// scripts/cases/chrome/page-check-fix-all-linear.mjs: Check Page's Fix all (page-check-fix.js applyHeadingFixes) finds each
// row's section and block once. It found them with a find over every section and a flatMap and find over the section's
// blocks and stack children for every row, so Fix all on many heading rows took time with rows times blocks: 20,000 rows
// on one section of 20,000 Text blocks took seconds. A model and plan of plain data are now read once into maps of each
// id's first section and block; anything else takes the old finds.
// The checks run in child Node processes, as some patch built-ins. The reference is main's applyHeadingFixes, written out
// below as main has it, with the module's own fixHeadingHtml. Each call is made twice from the same seed, once on main's
// and once on the new function, and the answer, the thrown error, every logged getter or patched built-in call, and every
// block's own properties afterwards are compared with isDeepStrictEqual (Object.is on ids).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { runInThisContext } from 'node:vm';

const ME = fileURLToPath(import.meta.url);
const SRC = new URL('../../../app/src/page-check-fix.js', import.meta.url).href;
const ENV = 'PAGE_CHECK_FIX_ALL_CHILD';
// Children: 'main' runs every plain row, the fuzz and the timings; each other one patches a built-in, before or after
// page-check-fix.js is imported, and compares rows and fuzz call for call.
const MODES = ['main', 'find-after', 'find-getter-before', 'find-getter-throws-before', 'iterator-before', 'next-after',
  'object-id-getter', 'array-index-setter', 'object-index-getter', 'exec-renames', 'add-renames', 'map-after', 'flatmap-after',
  'apply-throws-before', 'lexical-map', 'descriptor-get', 'shared-lists'];

export default ({ errors }) => {
  for (const mode of MODES) {
    let out;
    try {
      out = execFileSync(process.execPath, [ME], { env: { ...process.env, [ENV]: mode }, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 26, timeout: 180000 });
    } catch (e) {
      errors.push(`page check fix all linear (${mode}): the child failed: ${String(e.stderr || e.message).slice(0, 600)}`);
      continue;
    }
    const got = JSON.parse(out.trim().split('\n').at(-1));
    for (const m of got.errors) errors.push(`page check fix all linear (${mode}): ${m}`);
    if (!got.done) errors.push(`page check fix all linear (${mode}): the child did not finish`);
  }
};

// main's applyHeadingFixes, as origin/main has it, with fixHeadingHtml passed in.
const mainApply = (fixHeadingHtml) => function applyHeadingFixes(model, plan) {
  const changed = new Set();
  for (const p of plan || []) {
    const s = (model?.sections || []).find((x) => x.id === p.sid);
    const b = (s?.blocks || []).flatMap((x) => [x, ...(x.children || [])]).find((x) => x.id === p.bid);
    if (!b || b.type !== 'text' || b.textHtml != null || typeof b.html !== 'string') continue;
    const next = fixHeadingHtml(b.html, p.index, p.to, p.from);
    if (next !== b.html) { b.html = next; changed.add(s.id); }
  }
  return [...changed];
};

const nativeFind = Array.prototype.find, NativeMap = Map;
// A seeded random source (mulberry32).
const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Every own property of what a call touched, read by descriptor (a getter is not run): the state after a call.
function snap(v, seen = new NativeMap()) {
  if ((typeof v !== 'object' && typeof v !== 'function') || v === null) return v;
  if (seen.has(v)) return ['seen', seen.get(v)];
  seen.set(v, seen.size);
  const out = { proto: Object.getPrototypeOf(v) === Object.prototype ? 'O' : Object.getPrototypeOf(v) === Array.prototype ? 'A' : Object.getPrototypeOf(v) === null ? 'null' : 'other' };
  for (const k of Reflect.ownKeys(v)) {
    const d = Object.getOwnPropertyDescriptor(v, k);
    Object.defineProperty(out, String(k), { value: Object.hasOwn(d, 'value') ? snap(d.value, seen) : ['accessor', !!d.get, !!d.set], enumerable: true });
  }
  return out;
}

// One fuzzed call: build(log) gives { model, plan } from the seed, the same each time it is called. odd puts one shape
// in that the maps must leave to the old finds (with log, a getter logs each read).
function fuzzCase(seed, odd) {
  return (log) => {
    const r = rng(seed), pick = (a) => a[Math.floor(r() * a.length)], shared = { shared: 1 };
    const IDS = ['a', 'b', 'c', 0, -0, NaN, 1, '1', null, shared, undefined, 'absent'];
    const used = { s: [], b: [] }; // ids put in, so most rows name a real section and block
    const id = (k) => { const v = pick(IDS); if (k) used[k].push(v); return v; };
    const named = (k) => (used[k].length && r() < 0.75 ? pick(used[k]) : id());
    const H = ['<h1>A</h1><h1>B</h1><h1>C</h1>', '<h1>A</h1><h1>B</h1><h1>C</h1>', '<h1>A</h1><h1>B</h1>', '<h2>x</h2><h4>y</h4>', '<h1 class="t">a<h1>b</h1></h1><h3>c</h3><h1>d</h1>', '<p>no</p>', '<H1>A</h1><h2>B</h2><h5>C</h5>', '', 7, null];
    const block = (depth) => {
      const b = {};
      const i = id('b'); if (i !== 'absent') b.id = i;
      const t = r(); b.type = t < 0.7 ? 'text' : t < 0.85 ? 'image' : 'stack';
      const h = pick(H); if (h !== null || r() < 0.5) b.html = h;
      if (r() < 0.1) b.textHtml = r() < 0.5 ? null : '<p>s</p>';
      if (depth === 0 && r() < 0.3) { b.children = []; for (let k = Math.floor(r() * 4); k > 0; k--) b.children.push(block(1)); }
      else if (depth === 0 && r() < 0.1) b.children = pick([null, 0, '', undefined, false]);
      return b;
    };
    const sections = [];
    for (let s = Math.floor(r() * 5); s > 0; s--) {
      const sec = {}; const i = id('s'); if (i !== 'absent') sec.id = i;
      if (r() < 0.9) { sec.blocks = []; for (let k = Math.floor(r() * 7); k > 0; k--) sec.blocks.push(block(0)); } else if (r() < 0.5) sec.blocks = null;
      sections.push(sec);
    }
    // Some blocks are the same object twice, as a block and as a stack child.
    const all = sections.flatMap((s) => s.blocks || []);
    if (all.length > 1 && r() < 0.2) { const s = pick(sections); if (Array.isArray(s.blocks)) s.blocks.push(pick(all)); }
    const plan = [];
    for (let k = Math.floor(r() * 9); k > 0; k--) {
      const p = {}; const si = named('s'), bi = named('b');
      if (si !== 'absent') p.sid = si; if (bi !== 'absent') p.bid = bi;
      p.index = pick([0, 1, 2, 3, 0, 1, -1, '1']);
      const f = pick([1, 2, 4, 5, null, undefined, 'absent', 'absent', 'absent']); if (f !== 'absent') p.from = f;
      p.to = pick([1, 2, 3, 4, 2, '3', null]);
      plan.push(p);
    }
    let model = r() < 0.95 ? { sections } : pick([null, undefined, {}, { sections: null }]);
    let thePlan = r() < 0.95 ? plan : pick([null, undefined, []]);
    if (odd) {
      const blocks = sections.flatMap((s) => (Array.isArray(s.blocks) ? s.blocks : []));
      const get = (o, k, v, what) => Object.defineProperty(o, k, { configurable: true, enumerable: true, get() { log.push(['get', what]); return v; } });
      const kind = Math.floor(r() * 16);
      if (kind === 0 && blocks.length) { const b = pick(blocks); get(b, 'id', b.id, 'block id'); }
      else if (kind === 1 && sections.length) { const s = pick(sections); get(s, 'id', s.id, 'section id'); }
      else if (kind === 2 && sections.length) { const s = pick(sections); get(s, 'blocks', s.blocks, 'blocks'); }
      else if (kind === 3 && sections.length) { const s = pick(sections); if (Array.isArray(s.blocks)) s.blocks.splice(Math.floor(r() * (s.blocks.length + 1)), 0, null); }
      else if (kind === 4 && sections.length) { const s = pick(sections); if (Array.isArray(s.blocks)) { s.blocks.length += 1; s.blocks.push(block(0)); } } // a hole
      else if (kind === 5 && blocks.length) { const b = pick(blocks); b.children = 'ab'; }
      else if (kind === 6 && blocks.length) { const b = pick(blocks); get(b, 'html', b.html, 'html'); }
      else if (kind === 7 && blocks.length) { const b = pick(blocks); Object.defineProperty(b, 'html', { value: b.html, writable: false, enumerable: true, configurable: true }); }
      else if (kind === 8 && plan.length) { const p = pick(plan); const to = p.to; p.to = { toString() { log.push(['to']); if (blocks.length) blocks[0].id = 'renamed'; if (sections[0]) sections[0].id = 'gone'; return String(to); } }; }
      else if (kind === 9 && sections.length) { class A extends Array {} const s = pick(sections); if (Array.isArray(s.blocks)) s.blocks = A.from(s.blocks); }
      else if (kind === 10 && sections.length) { const s = pick(sections); if (Array.isArray(s.blocks)) Object.defineProperty(s.blocks, 'find', { configurable: true, writable: true, value(f) { log.push(['own find']); return nativeFind.call(this, f); } }); }
      else if (kind === 11 && blocks.length) { class B {} const b = pick(blocks); Object.setPrototypeOf(b, B.prototype); B.prototype.type = 'text'; }
      else if (kind === 12 && plan.length) { const p = pick(plan); get(p, 'bid', p.bid, 'row bid'); }
      else if (kind === 13) model = pick([5, 'x', true]);
      else if (kind === 14 && plan.length) plan.splice(Math.floor(r() * plan.length), 0, null);
      else if (kind === 15 && blocks.length) { const b = pick(blocks); Object.setPrototypeOf(b, null); }
      else if (sections.length) sections.push(7);
    }
    return { model, plan: thePlan };
  };
}

// Rows written out: first match wins, NaN never meets, -0 meets 0, stack children after their stack, falsy lists.
function writtenRows() {
  const t = (id, html, more) => ({ id, type: 'text', html, ...more });
  const two = () => [t('a', '<h1>A</h1><h1>B</h1>'), t('b', '<h1>C</h1><h1>D</h1><h1>E</h1>')];
  const logged = (log, what, list, k, fn) => Object.defineProperty(list, k, { configurable: true, writable: true, value(...a) { log.push([what]); return fn.apply(this, a); } });
  return [
    ['two H1s, the second fixed', () => ({ model: { sections: [{ id: 's', blocks: [t('a', '<h1>A</h1><h1>B</h1>')] }] }, plan: [{ sid: 's', bid: 'a', index: 1, from: 1, to: 2 }] })],
    ['the first of two like-named blocks', () => ({ model: { sections: [{ id: 's', blocks: [t('a', '<h1>1</h1><h1>2</h1>'), t('a', '<h1>3</h1><h1>4</h1>')] }] }, plan: [{ sid: 's', bid: 'a', index: 1, from: 1, to: 2 }, { sid: 's', bid: 'a', index: 1, from: 2, to: 3 }] })],
    ['the first of two like-named sections', () => ({ model: { sections: [{ id: 's', blocks: [] }, { id: 's', blocks: [t('a', '<h1>A</h1><h1>B</h1>')] }] }, plan: [{ sid: 's', bid: 'a', index: 1, from: 1, to: 2 }] })],
    ['a NaN id never meets', () => ({ model: { sections: [{ id: NaN, blocks: [t(NaN, '<h1>A</h1><h1>B</h1>')] }, { id: 's', blocks: [t(NaN, '<h1>A</h1><h1>B</h1>')] }] }, plan: [{ sid: NaN, bid: NaN, index: 1, to: 2 }, { sid: 's', bid: NaN, index: 1, to: 2 }] })],
    ['-0 meets 0', () => ({ model: { sections: [{ id: -0, blocks: [t(0, '<h1>A</h1><h1>B</h1>')] }] }, plan: [{ sid: 0, bid: -0, index: 1, from: 1, to: 2 }] })],
    ['1 and "1" are two ids', () => ({ model: { sections: [{ id: 1, blocks: [t('1', '<h1>A</h1><h1>B</h1>'), t(1, '<h1>C</h1><h1>D</h1>')] }] }, plan: [{ sid: '1', bid: 1, index: 1, to: 2 }, { sid: 1, bid: 1, index: 1, to: 2 }] })],
    ['an absent id meets an absent sid', () => ({ model: { sections: [{ blocks: [{ type: 'text', html: '<h1>A</h1><h1>B</h1>' }] }] }, plan: [{ index: 1, to: 2 }] })],
    ['a stack child is found after its stack, before the next block', () => ({ model: { sections: [{ id: 's', blocks: [{ id: 'k', type: 'stack', children: [t('c', '<h1>A</h1><h1>B</h1>')] }, t('c', '<h1>X</h1><h1>Y</h1>')] }] }, plan: [{ sid: 's', bid: 'c', index: 1, from: 1, to: 2 }] })],
    ['a stack child of a stack child is not read', () => ({ model: { sections: [{ id: 's', blocks: [{ id: 'k', children: [{ id: 'k2', children: [t('d', '<h1>A</h1><h1>B</h1>')] }] }] }] }, plan: [{ sid: 's', bid: 'd', index: 1, to: 2 }] })],
    ['falsy lists', () => ({ model: { sections: [{ id: 's', blocks: 0 }, { id: 't', blocks: [{ id: 'k', children: '' }, t('a', '<h1>A</h1><h1>B</h1>', { children: null })] }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }, { sid: 't', bid: 'a', index: 1, to: 2 }] })],
    ['no model, no plan, empty sections', () => ({ model: null, plan: [{ sid: 's', bid: 'a', index: 0, to: 2 }] })],
    ['an image, a Scrolling text, a number html', () => ({ model: { sections: [{ id: 's', blocks: [{ id: 'i', type: 'image', html: '<h1>A</h1>' }, t('m', '<h1>A</h1>', { textHtml: '<h1>A</h1>' }), t('n', 5)] }] }, plan: [{ sid: 's', bid: 'i', index: 0, to: 2 }, { sid: 's', bid: 'm', index: 0, to: 2 }, { sid: 's', bid: 'n', index: 0, to: 2 }] })],
    ['a section changed twice is named once', () => ({ model: { sections: [{ id: 's', blocks: [t('a', '<h1>A</h1><h1>B</h1><h1>C</h1>')] }] }, plan: [{ sid: 's', bid: 'a', index: 1, from: 1, to: 2 }, { sid: 's', bid: 'a', index: 2, from: 1, to: 2 }] })],
    ['a frozen block throws as before', () => ({ model: { sections: [{ id: 's', blocks: [Object.freeze(t('a', '<h1>A</h1><h1>B</h1>'))] }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }] })],
    ['a null row throws as before', () => ({ model: { sections: [{ id: 's', blocks: [t('a', '<h1>A</h1><h1>B</h1>')] }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }, null] })],
    ['a null section throws when reached', () => ({ model: { sections: [{ id: 's', blocks: [t('a', '<h1>A</h1><h1>B</h1>')] }, null] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }, { sid: 'x', bid: 'a', index: 1, to: 2 }] })],
    ['a symbol to throws as before', () => ({ model: { sections: [{ id: 's', blocks: [t('a', '<h1>A</h1><h1>B</h1>')] }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: Symbol.for('t') }] })],
    // A row's to whose toString renames a section and a block in the middle of the call: the rows after it must see the
    // new names, as the old finds did.
    ['a to whose toString renames', () => {
      const sec = { id: 's', blocks: two() };
      const to = { toString() { sec.id = 'z'; sec.blocks[1].id = 'q'; return '2'; } };
      return { model: { sections: [sec] }, plan: [{ sid: 's', bid: 'a', index: 1, to }, { sid: 'z', bid: 'q', index: 1, to: 2 }, { sid: 's', bid: 'b', index: 2, to: 2 }] };
    }],
    ['a to whose toString adds a block before', () => {
      const sec = { id: 's', blocks: two() };
      const to = { toString() { sec.blocks.unshift(t('b', '<h1>N</h1><h1>M</h1>')); return '2'; } };
      return { model: { sections: [sec] }, plan: [{ sid: 's', bid: 'a', index: 1, to }, { sid: 's', bid: 'b', index: 1, to: 3 }] };
    }],
    ['an Array subclass that logs its making', (log) => {
      class Logged extends Array { constructor(...a) { super(...a); log.push(['made', a.length]); } }
      const blocks = Logged.from(two());
      log.length = 0;
      return { model: { sections: [{ id: 's', blocks }] }, plan: [{ sid: 's', bid: 'b', index: 1, to: 2 }] };
    }],
    ['sections with an own find', (log) => { const sections = [{ id: 's', blocks: two() }]; logged(log, 'own find', sections, 'find', nativeFind); return { model: { sections }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }] }; }],
    ['blocks with an own flatMap', (log) => { const blocks = two(); logged(log, 'own flatMap', blocks, 'flatMap', Array.prototype.flatMap); return { model: { sections: [{ id: 's', blocks }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }] }; }],
    ['children with an own iterator', (log) => { const children = two(); logged(log, 'own iterator', children, Symbol.iterator, Array.prototype[Symbol.iterator]); return { model: { sections: [{ id: 's', blocks: [{ id: 'k', children }] }] }, plan: [{ sid: 's', bid: 'b', index: 1, to: 2 }] }; }],
    ['blocks that are an array-like object', () => ({ model: { sections: [{ id: 's', blocks: { length: 1, 0: t('a', '<h1>A</h1><h1>B</h1>') } }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }] })],
    ['children that are an array-like object', () => ({ model: { sections: [{ id: 's', blocks: [{ id: 'k', children: { length: 1, 0: t('a', '<h1>A</h1><h1>B</h1>') } }] }] }, plan: [{ sid: 's', bid: 'a', index: 1, to: 2 }] })],
    ['a plan that is an array-like object', () => ({ model: { sections: [{ id: 's', blocks: two() }] }, plan: { length: 1, 0: { sid: 's', bid: 'a', index: 1, to: 2 } } })],
    ['shared blocks keep the section id and the first matching child', () => {
      const children = two(), blocks = [{ id: 'k', children }, ...two(), { id: 'k2', children }];
      return { model: { sections: [{ id: 's', blocks }, { id: 't', blocks }] },
        plan: [{ sid: 's', bid: 'a', index: 1, from: 1, to: 2 }, { sid: 't', bid: 'a', index: 1, from: 2, to: 3 }] };
    }],
    ['a block that is also the section', () => { const s = { id: 's', type: 'text', html: '<h1>A</h1><h1>B</h1>' }; s.blocks = [s]; return { model: { sections: [s] }, plan: [{ sid: 's', bid: 's', index: 1, to: 2 }] }; }],
  ];
}

async function child(mode) {
  const errs = [], say = (m) => errs.push(m);
  let sink = null; // the running call's log
  let noting = false; // an index setter on Array.prototype runs on the log's own push: it is not logged again
  const note = (...x) => { if (noting || !sink) return; noting = true; try { sink.push(x); } finally { noting = false; } };
  const restore = [];
  const patch = (o, k, d) => { const was = Object.getOwnPropertyDescriptor(o, k); restore.push(() => (was ? Object.defineProperty(o, k, was) : delete o[k])); Object.defineProperty(o, k, Object.hasOwn(d, 'value') ? { configurable: true, writable: true, ...d } : { configurable: true, ...d }); };
  const ITER_PROTO = Object.getPrototypeOf([][Symbol.iterator]());
  const nativeNext = ITER_PROTO.next, nativeValues = Array.prototype[Symbol.iterator];
  const nativeExec = RegExp.prototype.exec, nativeAdd = Set.prototype.add, nativeFlatMap = Array.prototype.flatMap;
  let renameAt = -1, renameModel = null; // exec-renames and add-renames: the call count at which a block id is renamed
  const rename = () => {
    if (renameAt-- !== 0 || !renameModel) return;
    for (const s of renameModel?.sections || []) for (const b of s?.blocks || []) if (b && typeof b === 'object' && 'id' in b) { b.id = 'renamed'; s.id = 'renamed'; return; }
  };
  const descriptor = Object.getOwnPropertyDescriptor;
  let watched, reads = 0, dataFlag = false;
  const before = () => {
    if (mode === 'apply-throws-before') patch(Reflect, 'apply', { value() { throw new Error('patched Reflect.apply'); } });
    if (mode === 'descriptor-get') {
      // A data descriptor has no get. Also simulate a descriptor provider omitting a getter altogether.
      patch(Object, 'getOwnPropertyDescriptor', { value(o, k) {
        const d = descriptor(o, k);
        if (o === RegExp.prototype && k === 'flags') {
          if (dataFlag) return { value: 'g', writable: true, enumerable: false, configurable: true };
          delete d.get;
        }
        return d;
      } });
      patch(Object.prototype, 'get', { get() { note('inherited get'); throw new Error('inherited get'); } });
    }
    if (mode === 'shared-lists') patch(Object, 'getOwnPropertyDescriptor', { value(o, k) {
      if (watched && watched.has(o)) reads++;
      return descriptor(o, k);
    } });
    if (mode === 'find-getter-before' || mode === 'find-getter-throws-before') {
      const throws = mode === 'find-getter-throws-before';
      Object.defineProperty(Array.prototype, 'find', { configurable: true, get() { note('find getter'); if (throws) throw new Error('find getter'); return nativeFind; } });
    }
    if (mode === 'iterator-before') patch(Array.prototype, Symbol.iterator, { value: function values() { note('iterator'); return nativeValues.call(this); } });
  };
  const after = () => {
    if (mode === 'lexical-map') runInThisContext("let Map = class { constructor() { throw new Error('lexical Map'); } }");
    if (mode === 'descriptor-get' || mode === 'apply-throws-before') while (restore.length) restore.pop()();
    if (mode === 'find-after') patch(Array.prototype, 'find', { value: function find(f, t) { note('find', this.length); return nativeFind.call(this, f, t); } });
    if (mode === 'flatmap-after') patch(Array.prototype, 'flatMap', { value: function flatMap(f, t) { note('flatMap', this.length); return nativeFlatMap.call(this, f, t); } });
    if (mode === 'next-after') patch(ITER_PROTO, 'next', { value: function next() { note('next'); return nativeNext.call(this); } });
    if (mode === 'object-id-getter') patch(Object.prototype, 'id', { get() { note('proto id'); return 'p'; }, set(v) { Object.defineProperty(this, 'id', { value: v, writable: true, enumerable: true, configurable: true }); } });
    if (mode === 'array-index-setter') patch(Array.prototype, '0', { get() { return undefined; }, set(v) { note('index set'); Object.defineProperty(this, '0', { value: v, writable: true, enumerable: true, configurable: true }); } });
    if (mode === 'object-index-getter') patch(Object.prototype, '3', { get() { note('proto 3'); return undefined; }, set(v) { Object.defineProperty(this, '3', { value: v, writable: true, enumerable: true, configurable: true }); } });
    if (mode === 'exec-renames') patch(RegExp.prototype, 'exec', { value: function exec(s) { note('exec'); rename(); return nativeExec.call(this, s); } });
    if (mode === 'add-renames') patch(Set.prototype, 'add', { value: function add(v) { note('add'); rename(); return nativeAdd.call(this, v); } });
    if (mode === 'map-after') { const M = Map; patch(globalThis, 'Map', { value: class LoggedMap extends M { get(k) { note('map get'); return super.get(k); } } }); }
  };
  before();
  // main's module reads nothing at load, so the import must log nothing (no getter, no patched iterator).
  let NEW;
  const importLog = [];
  sink = importLog;
  try {
    NEW = await import(`${SRC}?${mode}`);
    if (mode === 'descriptor-get') {
      dataFlag = true;
      await import(`${SRC}?data-flag`);
    }
  } catch (e) {
    sink = null;
    say(`importing page-check-fix.js threw ${e?.message}`);
    console.log(JSON.stringify({ errors: errs, done: true }));
    return;
  }
  sink = null;
  if (importLog.length) say(`the import ran ${JSON.stringify(importLog)}`);
  after();
  const MAIN = mainApply(NEW.fixHeadingHtml);

  const run = (fn, build, at) => {
    const log = [], { model, plan } = build(log);
    renameModel = model; renameAt = at;
    sink = log;
    let out, err = null;
    try { out = fn(model, plan); } catch (e) { err = [e?.constructor?.name, String(e?.message)]; }
    sink = null; renameModel = null;
    return { out, err, log, after: snap({ model, plan }) };
  };
  let compared = 0, changedSome = 0, threw = 0;
  const same = (what, build, at = -1) => {
    const a = run(NEW.applyHeadingFixes, build, at), b = run(MAIN, build, at);
    compared++;
    if (a.out?.length) changedSome++;
    if (a.err) threw++;
    if (!isDeepStrictEqual(a, b)) {
      const k = ['out', 'err', 'log', 'after'].find((x) => !isDeepStrictEqual(a[x], b[x]));
      say(`${what}: ${k} differs from main: ${String(JSON.stringify(a[k]) ?? a[k]).slice(0, 200)} vs ${String(JSON.stringify(b[k]) ?? b[k]).slice(0, 200)}`);
    }
    return a;
  };

  if (mode === 'shared-lists') {
    // Count descriptor reads of the shared array and its items, including id reads while indexing.
    // A fresh map per section, or flattening a repeated stack each time, costs n squared.
    const n = 400;
    for (const shape of ['empty', 'blocks', 'stacks', 'children across sections']) {
      const items = Array.from({ length: n }, (_, id) => ({ id, type: 'text', html: '<h1>A</h1>' }));
      const blocks = shape === 'stacks' ? items.map(() => ({ children: items })) : items;
      const sections = shape === 'stacks' ? [{ id: 0, blocks }] : items.map(({ id }) => ({
        id, blocks: shape === 'children across sections' ? [{ children: items }] : blocks,
      }));
      const plan = shape === 'empty' ? [] : items.map(({ id }) => ({ sid: shape === 'stacks' ? 0 : id, bid: id, index: 0, to: 2 }));
      watched = new Set([sections, items, ...items]);
      reads = 0;
      const out = NEW.applyHeadingFixes({ sections }, plan);
      watched = null;
      const ids = [...new Set(plan.map((p) => p.sid))], html = plan.length ? '<h2>A</h2>' : '<h1>A</h1>';
      if (!isDeepStrictEqual(out, ids) || !items.every((b) => b.html === html)) say(`${shape}: wrong result`);
      if (plan.length ? reads < n || reads > 20 * n : reads !== 0) say(`${shape}: ${reads} reads for ${n} shared items`);
    }
  }
  const rows = writtenRows();
  const want = { 'shared blocks keep the section id and the first matching child': ['s', 't'],
    'two H1s, the second fixed': ['s'], 'the first of two like-named blocks': ['s'], 'a NaN id never meets': [], '-0 meets 0': [0],
    '1 and "1" are two ids': [1], 'a stack child of a stack child is not read': [], 'falsy lists': ['t'], 'no model, no plan, empty sections': [],
    'an image, a Scrolling text, a number html': [], 'a section changed twice is named once': ['s'] };
  for (const [what, build] of rows) {
    const got = same(what, build);
    if (mode === 'main' && want[what] && !isDeepStrictEqual(got.out, want[what])) say(`${what}: gave ${JSON.stringify(got.out)}, want ${JSON.stringify(want[what])}`);
    // With exec or add renaming a block in the middle of the call, each place it could happen is tried.
    if (mode === 'exec-renames' || mode === 'add-renames') for (let at = 0; at < 6; at++) same(`${what}, renamed at call ${at}`, build, at);
  }
  const N = mode === 'main' ? 6000 : 600;
  for (let seed = 1; seed <= N; seed++) {
    const isOdd = seed % 5 === 0;
    same(`fuzz seed ${seed}${isOdd ? ' (odd)' : ''}`, fuzzCase(20261219 + seed, isOdd), mode.endsWith('renames') ? seed % 7 : -1);
  }
  if (compared < N + rows.length) say(`only ${compared} calls compared`);
  if (mode === 'main' && changedSome < N / 12) say(`only ${changedSome} of ${compared} calls changed a heading`);
  if (mode === 'main' && threw < 50) say(`only ${threw} calls threw`);

  if (mode === 'main') {
    // On main the first three shapes took about 15 s, 8 s and 9 s.
    const text = (id) => ({ id, type: 'text', html: '<h1>A</h1><p>x</p><h1>B</h1>' });
    const row = (sid, bid) => ({ sid, bid, index: 1, from: 1, to: 2 });
    const M = 20000;
    for (const [what, build, sids] of [
      ['20,000 rows on one section of 20,000 Text blocks', () => ({ model: { sections: [{ id: 's', blocks: Array.from({ length: M }, (_, i) => text(`b${i}`)) }] }, plan: Array.from({ length: M }, (_, i) => row('s', `b${i}`)) }), 1],
      ['40,000 rows on 40,000 sections of one Text block', () => ({ model: { sections: Array.from({ length: 2 * M }, (_, i) => ({ id: `s${i}`, blocks: [text('b')] })) }, plan: Array.from({ length: 2 * M }, (_, i) => row(`s${i}`, 'b')) }), 2 * M],
      ['20,000 rows on 2,000 stacks of 10 children', () => ({ model: { sections: [{ id: 's', blocks: Array.from({ length: M / 10 }, (_, i) => ({ id: `k${i}`, type: 'stack', children: Array.from({ length: 10 }, (_, j) => text(`c${i}-${j}`)) })) }] }, plan: Array.from({ length: M }, (_, i) => row('s', `c${Math.floor(i / 10)}-${i % 10}`)) }), 1],
      // Each section has its own child with the same id. Scanning all matching stacks per row is quadratic.
      ['40,000 sections with the same child id', () => ({
        model: { sections: Array.from({ length: 2 * M }, (_, i) => ({ id: i, blocks: [{ type: 'stack', children: [text('b')] }] })) },
        plan: Array.from({ length: 2 * M }, (_, i) => row(i, 'b')),
      }), 2 * M],
      // Conversely, one section can have many stacks. Each id here belongs to just one of them.
      ['40,000 stacks with distinct child ids', () => ({
        model: { sections: [{ id: 's', blocks: Array.from({ length: 2 * M }, (_, i) => ({ type: 'stack', children: [text(i)] })) }] },
        plan: Array.from({ length: 2 * M }, (_, i) => row('s', i)),
      }), 1],
    ]) {
      const { model, plan } = build();
      const t0 = performance.now();
      const out = NEW.applyHeadingFixes(model, plan);
      const ms = performance.now() - t0;
      const blocks = model.sections.flatMap((s) => s.blocks.flatMap((b) => [b, ...(b.children || [])])).filter((b) => b.type === 'text');
      if (out.length !== sids) say(`${what}: ${out.length} sections changed, want ${sids}`);
      if (!blocks.every((b) => b.html === '<h1>A</h1><p>x</p><h2>B</h2>')) say(`${what}: not every block was fixed`);
      if (ms > 1500) say(`${what} took ${Math.round(ms)} ms`);
    }
  }
  for (const r of restore.reverse()) r();
  console.log(JSON.stringify({ errors: errs, done: true }));
}

if (process.env[ENV]) child(process.env[ENV]);
