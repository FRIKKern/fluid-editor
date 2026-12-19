// scripts/cases/chrome/page-state-open-linear.mjs: Back on a published page puts a big accordion's open items back in
// linear time (page-state.js restoreState). Each kept open item copied its block's whole list of open items, and each
// item of the block searched that whole list, so time grew with the square of the open items: 20,000 took about 0.4 s,
// 40,000 about 2 s. Now every drawn state gives main's page, main's DOM calls in main's order, and main's error; with
// Map's or the arrays' built-ins swapped before or after the file loads, or swapped while the call runs, every swapped
// built-in is called as main calls it; with globalThis or a helper gone or throwing before load the file still loads.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import vm from 'node:vm';
import { restoreMore } from '../../../app/src/page-state-more.js';

const STATE = new URL('../../../app/src/page-state.js', import.meta.url).href;
const MORE = new URL('../../../app/src/page-state-more.js', import.meta.url).href;

// page-state.js restoreState as main has it: what the new one must match. Written as text so a child Node process can
// make it too; restoreMore is passed in.
const OLD_SOURCE = `(restoreMore) => function restoreState(doc, state, skip) {
  if (!state || typeof state !== 'object') return;
  const at = (id) => (id && id !== skip ? doc.getElementById(id) : null);
  const open = new Map();
  for (const key of Array.isArray(state.open) ? state.open : []) {
    const cut = String(key).lastIndexOf(':'), id = String(key).slice(0, cut), n = Number(String(key).slice(cut + 1));
    if (cut > 0 && Number.isInteger(n) && n > 0) open.set(id, [...(open.get(id) || []), n]);
  }
  for (const id of Array.isArray(state.shut) ? state.shut : []) if (!open.has(id)) open.set(id, []);
  for (const [id, ns] of open) {
    const items = [...(at(id)?.querySelectorAll('.accordion-item') || [])];
    if (!items.length || ns.some((n) => n > items.length)) continue;
    items.forEach((li, i) => {
      const on = ns.includes(i + 1);
      if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
      li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
    });
  }
  const unfolded = Array.isArray(state.unfolded) ? state.unfolded : [];
  for (const id of new Set([...open.keys(), ...unfolded])) {
    const items = [...(at(id)?.querySelectorAll('.accordion-item') || [])], btn = items[0]?.parentElement?.nextElementSibling;
    if (!btn?.classList.contains('accordion-more')) continue;
    if (!unfolded.includes(id) && !items.some((li) => li.hasAttribute('hidden') && li.hasAttribute('data-is-open'))) continue;
    for (const li of items) li.removeAttribute('hidden');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = 'Show fewer';
  }
  for (const [id, k] of Object.entries(state.tabs && typeof state.tabs === 'object' ? state.tabs : {})) {
    const block = at(id), tabs = [...(block?.querySelectorAll('.menu-select-labels') || [])], menus = [...(block?.querySelectorAll('.menus > .menu') || [])];
    if (!Number.isInteger(k) || k < 0 || k >= tabs.length || tabs.length !== menus.length) continue;
    tabs.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      if (t.hasAttribute('role')) { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; }
      menus[i].hidden = i !== k;
    });
  }
  for (const id of Array.isArray(state.more) ? state.more : []) {
    const w = at(id)?.querySelector('.fe-more'), btn = w?.querySelector('.fe-more-btn');
    if (!w || !btn) continue;
    w.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = btn.dataset.less;
  }
  restoreMore(doc, state, skip);
}`;

// A fake page, as text for the child processes too: accordion blocks of the given item counts (block-b0, block-b1, ...),
// some folded after ten with a Show more button, every DOM call written to log. hook(kind, n), when set on G (the child's globalThis),
// is called inside the n-th setAttribute and getElementById, as a page's own code may run there.
const PAGE_SOURCE = `(sizes, folded, G) => {
  const log = [];
  let sets = 0, gets = 0;
  const el = (name, attrs) => {
    const a = attrs || {};
    return {
      name, attrs: a,
      classList: { contains: (c) => { log.push('contains ' + name + ' ' + c); return name.split(' ')[0] === c; }, toggle() {}, add() {} },
      getAttribute: (k) => (k in a ? a[k] : null),
      hasAttribute: (k) => { log.push('has ' + name + ' ' + k); return k in a; },
      setAttribute: (k, v) => { sets++; log.push('set ' + name + ' ' + k + '=' + v); a[k] = String(v); if (G && G.__hook) G.__hook('set', sets); },
      removeAttribute: (k) => { log.push('remove ' + name + ' ' + k); delete a[k]; },
    };
  };
  const blocks = {};
  for (let b = 0; b < sizes.length; b++) {
    const id = 'block-b' + b, ul = { nextElementSibling: folded[b] ? el('accordion-more ' + id, { 'aria-expanded': 'false' }) : el('div ' + id) };
    const items = [];
    for (let i = 0; i < sizes[b]; i++) {
      const li = el('accordion-item ' + id + ':' + (i + 1), folded[b] && i >= 10 ? { hidden: 'until-found' } : {});
      const target = el('target ' + id + ':' + (i + 1), { 'aria-expanded': 'false' });
      li.parentElement = ul;
      li.querySelector = (s) => { log.push('q ' + li.name + ' ' + s); return s === '.accordion-item__click-target' ? target : null; };
      li.target = target;
      items.push(li);
    }
    blocks[id] = { items, ul, querySelectorAll: (s) => { log.push('qa ' + id + ' ' + s); return s === '.accordion-item' ? items : []; }, querySelector: (s) => { log.push('q ' + id + ' ' + s); return null; } };
  }
  const doc = { getElementById: (id) => { gets++; log.push('get ' + String(id)); if (G && G.__hook) G.__hook('get', gets); return Object.prototype.hasOwnProperty.call(blocks, id) ? blocks[id] : null; } };
  const page = () => {
    const out = [];
    for (const id of Object.keys(blocks)) {
      const b = blocks[id];
      out.push(id + ' ' + JSON.stringify(b.ul.nextElementSibling.attrs) + ' ' + String(b.ul.nextElementSibling.textContent));
      for (const li of b.items) out.push(JSON.stringify(li.attrs) + JSON.stringify(li.target.attrs));
    }
    return out;
  };
  return { doc, log, page };
}`;
const makeOld = (0, eval)(OLD_SOURCE)(restoreMore), makePage = (0, eval)(PAGE_SOURCE);
const outcome = (fn) => { try { return { ok: fn() ?? null }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };
const run = (restore, sizes, folded, state, skip) => {
  const p = makePage(sizes, folded);
  const r = outcome(() => restore(p.doc, state, skip));
  return { r, log: p.log, page: p.page() };
};

// The child processes: patch (code run before or after page-state.js loads, or both) and then one restoreState, main's
// or the new one, on a fixed page and state; the run's outcome, DOM log, page and every logged built-in call as JSON.
const childCode = (which, before, after) => `
const G = globalThis, calls = [];
const say = (s) => { const d = Object.create(null); d.value = s; d.writable = true; d.enumerable = true; d.configurable = true; Object.defineProperty(calls, calls.length, d); };
${before}
const { restoreMore } = await import(${JSON.stringify(MORE)});
const restore = ${JSON.stringify(which)} === 'new' ? (await import(${JSON.stringify(STATE)})).restoreState : (0, eval)(${JSON.stringify(OLD_SOURCE)})(restoreMore);
${after}
const p = (0, eval)(${JSON.stringify(PAGE_SOURCE)})([14, 3, 12], [true, false, true], G);
const tricky = { toString() { say('toString'); G.__key && G.__key(); return 'block-b1:2'; } };
const state = { open: ['block-b0:2', 'block-b0:11', 'block-b0:2', tricky, 'block-b2:1', 'block-b2:12', 'block-b1:3', 'block-b0:5', 'bad', ':3', 'block-b2:0'],
  shut: ['block-b1', 'block-gone'], unfolded: ['block-b2'] };
// A swap may stash the lists it is handed in leaked and later push 3 and 7 onto them (poison), as page code could.
const leaked = [];
const stash = (x) => { if (Array.isArray(x)) leaked.push(x); else if (x instanceof Map) for (const v of [...x.values()]) stash(v); };
const poison = () => { for (const a of leaked) a.push(3, 7); };
if (G.__shut) { const shut = state.shut; Object.defineProperty(state, 'shut', { get() { say('shut read'); return G.__shut(shut); } }); }
let r;
const undo = G.__around ? G.__around() : null;
try { restore(p.doc, state); r = 'ok'; } catch (e) { r = String(e && e.constructor && e.constructor.name) + ': ' + String(e && e.message); }
if (undo) undo();
G.__hook = null; G.__key = null; G.__shut = null;
process.stdout.write(JSON.stringify({ r, log: p.log, page: p.page(), calls }));
`;
const child = (which, before = '', after = '') => {
  try { return execFileSync(process.execPath, ['--input-type=module', '-e', childCode(which, before, after)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return `child failed: ${e.stderr || e.message}`; }
};

// Loggers: a built-in swapped for one that logs each call (what it is called on and with, as far as JSON shows) and then
// runs the one it replaced. A guard keeps the logger's own work out of the log.
const wrap = (where, key, label) => `{ const o = ${where}, k = ${key}, f = o[k]; let busy = false;
  Object.defineProperty(o, k, { value: function (...a) { if (!busy) { busy = true; try { say(${JSON.stringify(label)} + ' ' + JSON.stringify(Array.isArray(this) ? this : String(typeof this)) + ' ' + JSON.stringify(a.map((x) => typeof x === 'function' ? 'fn' : x))); } catch { say(${JSON.stringify(label)}); } busy = false; } return Reflect.apply(f, this, a); }, writable: true, configurable: true }); }`;
const ARRAY_ITER_PROTO = 'Object.getPrototypeOf([][Symbol.iterator]())', MAP_ITER_PROTO = 'Object.getPrototypeOf(new Map()[Symbol.iterator]())';
const SWAPS = {
  includes: wrap('Array.prototype', "'includes'", 'includes'),
  some: wrap('Array.prototype', "'some'", 'some'),
  forEach: wrap('Array.prototype', "'forEach'", 'forEach'),
  'array iterator': wrap('Array.prototype', 'Symbol.iterator', 'values'),
  'array next': wrap(ARRAY_ITER_PROTO, "'next'", 'next'),
  'map get': wrap('Map.prototype', "'get'", 'get'),
  'map set': wrap('Map.prototype', "'set'", 'set'),
  'map has': wrap('Map.prototype', "'has'", 'has'),
  'map iterator': wrap('Map.prototype', 'Symbol.iterator', 'entries'),
  'map next': wrap(MAP_ITER_PROTO, "'next'", 'mapnext'),
  'Map a logging getter': `{ const M = Map; Object.defineProperty(globalThis, 'Map', { get() { say('Map read'); return M; }, configurable: true }); }`,
  'a logging Map': `{ const M = Map; class LogMap extends M { constructor(...a) { super(...a); say('new Map'); } get(k) { say('get ' + k); return super.get(k); } set(k, v) { say('set ' + k + ' ' + JSON.stringify(v)); return super.set(k, v); } } globalThis.Map = LogMap; }`,
};
// Swaps made while the call runs: from inside the page's setAttribute or getElementById or a key's toString, or just
// around the call.
const DURING = {
  // Node itself cannot load modules with these in place, so they stand only around the call.
  'getters for a property descriptor’s names on Object.prototype during the call':
    `G.__around = () => { const ks = ['get', 'set', 'value', 'writable', 'enumerable', 'configurable']; let busy = false; for (const k of ks) { const d = Object.create(null); d.get = function () { if (!busy) { busy = true; say('read ' + k); busy = false; } }; d.configurable = true; Object.defineProperty(Object.prototype, k, d); } return () => { for (const k of ks) delete Object.prototype[k]; }; };`,
  'numbered getters and setters on Array.prototype and Object.prototype during the call':
    `G.__around = () => { const all = [Array.prototype, Object.prototype], ks = ['0', '1', '2', '3']; for (const o of all) for (const k of ks) Object.defineProperty(o, k, { get() { say('get ' + k); }, set(v) { say('set ' + k + ' ' + v); }, configurable: true }); return () => { for (const o of all) for (const k of ks) delete o[k]; }; };`,
  'includes swapped at the third setAttribute, pushing 7 onto the list it is asked of':
    `globalThis.__hook = (kind, n) => { if (kind === 'set' && n === 3) { const f = Array.prototype.includes; Array.prototype.includes = function (...a) { say('includes ' + JSON.stringify(this)); if (!this.pushed) { this.pushed = 1; this.push(7); } return Reflect.apply(f, this, a); }; } };`,
  'includes swapped at the second setAttribute and put back at its first call':
    `globalThis.__hook = (kind, n) => { if (kind === 'set' && n === 2) { const f = Array.prototype.includes; Array.prototype.includes = function (...a) { say('once ' + JSON.stringify(this)); Array.prototype.includes = f; return Reflect.apply(f, this, a); }; } };`,
  'the array iterator’s next swapped at the first getElementById, pushing 1 onto each block’s list it passes, put back after 8 calls':
    `globalThis.__hook = (kind, n) => { if (kind !== 'get' || n !== 1) return; const P = Object.getPrototypeOf([][Symbol.iterator]()), f = P.next; let left = 8; P.next = function () { const r = Reflect.apply(f, this, []); if (Array.isArray(r.value) && Array.isArray(r.value[1])) { say('entry ' + JSON.stringify(r.value)); r.value[1].push(1); } if (!--left) P.next = f; return r; }; };`,
  'the array iterator’s next swapped from inside a key’s toString, pushing 1 onto each block’s list it passes, put back after 8 calls':
    `globalThis.__key = () => { const P = Object.getPrototypeOf([][Symbol.iterator]()), f = P.next; let left = 8; P.next = function () { const r = Reflect.apply(f, this, []); if (Array.isArray(r.value) && Array.isArray(r.value[1])) { say('entry ' + JSON.stringify(r.value)); r.value[1].push(1); } if (!--left) P.next = f; return r; }; globalThis.__key = null; };`,
  'the array iterator’s next swapped from inside a key’s toString, pushing 1 onto each block’s list it passes, put back after 200 calls':
    `globalThis.__key = () => { const P = Object.getPrototypeOf([][Symbol.iterator]()), f = P.next; let left = 200; P.next = function () { const r = Reflect.apply(f, this, []); if (Array.isArray(r.value) && Array.isArray(r.value[1])) { say('entry ' + JSON.stringify(r.value)); r.value[1].push(1); } if (!--left) P.next = f; return r; }; globalThis.__key = null; };`,
  // Each below swaps a built-in for one that stashes the lists it meets and puts itself back at once, then pushes onto
  // them later: main's way reads the pushed numbers.
  'the array iterator’s next swapped at the last setAttribute of block-b1, stashing block-b2’s list as it is read, pushed onto at the next':
    `G.__hook = (kind, n) => { if (kind === 'set' && n === 22) { const P = Object.getPrototypeOf([][Symbol.iterator]()), f = P.next; let left = 2; P.next = function () { const r = Reflect.apply(f, this, []); stash(r.value); if (!--left) P.next = f; return r; }; } if (kind === 'set' && n === 23) poison(); };`,
  'Map.prototype.has swapped from state.shut’s getter, stashing every list at its one call, pushed onto at the second setAttribute':
    `G.__shut = (shut) => { if (!G.__once) { G.__once = 1; const f = Map.prototype.has; Map.prototype.has = function (k) { stash(this); Map.prototype.has = f; return Reflect.apply(f, this, [k]); }; } return shut; }; G.__hook = (kind, n) => { if (kind === 'set' && n === 2) poison(); };`,
  'Map.prototype[Symbol.iterator] swapped from state.shut’s getter with no shut blocks, stashing every list at its one call':
    `G.__shut = () => { if (!G.__once) { G.__once = 1; const f = Map.prototype[Symbol.iterator]; Map.prototype[Symbol.iterator] = function () { stash(this); Map.prototype[Symbol.iterator] = f; return Reflect.apply(f, this, []); }; } return []; }; G.__hook = (kind, n) => { if (kind === 'set' && n === 2) poison(); };`,
  'the Map iterator’s next swapped from state.shut’s getter, stashing each list it passes, put back at its first call':
    `G.__shut = (shut) => { if (!G.__once) { G.__once = 1; const P = Object.getPrototypeOf(new Map()[Symbol.iterator]()), f = P.next; P.next = function () { const r = Reflect.apply(f, this, []); if (Array.isArray(r.value)) stash(r.value[1]); P.next = f; return r; }; } return shut; }; G.__hook = (kind, n) => { if (kind === 'set' && n === 2) poison(); };`,
  'some swapped at the first getElementById, stashing the list it is asked of at its one call':
    `G.__hook = (kind, n) => { if (kind === 'get' && n === 1) { const f = Array.prototype.some; Array.prototype.some = function (...a) { stash(this); Array.prototype.some = f; return Reflect.apply(f, this, a); }; } if (kind === 'set' && n === 2) poison(); };`,
  'Map.prototype.get swapped from inside a key’s toString':
    `globalThis.__key = () => { const f = Map.prototype.get; Map.prototype.get = function (k) { const v = Reflect.apply(f, this, [k]); say('get ' + k + ' ' + JSON.stringify(v)); return v; }; globalThis.__key = null; };`,
  'Map.prototype.has swapped from inside a key’s toString, reading every list':
    `globalThis.__key = () => { const f = Map.prototype.has; Map.prototype.has = function (k) { say('has ' + k + ' ' + JSON.stringify([...this])); return Reflect.apply(f, this, [k]); }; globalThis.__key = null; };`,
  'forEach swapped at the first getElementById, calling with odd indexes':
    `globalThis.__hook = (kind, n) => { if (kind === 'get' && n === 1) { const f = Array.prototype.forEach; Array.prototype.forEach = function (cb) { say('forEach'); for (const i of ['0', 1.5, -1, '1', 2]) cb(this[0], i, this); return Reflect.apply(f, this, [cb]); }; } };`,
};
// Built-ins gone, throwing or lying before page-state.js loads: the file must load and run main's way.
const BEFORE_ONLY = {
  'globalThis deleted': 'delete globalThis.globalThis;',
  'globalThis a throwing getter': "Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no globalThis'); }, configurable: true });",
  'Object.getOwnPropertyDescriptor throwing': "{ const f = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function () { throw new Error('no gopd'); }; globalThis.__putBack = () => { Object.getOwnPropertyDescriptor = f; }; }",
  'Object.hasOwn gone': 'delete Object.hasOwn;',
  'Reflect gone': 'delete globalThis.Reflect;',
  'Reflect.apply throwing': "Reflect.apply = function () { throw new Error('no apply'); };",
  'Uint8Array gone': 'delete globalThis.Uint8Array;',
  'Symbol gone': 'delete globalThis.Symbol;',
  'Object.getPrototypeOf from another realm': "{ const f = Object.getPrototypeOf, other = (await import('node:vm')).runInNewContext('Object.getPrototypeOf'); Object.getPrototypeOf = other; globalThis.__putBack = () => { Object.getPrototypeOf = f; }; }",
  'Function.prototype.toString saying nothing is native': "Function.prototype.toString = function () { return 'function () {}'; };",
  'Map a throwing getter': "Object.defineProperty(globalThis, 'Map', { get() { say('Map read'); throw new Error('no Map'); }, configurable: true });",
};

export default async ({ errors }) => {
  const say = (what) => errors.push(`page state open linear: ${what}`);
  const { restoreState, PAGE_STATE_SCRIPT } = await import(STATE);

  // 60,000 open items in one block, and 300 blocks of 200 items with every other one open, the keys shuffled: main
  // took about 5 s on the first alone. Each must take under 1.5 s and open just the items named.
  {
    const big = 60000, sizes = [big], folded = [false];
    const p = makePage(sizes, folded), open = [];
    for (let i = 1; i <= big; i++) open.push(`block-b0:${i}`);
    let t = performance.now();
    restoreState(p.doc, { open });
    let ms = performance.now() - t;
    if (ms > 1500) say(`${big} open items in one block took ${ms.toFixed(0)} ms (want under 1500)`);
    const b0 = p.page().slice(1);
    if (b0.length !== big || b0.some((r) => r !== '{"data-is-open":"true"}{"aria-expanded":"true"}')) say(`${big} open items in one block: not every item came back open`);
    const many = Array.from({ length: 300 }, () => 200), q = makePage(many, many.map(() => false)), keys = [];
    for (let b = 0; b < 300; b++) for (let i = 1; i <= 200; i += 2) keys.push(`block-b${b}:${i}`);
    for (let i = keys.length - 1, s = 7; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [keys[i], keys[j]] = [keys[j], keys[i]]; }
    t = performance.now();
    restoreState(q.doc, { open: keys });
    ms = performance.now() - t;
    if (ms > 1500) say(`300 blocks of 200 items, half open, took ${ms.toFixed(0)} ms (want under 1500)`);
    const rows = q.page().filter((r) => r[0] === '{');
    if (rows.length !== 60000 || rows.some((r, k) => r.includes('data-is-open') !== (k % 2 === 0))) say('300 blocks of 200 items: not every odd item came back open alone');
  }

  // Drawn pages and states: blocks of 0 to 14 items, some folded after ten; keys good, repeated, out of range, odd
  // (' 2', '2e0', '0x3', '1.5', '-1', ':4', no ':', a number, an object with its own toString), shut and unfolded
  // blocks, a skipped block, state.open not a list. Rows, DOM calls and errors must equal main's.
  {
    let seed = 20261219;
    const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    const pick = (a) => a[rnd(a.length)];
    for (let round = 0; round < 3000; round++) {
      const nb = 1 + rnd(4), sizes = [], folded = [];
      for (let b = 0; b < nb; b++) { sizes.push(rnd(15)); folded.push(rnd(3) === 0); }
      const ids = [...sizes.map((_, b) => `block-b${b}`), 'block-gone', '', 'block-b9'];
      const nums = ['1', '2', '3', '5', '10', '11', '12', '14', '15', '40', '0', '-1', '1.5', ' 2', '2e0', '0x3', '', 'x'];
      const key = () => {
        const k = rnd(20);
        if (k === 0) return 7;
        if (k === 1) return { toString: () => `${pick(ids)}:${pick(nums)}` };
        if (k === 2) return `:${pick(nums)}`;
        if (k === 3) return pick(ids);
        if (k === 4) return `${pick(ids)}:${pick(nums)}:${pick(nums)}`;
        return `${pick(ids)}:${pick(nums)}`;
      };
      const state = {};
      const kind = rnd(12);
      state.open = kind === 0 ? 'block-b0:1' : kind === 1 ? undefined : Array.from({ length: rnd(40) }, key);
      if (rnd(2)) state.shut = Array.from({ length: rnd(4) }, () => pick(ids));
      if (rnd(3) === 0) state.unfolded = Array.from({ length: rnd(3) }, () => pick(ids));
      const skip = rnd(5) === 0 ? pick(ids) : undefined;
      const want = run(makeOld, sizes, folded, state, skip), got = run(restoreState, sizes, folded, state, skip);
      if (!isDeepStrictEqual(got, want)) { say(`drawn page ${round} (${JSON.stringify(sizes)}, ${JSON.stringify(state)}, skip ${skip}) differs from main's`); break; }
    }
    for (const s of [null, undefined, 0, 'x', {}, { open: null }, { open: [] }, { open: [Symbol('x')] }]) {
      const want = run(makeOld, [3], [false], s), got = run(restoreState, [3], [false], s);
      if (!isDeepStrictEqual(got, want)) say(`state ${String(s?.open ?? s)} differs from main's: ${JSON.stringify(got.r)} against ${JSON.stringify(want.r)}`);
    }
  }

  // The page's own script (PAGE_STATE_SCRIPT) in a fresh realm, its built-ins its own: Back puts 40,000 open items back
  // (two of every three of 60,000) in under 1.5 s, as main's script would put them; main's took about 3 s.
  {
    const big = 60000, p = makePage([big], [false]), open = [];
    for (let i = 1; i <= big; i++) if (i % 3 !== 2) open.push(`block-b0:${i}`);
    const win = { history: { state: { fePageState: { open } }, replaceState() {} }, location: { search: '', hash: '' }, frameElement: null, setTimeout() {}, addEventListener() {} };
    win.URLSearchParams = URLSearchParams;
    const doc = Object.assign(p.doc, { defaultView: win, addEventListener() {}, body: { classList: { contains: () => false } } });
    const t = performance.now();
    try { vm.runInNewContext(PAGE_STATE_SCRIPT, { document: doc }); } catch (e) { say(`PAGE_STATE_SCRIPT threw ${e.message}`); }
    const ms = performance.now() - t, rows = p.page().slice(1);
    if (ms > 1500) say(`PAGE_STATE_SCRIPT on ${big} items took ${ms.toFixed(0)} ms (want under 1500)`);
    if (rows.length !== big || rows.some((r, k) => r.includes('data-is-open') !== (k % 3 !== 1))) say('PAGE_STATE_SCRIPT did not open just the items named');
  }

  // A page's own top-level class Map (a lexical binding beside the global Map), which main's new Map() makes: its get and
  // set are called as main's script calls them.
  {
    const oldFn = OLD_SOURCE.slice(OLD_SOURCE.indexOf('function restoreState'));
    const scripts = { new: PAGE_STATE_SCRIPT, old: PAGE_STATE_SCRIPT.replace(String(restoreState), oldFn) };
    if (scripts.old === scripts.new) say('could not make main\'s PAGE_STATE_SCRIPT');
    const got = {};
    for (const which of ['new', 'old']) {
      const p = makePage([14, 3], [true, false]), log = [];
      const win = { history: { state: { fePageState: { open: ['block-b0:2', 'block-b0:5', 'block-b1:3', 'block-b0:7'], shut: ['block-b1'] } }, replaceState() {} }, location: { search: '', hash: '' }, frameElement: null, setTimeout() {}, addEventListener() {}, URLSearchParams };
      const doc = Object.assign(p.doc, { defaultView: win, addEventListener() {}, body: { classList: { contains: () => false } } });
      const ctx = vm.createContext({ document: doc, log });
      vm.runInContext("class Map extends globalThis.Map { get(k) { log.push('get ' + k); return super.get(k); } set(k, v) { log.push('set ' + k + ' ' + JSON.stringify(v)); return super.set(k, v); } }", ctx);
      try { vm.runInContext(scripts[which], ctx); } catch (e) { log.push(`threw ${e.message}`); }
      got[which] = { log, dom: p.log, page: p.page() };
    }
    if (!isDeepStrictEqual(got.new, got.old)) say(`a page's own class Map: differs from main's, got ${JSON.stringify(got.new.log).slice(0, 200)}, want ${JSON.stringify(got.old.log).slice(0, 200)}`);
    if (!got.old.log.length) say('a page\'s own class Map: main\'s script logged no call');
  }

  // Built-ins swapped in child Node processes: before page-state.js loads, after, and while the call runs. The new
  // restoreState must give the same outcome, DOM log, page and logged built-in calls as main's under the same swap.
  const same = (label, before, after) => {
    const want = child('old', before, after), got = child('new', before, after);
    if (want.startsWith('child failed') || got !== want) say(`${label}: ${got.startsWith('child failed') ? got.slice(0, 300) : `differs from main's\n  got  ${got.slice(0, 400)}\n  want ${want.slice(0, 400)}`}`);
  };
  same('no swap', '', '');
  for (const [name, code] of Object.entries(SWAPS)) {
    same(`${name}, swapped before load`, code, '');
    same(`${name}, swapped after load`, '', code);
  }
  for (const [name, code] of Object.entries(DURING)) same(name, '', code);
  for (const [name, code] of Object.entries(BEFORE_ONLY)) same(`${name} before load`, code, 'G.__putBack && G.__putBack();');
};
