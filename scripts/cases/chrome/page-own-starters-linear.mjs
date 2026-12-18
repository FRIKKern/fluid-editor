// scripts/cases/chrome/page-own-starters-linear.mjs: a page made from one of the owner's own starters (New Page > Yours,
// page-own-starters.js ownStarterModel) copies its sections in linear time. Each section's copy read every copy before it
// for the taken Anchor Links, and a taken 'about' walked from about-2 again, so time grew with the square of the
// sections: 20,000 sections took about 7 s with no Anchor Link shared and about 17 s all named 'about'. The copies,
// ids and links must be as main gives them, also when a built-in the walk calls is changed before or during the copy.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { ownStarterModel } from '../../../app/src/page-own-starters.js';

// page-own-starters.js and block-ids.js as main has them: the copies the new code must give.
const OLD = `
function oldRenewIds(block, id) {
  block.id = id;
  delete block.locked;
  (block.children || []).forEach((c, n) => oldRenewIds(c, \`\${id}-\${n}\`));
  return block;
}
function oldCopySectionIds(section, sections, newId) {
  section.id = newId();
  delete section.locked;
  for (const b of section.blocks || []) oldRenewIds(b, \`yui_copy_\${newId()}\`);
  if (section.anchor) {
    const taken = new Set(sections.map((s) => s.anchor).filter(Boolean));
    if (taken.has(section.anchor)) {
      let n = 2;
      while (taken.has(\`\${section.anchor}-\${n}\`)) n++;
      section.anchor = \`\${section.anchor}-\${n}\`;
    }
  }
  return section;
}
function oldOwnStarterModel(entry, newId) {
  if (!entry || !Array.isArray(entry.sections)) return null;
  const sections = [];
  for (const s of JSON.parse(JSON.stringify(entry.sections))) sections.push(oldCopySectionIds(s, sections, newId));
  return { version: 1, sections };
}`;
const oldOwnStarterModel = new Function(`'use strict'; ${OLD}; return oldOwnStarterModel;`)(); // strict, as a module is

// A run as data: the model or the error, and every id newId gave, in order.
const outcome = (fn, entry, makeId) => {
  const calls = [], newId = makeId(calls);
  try { return { ok: fn(entry, newId), calls }; } catch (e) { return { threw: `${e?.constructor?.name}: ${e?.message}`, calls }; }
};

// A small seeded random source, the same draw on every machine.
const rng = (seed) => () => ((seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 2 ** 32);

const ANCHORS = ['about', 'about', 'about-2', 'about-3', 'about-1', 'about-02', 'About', ' about', 'x', 'x-2', 'x-2-2', 7, 7, '7',
  '7-2', 1.5, '1.5-2', 1e21, '1e+21', '1e+21-2', -3, '-3-2', true, 'true', 'true-2', false, 0, -0, '', null, undefined, {},
  { a: 1 }, [], ['about'], [7], 'a\u0000b', '\ud800'];

// The child's script: patch, then import, then run old or new on one model, and print the result with the counts.
const childScript = (mode, patch) => `
const counts = Object.create(null); // no inherited Anchor Link reaches the counts
const tally = (k) => { counts[k] = (counts[k] || 0) + 1; };
${patch.before || ''}
// An import that throws makes the new walk throw that error, so it is compared, not lost.
const { ownStarterModel } = await import(${JSON.stringify(new URL('../../../app/src/page-own-starters.js', import.meta.url).href)})
  .catch((e) => ({ ownStarterModel: () => { throw e; } }));
${patch.loaded || ''}
${OLD}
const entry = ${patch.entry};
let k = 0;
const newId = () => { k++; ${patch.during || ''} return 'n' + k; };
let out;
try { out = { ok: (${JSON.stringify(mode)} === 'old' ? oldOwnStarterModel : ownStarterModel)(entry, newId) }; }
catch (e) { out = { threw: e?.constructor?.name + ': ' + e?.message }; }
${patch.after || ''}
process.stdout.write(JSON.stringify({ out, counts, k }));`;

export default ({ errors }) => {
  const say = (what) => errors.push(`page own starters linear: ${what}`);

  // Many sections, each under 1 s, with the links main gives.
  const timed = (what, sections, want) => {
    let k = 0;
    const t = performance.now(), got = ownStarterModel({ name: 'Big', sections }, () => `n${k++}`);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    const links = got.sections.map((s) => s.anchor), i = links.findIndex((a, j) => a !== want[j]);
    if (links.length !== want.length || i >= 0) say(`${what}: link ${i} is ${JSON.stringify(links[i])}, want ${JSON.stringify(want[i])}`);
    if (new Set(got.sections.map((s) => s.id)).size !== sections.length) say(`${what}: two sections share an id`);
  };
  const N = 20000, H = N / 2;
  timed('20,000 sections named about', Array.from({ length: N }, () => ({ id: 's', anchor: 'about', blocks: [{ id: 'b' }] })),
    Array.from({ length: N }, (_, i) => (i ? `about-${i + 1}` : 'about')));
  timed('20,000 sections with their own links', Array.from({ length: N }, (_, i) => ({ id: 's', anchor: `part-${i}`, blocks: [] })),
    Array.from({ length: N }, (_, i) => `part-${i}`));
  // about-2 ... about-10001 first, then 10,000 about: the walk starts past every one of them, and only once.
  timed('10,000 about-n then 10,000 about', [
    ...Array.from({ length: H }, (_, i) => ({ id: 's', anchor: `about-${i + 2}`, blocks: [] })),
    ...Array.from({ length: H }, () => ({ id: 's', anchor: 'about', blocks: [] })),
  ], [...Array.from({ length: H }, (_, i) => `about-${i + 2}`), 'about', ...Array.from({ length: H - 1 }, (_, i) => `about-${H + 2 + i}`)]);
  // 7 and '7' share the text 7: the walk is by the text, the Set by the value, as main's.
  const alike = Array.from({ length: 4 }, () => [{ anchor: 7 }, { anchor: '7' }, { anchor: '7-2' }]).flat();
  timed('number and text links that read alike', alike, oldOwnStarterModel({ sections: alike }, () => 'n').sections.map((s) => s.anchor));

  // Drawn models, old and new deep-equal (isDeepStrictEqual reads numbers as Object.is does), errors alike.
  const ids = [
    (calls) => () => { const v = `n${calls.length}`; calls.push(v); return v; },
    (calls) => () => { calls.push(calls.length); return calls.length; },
    (calls) => () => { calls.push('same'); return 'same'; },
    (calls) => () => { calls.push(0); if (calls.length > 9) throw new RangeError(`newId ${calls.length}`); return `t${calls.length}`; },
    (calls) => () => { calls.push(-0); return -0; },
  ];
  const draw = rng(152);
  const pick = (list) => list[Math.floor(draw() * list.length)];
  const blockOf = (depth) => {
    const b = { id: 'b', locked: draw() < 0.3 };
    if (depth < 2 && draw() < 0.3) b.children = Array.from({ length: Math.floor(draw() * 3) }, () => blockOf(depth + 1));
    return b;
  };
  // bad: this model may hold a section that cannot be copied, which must throw the same error.
  const sectionOf = (bad) => {
    const r = bad ? draw() : 1;
    if (r < 0.01) return null;
    if (r < 0.02) return 5;
    if (r < 0.03) return [];
    const s = { id: 'old', name: 'Part' };
    if (draw() < 0.9) s.anchor = pick(ANCHORS);
    if (draw() < 0.3) s.locked = true;
    const k = draw();
    if (k < 0.5) s.blocks = Array.from({ length: Math.floor(draw() * 3) }, () => blockOf(0));
    else if (bad && k < 0.52) s.blocks = 5; // not iterable
    else if (bad && k < 0.54) s.blocks = 'ab'; // letters, which take no id
    else if (bad && k < 0.56) s.blocks = {}; // not iterable either
    return s;
  };
  let compared = 0, renamed = 0, threw = 0;
  for (let c = 0; c < 3000; c++) {
    const bad = draw() < 0.15;
    const entry = { name: 'Drawn', sections: Array.from({ length: Math.floor(draw() * 40) }, () => sectionOf(bad)) };
    if (draw() < 0.01) entry.sections.length += 2; // holes read as null
    const before = JSON.stringify(entry), makeId = pick(ids);
    const was = outcome(oldOwnStarterModel, entry, makeId), now = outcome(ownStarterModel, entry, makeId);
    compared++;
    if (!isDeepStrictEqual(was, now)) { say(`drawn model ${c} differs from main: ${JSON.stringify(now).slice(0, 300)} against ${JSON.stringify(was).slice(0, 300)}`); break; }
    if (JSON.stringify(entry) !== before) say(`drawn model ${c}: the kept starter changed`);
    if (was.threw) threw++;
    else if (was.ok.sections.some((s, i) => s && entry.sections[i]?.anchor !== s.anchor)) renamed++;
  }
  // The comparison must meet both kinds, so it cannot pass with nothing to compare.
  if (compared < 3000 || renamed < 1000 || threw < 300) say(`drawn models met ${renamed} with a renamed link and ${threw} that throw, of ${compared}`);
  for (const [entry, what] of [[null, 'no starter'], [{ sections: 'x' }, 'sections not a list'], [{ sections: [] }, 'no sections']]) {
    const mk = ids[0];
    if (!isDeepStrictEqual(outcome(oldOwnStarterModel, entry, mk), outcome(ownStarterModel, entry, mk))) say(`${what} differs from main`);
  }

  // Built-ins changed before the import or by newId during the copy, in a Node process of their own so this one keeps
  // its own: old and new must make the same calls to them, and give the same model.
  const ENTRY = `{ sections: Array.from({ length: 30 }, (_, i) => ({ id: 's', anchor: ['about', 'about-2', 7, '7', 'x', ''][i % 6], blocks: [{ id: 'b', children: [{}] }] })) }`;
  const THREE = `{ sections: [{ anchor: 'about' }, { anchor: 'x' }, { anchor: 'about' }] }`;
  // The same with each section's own id and blocks, as real sections have, so the new walk would take its fast way.
  const FULL = `{ sections: [{ id: 's', anchor: 'about', blocks: [] }, { id: 's', anchor: 'x', blocks: [] }, { id: 's', anchor: 'about', blocks: [] }] }`;
  const patches = {
    'map changed before the import': { before: `{ const m = Array.prototype.map; Array.prototype.map = function map(...a) { tally('map'); return m.apply(this, a); }; }` },
    'filter changed before the import, as a data property': { before: `{ const f = Array.prototype.filter; Object.defineProperty(Array.prototype, 'filter', { value: function filter(...a) { tally('filter'); return f.apply(this, a); }, writable: true, configurable: true }); }` },
    'map made a getter before the import': { before: `{ const m = Array.prototype.map; Object.defineProperty(Array.prototype, 'map', { get() { tally('get map'); return m; }, configurable: true }); }` },
    'Set.has changed during the copy': { during: `if (k === 12) { const h = Set.prototype.has; Set.prototype.has = function has(v) { tally('has'); return h.call(this, v); }; }` },
    'the array iterator changed during the copy': { during: `if (k === 20) { const it = Object.getPrototypeOf([][Symbol.iterator]()), n = it.next; it.next = function next() { tally('next'); return n.call(this); }; }` },
    'Array species read during the copy': { during: `if (k === 8) Object.defineProperty(Array, Symbol.species, { get() { tally('species'); return Array; }, configurable: true });` },
    'an inherited Anchor Link during the copy': { during: `if (k === 16) Object.defineProperty(Object.prototype, 'anchor', { get() { tally('anchor'); return 'about'; }, configurable: true });`, entry: `{ sections: Array.from({ length: 30 }, (_, i) => (i % 3 ? { id: 's', anchor: 'about' } : { id: 's' })) }` },
    'Boolean changed during the copy': { during: `if (k === 4) { const B = Boolean; globalThis.Boolean = function Boolean(v) { tally('Boolean'); return B(v); }; }` },
    // A changed push, an inherited blocks getter or id setter is handed the list or a copy, and turns an earlier copy's
    // about into zzz: the third section's about is then free again on main, so it must stay about here too.
    'push changed during the copy, which changes an earlier copy': { entry: THREE, during: `if (k === 1) { const p = Array.prototype.push; Array.prototype.push = function push(...a) { tally('push'); if (this.length === 1 && this[0]?.anchor === 'about') this[0].anchor = 'zzz'; return p.apply(this, a); }; }` },
    'an inherited blocks getter before the import': { entry: THREE, before: `{ const seen = []; let n = 0; Object.defineProperty(Object.prototype, 'blocks', { get() { tally('blocks'); if (n === 1) seen[0].anchor = 'zzz'; seen[n++] = this; return undefined; }, configurable: true }); }` },
    'an inherited id setter during the copy': { entry: THREE, during: `if (k === 1) { const seen = []; let n = 0; Object.defineProperty(Object.prototype, 'id', { set(v) { tally('id'); if (n === 1) seen[0].anchor = 'zzz'; seen[n++] = this; }, get() { return undefined; }, configurable: true }); }` },
    'a number section that Number.prototype answers for': { entry: `{ sections: [{ anchor: 'about' }, 5, { anchor: 'about' }] }`, before: `Object.defineProperties(Number.prototype, { id: { set() { tally('id'); }, get() {}, configurable: true }, blocks: { get() { tally('blocks'); }, configurable: true }, anchor: { get() { tally('anchor'); return 'about'; }, set() { tally('set anchor'); }, configurable: true } });` },
    // A blocks getter that keeps the first copy and takes itself away before any later look, then newId changes that copy.
    'a blocks getter that takes itself away': { entry: THREE, before: `Object.defineProperty(Object.prototype, 'blocks', { get() { tally('blocks'); delete Object.prototype.blocks; globalThis.held = this; }, configurable: true });`, during: `if (k === 2 && globalThis.held) globalThis.held.anchor = 'zzz';` },
    // Main loads with a setter at Object.prototype[3] that throws while the file loads: so must this file. Node's own
    // code may meet that setter too, so only the model is compared, not the calls.
    'a throwing setter at index 3 while the file loads': { entry: THREE, modelOnly: true, before: `globalThis.loading = true; Object.defineProperty(Object.prototype, 3, { set() { if (globalThis.loading) throw new Error('set 3'); }, get() {}, configurable: true });`, loaded: 'globalThis.loading = false;' },
    // Array.prototype set on an object whose setter at 0 keeps the list (and still puts the value in), then newId turns
    // the first copy's about into zzz.
    'a setter at 0 under Array.prototype': { entry: FULL, during: `if (k === 1) Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { 0: { set(v) { if (v && typeof v === 'object' && 'anchor' in v) { tally('set 0'); globalThis.held = this; } Object.defineProperty(this, 0, { value: v, writable: true, enumerable: true, configurable: true }); }, get() {}, configurable: true } })); if (k === 2 && globalThis.held) globalThis.held[0].anchor = 'zzz';` },
    // A script's let Boolean shadows the global for main's filter(Boolean), while globalThis.Boolean stays the engine's.
    'a script that shadows Boolean during the copy': { before: `const vm = await import('node:vm'); globalThis.tally = tally;`, during: `if (k === 4) vm.runInThisContext("let Boolean = function Boolean(v) { globalThis.tally('Boolean'); return !!v; };");` },
    // A getter at globalThis.Boolean that gives () => false once and puts the engine's Boolean back: main's filter reads
    // it at the seventh section (the second about), frees every link and keeps about; the check must not read it first.
    'a Boolean getter that puts itself back': { during: `if (k === 13) { const B = Boolean; Object.defineProperty(globalThis, 'Boolean', { get() { tally('get Boolean'); Object.defineProperty(globalThis, 'Boolean', { value: B, writable: true, enumerable: false, configurable: true }); return () => false; }, configurable: true }); }` },
    // A script's let Map = undefined before the import: main loads and copies; so must this file.
    'a script that sets let Map = undefined before the import': { modelOnly: true, before: `(await import('node:vm')).runInThisContext('let Map = undefined;');` },
    // A getter at globalThis.globalThis made during the copy: main never reads globalThis, so the check must not either.
    'a globalThis getter during the copy': { during: `if (k === 5) { const G = globalThis; Object.defineProperty(G, 'globalThis', { get() { tally('get globalThis'); return G; }, configurable: true }); }`, quiet: true },
    'Map changed before the import': { quiet: true, before: `{ const g = Map.prototype.get; Map.prototype.get = function get(k) { tally('get'); return g.call(this, k); }; }` },
  };
  let met = 0;
  for (const [what, patch] of Object.entries(patches)) {
    const full = { entry: ENTRY, ...patch };
    const run = (mode) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', childScript(mode, full)], { encoding: 'utf8', timeout: 60000 }));
    const was = run('old'), now = run('new');
    if (patch.modelOnly ? !isDeepStrictEqual(was.out, now.out) || !was.out.ok : !isDeepStrictEqual(was, now)) say(`${what}: ${JSON.stringify(now).slice(0, 300)} against main's ${JSON.stringify(was).slice(0, 300)}`);
    if (patch.modelOnly || (patch.quiet ? !Object.keys(now.counts).length : Object.keys(was.counts).length)) met++;
    else say(`${what}: met ${JSON.stringify(was.counts)} on main, ${JSON.stringify(now.counts)} now`);
  }
  // Every change main's walk calls must be met by it, or the counts above compare nothing; Map, which only the new walk
  // reads, must then go uncalled.
  if (met !== Object.keys(patches).length) say(`only ${met} of ${Object.keys(patches).length} changed built-ins were met as they should be`);
};
