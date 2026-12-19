// scripts/cases/chrome/phone-order-hosts-linear.mjs: a section whose phone follows the desktop sets its phone order again
// (phone-order.js desktopOrder, through followDesktopEdit, followNewBlock and stoppedMove) in the square of its blocks,
// not the cube. main asked host(b), a filter of the whole stack, for every block, and for each block it placed asked
// host(x) of every block again (in Node, 200 blocks about 90 ms, 400 about 0.9 s, 800 about 7.9 s). hostOrder reads each
// holder once while main's walk could run no code but its own; otherwise main's walk runs. Every answer, throw, end state
// and logged read comes out as main's: main's module is rebuilt below from this one's text with hostOrder taken out and
// main's walk put back, and both are loaded from data: URLs, here and in child Nodes that swap the built-ins.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { readFileSync } from 'node:fs';

const NOW_TEXT = readFileSync(new URL('../../../app/src/phone-order.js', import.meta.url), 'utf8');
const WALK_NOW = `  // Each holder read once (hostOrder, above) while that cannot differ from main's walk; else main's walk.
  let tops = hostOrder(sorted, areas);
  if (tops === null) {
    // The first of the smallest blocks this one sits inside.
    const host = (b) => sorted.filter((o) => inside(b, o, box)).reduce((best, o) => (!best || boxArea(box(o)) < boxArea(box(best)) ? o : best), null);
    tops = [];
    const place = (b) => {
      tops.push(b);
      sorted.filter((x) => host(x) === b).forEach(place);
    };
    sorted.filter((b) => !host(b)).forEach(place);
  }
`;
const WALK_MAIN = `  // The first of the smallest blocks this one sits inside.
  const host = (b) => sorted.filter((o) => inside(b, o, box)).reduce((best, o) => (!best || boxArea(box(o)) < boxArea(box(best)) ? o : best), null);
  const tops = [];
  const place = (b) => {
    tops.push(b);
    sorted.filter((x) => host(x) === b).forEach(place);
  };
  sorted.filter((b) => !host(b)).forEach(place);
`;
const KIT_FROM = NOW_TEXT.indexOf('// hosts:start\n'), KIT_TO = NOW_TEXT.indexOf('// hosts:end\n\n');
const MAIN_TEXT = KIT_FROM < 0 || KIT_TO < KIT_FROM ? '' : (NOW_TEXT.slice(0, KIT_FROM) + NOW_TEXT.slice(KIT_TO + '// hosts:end\n\n'.length)).replace(WALK_NOW, WALK_MAIN);
// Node's loader for a file: URL turns objects to text on its own (a Symbol.toPrimitive getter met while loading any
// file), which is no read of the page's; a data: URL of the text is not.
const url = (text) => `data:text/javascript,${encodeURIComponent(text)}`;
const NOW_URL = url(NOW_TEXT), MAIN_URL = url(MAIN_TEXT);

// One run: the row's call on a fresh fixture, what came back or was thrown, the end state, and every logged read. The
// answers and the log are kept on null-prototype records under 'l0', 'l1' ... (with n, how many), not in arrays, so a
// numbered key put on Array.prototype or Object.prototype cannot swallow the harness's own writes.
const SCENARIO = `(() => {
  const PUSH = function push(x) { this['l' + this.n] = x; this.n++; };
  const rec = () => ({ __proto__: null, n: 0, push: PUSH });
  const text = (v) => { try { return JSON.stringify(v, (k, x) => (typeof x === 'number' && (x !== x || x === Infinity || x === -Infinity || Object.is(x, -0)) ? 'n ' + String(Object.is(x, -0) ? '-0' : x) : x)); } catch (e) { return 'unread ' + String(e?.message); } };
  return (make, mod) => {
    const log = rec(), f = make(log), out = rec();
    try { const fn = mod[f.fn]; out.push(f.args.length === 1 ? fn(f.args[0]) : f.args.length === 2 ? fn(f.args[0], f.args[1]) : fn()); } catch (err) { out.push({ e: err?.constructor?.name, m: String(err?.message) }); }
    out.push(f.state ? text(f.state()) : null);
    return { out, log };
  };
})()`;
// A child's records back as arrays, once its JSON is read here.
const lists = (k, v) => (v !== null && typeof v === 'object' && !Array.isArray(v) && typeof v.n === 'number'
  && Object.keys(v).every((x) => x === 'n' || /^l\d+$/.test(x)) ? Array.from({ length: v.n }, (_, i) => v[`l${i}`]) : v);
const run = (0, eval)(SCENARIO);

// A block with a desktop and a phone area; a section of them, its phone rows and every block's phone area as the state.
const blk = (id, d, m) => ({ id, layout: { desktop: { area: d, z: 1 }, mobile: { area: m, z: 1 } } });
const sec = (blocks) => {
  const s = { blocks, rows: { mobile: 1 } };
  return { s, state: () => { const o = []; for (let i = 0; i < s.blocks.length; i++) { const b = s.blocks[i]; o.push(b && b.layout ? [b.id, b.layout.mobile.area] : b); } o.push(s.rows.mobile); return o; } };
};
// A stack top to bottom on the phone, each block two rows, desktop areas as given.
const stack = (areas) => areas.map((d, i) => blk(`b${i}`, d, [1 + i * 2, 2, 3 + i * 2, 10]));
const follow = (blocks, from) => { const { s, state } = sec(blocks); return { fn: 'followDesktopEdit', args: from === undefined ? [s] : [s, from], state }; };
const ROWS = {
  'nothing in the section': () => follow([]),
  'one block': () => follow(stack([[1, 2, 5, 6]])),
  'three nested, with siblings': () => follow(stack([[1, 2, 9, 12], [2, 3, 6, 8], [3, 4, 5, 6], [1, 12, 4, 14], [10, 2, 12, 6]])),
  'held by the first of the smallest': () => follow(stack([[1, 2, 9, 12], [1, 2, 9, 12], [2, 3, 4, 5], [12, 2, 13, 3]])),
  'just under and just over 80% inside': () => follow(stack([[1, 1, 11, 11], [2, 2, 10, 11.9], [9, 9, 12, 12], [1, 20, 6, 25], [5, 23, 7, 26]])),
  'one block twice in the stack': () => { const big = blk('big', [1, 2, 9, 12], [1, 2, 3, 10]); return follow([big, blk('in', [2, 3, 4, 5], [3, 2, 5, 10]), big, blk('out', [10, 2, 11, 3], [5, 2, 7, 10])]); },
  'a block twice, holding one held twice': () => { const a = blk('a', [1, 1, 20, 20], [1, 2, 3, 10]), b = blk('b', [2, 2, 10, 10], [3, 2, 5, 10]); return follow([a, b, a, b, blk('c', [3, 3, 4, 4], [5, 2, 7, 10])]); },
  'NaN, -0 and Infinity in areas': () => follow(stack([[1, 2, NaN, 6], [-0, 0, 4, 4], [1, 1, Infinity, 9], [2, 2, 3, 3], [0, -0, 2, 2]])),
  'from: areas by id, one missing, one null': () => { const b = stack([[1, 2, 3, 4], [5, 6, 7, 8], [1, 2, 9, 9], [2, 2, 3, 3]]); return follow(b, [{ id: 'b0', layout: { desktop: { area: [1, 1, 12, 12] } } }, { id: 'b3', layout: { desktop: { area: null } } }, { id: 'zz', layout: { desktop: { area: [2, 2, 3, 3] } } }]); },
  'from: ids that are objects, NaN and -0': () => { const o = {}, b = [blk(o, [1, 2, 3, 4], [1, 2, 3, 10]), blk(NaN, [1, 1, 9, 9], [3, 2, 5, 10]), blk(0, [2, 2, 3, 3], [5, 2, 7, 10])]; return follow(b, [{ id: o, layout: { desktop: { area: [2, 2, 3, 3] } } }, { id: NaN, layout: { desktop: { area: [1, 1, 12, 12] } } }, { id: -0, layout: { desktop: { area: [1, 1, 2, 2] } } }]); },
  'from: false, so the areas throw': () => follow(stack([[1, 2, 3, 4], [2, 2, 3, 3]]), false),
  'from: false, one block': () => follow(stack([[1, 2, 3, 4]]), false),
  'a null block throws': () => follow([blk('a', [1, 1, 3, 3], [1, 2, 3, 10]), null]),
  'an area that is a string': () => follow(stack([[1, 2, 9, 9], '2234'])),
  'an area of strings': () => follow(stack([[1, 2, 9, 9], ['2', '2', '3', '3']])),
  'an area with a hole': () => { const a = [2, 2, 3]; a[4] = 1; return follow(stack([[1, 1, 9, 9], a])); },
  'a layout getter logs': (log) => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3], [4, 4, 5, 5]]); const L = b[1].layout; Object.defineProperty(b[1], 'layout', { get() { log.push('layout b1'); return L; }, enumerable: true, configurable: true }); return follow(b); },
  'an area getter moves another block when first read': (log) => {
    const b = stack([[1, 1, 9, 9], [2, 2, 3, 3], [12, 12, 13, 13]]), A = b[1].layout.desktop.area;
    let moved = false;
    Object.defineProperty(b[1].layout.desktop, 'area', { get() { log.push('area b1'); if (!moved) { moved = true; b[2].layout.desktop.area = [3, 3, 4, 4]; } return A; }, enumerable: true, configurable: true });
    return follow(b);
  },
  'a layout getter swaps filter during the sort': (log) => {
    const b = stack([[1, 1, 9, 9], [2, 2, 3, 3], [4, 4, 5, 5]]), L = b[2].layout, f = Array.prototype.filter;
    let swapped = false;
    Object.defineProperty(b[2], 'layout', { get() { if (!swapped) { swapped = true; Array.prototype.filter = function filter(...a) { log.push('late filter'); return f.apply(this, a); }; } return L; }, enumerable: true, configurable: true });
    const row = follow(b), state = row.state;
    return { ...row, state: () => { Array.prototype.filter = f; return state(); } };
  },
  'a from getter swaps filter, the blocks plain': (log) => {
    const b = stack([[1, 1, 9, 9], [2, 2, 3, 3], [4, 4, 5, 5]]), f = Array.prototype.filter, entry = { layout: { desktop: { area: [1, 1, 12, 12] } } };
    Object.defineProperty(entry, 'id', { get() { Array.prototype.filter = function filter(...a) { log.push('late filter'); return f.apply(this, a); }; return 'b0'; }, enumerable: true });
    const row = follow(b, [entry]), state = row.state;
    return { ...row, state: () => { Array.prototype.filter = f; return state(); } };
  },
  'a from getter adds a numbered setter, the blocks plain': (log) => {
    const b = stack([[1, 1, 9, 9], [2, 2, 3, 3]]), entry = { layout: { desktop: { area: [1, 1, 12, 12] } } };
    Object.defineProperty(entry, 'id', { get() { Object.defineProperty(Object.prototype, '1', { set(v) { log.push('set 1'); Object.defineProperty(this, '1', { value: v, writable: true, enumerable: true, configurable: true }); }, configurable: true }); return 'b0'; }, enumerable: true });
    const row = follow(b, [entry]), state = row.state;
    return { ...row, state: () => { delete Object.prototype[1]; return state(); } };
  },
  'a number getter on an area': (log) => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3]]); Object.defineProperty(b[1].layout.desktop.area, 3, { get() { log.push('area 3'); return 3; }, enumerable: true, configurable: true }); return follow(b); },
  'an area that turns to text': (log) => follow(stack([[1, 1, 9, 9], [2, 2, 3, { valueOf() { log.push('valueOf'); return 3; } }]])),
  'an inherited layout': () => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3]]); b[1] = Object.assign(Object.create({ layout: b[1].layout }), { id: 'b1' }); return follow(b); },
  'a block on a null prototype': () => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3]]); b[1] = Object.assign(Object.create(null), b[1]); return follow(b); },
  'an id getter with from': (log) => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3]]); Object.defineProperty(b[1], 'id', { get() { log.push('id b1'); return 'b1'; }, enumerable: true, configurable: true }); return follow(b, [{ id: 'b0', layout: { desktop: { area: [1, 1, 9, 9] } } }]); },
  'an id getter without from': (log) => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3]]); Object.defineProperty(b[1], 'id', { get() { log.push('id b1'); return 'b1'; }, enumerable: true, configurable: true }); return follow(b); },
  'blocks as forwarding Proxies': () => follow(stack([[1, 1, 9, 9], [2, 2, 3, 3], [4, 4, 6, 6]]).map((b) => new Proxy(b, {}))),
  'a nest 250 deep': () => { const a = []; for (let i = 0; i < 250; i++) a.push([1 + i * 0.01, 1 + i * 0.01, 400 - i, 400 - i]); return follow(stack(a)); },
  'a nest 150 deep': () => { const a = []; for (let i = 0; i < 150; i++) a.push([1 + i * 0.01, 1 + i * 0.01, 300 - i, 300 - i]); return follow(stack(a)); },
  'starts one row high, so the order turns': () => { const b = stack([[1, 1, 9, 9], [2, 2, 3, 3], [12, 1, 13, 3]]); b[0].layout.mobile.area = [1, 2, 2, 10]; return follow(b); },
  'a new block inside another': () => { const { s, state } = sec(stack([[1, 1, 9, 9], [12, 1, 13, 3]])); return { fn: 'followNewBlock', args: [s, blk('new', [2, 2, 4, 4], [5, 2, 7, 10])], state: () => [state(), s.blocks.length] }; },
  'a new block that is null': () => { const { s, state } = sec(stack([[1, 1, 9, 9]])); return { fn: 'followNewBlock', args: [s, null], state }; },
  'one desktop move on a stopped phone': () => {
    const b = stack([[1, 1, 3, 4], [1, 5, 3, 8], [4, 1, 9, 9], [5, 2, 6, 3]]), old = JSON.parse(JSON.stringify(b[1]));
    b[1].layout.desktop.area = [4, 5, 6, 8];
    b[1].layout.mobile.area = [12, 2, 14, 10];
    const { s, state } = sec(b);
    return { fn: 'stoppedMove', args: [s, b.map((x, i) => [x, i === 1 ? old : JSON.parse(JSON.stringify(x))])], state };
  },
};

// Drawn sections: rectangles that often sit inside one another, some blocks twice, some areas taken from `from`.
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const drawnArea = (r, inside) => {
  if (inside && r() < 0.7) {
    const [t, l, b, rt] = inside, h = Math.max(1, Math.floor((b - t) * (0.3 + r() * 0.8))), w = Math.max(1, Math.floor((rt - l) * (0.3 + r() * 0.8)));
    const top = t + Math.floor(r() * Math.max(1, b - t - h + 1)), left = l + Math.floor(r() * Math.max(1, rt - l - w + 1));
    return [top, left, top + h, left + w];
  }
  const t = 1 + Math.floor(r() * 12), l = 1 + Math.floor(r() * 12);
  return [t, l, t + 1 + Math.floor(r() * 8), l + 1 + Math.floor(r() * 8)];
};
const drawn = (seed) => () => {
  const r = mulberry32(seed), n = Math.floor(r() * 16), areas = [];
  for (let i = 0; i < n; i++) areas.push(drawnArea(r, areas.length && r() < 0.6 ? areas[Math.floor(r() * areas.length)] : null));
  const blocks = stack(areas);
  for (let i = 0; i < n; i++) if (r() < 0.25) blocks[i].layout.mobile.area = [blocks[i].layout.mobile.area[0] + Math.floor(r() * 2), 2, blocks[i].layout.mobile.area[2] + Math.floor(r() * 3), 10];
  if (n > 1 && r() < 0.15) blocks.push(blocks[Math.floor(r() * n)]);
  const kind = r();
  if (kind < 0.5) return follow(blocks);
  if (kind < 0.75) return follow(blocks, blocks.filter(() => r() < 0.5).map((b) => ({ id: b.id, layout: { desktop: { area: drawnArea(r, null) } } })));
  const { s, state } = sec(blocks);
  return { fn: 'followNewBlock', args: [s, blk('new', drawnArea(r, areas.length ? areas[Math.floor(r() * areas.length)] : null), [1, 2, 3, 10])], state };
};

// The deep nests run here only: in a child with a logged built-in, main's walk logs the cube of them.
const BIG = new Set(['a nest 250 deep', 'a nest 150 deep']);
// The child Nodes: each sets up its built-ins (before: ahead of the module's load, after: once it loaded), loads main's
// module or this one, runs the fixed rows (but the deep nests) and 30 drawn ones, and prints what came back. Each side gets a child of its
// own, so a built-in that changes itself acts on both alike. What the built-ins logged while loading is kept ('(load)').
// A run of the same entry is kept as one, with how many ('get Math x40'): main's walk logs a logged built-in the cube
// of the blocks times.
const LOG0 = `const log0 = { __proto__: null, n: 0, last: null, k: 0, push: function push(x) { if (this.n && this.last === x) { this.k++; this['l' + (this.n - 1)] = x + ' x' + this.k; return; } this.last = x; this.k = 1; this['l' + this.n] = x; this.n++; } };
const snap = (p) => { const o = { __proto__: null, n: p.n }; for (let i = 0; i < p.n; i++) o['l' + i] = p['l' + i]; return o; };`;
const child = (before, after, side, cleanup = '') => {
  const src = `
${LOG0}
${before}
const mod = await import(${JSON.stringify(side === 'old' ? MAIN_URL : NOW_URL)});
const load = snap(log0);
${after}
const blk = ${blk}, sec = ${sec}, stack = ${stack}, follow = ${follow};
${mulberry32}
const drawnArea = ${drawnArea}, drawn = ${drawn};
const ROWS = {${Object.entries(ROWS).filter(([k]) => !BIG.has(k)).map(([k, f]) => `${JSON.stringify(k)}: ${f}`).join(',\n')}};
for (let seed = 1; seed <= 30; seed++) ROWS['drawn ' + seed] = drawn(seed * 31);
const run = ${SCENARIO};
const out = { '(load)': load };
for (const k of Object.keys(ROWS)) {
  log0.n = 0; log0.last = null;
  let r;
  try { r = run(ROWS[k], mod); } catch (e) { r = { threw: String(e?.message) }; }
  out[k] = { ...r, log0: snap(log0) };
}
${cleanup}
process.stdout.write(JSON.stringify(out));
`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 120000, maxBuffer: 256 * 1024 * 1024 }), lists);
};

export default async ({ errors }) => {
  const say = (what) => errors.push(`phone order hosts linear: ${what}`);
  if (!MAIN_TEXT || !MAIN_TEXT.includes(WALK_MAIN) || MAIN_TEXT.includes('hostOrder') || !NOW_TEXT.includes(WALK_NOW)) { say('main\'s module could not be rebuilt from phone-order.js'); return; }
  const [MAIN, NOW] = await Promise.all([import(MAIN_URL), import(NOW_URL)]);
  const same = (name, make) => {
    const a = run(make, MAIN), b = run(make, NOW);
    if (!isDeepStrictEqual(a, b)) say(`${name}: ${JSON.stringify(b.out)} ${JSON.stringify(b.log)}, main gave ${JSON.stringify(a.out)} ${JSON.stringify(a.log)}`);
    return a;
  };
  for (const [name, make] of Object.entries(ROWS)) same(name, make);
  for (let seed = 1; seed <= 3000; seed++) same(`drawn ${seed}`, drawn(seed));
  // Some rows must really move blocks, or the comparison above proves little.
  const moved = Object.keys(ROWS).filter((k) => run(ROWS[k], MAIN).out.l0 === true).length;
  if (moved < 6) say(`only ${moved} fixed rows moved a block on main`);

  // Time: main's walk took the cube of the blocks; now 3,000 nested blocks run under 1.5 s, and 400 run at least 20 times
  // faster than main's.
  const big = (n) => { const r = mulberry32(n), a = []; for (let i = 0; i < n; i++) a.push(drawnArea(r, a.length && r() < 0.7 ? a[Math.floor(r() * a.length)] : null)); return { s: { blocks: stack(a), rows: { mobile: 1 } } }; };
  {
    const { s } = big(3000), t = performance.now();
    NOW.followDesktopEdit(s);
    const ms = performance.now() - t;
    if (ms > 1500) say(`3,000 blocks took ${Math.round(ms)} ms (budget 1500)`);
  }
  {
    const x = big(400), y = big(400);
    let t = performance.now(); MAIN.followDesktopEdit(x.s); const old = performance.now() - t;
    t = performance.now(); NOW.followDesktopEdit(y.s); const now = performance.now() - t;
    if (!isDeepStrictEqual(x.s, y.s)) say('400 blocks: the phone order differs from main\'s');
    if (old < 20 * now) say(`400 blocks: main ${Math.round(old)} ms, now ${Math.round(now)} ms, want at least 20 times faster`);
  }
  // Loading the module calls nothing new: the text between hosts:start and hosts:end runs only plain reads at load.
  const kit = NOW_TEXT.slice(KIT_FROM, KIT_TO);
  const loadPart = kit.slice(kit.indexOf('let G_H = null'), kit.indexOf('let HOST_KIT'));
  if (/\(\s*\)|\w\(/.test(loadPart.replace(/^\s*\/\/.*$/gm, '').replace('try {', '').replace('} catch {}', ''))) say(`the kit calls something at load: ${loadPart}`);

  // Child Nodes: built-ins swapped, logged, put behind getters, made to throw or taken off, before and after load.
  const LOGGED = (path, name) => `{ const o = ${path}, f = o['${name}']; o['${name}'] = function ${name}(...a) { log0.push('${name}'); return f.apply(this, a); }; }`;
  const GETTER = (path, name) => `{ const o = ${path}, f = o['${name}']; Object.defineProperty(o, '${name}', { get() { log0.push('get ${name}'); return f; }, configurable: true }); }`;
  const LOGGING_SOURCE = `const realSource = Function.prototype.toString; Function.prototype.toString = function toString() { log0.push('toString'); return realSource.call(this); };`;
  const LIE = "const lie = (name) => Object.create(Function.prototype, { toString: { value: function toString() { log0.push('lie ' + name); return 'function ' + name + '() { [native code] }'; } } }); ";
  const CHILDREN = [['nothing changed', '', '']];
  for (const [path, name] of [['Array.prototype', 'filter'], ['Array.prototype', 'reduce'], ['Array.prototype', 'forEach'], ['Array.prototype', 'push'], ['Math', 'min'], ['Math', 'max'], ['Map.prototype', 'get'], ['Map.prototype', 'set'], ['Array', 'isArray']]) {
    CHILDREN.push([`${path}.${name} logged before load`, LOGGED(path, name), ''], [`${path}.${name} logged after load`, '', LOGGED(path, name)]);
    CHILDREN.push([`${path}.${name} behind a getter after load`, '', GETTER(path, name)]);
  }
  CHILDREN.push(
    ['filter taken off after load', '', 'delete Array.prototype.filter;'],
    ['Math.min throws after load', '', "Math.min = () => { throw new Error('no min'); };"],
    ['Math behind a getter on globalThis after load', '', "{ const M = Math; Object.defineProperty(globalThis, 'Math', { get() { log0.push('get Math'); return M; }, configurable: true }); }"],
    ['Math swapped for a logging copy after load', '', "{ const M = Math; globalThis.Math = { __proto__: M, min(...a) { log0.push('copy min'); return M.min(...a); }, max: M.max }; }"],
    ['a script\'s let Math before load', "const vm = await import('node:vm'); vm.runInThisContext(\"let Math = { min(...a) { log0.push('let min'); return globalThis.Math.min(...a); }, max(...a) { return globalThis.Math.max(...a); } };\");", ''],
    ['a script\'s let Math after load', '', "const vm = await import('node:vm'); vm.runInThisContext(\"let Math = { min(...a) { log0.push('let min'); return globalThis.Math.min(...a); }, max(...a) { return globalThis.Math.max(...a); } };\");"],
    ['a script\'s let Map and Reflect before load', "const vm = await import('node:vm'); vm.runInThisContext(\"let Map = class extends globalThis.Map { get(k) { log0.push('let Map get'); return super.get(k); } }; let Reflect = { apply() { log0.push('let Reflect'); return true; } };\");", ''],
    ['Array.prototype.constructor swapped after load', '', "Array.prototype.constructor = function Array2() {};"],
    ['Array[Symbol.species] logged before load', "{ const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true }); }", ''],
    ['Array[Symbol.species] logged after load', '', "{ const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true }); }"],
    ['Array[Symbol.species] a subclass after load', '', "{ class Sub extends Array { push(...a) { log0.push('sub push'); return super.push(...a); } } Object.defineProperty(Array, Symbol.species, { get() { return Sub; }, configurable: true }); }"],
    ['numbered keys on Array.prototype and Object.prototype after load', '', "Object.defineProperty(Array.prototype, '1', { get() { log0.push('proto 1'); return undefined; }, set(v) { log0.push('set proto 1'); }, configurable: true }); Object.defineProperty(Object.prototype, '0', { set(v) { log0.push('set proto 0'); }, configurable: true });"],
    ['numbered keys on Array.prototype before load', "Object.defineProperty(Array.prototype, '0', { set(v) { log0.push('set proto 0'); }, configurable: true });", ''],
    ['get and value on Object.prototype after load', '', "Object.defineProperty(Object.prototype, 'get', { get() { log0.push('proto get'); return undefined; }, configurable: true }); Object.defineProperty(Object.prototype, 'value', { get() { log0.push('proto value'); return undefined; }, configurable: true });", 'delete Object.prototype.get; delete Object.prototype.value;'],
    ['another realm\'s filter before load', "const vm = await import('node:vm'); Array.prototype.filter = vm.runInNewContext('Array.prototype.filter');", ''],
    ['another realm\'s Math.min after load', '', "const vm = await import('node:vm'); Math.min = vm.runInNewContext('Math.min');"],
    ['the iterator helpers\' filter, reduce and forEach as Array\'s before load', "for (const k of ['filter', 'reduce', 'forEach']) Array.prototype[k] = Iterator.prototype[k];", ''],
    ['the typed arrays\' filter as Array\'s after load', '', 'Array.prototype.filter = Object.getPrototypeOf(Uint8Array.prototype).filter;'],
    ['Map.prototype.get from WeakMap after load', '', 'Map.prototype.get = WeakMap.prototype.get;'],
    ['filter from a function whose prototype lies about its source, before load', `${LIE}{ const f = Array.prototype.filter, fake = function (...a) { log0.push('fake filter'); return f.apply(this, a); }; Object.setPrototypeOf(fake, lie('filter')); Array.prototype.filter = fake; }`, ''],
    ['Reflect.apply logged before load', "{ const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); }; }", ''],
    ['Reflect.apply logged after load', '', "{ const ra = Reflect.apply; Reflect.apply = function apply(...a) { log0.push('apply'); return ra(...a); }; }"],
    ['Reflect.apply throws before load', "Reflect.apply = () => { throw new Error('no apply'); };", ''],
    ['getOwnPropertyNames throws after load', '', "Object.getOwnPropertyNames = () => { throw new Error('no names'); };"],
    ['getOwnPropertyDescriptor behind a getter after load', '', GETTER('Object', 'getOwnPropertyDescriptor')],
    ['toString behind a getter after load', '', GETTER('Function.prototype', 'toString')],
    ['toString logged after load', '', LOGGING_SOURCE],
    ['Function.prototype.toString throws before load', "Function.prototype.toString = () => { throw new Error('no source'); };", ''],
    ['toString as String.prototype.trim, with a Symbol.toPrimitive getter, before load', "Function.prototype.toString = String.prototype.trim; Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); return undefined; }, configurable: true });", ''],
    ['toString as String.prototype.trim, with a Symbol.toPrimitive getter, after load', '', "Function.prototype.toString = String.prototype.trim; Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); return undefined; }, configurable: true });"],
    ['toString as Iterator.prototype.toArray, with a next getter, before load', "Function.prototype.toString = Iterator.prototype.toArray; Object.defineProperty(Object.prototype, 'next', { get() { log0.push('next'); return undefined; }, configurable: true });", ''],
    ['toString as Iterator.prototype.toArray, with a next getter, after load', '', "Function.prototype.toString = Iterator.prototype.toArray; Object.defineProperty(Object.prototype, 'next', { get() { log0.push('next'); return undefined; }, configurable: true });"],
    ['globalThis taken off before load', 'delete globalThis.globalThis;', ''],
    ['globalThis behind a throwing getter before load', "Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no globalThis'); }, configurable: true });", ''],
    ['Array.prototype on another prototype after load', '', "Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { filter: { value() { log0.push('deep filter'); return []; } } }));"],
  );
  // With toString swapped before load for trim or toArray, main's own load-time check (isNative, above heapOrder) turns
  // a function to text through that toString, which asks Symbol.toPrimitive, which asks toString again, until the stack
  // runs out: how many times varies from run to run on main alone (31,385 and 31,392 seen), so there only which entries
  // the load logged is compared.
  // A log without tag's entries, runs merged again; and how many times tag was logged.
  const part = (x) => { const m = / x(\d+)$/.exec(String(x)); return m ? [String(x).slice(0, m.index), +m[1]] : [String(x), 1]; };
  const without = (l, tag) => { const o = []; for (const x of l || []) { const [k, n] = part(x); if (k === tag) continue; if (o.length && o.at(-1)[0] === k) o.at(-1)[1] += n; else o.push([k, n]); } return o; };
  const count = (l, tag) => (l || []).reduce((t, x) => { const [k, n] = part(x); return t + (k === tag ? n : 0); }, 0);
  const distinct = (l) => [...new Set(l.map((x) => String(x).replace(/ x\d+$/, '')))];
  for (const [name, before, after, cleanup] of CHILDREN) {
    let a, b;
    try { a = child(before, after, 'old', cleanup); b = child(before, after, 'new', cleanup); } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    if (/^toString as .* before load$/.test(name)) { a['(load)'] = distinct(a['(load)']); b['(load)'] = distinct(b['(load)']); }
    for (const row of Object.keys(a)) if (!isDeepStrictEqual(a[row], b[row])) say(`${name}, ${row}: ${JSON.stringify(b[row]).slice(0, 600)}, main gave ${JSON.stringify(a[row]).slice(0, 600)}`);
    if (!isDeepStrictEqual(Object.keys(a), Object.keys(b))) say(`${name}: the two children ran different rows`);
  }
  // A logged toString before load: loading asks it what main's load asks it (its own isNative checks) and nothing more;
  // the first call asks it a few times, finds it is not the engine's, and every row is then main's walk.
  {
    let a, b;
    try { a = child(LOGGING_SOURCE, '', 'old'); b = child(LOGGING_SOURCE, '', 'new'); } catch (e) { say(`a logged toString: the child failed: ${String(e.message).slice(0, 400)}`); a = b = null; }
    if (a && b) {
      if (!isDeepStrictEqual(a['(load)'], b['(load)'])) say(`a logged toString was asked at load: ${JSON.stringify(b['(load)'])}, main ${JSON.stringify(a['(load)'])}`);
      const drop = (r) => ({ ...r, log0: r.log0 ? without(r.log0, 'toString') : r.log0 });
      for (const row of Object.keys(a)) if (!isDeepStrictEqual(drop(a[row]), drop(b[row]))) say(`a logged toString, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
      const rows = Object.keys(a).filter((k) => k !== '(load)');
      const asked = rows.map((k) => count(b[k].log0, 'toString') - count(a[k].log0, 'toString'));
      const firstAsk = asked.findIndex((n) => n > 0);
      if (firstAsk < 0 || asked[firstAsk] > 3 || asked.some((n, i) => i !== firstAsk && n !== 0)) say(`a logged toString was asked ${JSON.stringify(asked)} times by row, want at most 3 at the first call only`);
    }
  }
  // getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf or getOwnPropertyNames swapped for a logged stand-in
  // before load: the first call asks it a few times as it looks the saved helpers up, then finds its source is not the
  // engine's; nothing is asked at load, and answers and every other read are main's.
  for (const name of ['getOwnPropertyDescriptor', 'hasOwn', 'getPrototypeOf', 'setPrototypeOf', 'getOwnPropertyNames']) {
    const before = `{ const f = Object.${name}; Object.${name} = function ${name}(...a) { log0.push('${name}'); return f(...a); }; }`;
    let a, b;
    try { a = child(before, '', 'old'); b = child(before, '', 'new'); } catch (e) { say(`${name} logged before load: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    if (!isDeepStrictEqual(a['(load)'], b['(load)'])) say(`${name} logged before load was asked at load: ${JSON.stringify(b['(load)'])}, main ${JSON.stringify(a['(load)'])}`);
    const drop = (r) => ({ ...r, log0: r.log0 ? without(r.log0, name) : r.log0 });
    const rows = Object.keys(a).filter((k) => k !== '(load)');
    for (const row of rows) if (!isDeepStrictEqual(drop(a[row]), drop(b[row]))) say(`${name} logged before load, ${row}: ${JSON.stringify(b[row])}, main gave ${JSON.stringify(a[row])}`);
    const asked = rows.map((k) => count(b[k].log0, name) - count(a[k].log0, name));
    const firstAsk = asked.findIndex((n) => n !== 0);
    if (firstAsk >= 0 && (asked[firstAsk] > 12 || asked.some((n, i) => i !== firstAsk && n !== 0))) say(`${name} logged before load was asked ${JSON.stringify(asked)} more times by row, want a few at the first call only`);
  }
};
