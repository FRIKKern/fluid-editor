// scripts/cases/chrome/site-anim-stagger-linear.mjs: Site Styles' Stagger (site-anim.js) groups a batch of blocks by
// section in linear time. Each section found was asked again of every block in the batch, so a batch of n blocks over n
// sections read e.target and called closest n * n times. bindSiteAnim now puts each block in its section's list from the
// first pass while that cannot differ (see the note above bindSiteAnim). Each row runs main's bindSiteAnim (copied in
// below) and this one in a child Node, on the same made-up page: every delay, class change, unobserve, box read and
// throw is the same; where the built-ins are odd (made in the child, so this Node is never touched) every closest and
// target read is the same too. The children also make the fakes read as native, so the grouped way runs.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const ANIM = new URL('../../../app/src/site-anim.js', import.meta.url).href;
const STAGGER = new URL('../../../app/src/site-anim-stagger.js', import.meta.url).href;

// main's bindSiteAnim, as it was before this change.
const OLD_SRC = "function bindSiteAnim(doc) {\n  const win = doc.defaultView;\n  win.__siteAnimOff?.();\n  if (!doc.body.dataset.siteAnim || !win.IntersectionObserver || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;\n  const marked = [];\n  const step = Number(doc.body.dataset.siteAnimStagger) || 0;\n  const seen = new win.IntersectionObserver((entries) => {\n    const ins = entries.filter((e) => e.isIntersecting), delay = new Map();\n    // Stagger: the blocks of one section in this batch wait in reading order.\n    for (const sec of new Set(ins.map((e) => e.target.closest('section')))) {\n      const els = ins.map((e) => e.target).filter((el) => el.closest('section') === sec);\n      staggerDelays(els.map((el) => el.getBoundingClientRect()), step).forEach((d, i) => delay.set(els[i], d));\n    }\n    for (const e of ins) {\n      const el = e.target, kid = el.querySelector(':scope > :not(style)'), d = delay.get(el) || 0;\n      seen.unobserve(el);\n      if (kid) {\n        win.getComputedStyle(kid).opacity; // the waiting state is styled before the move starts\n        if (d) kid.style.transitionDelay = `${d}s`;\n        // Once in, the transition goes, so nothing else on the block moves slowly after.\n        kid.addEventListener('transitionend', function done(t) { if (t.target !== kid) return; kid.removeEventListener('transitionend', done); el.classList.remove('site-anim-in'); if (d) kid.style.transitionDelay = ''; });\n      }\n      el.classList.replace('site-anim-wait', 'site-anim-in');\n    }\n  }, { threshold: 0.1 });\n  for (const el of doc.querySelectorAll('.fe-block')) {\n    if (el.hasAttribute('data-site-anim-skip') || el.querySelector(':scope > [data-has-block-animations]')) continue;\n    const r = el.getBoundingClientRect();\n    if (r.bottom > 0 && r.top < win.innerHeight) continue; // in view at load: it stays still\n    el.classList.add('site-anim-wait');\n    marked.push(el);\n    seen.observe(el);\n  }\n  win.__siteAnimOff = () => { seen.disconnect(); for (const el of marked) el.classList.remove('site-anim-wait', 'site-anim-in'); win.__siteAnimOff = null; };\n}";

// The child: a made-up page (win, doc, blocks, sections, entries) whose every read is logged, the row's batches given to
// the observer, and what came out. native: the fakes read as native to Function.prototype.toString (a lie the kit cannot
// see, by design), so the grouped way can run.
const CHILD = String.raw`
const [{ bindSiteAnim }, { staggerDelays }] = await Promise.all([import(ANIM), import(STAGGER)]);
const { runInThisContext } = await import('node:vm');
const OLD = new Function('staggerDelays', 'return (' + OLD_SRC + ')')(staggerDelays);
const NATIVE = new Map(), realToString = Function.prototype.toString;
if (NATIVE_ON) {
  const toString = function toString() { if (this === toString) return 'function toString() { [native code] }'; const n = NATIVE.get(this); return n !== undefined ? 'function ' + n + '() { [native code] }' : Reflect.apply(realToString, this, []); };
  Function.prototype.toString = toString;
}
const world = (log) => {
  class DOMRectReadOnly { constructor(t, l) { this.t = t; this.l = l; } }
  const top = Object.getOwnPropertyDescriptor({ get top() { log.push('top'); return this.t; } }, 'top').get;
  const left = Object.getOwnPropertyDescriptor({ get left() { log.push('left'); return this.l; } }, 'left').get;
  Object.defineProperty(DOMRectReadOnly.prototype, 'top', { get: top, configurable: true, enumerable: true });
  Object.defineProperty(DOMRectReadOnly.prototype, 'left', { get: left, configurable: true, enumerable: true });
  class DOMRect extends DOMRectReadOnly {}
  class Element {}
  Element.prototype.closest = function closest(sel) { log.push('closest ' + this.id); return this.sec; };
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() { log.push('box ' + this.id); return new DOMRect(this.y, this.x); };
  class Block extends Element {
    constructor(id, sec, y, x) {
      super(); this.id = id; this.sec = sec; this.y = y; this.x = x;
      const kid = { style: { transitionDelay: '' }, addEventListener: () => log.push('listen ' + id) };
      this.kid = kid;
      this.classList = { add: (c) => log.push('add ' + id + ' ' + c), replace: (a, b) => log.push('replace ' + id + ' ' + b), remove: (c) => log.push('remove ' + id + ' ' + c) };
    }
    hasAttribute() { return false; }
    querySelector(sel) { return sel.includes('data-has-block-animations') ? null : this.kid; }
  }
  class IntersectionObserverEntry { constructor(t, on) { this.t = t; this.on = on; } }
  const target = Object.getOwnPropertyDescriptor({ get target() { log.push('target'); return this.t; } }, 'target').get;
  Object.defineProperty(IntersectionObserverEntry.prototype, 'target', { get: target, configurable: true, enumerable: true });
  Object.defineProperty(IntersectionObserverEntry.prototype, 'isIntersecting', { get() { return this.on; }, configurable: true });
  let call = null;
  class IntersectionObserver { constructor(cb) { call = cb; } observe() {} unobserve(el) { log.push('unobserve ' + el.id); } disconnect() {} }
  for (const [f, n] of [[DOMRectReadOnly, 'DOMRectReadOnly'], [DOMRect, 'DOMRect'], [Element, 'Element'], [Element.prototype.closest, 'closest'],
    [Element.prototype.getBoundingClientRect, 'getBoundingClientRect'], [top, 'get top'], [left, 'get left'], [IntersectionObserverEntry, 'IntersectionObserverEntry'], [target, 'get target']]) NATIVE.set(f, n);
  const win = { Array, Element, DOMRect, DOMRectReadOnly, IntersectionObserverEntry, IntersectionObserver, innerHeight: 100,
    matchMedia: () => ({ matches: false }), getComputedStyle: () => ({ opacity: '1' }) };
  return { win, Block, Element, DOMRect, DOMRectReadOnly, IntersectionObserverEntry, entry: (t, on = true) => new IntersectionObserverEntry(t, on), fire: (list) => call(list) };
};
// Rows: page(w) gives { blocks, batches: [[entry, ...], ...], step }; odd(w, log, k), when given, runs before batch k
// and gives what undoes it.
const S = (id) => ({ id });
const ROWS = {
  'one section': (w) => { const s = S('s'), b = [0, 1, 2].map((i) => new w.Block('b' + i, s, 300, 30 - i * 10)); return { blocks: b, batches: [b.map((x) => w.entry(x))] }; },
  'two sections interleaved': (w) => { const a = S('a'), c = S('c'), b = [a, c, a, c, a].map((s, i) => new w.Block('b' + i, s, 300 + (i % 2) * 50, i)); return { blocks: b, batches: [b.map((x) => w.entry(x))] }; },
  'blocks in no section': (w) => { const a = S('a'), b = [null, a, null, a].map((s, i) => new w.Block('b' + i, s, 400 - i, i)); return { blocks: b, batches: [b.map((x) => w.entry(x))] }; },
  'entries not in view are left out': (w) => { const a = S('a'), b = [0, 1, 2, 3].map((i) => new w.Block('b' + i, a, 300, i)); return { blocks: b, batches: [b.map((x, i) => w.entry(x, i % 2 === 0))] }; },
  'a block twice in a batch': (w) => { const a = S('a'), c = S('c'), b = [new w.Block('b0', a, 300, 0), new w.Block('b1', c, 300, 1)]; return { blocks: b, batches: [[w.entry(b[0]), w.entry(b[1]), w.entry(b[0])]] }; },
  'rows within 10px, then left to right': (w) => { const a = S('a'), b = [[305, 50], [300, 10], [311, 0], [500, 5], [495, 1]].map(([y, x], i) => new w.Block('b' + i, a, y, x)); return { blocks: b, batches: [b.map((x) => w.entry(x))] }; },
  'many in one section, capped at 1.2s': (w) => { const a = S('a'), b = Array.from({ length: 12 }, (_, i) => new w.Block('b' + i, a, 300, 12 - i)); return { blocks: b, batches: [b.map((x) => w.entry(x))] }; },
  'stagger off': (w) => { const a = S('a'), b = [0, 1].map((i) => new w.Block('b' + i, a, 300, i)); return { blocks: b, batches: [b.map((x) => w.entry(x))], step: 0 }; },
  'an empty batch, then two': (w) => { const a = S('a'), c = S('c'), b = [0, 1, 2, 3].map((i) => new w.Block('b' + i, i < 2 ? a : c, 300, -i)); return { blocks: b, batches: [[], b.slice(0, 2).map((x) => w.entry(x)), b.slice(2).map((x) => w.entry(x))] }; },
  'NaN and negative boxes': (w) => { const a = S('a'), b = [[NaN, 1], [-5, -1], [Infinity, 0], [300, NaN]].map(([y, x], i) => new w.Block('b' + i, a, y, x)); b.forEach((x) => { x.y0 = x.y; }); return { blocks: b, batches: [b.map((x) => w.entry(x))], load: 300 }; },
  'a null target throws as before': (w) => { const a = S('a'), b = [new w.Block('b0', a, 300, 0)]; return { blocks: b, batches: [[w.entry(b[0]), w.entry(null)]] }; },
  'a plain entry with its own target': (w) => { const a = S('a'), c = S('c'), b = [0, 1, 2].map((i) => new w.Block('b' + i, i ? a : c, 300, i)); return { blocks: b, batches: [[{ target: b[0], isIntersecting: true }, w.entry(b[1]), { target: b[2], isIntersecting: true }]] }; },
};
const ODD = {
  'Array.prototype.filter wrapped': (w, log) => { const f = Array.prototype.filter; Array.prototype.filter = function filter(...a) { log.push('filter'); return Reflect.apply(f, this, a); }; return () => { Array.prototype.filter = f; }; },
  'Array.prototype.map wrapped at the second batch': [1, (w, log) => { const f = Array.prototype.map; Array.prototype.map = function map(...a) { log.push('map'); return Reflect.apply(f, this, a); }; return () => { Array.prototype.map = f; }; }],
  'Map.prototype.set wrapped': (w, log) => { const f = Map.prototype.set; Map.prototype.set = function set(...a) { log.push('set'); return Reflect.apply(f, this, a); }; return () => { Map.prototype.set = f; }; },
  'Set.prototype.add wrapped': (w, log) => { const f = Set.prototype.add; Set.prototype.add = function add(...a) { log.push('add'); return Reflect.apply(f, this, a); }; return () => { Set.prototype.add = f; }; },
  'Math.round wrapped': (w, log) => { const f = Math.round; Math.round = function round(x) { log.push('round'); return f(x); }; return () => { Math.round = f; }; },
  'a lexical Set over the global one': (w, log) => { globalThis.LEX_LOG = log; if (!globalThis.LEX_ON) globalThis.LEX_ON = runInThisContext("const Set = class Set extends globalThis.Set { constructor(x) { globalThis.LEX_LOG.push('lexical Set'); super(x); } }; true"); return () => {}; }, // stays: a const cannot be taken back
  'globalThis.Set replaced': (w, log) => { const f = globalThis.Set; globalThis.Set = class Set extends f { constructor(x) { log.push('new Set'); super(x); } }; return () => { globalThis.Set = f; }; },
  'Element closest wrapped': (w, log) => { const f = w.Element.prototype.closest; w.Element.prototype.closest = function closest(s) { log.push('wrapped'); return Reflect.apply(f, this, [s]); }; return () => { w.Element.prototype.closest = f; }; },
  'a block with its own closest': (w, log, k, page) => { page.blocks[1].closest = function closest() { log.push('own closest'); return this.sec; }; return () => {}; },
  'a target getter swapped': (w, log) => { const d = Object.getOwnPropertyDescriptor(w.IntersectionObserverEntry.prototype, 'target'); Object.defineProperty(w.IntersectionObserverEntry.prototype, 'target', { get() { log.push('swapped'); return this.t; }, configurable: true }); return () => Object.defineProperty(w.IntersectionObserverEntry.prototype, 'target', d); },
  'an entry with a target getter of its own': (w, log, k, page) => { const e = page.batches[0][1]; Object.defineProperty(e, 'target', { get() { log.push('own target'); return e.t; } }); return () => {}; },
  'a numbered getter on Array.prototype': (w, log) => { Object.defineProperty(Array.prototype, '7', { get() { log.push('seven'); }, set(v) { log.push('set seven'); }, configurable: true }); return () => { delete Array.prototype[7]; }; },
  'a -1 getter on Object.prototype': (w, log) => { Object.defineProperty(Object.prototype, '-1', { get() { log.push('minus one'); }, configurable: true }); return () => { delete Object.prototype['-1']; }; },
  'a get on Object.prototype': (w, log) => { Object.prototype.get = function () { log.push('proto get'); }; return () => { delete Object.prototype.get; }; },
  'Array species swapped': (w, log) => { const d = Object.getOwnPropertyDescriptor(Array, Symbol.species); Object.defineProperty(Array, Symbol.species, { get() { log.push('species'); return this; }, configurable: true }); return () => Object.defineProperty(Array, Symbol.species, d); },
  'a box getter that moves the next block to another section': (w, log, k, page) => {
    let done = false;
    Object.defineProperty(w.DOMRect.prototype, 'top', { get() { log.push('moving top'); if (!done) { done = true; page.blocks[3].sec = page.blocks[0].sec; } return this.t; }, configurable: true });
    return () => { delete w.DOMRect.prototype.top; };
  },
};
const PAGE_FOR_ODD = (w) => { const a = S('a'), c = S('c'), e = S('e'), b = [a, c, a, e, c, e].map((s, i) => new w.Block('b' + i, s, 300 + (i % 3) * 40, 6 - i)); return { blocks: b, batches: [b.map((x) => w.entry(x)), b.slice(0, 3).map((x) => w.entry(x))] }; };
const runOnce = (bind, rowName, oddName) => {
  const log = [], w = world(log), page = (ROWS[rowName] || PAGE_FOR_ODD)(w);
  const doc = { defaultView: w.win, body: { dataset: { siteAnim: 'fade', siteAnimStagger: String(page.step ?? 0.2) } }, querySelectorAll: () => page.blocks };
  for (const b of page.blocks) if (!(b.y > 100)) { b.y0 = b.y; b.y = 300; } // under the fold at load
  bind(doc);
  for (const b of page.blocks) if ('y0' in b) b.y = b.y0;
  const odd = oddName ? ODD[oddName] : null, at = Array.isArray(odd) ? odd[0] : 0, make = Array.isArray(odd) ? odd[1] : odd;
  const out = [];
  for (let k = 0; k < page.batches.length; k++) {
    const undo = make && k === at ? make(w, log, k, page) : null;
    try { w.fire(page.batches[k]); out.push('ok'); } catch (e) { out.push(e.constructor.name + ': ' + e.message); }
    if (undo) undo(); // a row's odd built-in lasts its one batch
    log.push('-- batch ' + k);
  }
  return { log, out, at, delays: page.blocks.map((b) => b.kid.style.transitionDelay) };
};
const JOB = JSON.parse(JOB_JSON);
let result;
if (JOB.scale) {
  result = {};
  const S0 = S('one'), bind = JOB.main ? OLD : bindSiteAnim;
  for (const [what, shape] of [['one to a section', (i) => S('s' + i)], ['all in one section', () => S0], ['none in a section', () => null], ['two to a section, turned', (i, n) => S('t' + ((n - i) >> 1))]]) {
    const log = { push() {} }, w = world(log), n = JOB.scale;
    const blocks = Array.from({ length: n }, (_, i) => new w.Block('b' + i, shape(i, n), 300 + (n - i) * 3, i % 7));
    const doc = { defaultView: w.win, body: { dataset: { siteAnim: 'fade', siteAnimStagger: '0.01' } }, querySelectorAll: () => blocks };
    bind(doc);
    const t = performance.now();
    w.fire(blocks.map((b) => w.entry(b)));
    result[what] = { ms: Math.round(performance.now() - t), delays: blocks.slice(0, 3).map((b) => b.kid.style.transitionDelay) };
  }
} else if (JOB.list) {
  result = { rows: Object.keys(ROWS), odd: Object.keys(ODD) };
} else if (JOB.count) {
  // Function.prototype.toString calls: at load, at bindSiteAnim and at the first batch.
  let n = 0; const real = Function.prototype.toString;
  Function.prototype.toString = function toString() { n++; return Reflect.apply(real, this, []); };
  const m = await import(ANIM + '?count');
  const atLoad = n, w = world([]), b = [new w.Block('b0', S('a'), 300, 0)];
  m.bindSiteAnim({ defaultView: w.win, body: { dataset: { siteAnim: 'fade' } }, querySelectorAll: () => b });
  const atBind = n;
  w.fire([w.entry(b[0])]);
  Function.prototype.toString = real;
  result = { atLoad, atBind, atBatch: n };
} else {
  result = { old: runOnce(OLD, JOB.row, JOB.odd), now: runOnce(bindSiteAnim, JOB.row, JOB.odd) };
}
process.stdout.write(JSON.stringify(result));
`;

const child = (job, native) => {
  const src = `const ANIM = ${JSON.stringify(ANIM)}, STAGGER = ${JSON.stringify(STAGGER)}, OLD_SRC = ${JSON.stringify(OLD_SRC)}, NATIVE_ON = ${native}, JOB_JSON = ${JSON.stringify(JSON.stringify(job))};\n${CHILD}`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`child failed: ${r.stderr.slice(0, 2000)}`);
  return JSON.parse(r.stdout);
};
const asks = (log) => log.filter((l) => l.startsWith('closest ') || l === 'target').length;
const skipAsks = (log) => log.filter((l) => !l.startsWith('closest ') && l !== 'target');
// A run's log cut at each batch's end: piece k ends with batch k (piece 0 holds what bindSiteAnim read too).
const batches = (log) => { const out = [[]]; for (const l of log) if (l.startsWith('-- batch')) out.push([]); else out[out.length - 1].push(l); return out.slice(0, -1); };

export default ({ errors }) => {
  const say = (what) => errors.push(`site anim stagger linear: ${what}`);
  const { rows, odd: odds } = child({ list: true }, false);
  if (rows.length < 12 || odds.length < 15) say(`only ${rows.length} rows and ${odds.length} odd built-ins`);
  for (const row of rows) {
    // Plain built-ins, fakes not native: main's way, every read the same.
    const plainRun = child({ row }, false);
    if (!isDeepStrictEqual(plainRun.old, plainRun.now)) say(`${row}, kit off: ${JSON.stringify(plainRun.now).slice(0, 400)} want ${JSON.stringify(plainRun.old).slice(0, 400)}`);
    // Fakes native: grouped; the same but for the asks skipped, and never more of them.
    const fast = child({ row }, true);
    if (!isDeepStrictEqual(fast.old.out, fast.now.out) || !isDeepStrictEqual(fast.old.delays, fast.now.delays) || !isDeepStrictEqual(skipAsks(fast.old.log), skipAsks(fast.now.log)))
      say(`${row}, grouped: ${JSON.stringify(fast.now).slice(0, 400)} want ${JSON.stringify(fast.old).slice(0, 400)}`);
    if (asks(fast.now.log) > asks(fast.old.log)) say(`${row}, grouped: ${asks(fast.now.log)} asks, main ${asks(fast.old.log)}`);
  }
  // The grouped way runs at all: two sections of a batch ask closest once a block.
  const two = child({ row: 'two sections interleaved' }, true);
  if (two.now.log.filter((l) => l.startsWith('closest ')).length !== 5 || two.old.log.filter((l) => l.startsWith('closest ')).length !== 15) say(`two sections: ${asks(two.now.log)} asks, main ${asks(two.old.log)}`);
  for (const odd of odds) {
    const r = child({ odd }, true), was = batches(r.old.log), now = batches(r.now.log);
    // The batch the odd built-in is in asks as main did, every read the same; the other batches may group. A box that is
    // odd changes ways from the next section on (the asks of its own section are still skipped), and a get on
    // Object.prototype is never read, so those batches may group too.
    const may = odd.startsWith('a box getter') || odd === 'a get on Object.prototype';
    const same = isDeepStrictEqual(r.old.out, r.now.out) && isDeepStrictEqual(r.old.delays, r.now.delays) && was.length === now.length
      && was.every((l, k) => (k === r.old.at && !may ? isDeepStrictEqual(l, now[k]) : isDeepStrictEqual(skipAsks(l), skipAsks(now[k]))));
    if (!same) say(`${odd}: ${JSON.stringify(r.now).slice(0, 600)} want ${JSON.stringify(r.old).slice(0, 600)}`);
    if (!may && asks(was[r.old.at]) !== asks(now[r.old.at])) say(`${odd}: the odd batch skipped asks`);
  }
  // No toString at load or at bindSiteAnim beyond main's two (SITE_ANIM_SCRIPT's staggerDelays and bindSiteAnim).
  const c = child({ count: true }, false);
  if (c.atLoad !== 2 || c.atBind !== 2) say(`toString calls at load ${c.atLoad}, at bind ${c.atBind}, want 2 and 2`);
  // Scaling: 20,000 blocks in one batch, each shape.
  const big = child({ scale: 20000 }, true);
  for (const [what, { ms }] of Object.entries(big)) if (ms > 1500) say(`20,000 blocks, ${what}: ${ms} ms`);
};
