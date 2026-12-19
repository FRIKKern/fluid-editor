// scripts/cases/chrome/accordion-motion-linear.mjs: a press on a published accordion (bindAccordionMotion,
// accordion-motion.js) reads each item's first record in linear time. The observer asked
// records.filter((x) => x.target === li)[0] for every item it moved, a scan of every record each time, and Expand all on
// n items brings n records: 4,000 items took about 0.08 s, 8,000 about 0.3 s, 16,000 about 1.2 s (in Node, through a
// target getter as a browser's MutationRecord has; now 16,000 take about 0.02 s and 60,000 about 0.06 s). The observer now answers from a table of each target's first record
// while main's line cannot read otherwise, and goes main's way for the rest of the press if not.
//
// In plain Node there is no engine MutationObserver, so the table never turns on and every row must read as main's,
// logged reads and all. Child Node processes stand in for the engine: Function.prototype.toString, swapped before load,
// says '[native code]' for this file's MutationObserver, MutationRecord and its target getter, so the table runs there;
// each child that swaps, logs or throws from a built-in runs on its own.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { bindAccordionMotion, ACCORDION_MOTION_SCRIPT } from '../../../app/src/accordion-motion.js';

const MOTION = new URL('../../../app/src/accordion-motion.js', import.meta.url).href;

// main's bindAccordionMotion, as it was before this change.
function oldBind(doc) {
  const win = doc.defaultView;
  if (win.__accordionMotion) return;
  win.__accordionMotion = true;
  const runs = new WeakMap();
  let pressed = false;
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('.accordion-item__click-target, .accordion-all') || (win.frameElement && !doc.body.classList.contains('is-preview'))) return;
    pressed = true;
    win.setTimeout(() => { pressed = false; }, 0);
  }, true);
  const move = (li, open) => {
    const dd = li.querySelector(':scope > .accordion-item__dropdown');
    if (!dd?.animate) return;
    const run = runs.get(dd);
    dd.setAttribute('data-accordion-moving', '');
    dd.style.overflow = 'hidden';
    const now = dd.getBoundingClientRect().height;
    run?.cancel();
    const full = dd.getBoundingClientRect().height;
    const from = run ? now : open ? 0 : full, to = open ? full : 0;
    const a = dd.animate({ height: [`${from}px`, `${to}px`] }, { duration: 300, easing: 'ease' });
    runs.set(dd, a);
    li.querySelector(':scope > .accordion-item__title-wrapper .plus__vertical-line')?.animate({ transform: open ? ['rotate(90deg)', 'rotate(0deg)'] : ['rotate(0deg)', 'rotate(90deg)'] }, { duration: 300, easing: 'ease' });
    a.onfinish = () => {
      if (runs.get(dd) !== a) return;
      runs.delete(dd);
      dd.removeAttribute('data-accordion-moving');
      dd.style.overflow = '';
    };
  };
  new win.MutationObserver((records) => {
    if (!pressed || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new Set();
    for (const r of records) {
      const li = r.target;
      if (seen.has(li) || !li.classList?.contains('accordion-item')) continue;
      seen.add(li);
      const open = li.hasAttribute('data-is-open'), was = records.filter((x) => x.target === li)[0].oldValue !== null;
      if (open !== was) move(li, open);
    }
  }).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-is-open'], attributeOldValue: true, subtree: true });
}

// The page this file stands up: a MutationObserver that keeps its callback, and records whose target and oldValue are
// getters on MutationRecord.prototype (private fields, so a record has no own keys). H.log takes every logged read; H.reads
// counts the target getter's calls. All of it is source text, so each child runs the very same lines.
const ENV = `(H) => {
  const env = { cb: null };
  env.MO = class MutationObserver { constructor(cb) { env.cb = cb; } observe() {} };
  env.MR = class MutationRecord {
    #t; #o;
    constructor(t, o) { this.#t = t; this.#o = o; }
    get target() { H.reads++; return this.#t; }
    get oldValue() { return this.#o; }
  };
  return env;
}`;
// One run: bind, a press, then each batch handed to the observer. What moved (each animate call, by item) and what each
// batch threw come back, with H.log.
const RUN = `(bind, env, make, H) => {
  const log = []; H.log = log; H.reads = 0;
  const item = (name, o = {}) => {
    const dd = { style: {}, setAttribute() {}, removeAttribute() {}, getBoundingClientRect: () => ({ height: 40 }),
      animate(k) { log.push(name + ' ' + k.height.join('>')); o.onAnimate?.(); return { cancel() { log.push(name + ' cancel'); } }; } };
    return { name, classList: { contains: (c) => { o.onClass?.(); return c === 'accordion-item' && (o.cls ? o.cls() : true); } },
      hasAttribute: (a) => { o.onHas?.(); return a === 'data-is-open' && (o.open ? o.open() : !!o.isOpen); },
      querySelector: (s) => (s.includes('dropdown') ? dd : null) };
  };
  const rec = (li, old) => new env.MR(li, old);
  const f = make({ log, item, rec, env, H });
  let click = null;
  const win = { setTimeout() {}, matchMedia: f.reduce ? () => ({ matches: true }) : undefined, MutationObserver: env.MO, MutationRecord: env.MR };
  const doc = { defaultView: win, addEventListener(t, fn) { click = fn; }, documentElement: {}, body: { classList: { contains: () => true } } };
  bind(doc);
  click({ target: { closest: () => true } });
  const out = [];
  for (const batch of f.batches) {
    try { env.cb(batch(), {}); out.push('ok'); } catch (e) { out.push((e && e.constructor && e.constructor.name) + ': ' + (e && e.message)); }
  }
  try { f.done?.(); } catch {}
  return { out, log, reads: H.reads };
}`;
// The rows: each a make({ log, item, rec, env, H }) giving batches (each a function giving a records list).
const ROWS = `({
  'Expand all: each item once, closed to open': ({ item, rec }) => { const l = [0, 1, 2, 3].map((i) => item('i' + i, { isOpen: true })); return { batches: [() => l.map((li) => rec(li, null))] }; },
  'Collapse all and one already shut': ({ item, rec }) => { const a = item('a'), b = item('b'), c = item('c', { isOpen: true }); return { batches: [() => [rec(a, ''), rec(b, null), rec(c, '')]] }; },
  'an item twice: its first record counts': ({ item, rec }) => { const a = item('a', { isOpen: true }), b = item('b'); return { batches: [() => [rec(a, null), rec(b, ''), rec(a, ''), rec(b, null)], () => [rec(a, ''), rec(a, null)]] }; },
  'a target that is not an item, then is': ({ item, rec }) => { let n = 0; const a = item('a', { isOpen: true, cls: () => n++ > 0 }), b = item('b', { isOpen: true }); return { batches: [() => [rec(a, ''), rec(b, null), rec(a, null)]] }; },
  'an item that stops being one': ({ item, rec }) => { let n = 0; const a = item('a', { isOpen: true, cls: () => n++ < 1 }); return { batches: [() => [rec(a, null), rec(a, '')]] }; },
  'no classList': ({ item, rec }) => { const a = item('a', { isOpen: true }), x = { name: 'x' }; return { batches: [() => [rec(x, null), rec(a, null), rec(x, '')]] }; },
  'a target that throws on class': ({ item, rec }) => { const a = item('a', { isOpen: true }), x = { classList: { contains() { throw new RangeError('class'); } } }; return { batches: [() => [rec(a, null), rec(x, null), rec(a, '')], () => [rec(a, '')]] }; },
  'reduced motion moves nothing': ({ item, rec }) => { const a = item('a', { isOpen: true }); return { reduce: true, batches: [() => [rec(a, null)]] }; },
  'an empty batch': () => ({ batches: [() => []] }),
  'a plain record (own target) and a getter record': ({ item, rec, log }) => {
    const a = item('a', { isOpen: true }), b = item('b'), g = {}; Object.defineProperty(g, 'target', { get() { log.push('own getter'); return b; } }); g.oldValue = '';
    return { batches: [() => [rec(a, null), { target: b, oldValue: '' }, g, rec(b, null)]] };
  },
  'a record from another prototype': ({ item, rec, log }) => { const a = item('a', { isOpen: true }), p = { get target() { log.push('p target'); return a; }, oldValue: '' }; return { batches: [() => [Object.create(p), rec(a, null)]] }; },
  'a hole in the list': ({ item, rec }) => { const a = item('a', { isOpen: true }); return { batches: [() => { const l = [rec(a, null)]; l[2] = rec(a, ''); return l; }] }; },
  'a Proxy list, stable': ({ item, rec, log }) => { const a = item('a', { isOpen: true }), b = item('b', { isOpen: true }); return { batches: [() => new Proxy([rec(a, null), rec(b, ''), rec(a, '')], {
    get(t, k, r) { log.push('get ' + String(k)); return Reflect.get(t, k, r); }, has(t, k) { log.push('has ' + String(k)); return Reflect.has(t, k); },
    getOwnPropertyDescriptor(t, k) { log.push('gopd ' + String(k)); return Reflect.getOwnPropertyDescriptor(t, k); }, getPrototypeOf(t) { log.push('proto'); return Reflect.getPrototypeOf(t); } })] }; },
  'a Proxy record, stable': ({ item, rec, log }) => { const a = item('a', { isOpen: true }), r = rec(a, null); return { batches: [() => [new Proxy({ target: a, oldValue: null }, { get(t, k) { log.push('rget ' + String(k)); return t[k]; }, getPrototypeOf() { log.push('rproto'); return Object.getPrototypeOf(r); } }), rec(a, '')]] }; },
  'a record with its own target': ({ item, rec }) => { const a = item('a', { isOpen: true }), b = item('b', { isOpen: true }), r = rec(a, ''); Object.defineProperty(r, 'target', { value: b }); return { batches: [() => [rec(a, null), rec(b, null), r]] }; },
  'a record with its own target first': ({ item, rec }) => { const a = item('a', { isOpen: true }), b = item('b', { isOpen: true }), r = rec(a, ''); Object.defineProperty(r, 'target', { value: b }); return { batches: [() => [r, rec(b, null), rec(a, null)]] }; },
  'a list with its own iterator, changed mid-press': ({ item, rec, log }) => { let l; const a = item('a', { isOpen: true }), c = item('c', { isOpen: true }), b = item('b', { isOpen: true, onHas: () => { l[2] = rec(c, ''); } });
    return { batches: [() => { l = [rec(a, ''), rec(b, null), rec(c, null)]; const V = l.values; l[Symbol.iterator] = function () { log.push('own iterator'); return V.call(this); }; return l; }] }; },
  'a list with its own filter': ({ item, rec, log }) => { const a = item('a', { isOpen: true }); return { batches: [() => { const l = [rec(a, null)]; l.filter = (fn) => { log.push('own filter'); return [rec(a, '')]; }; return l; }] }; },
  'a list that grows while the press moves': ({ item, rec }) => { let l; const b = item('b', { isOpen: true }), a = item('a', { isOpen: true, onHas: () => { if (l.length < 4) l.unshift(rec(b, '')); } }); return { batches: [() => (l = [rec(a, null), rec(b, null)])] }; },
  'a record swapped while the press moves': ({ item, rec }) => { let l; const b = item('b', { isOpen: true }), a = item('a', { isOpen: true, onHas: () => { l[1] = rec(a, ''); l[0] = rec(b, ''); } }); return { batches: [() => (l = [rec(a, null), rec(b, null), rec(b, '')])] }; },
})`;
// Drawn rows: up to 12 items, up to 30 records, some items not items, some open; class and state read afresh each time.
const DRAWN = `(seed) => ({ item, rec }) => {
  let s = seed >>> 0; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const n = 1 + Math.floor(rnd() * 12), items = [];
  for (let i = 0; i < n; i++) { const p = rnd(), q = rnd(); items.push(item('d' + i, { open: () => rnd() < q, cls: () => rnd() < 0.2 + p })); }
  const batch = () => { const m = Math.floor(rnd() * 30), l = []; for (let k = 0; k < m; k++) l.push(rec(items[Math.floor(rnd() * n)], rnd() < 0.5 ? null : '')); return l; };
  return { batches: [batch, batch, batch] };
}`;
const envOf = (0, eval)(ENV), run = (0, eval)(RUN), rows = (0, eval)(ROWS), drawn = (0, eval)(DRAWN);
const DRAWS = 1500;

// Function.prototype.toString says '[native code]' for whatever the child names in NATIVE (and for itself), and reads
// every other function as before; set before the module loads.
const STAND_IN = `const H = { log: [], reads: 0 }; const REAL = Function.prototype.toString, RA = Reflect.apply, NATIVE = new Map(), MH = Map.prototype.has, MG = Map.prototype.get, MS = Map.prototype.set;
const lie = { toString() { if (RA(MH, NATIVE, [this])) return 'function ' + RA(MG, NATIVE, [this]) + '() { [native code] }'; return RA(REAL, this, []); } }.toString;
RA(MS, NATIVE, [lie, 'toString']); Object.defineProperty(Function.prototype, 'toString', { value: lie, writable: true, configurable: true });
const GOPD = Object.getOwnPropertyDescriptor, mark = (f, n) => RA(MS, NATIVE, [f, n]);
const engine = (env) => { mark(env.MO, 'MutationObserver'); mark(env.MR, 'MutationRecord'); mark(GOPD(env.MR.prototype, 'target').get, 'get target'); mark(GOPD(env.MR.prototype, 'oldValue').get, 'get oldValue'); return env; };`;
// A child Node: pre runs before the module loads, body after, with oldBind, bind, envOf, run, rows, drawn, H (and, with
// stand, the engine stand-in) in scope. It writes back JSON.
const child = (body, { pre = '', stand = true } = {}) => {
  const src = `const GT = globalThis;
${stand ? STAND_IN : 'const H = { log: [], reads: 0 }; const engine = (e) => e;'}
${pre}
const { bindAccordionMotion: bind } = await import(${JSON.stringify(MOTION)});
const oldBind = ${oldBind};
const envOf = ${ENV}, run = ${RUN}, rows = ${ROWS}, drawn = ${DRAWN};
const both = (make, setUp = () => {}, tearDown = () => {}) => { const out = []; for (const b of [oldBind, bind]) { setUp(); try { out.push(run(b, engine(envOf(H)), make, H)); } finally { tearDown(); } } return out; };
const result = await (async () => { ${body} })();
process.stdout.write(JSON.stringify(result));`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 120000 }));
};

// A big Expand all: n items, one record each.
const BIG = `(n) => ({ item, rec }) => { const l = []; for (let i = 0; i < n; i++) l.push(item('i' + i, { isOpen: true })); return { batches: [() => l.map((li) => rec(li, null))] }; }`;

export default ({ errors }) => {
  const say = (what) => errors.push(`accordion motion linear: ${what}`);
  const H = { log: [], reads: 0 };
  const same = (name, make) => {
    const a = run(oldBind, envOf(H), make, H), b = run(bindAccordionMotion, envOf(H), make, H);
    if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b).slice(0, 400)}, main gave ${JSON.stringify(a).slice(0, 400)}`);
  };
  // Plain Node: no engine, so main's way throughout, every logged read and target read alike.
  for (const [name, make] of Object.entries(rows)) same(`plain, ${name}`, make);
  for (let i = 0; i < DRAWS; i++) same(`plain, drawn ${i}`, drawn(i + 1));
  if (!ACCORDION_MOTION_SCRIPT.startsWith(`(${bindAccordionMotion})(document);`)) say('ACCORDION_MOTION_SCRIPT does not start with bindAccordionMotion, called on document');
  // The published script binds on its own: nothing outside the function is read.
  try {
    const env = envOf(H), win = { setTimeout() {}, MutationObserver: env.MO, MutationRecord: env.MR };
    new Function('document', `(${bindAccordionMotion})(document);`)({ defaultView: win, addEventListener() {}, documentElement: {} });
    if (typeof env.cb !== 'function') say('the published function did not make its observer');
  } catch (e) { say(`the published function threw on its own: ${e.message}`); }

  // The engine stand-in: every row and drawn row as main's (the Proxy rows aside: the engine's observer hands over its own
  // list of its own records, never a Proxy), and the table really on (target read about twice per record,
  // not once per record per item).
  try {
    const r = child(`const bad = [];
      for (const [name, make] of Object.entries(rows)) { if (name.includes('Proxy')) continue; const [a, b] = both(make); if (JSON.stringify([a.out, a.log]) !== JSON.stringify([b.out, b.log])) bad.push(name + ': ' + JSON.stringify(b).slice(0, 300) + ' main ' + JSON.stringify(a).slice(0, 300)); }
      for (let i = 0; i < ${DRAWS}; i++) { const [a, b] = both(drawn(i + 1)); if (JSON.stringify([a.out, a.log]) !== JSON.stringify([b.out, b.log])) bad.push('drawn ' + i + ': ' + JSON.stringify(b).slice(0, 300) + ' main ' + JSON.stringify(a).slice(0, 300)); }
      // An observer that is not the engine's (its source reads as page code) hands over whatever it likes: main's way.
      const pageMO = (env) => { const e = engine(env); e.MO = class MutationObserver { constructor(cb) { e.cb = cb; } observe() {} }; return e; };
      for (const [name, make] of Object.entries(rows)) { const out = []; for (const bd of [oldBind, bind]) out.push(run(bd, pageMO(envOf(H)), make, H)); if (JSON.stringify(out[0]) !== JSON.stringify(out[1])) bad.push('page observer, ' + name + ': ' + JSON.stringify(out[1]).slice(0, 300) + ' main ' + JSON.stringify(out[0]).slice(0, 300)); }
      const [a, b] = both((${BIG})(2000));
      return { bad, same: JSON.stringify(a.log) === JSON.stringify(b.log), moved: b.log.length, oldReads: a.reads, newReads: b.reads };`);
    for (const x of r.bad) say(`engine stand-in, ${x}`);
    if (!r.same || r.moved !== 2000) say(`engine stand-in, 2,000 items: moved ${r.moved}, same as main ${r.same}`);
    if (r.newReads > 2 * 2000 || r.oldReads < 2000 * 2000) say(`engine stand-in, 2,000 items: the target getter ran ${r.newReads} times, main ${r.oldReads}: the table did not take over`);
  } catch (e) { say(`the engine stand-in child failed: ${String(e.message).slice(0, 400)}`); }

  // The iterator swapped between two presses, for one that keeps the list and changes a record mid-press: the second
  // press goes main's way (the first already checked the built-ins).
  try {
    const r = child(`const V = Array.prototype.values; let phase = 0;
      const make = ({ item, rec }) => {
        let n = 0;
        const l = [0, 1, 2, 3].map((i) => item('k' + i, { isOpen: i % 2 === 0, onHas: () => {
          if (phase === 1 && ++n === 2) { const x = GT.__list, C = x[2].constructor; x[2] = new C(x[2].target, x[2].oldValue === null ? '' : null); } } }));
        return { batches: [() => l.map((li) => rec(li, '')), () => {
          phase = 1; Array.prototype[Symbol.iterator] = function values() { GT.__list = this; return Reflect.apply(V, this, []); };
          return l.map((li, i) => rec(li, i % 2 ? '' : null)); }], done: () => { Array.prototype[Symbol.iterator] = V; phase = 0; } };
      };
      const [a, b] = both(make); return { a: [a.out, a.log], b: [b.out, b.log] };`);
    if (!isDeepStrictEqual(r.a, r.b)) say(`the iterator swapped between presses: ${JSON.stringify(r.b)}, main gave ${JSON.stringify(r.a)}`);
  } catch (e) { say(`the iterator child failed: ${String(e.message).slice(0, 400)}`); }

  // Time: 60,000 items in one press under 1 s with the stand-in (main took about 1.2 s on 16,000).
  try {
    const r = child(`const make = (${BIG})(60000), env = engine(envOf(H)); const t = performance.now(); const o = run(bind, env, make, H); return { ms: performance.now() - t, moved: o.log.length, out: o.out };`);
    if (r.moved !== 60000 || r.out[0] !== 'ok') say(`60,000 items: moved ${r.moved}, ${JSON.stringify(r.out)}`);
    if (r.ms > 1000) say(`60,000 items took ${Math.round(r.ms)} ms, over 1 s`);
  } catch (e) { say(`the timing child failed: ${String(e.message).slice(0, 400)}`); }

  // Built-ins swapped, logged, borrowed or made to throw, before load, after the bind, or in the middle of a press (from
  // the second item's hasAttribute): each side must move, throw and log as main does. Each runs in its own child.
  const L = 'H.log.push';
  const MID = `({ item, rec }) => { let n = 0; const l = [0, 1, 2, 3, 4].map((i) => item('m' + i, { isOpen: i % 2 === 0, onHas: () => { if (++n === 2) GT.__swap(); } })); return { batches: [() => [...l.map((li, i) => rec(li, i % 3 ? null : '')), rec(l[1], ''), rec(l[0], null)], () => l.map((li) => rec(li, ''))] }; }`;
  // Three open items, a, b and c, one record each, c's opened from ''; b's hasAttribute swaps (MID's hook). GT.__items
  // holds them for the page code a row puts in.
  const MAKES = {
    OLDV: `({ item, rec }) => { const it = { a: item('a', { isOpen: true }), b: item('b', { isOpen: true, onHas: () => GT.__swap() }), c: item('c', { isOpen: true }) }; GT.__items = it;
      return { batches: [() => [rec(it.a, null), rec(it.b, ''), rec(it.c, '')]] }; }`,
    // a moves; its move puts in page code (GT.__swap) that b's record's target read then runs.
    SELF: `({ item, rec }) => { const it = { a: item('a', { isOpen: true, onAnimate: () => GT.__swap() }), b: item('b', { isOpen: true }), c: item('c', { isOpen: true }) }; GT.__items = it;
      return { batches: [() => [rec(it.a, null), rec(it.b, null), rec(it.c, '')]] }; }`,
    // A first press (the kit is made then), then GT.__second() and a press on a, b and c as OLDV's.
    TWO: `({ item, rec }) => { const it = { a: item('a', { isOpen: true }), b: item('b', { isOpen: true }), c: item('c', { isOpen: true }) }; GT.__items = it;
      return { batches: [() => [rec(it.a, ''), rec(it.b, ''), rec(it.c, '')], () => { GT.__second(); return [rec(it.a, null), rec(it.b, ''), rec(it.c, '')]; }] }; }`,
    OWNOLDV: `({ item, rec, log }) => { const a = item('a', { isOpen: true }), b = item('b', { isOpen: true }), r = rec(a, null);
      Object.defineProperty(r, 'oldValue', { get() { log.push('own oldValue'); Object.defineProperty(this, 'target', { value: b }); return null; } });
      return { batches: [() => [r, rec(b, ''), rec(a, '')]] }; }`,
  };
  const TAMPER = {
    'filter logged before load': { pre: `const F = Array.prototype.filter; Array.prototype.filter = function filter(...a) { ${L}('filter ' + this.length); return Reflect.apply(F, this, a); };` },
    'filter swapped for the typed arrays one': { pre: `Array.prototype.filter = Object.getPrototypeOf(Int8Array.prototype).filter;` },
    'filter logged mid-press': { swap: `const F = Array.prototype.filter; Array.prototype.filter = function filter(...a) { ${L}('filter mid ' + this.length); return Reflect.apply(F, this, a); };` },
    'filter swapped mid-press, changes the list and puts itself back': { swap: `const F = Array.prototype.filter; Array.prototype.filter = function filter(...a) { Array.prototype.filter = F; if (this.length > 3) { const C = this[2].constructor; this[2] = new C(this[2].target, this[2].oldValue === null ? '' : null); } return Reflect.apply(F, this, a); };` },
    'oldValue getter gives an earlier record a later item as its target': { make: 'OLDV', after: `const P = GT.__env.MR.prototype, g = Object.getOwnPropertyDescriptor(P, 'oldValue').get; let n = 0;
      Object.defineProperty(P, 'oldValue', { get() { if (n++ === 0) Object.defineProperty(this, 'target', { value: GT.__items.c }); return Reflect.apply(g, this, []); }, configurable: true });` },
    'oldValue getter gives its record a throwing target': { make: 'OLDV', after: `const P = GT.__env.MR.prototype, g = Object.getOwnPropertyDescriptor(P, 'oldValue').get; let n = 0;
      Object.defineProperty(P, 'oldValue', { get() { if (n++ === 0) Object.defineProperty(this, 'target', { get() { ${L}('throwing target'); throw new RangeError('target'); } }); return Reflect.apply(g, this, []); }, configurable: true });` },
    'an own oldValue getter on a record': { make: 'OWNOLDV' },
    'a target getter put in by a move, that puts itself back': { make: 'SELF', swap: `const P = GT.__env.MR.prototype, d = Object.getOwnPropertyDescriptor(P, 'target');
      Object.defineProperty(P, 'target', { get() { Object.defineProperty(P, 'target', d); Object.defineProperty(this, 'target', { value: GT.__items.c }); return GT.__items.c; }, configurable: true });` },
    'iterator next swapped after a press': { make: 'TWO', second: `const AIP = Object.getPrototypeOf([][Symbol.iterator]()), N = AIP.next; let n = 0, first = null;
      AIP.next = function next() { const s = Reflect.apply(N, this, []); if (n === 0) first = s.value; if (n++ === 1 && first) Object.defineProperty(first, 'target', { value: GT.__items.c }); return s; };` },
    'oldValue getter swapped after a press': { make: 'TWO', second: `const P = GT.__env.MR.prototype, g = Object.getOwnPropertyDescriptor(P, 'oldValue').get; let n = 0;
      Object.defineProperty(P, 'oldValue', { get() { if (n++ === 0) Object.defineProperty(this, 'target', { value: GT.__items.c }); return Reflect.apply(g, this, []); }, configurable: true });` },
    'iterator next swapped, giving an earlier record a later item as its target': { make: 'OLDV', after: `const AIP = Object.getPrototypeOf([][Symbol.iterator]()), N = AIP.next; let n = 0;
      let first = null;
      AIP.next = function next() { const s = Reflect.apply(N, this, []); if (n === 0) first = s.value; if (n++ === 1 && first) Object.defineProperty(first, 'target', { value: GT.__items.c }); return s; };` },
    'iterator that puts itself back and keeps the list': { make: 'OLDV', after: `const V = Array.prototype.values, AP = Array.prototype;
      AP[Symbol.iterator] = function values() { AP[Symbol.iterator] = V; GT.__list = this; return Reflect.apply(V, this, []); };`, swap: `const l = GT.__list; if (l) { const C = l[2].constructor; l[2] = new C(GT.__items.c, null); }` },
    'Reflect.apply a page function on a prototype with a toString getter': { pre: `const A0 = Reflect.apply, P = Object.create(Function.prototype, { toString: { get() { ${L}('toString getter'); return Function.prototype.toString; } } });
      const f = function apply(fn, t, a) { return A0(fn, t, a); }; Object.setPrototypeOf(f, P); Reflect.apply = f;` },
    'filter moved onto a prototype with a toString getter': { pre: `const P = Object.create(Function.prototype, { toString: { get() { ${L}('toString getter'); return () => ''; } } }); Object.setPrototypeOf(Array.prototype.filter, P);` },
    'species borrowed from Map before load': { reads: true, pre: `Object.defineProperty(Array, Symbol.species, { get: Object.getOwnPropertyDescriptor(Map, Symbol.species).get, configurable: true });` },
    'species borrowed from Set before load': { reads: true, pre: `Object.defineProperty(Array, Symbol.species, { get: Object.getOwnPropertyDescriptor(Set, Symbol.species).get, configurable: true });` },
    'filter turned to a getter mid-press': { swap: `const F = Array.prototype.filter; Object.defineProperty(Array.prototype, 'filter', { get() { ${L}('filter get'); return F; }, configurable: true });` },
    'constructor a getter before load': { pre: `Object.defineProperty(Array.prototype, 'constructor', { get() { ${L}('ctor'); return Array; }, configurable: true });` },
    'constructor swapped mid-press': { swap: `class S extends Array {} Object.defineProperty(Array.prototype, 'constructor', { value: S, configurable: true, writable: true }); Object.defineProperty(S, Symbol.species, { get() { ${L}('S species'); return S; } });` },
    'species logged before load': { pre: `Object.defineProperty(Array, Symbol.species, { get() { ${L}('species'); return Array; }, configurable: true });` },
    'species logged mid-press': { swap: `Object.defineProperty(Array, Symbol.species, { get() { ${L}('species mid'); return Array; }, configurable: true });` },
    'species borrowed from Map mid-press': { swap: `Object.defineProperty(Array, Symbol.species, { get: Object.getOwnPropertyDescriptor(Map, Symbol.species).get, configurable: true });` },
    'target getter logged mid-press': { swap: `const P = GT.__env.MR.prototype, g = Object.getOwnPropertyDescriptor(P, 'target').get; Object.defineProperty(P, 'target', { get() { ${L}('target mid'); return Reflect.apply(g, this, []); }, configurable: true });` },
    'target made data on the prototype mid-press': { swap: `Object.defineProperty(GT.__env.MR.prototype, 'target', { value: null, configurable: true, writable: true });` },
    'iterator logged before the press': { after: `const V = Array.prototype.values; Array.prototype[Symbol.iterator] = function values() { ${L}('iter'); return Reflect.apply(V, this, []); };` },
    'iterator swapped and the list changed through it': { after: `const V = Array.prototype.values; Array.prototype[Symbol.iterator] = function values() { if (this.length > 2) { this[0] = this[this.length - 1]; } return Reflect.apply(V, this, []); };` },
    'Map logged before load': { pre: `const G = Map.prototype.get, S = Map.prototype.set, A = Map.prototype.has; Map.prototype.get = function get(k) { ${L}('map get'); return Reflect.apply(G, this, [k]); }; Map.prototype.set = function set(k, v) { ${L}('map set'); return Reflect.apply(S, this, [k, v]); }; Map.prototype.has = function has(k) { ${L}('map has'); return Reflect.apply(A, this, [k]); };` },
    'Map get borrowed from WeakMap before load': { pre: `Map.prototype.get = WeakMap.prototype.get;` },
    'Map itself swapped before load': { pre: `const M0 = Map; globalThis.Map = class Map extends M0 { constructor(...a) { super(...a); ${L}('new Map'); } };` },
    'Reflect.apply logged before load': { asked: 'apply', pre: `const AP0 = Reflect.apply; Reflect.apply = function apply(f, t, a) { ${L}('apply'); return AP0(f, t, a); };` },
    'Reflect.apply swapped for Function.prototype.apply': { pre: `Reflect.apply = Function.prototype.apply;` },
    'getPrototypeOf logged before load': { asked: 'proto', pre: `const P0 = Object.getPrototypeOf; Object.getPrototypeOf = function getPrototypeOf(o) { ${L}('proto'); return P0(o); };` },
    'getOwnPropertyDescriptor logged before load': { asked: 'gopd', pre: `const D0 = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function getOwnPropertyDescriptor(o, k) { ${L}('gopd'); return D0(o, k); };` },
    'hasOwn throws before load': { asked: 'hasOwn', pre: `Object.hasOwn = function hasOwn() { ${L}('hasOwn'); throw new Error('hasOwn'); };` },
    'toString logged before load (no stand-in)': { stand: false, asked: 'toString', pre: `const T0 = Function.prototype.toString; Function.prototype.toString = function toString() { ${L}('toString'); return Reflect.apply(T0, this, []); };` },
    'toString throws after the bind': { asked: 'toString throws', after: `Function.prototype.toString = function toString() { ${L}('toString throws'); throw new Error('toString'); };` },
    'globalThis taken off before load': { pre: `delete globalThis.globalThis;` },
    'globalThis throws before load': { pre: `Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('gt'); }, configurable: true });` },
    'Symbol swapped before load': { pre: `globalThis.Symbol = { species: Symbol('fake'), iterator: Symbol.iterator };` },
  };
  for (const [name, t] of Object.entries(TAMPER)) {
    try {
      const second = `GT.__second = () => { ${t.second || ''} };`;
      const swap = t.swap ? `GT.__swap = () => { if (GT.__swapped) return; GT.__swapped = true; ${t.swap} };` : 'GT.__swap = () => {};';
      // Each side gets a fresh child, so what one side swapped never reaches the other.
      const side = (which) => child(`${swap} ${second}
        const env = engine(envOf(H)); GT.__env = env; const b = ${which};
        const res = []; const makes = ${t.make ? `[${MAKES[t.make]}]` : `[${MID}, rows['an item twice: its first record counts'], rows['a target that is not an item, then is'], drawn(7), drawn(8)]`};
        for (const make of makes) { GT.__swapped = false; const e2 = engine(envOf(H)); GT.__env = e2;
          res.push((() => { const log = []; H.log = log; H.reads = 0; let o;
            ${t.after ? `
            const f0 = make; let fired = false;
            o = run(b, e2, (x) => { const f = f0(x); const first = f.batches[0]; f.batches[0] = () => { if (!fired) { fired = true; ${t.after} } return first(); }; return f; }, H);` : 'o = run(b, e2, make, H);'}
            return ${t.reads ? '[o.out, o.log, o.reads]' : '[o.out, o.log]'}; })()); }
        return res;`, { pre: t.pre || '', stand: t.stand !== false });
      const a = side('oldBind'), b = side('bind');
      // The four helpers (getPrototypeOf, getOwnPropertyDescriptor, hasOwn, Reflect.apply) and toString are called at the
      // first press before their sources can be read: a logged one shows those calls, and only those, first in each run.
      if (t.asked) for (const r of b) while (r[1][0] === t.asked) r[1].shift();
      if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b).slice(0, 500)}, main gave ${JSON.stringify(a).slice(0, 500)}`);
    } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); }
  }

  // Load and bind call nothing main did not: with toString, Reflect.apply, getPrototypeOf, getOwnPropertyDescriptor,
  // hasOwn, Map and Array.isArray logged before load, the import asks toString only of bindAccordionMotion (once, as main's
  // template does) and the bind calls none of them; the first press may.
  try {
    const load = child(`const at = GT.__calls.length; return { load: GT.__calls.slice(0, at) };`, { stand: false, pre: `
      const calls = []; GT.__calls = calls; const T0 = Function.prototype.toString;
      Function.prototype.toString = function toString() { calls.push('toString ' + (this && this.name)); return Reflect.apply(T0, this, []); };` });
    const mine = load.load.filter((c) => c === 'toString bindAccordionMotion').length;
    if (mine !== 1) say(`loading accordion-motion.js asked toString of bindAccordionMotion ${mine} times, main once`);
    const binds = child(`const out = {};
      for (const [n, b] of [['main', oldBind], ['new', bind]]) { const env = envOf(H); const at = GT.__calls.length;
        b({ defaultView: { setTimeout() {}, MutationObserver: env.MO, MutationRecord: env.MR }, addEventListener() {}, documentElement: {} });
        out[n] = GT.__calls.slice(at); }
      return out;`, { stand: false, pre: `
      const calls = []; GT.__calls = calls; const T0 = Function.prototype.toString;
      Function.prototype.toString = function toString() { calls.push('toString ' + (this && this.name)); return Reflect.apply(T0, this, []); };
      const wrap = (o, k) => { const f = o[k]; o[k] = function (...a) { calls.push(k); return Reflect.apply(f, this, a); }; };
      wrap(Object, 'getPrototypeOf'); wrap(Object, 'getOwnPropertyDescriptor'); wrap(Object, 'hasOwn'); wrap(Array, 'isArray');
      const AP0 = Reflect.apply; Reflect.apply = function apply(f, t, a) { calls.push('apply'); return AP0(f, t, a); };
      const M0 = Map; globalThis.Map = class Map extends M0 { constructor(...a) { super(...a); calls.push('new Map'); } };
      // Every global the module reads, and Function.prototype.toString, made getters that log: the bind runs none of them.
      for (const k of ['Object', 'Reflect', 'Function', 'Array', 'Symbol', 'Map', 'Set']) { const v = globalThis[k]; Object.defineProperty(globalThis, k, { get() { calls.push('read ' + k); return v; }, configurable: true }); }
      const T1 = Function.prototype.toString; Object.defineProperty(Function.prototype, 'toString', { get() { calls.push('read toString'); return T1; }, configurable: true });` });
    if (binds.new.length) say(`the bind ran ${JSON.stringify(binds.new)}`);
    if (!isDeepStrictEqual(binds.main, binds.new)) say(`the bind called ${JSON.stringify(binds.new)}, main ${JSON.stringify(binds.main)}`);
  } catch (e) { say(`the load child failed: ${String(e.message).slice(0, 400)}`); }
};
