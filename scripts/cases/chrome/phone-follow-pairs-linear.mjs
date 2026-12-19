// scripts/cases/chrome/phone-follow-pairs-linear.mjs: an edit on a big section pairs its blocks for the phone
// stack in linear time. phoneFollowsMove (editor.js) looked each block's id up in the whole list before the edit, and
// each old block's in the whole list now, so a step took time with the section's blocks squared: 20,000 blocks about
// 0.9 s, 40,000 about 3.7 s, 60,000 about 9 s, on every step. followPairs (phone-follow-pairs.js) reads each list once into a table;
// on drawn sections it gives main's pairs, areas, errors and reads, and with the built-ins main's lines lean on swapped,
// thrown from or taken away, before or after the file loads, it goes main's way and gives the same.
import { execFileSync } from 'node:child_process';

const PAIRS = new URL('../../../app/src/phone-follow-pairs.js', import.meta.url).href;
const SELF = new URL(import.meta.url).href;

// phoneFollowsMove's two lines as main has them: what followPairs must give.
export function oldPairs(s, was) {
  const same = s.blocks.flatMap((b) => { const o = was.blocks.find((x) => x.id === b.id); return o ? [[b, o]] : []; });
  const gone = was.blocks.filter((o) => !s.blocks.some((b) => b.id === o.id)).map((o) => o.layout.mobile.area);
  return { same, gone };
}

// A seeded draw (mulberry32), so the old and the new run read the same section, made twice.
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// A synthetic section before and after an edit, drawn from seed; every object made is tagged by its place in made, so two
// draws compare. odd: how often a part is drawn odd (a getter that logs, a hole, a number id, no layout, a list's own find).
// Only language syntax builds it: no built-in a child case swaps is called.
export function draw(seed, log, odd = 0.05) {
  const r = rng(seed), made = [];
  const tag = (o) => { made[made.length] = o; return o; };
  const pool = 4 + Math.floor(r() * 40);
  const idOf = () => {
    const x = r();
    if (x < odd / 4) return Math.floor(r() * 3);
    if (x < odd / 3) return NaN;
    if (x < odd / 2) return undefined;
    return `b${Math.floor(r() * pool)}`;
  };
  const block = (side) => {
    const x = r();
    if (x < odd / 6) return null;
    if (x < odd / 5) return 7;
    const id = idOf(), area = tag([1 + Math.floor(r() * 9), 1, 2, 8]);
    const layout = r() < odd / 3 ? undefined : tag({ mobile: r() < odd / 4 ? undefined : tag({ area }) });
    if (r() < odd) return tag({ get id() { log.push(`${side} id ${String(id)}`); return id; }, layout });
    return tag({ id, layout });
  };
  const list = (side) => {
    const n = Math.floor(r() * 12), out = tag([]);
    for (let k = 0; k < n; k++) if (!(r() < odd / 3)) out[k] = block(side);
    out.length = n; // a k skipped above stays a hole
    // A list's own find or some, made as data even when a child case puts a getter or a value on the prototype.
    const own = (name, value) => Object.defineProperty(out, name, { __proto__: null, value, writable: true, configurable: true });
    if (r() < odd / 4) own('find', function find(f) { log.push(`${side} own find`); for (let k = 0; k < this.length; k++) if (f(this[k])) return this[k]; return undefined; });
    // A constructor of its own: main's filter and flatMap ask it for their species.
    if (r() < odd / 4) own('constructor', { get [Symbol.species]() { log.push(`${side} species`); return undefined; } });
    if (r() < odd / 4) own('some', function some(f) { log.push(`${side} own some`); for (let k = 0; k < this.length; k++) if (f(this[k])) return true; return false; });
    return out;
  };
  const section = (side) => {
    const x = r();
    if (x < odd / 8) return null;
    const blocks = list(side);
    if (x < odd / 2) return tag({ get blocks() { log.push(`${side} blocks`); return blocks; } });
    return tag({ blocks });
  };
  const was = section('was'), s = section('now');
  // Mostly the same blocks: the section now shares some of was's ids and objects, as an edit leaves them.
  if (s && was && r() < 0.7) {
    const a = s.blocks, b = was.blocks;
    for (let k = 0; k < a.length && k < b.length; k++) if (r() < 0.5 && b[k] && typeof b[k] === 'object') a[k] = b[k];
  }
  return { s, was, made };
}

// What a run gave, by the tags of the objects in it, or its error: two draws of one seed then compare.
const said = (fn, d) => {
  const at = new Map();
  for (let k = 0; k < d.made.length; k++) if (!at.has(d.made[k])) at.set(d.made[k], k);
  const t = (o) => (at.has(o) ? at.get(o) : typeof o === 'object' && o !== null ? 'new' : String(o));
  try {
    const { same, gone } = fn(d.s, d.was);
    let a = '', b = '';
    for (let k = 0; k < same.length; k++) a += `${t(same[k][0])}:${t(same[k][1])}${same[k].length === 2 ? '' : '!'},`;
    for (let k = 0; k < gone.length; k++) b += `${t(gone[k])},`;
    return `same ${same.length} [${a}] gone ${gone.length} [${b}]`;
  } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; }
};
// Old and new on seeds from..to, each on a draw of its own; the seeds where they differ, as text, or ''.
export function compare(followPairs, from, to, odd) {
  let out = '';
  for (let seed = from; seed < to; seed++) {
    const l1 = [], l2 = [], calls = globalThis.__calls;
    const d1 = draw(seed, l1, odd), c1 = calls ? calls.length : 0, a = said(oldPairs, d1), k1 = calls ? calls.slice(c1).join(' ') : '';
    const d2 = draw(seed, l2, odd), c2 = calls ? calls.length : 0, b = said(followPairs, d2), k2 = calls ? calls.slice(c2).join(' ') : '';
    l1.push(k1); l2.push(k2);
    if (a !== b || l1.join('|') !== l2.join('|')) out += `seed ${seed}: main ${a} (${l1.join('|')}) / here ${b} (${l2.join('|')})\n`;
  }
  return out;
}

// Child Node processes, so a swapped built-in never reaches this run: before runs ahead of the file's load, after it,
// restore puts back what before took and the helpers here need. A swapped built-in writes each call to __calls, which
// compare reads around each run. Each child compares old and new on 400 drawn sections, half of them plain, and
// prints OK or the first differences.
const child = (before, after = '', restore = '') => {
  const src = `
const keep = { g: globalThis, Object, Reflect, desc: Object.getOwnPropertyDescriptor(globalThis, 'globalThis') };
const calls = globalThis.__calls = ['start']; // its own 0, so a key 0 on Object.prototype never takes a push
${before}
const { followPairs } = await import(${JSON.stringify(PAIRS)});
${restore}
const { compare } = await import(${JSON.stringify(SELF)});
${after}
const out = compare(followPairs, 1, 200, 0) + compare(followPairs, 200, 400, 0.2);
console.log(out ? out.slice(0, 600) : 'OK');`;
  try { return execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }).trim(); } catch (e) { return `child failed: ${String(e.stderr || e.message).slice(0, 400)}`; }
};
const putBack = "keep.Object.defineProperty(keep.g, 'globalThis', keep.desc); if (!keep.g.Object) keep.g.Object = keep.Object; if (!keep.g.Reflect) keep.g.Reflect = keep.Reflect;";
// The typed arrays' methods of another realm (a node:vm context), whose sources read as the engine's own.
const realmTyped = "const T = (await import('node:vm')).runInNewContext('Object.getPrototypeOf(Uint8Array.prototype)'); ";
const logged = (name) => `{ const f = Array.prototype.${name}; Array.prototype.${name} = function ${name}(...a) { calls.push('${name}'); return f.apply(this, a); }; }`;

export default async ({ errors }) => {
  const say = (what) => errors.push(`phone follow pairs linear: ${what}`);
  const { followPairs } = await import(PAIRS);
  if (typeof followPairs !== 'function') { say('phone-follow-pairs.js has no followPairs'); return; }

  // 60,000 blocks: the edit took the first one away and added one; every other block keeps its copy before.
  const N = 60000, area = (k) => [k + 1, 1, k + 2, 8];
  const before = [], now = [];
  for (let k = 0; k < N; k++) before.push({ id: `yui_${k}_block`, layout: { mobile: { area: area(k) }, desktop: { area: area(k) } } });
  for (let k = 1; k < N; k++) now.push({ ...before[k], layout: { mobile: { area: area(k) }, desktop: { area: area(k - 1) } } });
  now.push({ id: 'yui_new_block', layout: { mobile: { area: area(N) }, desktop: { area: area(N) } } });
  const t0 = performance.now();
  const got = followPairs({ blocks: now }, { blocks: before });
  const ms = performance.now() - t0;
  if (ms > 1500) say(`60,000 blocks took ${Math.round(ms)} ms, want under 1500`);
  if (got.same.length !== N - 1 || got.same.some(([b, o], k) => b !== now[k] || o !== before[k + 1])) say('60,000 blocks: a block is not paired with its copy before');
  if (got.gone.length !== 1 || got.gone[0] !== before[0].layout.mobile.area) say(`60,000 blocks: gone is ${got.gone.length} areas, want the first block's`);

  // A mid-size section compared whole with main's lines: the same pairs and areas, the same objects.
  const mid = { s: { blocks: now.slice(0, 3000) }, was: { blocks: before.slice(0, 3000) } };
  const a = oldPairs(mid.s, mid.was), b = followPairs(mid.s, mid.was);
  if (a.same.length !== b.same.length || a.same.some(([x, y], k) => x !== b.same[k][0] || y !== b.same[k][1]) || a.gone.length !== b.gone.length || a.gone.some((x, k) => x !== b.gone[k])) say('3,000 blocks: not main\'s pairs');

  // Drawn sections: plain, and with getters, holes, number or missing ids, no layout and lists' own find or some.
  const diff = compare(followPairs, 1, 2000, 0) + compare(followPairs, 2000, 4000, 0.15) + compare(followPairs, 4000, 5000, 0.6);
  if (diff) say(`drawn sections differ from main:\n${diff.slice(0, 1200)}`);
  // A repeated id pairs each block with the first copy, and a non-section throws main's error.
  const x = { id: 'a', layout: { mobile: { area: [1] } } }, y = { id: 'a', layout: { mobile: { area: [2] } } };
  const r = followPairs({ blocks: [x] }, { blocks: [y, x] });
  if (r.same.length !== 1 || r.same[0][1] !== y || r.gone.length !== 0) say('a repeated id is not paired with its first copy');
  // Ids that are not strings pair only as === has it: NaN with nothing, 1 not with '1', null not with 'null'.
  const at = (id, k) => ({ id, layout: { mobile: { area: [k] } } });
  const odd = [[NaN, NaN], [1, '1'], ['1', 1], [null, 'null'], [undefined, 'undefined'], [0, -0], [true, 'true'], [{}, '[object Object]']];
  for (const [p, q] of odd) {
    const s = { blocks: [at(p, 1), at('x', 2)] }, w = { blocks: [at(q, 3), at('x', 4), at(p, 5)] };
    const one = said(oldPairs, { s, was: w, made: [...s.blocks, ...w.blocks] }), two = said(followPairs, { s, was: w, made: [...s.blocks, ...w.blocks] });
    if (one !== two) say(`ids ${String(p)} and ${String(q)}: main ${one}, here ${two}`);
  }
  for (const [s, w] of [[null, { blocks: [] }], [{ blocks: [] }, undefined], [{}, { blocks: [] }]]) {
    const one = said(oldPairs, { s, was: w, made: [] }), two = said(followPairs, { s, was: w, made: [] });
    if (one !== two) say(`${JSON.stringify(s)} against ${JSON.stringify(w)}: main ${one}, here ${two}`);
  }

  // Built-ins swapped, thrown from, wrapped in a getter or taken away, before or after the file loads.
  const cases = [
    ['find logged before load', logged('find')],
    ['some logged before load', logged('some')],
    ['filter logged before load', logged('filter')],
    ['flatMap logged before load', logged('flatMap')],
    ['find logged after load', '', logged('find')],
    ['some logged after load', '', logged('some')],
    ['filter logged after load', '', logged('filter')],
    ['flatMap logged after load', '', logged('flatMap')],
    ['find throws after load', '', "Array.prototype.find = function find() { throw new Error('no find'); };"],
    ['find behind a getter after load', '', "{ const f = Array.prototype.find; Object.defineProperty(Array.prototype, 'find', { get() { calls.push('get find'); return f; }, configurable: true }); }"],
    ['find taken away after load', '', 'delete Array.prototype.find;'],
    ['some taken away after load', '', 'delete Array.prototype.some;'],
    ['typed arrays\' find before load', "Array.prototype.find = Object.getPrototypeOf(Uint8Array.prototype).find;"],
    ['typed arrays\' some after load', '', "Array.prototype.some = Object.getPrototypeOf(Uint8Array.prototype).some;"],
    ['species logged before load', "Object.defineProperty(Array, Symbol.species, { get() { calls.push('species'); return Array; }, configurable: true });"],
    ['species logged before load, put back after', "{ const d = Object.getOwnPropertyDescriptor(Array, Symbol.species); Object.defineProperty(Array, Symbol.species, { get() { calls.push('species'); return Array; }, configurable: true }); keep.species = d; }", '', 'Object.defineProperty(Array, Symbol.species, keep.species);'],
    ['Object.create throws after load', "{ const c = Object.create; let n = 0; Object.create = function create(...a) { if (++n > 1) throw new Error('no create'); return c.apply(this, a); }; }"],
    ['another realm\'s typed arrays\' find before load', `${realmTyped}Array.prototype.find = T.find;`],
    ['another realm\'s typed arrays\' find after load', '', `${realmTyped}Array.prototype.find = T.find;`],
    ['another realm\'s typed arrays\' some and filter after load', '', `${realmTyped}Array.prototype.some = T.some; Array.prototype.filter = T.filter;`],
    ['another realm\'s Array find before load', "Array.prototype.find = (await import('node:vm')).runInNewContext('Array.prototype.find');"],
    ['species swapped after load', '', "Object.defineProperty(Array, Symbol.species, { get() { calls.push('species'); return Array; }, configurable: true });"],
    ['constructor swapped after load', '', "Array.prototype.constructor = { get [Symbol.species]() { calls.push('species'); return undefined; } };"],
    ['a numbered key on Object.prototype', '', "Object.defineProperty(Object.prototype, '0', { get() { calls.push('get 0'); return undefined; }, set(v) { calls.push('set 0'); }, configurable: true });"],
    ['a numbered value on Array.prototype', '', "Array.prototype[1] = { id: 'b1', layout: { mobile: { area: ['proto'] } } };"],
    ['Object.prototype.get and value', '', "Object.prototype.get = function () { return 1; }; Object.prototype.value = 2;"],
    ['Array.prototype on another prototype', '', "Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { find: { value() { calls.push('deep find'); } } }));"],
    ['globalThis.Object gone before load', 'delete globalThis.Object;', '', putBack],
    ['globalThis throws before load', "Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no global'); }, configurable: true });", '', putBack],
    ['Reflect gone before load', 'delete globalThis.Reflect;', '', putBack],
    ['Object.hasOwn gone before load', 'delete Object.hasOwn;'],
    ['getOwnPropertyDescriptor throws before load', "{ const g = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = function getOwnPropertyDescriptor() { throw new Error('no gopd'); }; keep.gopd = g; }", '', 'Object.getOwnPropertyDescriptor = keep.gopd;'],
    ['Object.getPrototypeOf from another realm before load', "Object.getPrototypeOf = (await import('node:vm')).runInNewContext('Object.getPrototypeOf');"],
  ];
  for (const [name, pre, post = '', restore = ''] of cases) {
    const out = child(pre, post, restore);
    if (out !== 'OK') say(`${name}: ${out}`);
  }
  // A numbered setter on Object.prototype put in after load, the section made of literals (no setter runs on those):
  // main's lines make their lists without asking it, and so must followPairs.
  // The same setter on a prototype put between Array.prototype and Object.prototype.
  const between = (key) => `Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { ${key}: { get() { trail += 'get '; }, set(v) { trail += 'set '; }, configurable: true } }))`;
  const unBetween = 'Object.setPrototypeOf(Array.prototype, Object.prototype)';
  for (const [key, put, take] of [['0'], ['1'], ['0', between('0'), unBetween]]) {
    const out = child('', `const s = { blocks: [{ id: 'a' }, { id: 'b' }] }, was = { blocks: [{ id: 'b', layout: { mobile: { area: [1] } } }, { id: 'c', layout: { mobile: { area: [2] } } }, { id: 'a' }] };
const { oldPairs } = await import(${JSON.stringify(SELF)});
let trail = ''; // a string, so the log itself writes no numbered key
${put ?? `Object.defineProperty(Object.prototype, '${key}', { get() { trail += 'get '; }, set(v) { trail += 'set '; }, configurable: true })`};
{ const a = oldPairs(s, was), m = trail; trail = ''; const b = followPairs(s, was), h = trail;
  ${take ?? `delete Object.prototype['${key}']`}; // before anything prints: Node's own console writes numbered keys
  const text = (r) => r.same.length + ' ' + r.same.map((x) => x[0].id + x[1].id).join() + ' ' + r.gone.length;
  if (text(a) !== text(b) || m !== h) { console.log('main ' + text(a) + ' (' + m + '), here ' + text(b) + ' (' + h + ')'); process.exit(0); } }`);
    if (out !== 'OK') say(`a setter at ${key} on ${put ? 'a prototype between' : 'Object.prototype'}: ${out}`);
  }
  // The child's compare holds each swapped call as a read; one more plain check that a logged find is asked as often.
  const once = child('', `${logged('find')}
{ const s = { blocks: [{ id: 'a' }, { id: 'b' }, { id: 'c' }] }, was = { blocks: [{ id: 'c', layout: { mobile: { area: [1] } } }, { id: 'a' }, { id: 'd', layout: { mobile: { area: [2] } } }] };
  const { oldPairs } = await import(${JSON.stringify(SELF)});
  const c = calls.length; oldPairs(s, was); const m = calls.length - c; followPairs(s, was); const h = calls.length - c - m;
  if (m !== 3 || h !== 3) { console.log('find asked ' + m + ' times by main, ' + h + ' here'); process.exit(0); } }`);
  if (once !== 'OK') say(`a logged find: ${once}`);
};
