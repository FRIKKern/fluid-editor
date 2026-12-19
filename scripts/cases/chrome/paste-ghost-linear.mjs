// scripts/cases/chrome/paste-ghost-linear.mjs: Paste's landing step (paste-ghost.js pasteAreas), which the dashed box
// pointing at Paste draws and the press uses, reads a big clip on a big section in linear time. Each of up to 50 steps
// joined every block's area again for every clip area it tried, so a clip of 1,500 blocks on 1,500 blocks whose last
// area stays taken for 49 steps made about 110 million joins (17 s in one Node run). The blocks' joined areas are
// now read once into a Set. Where a read could run the page's own code (a getter, an object with valueOf or toString,
// a hole, a Symbol, a patched join or some) the steps read the blocks as before, so the same reads happen in the same
// order and the same areas or the same error come out.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { pasteAreas } from '../../../app/src/paste-ghost.js';
import { cellShift } from '../../../app/src/section-menu.js';

// pasteAreas as main has it: the areas (or the error) the new one must give.
function before(clip, blocks, cell = null, { rows = 1, lastLine, place = false } = {}) {
  const taken = (a) => blocks.some((b) => b.layout.desktop.area.join() === a.join());
  const at = (a, dr, dc) => [a[0] + dr, a[1] + dc, a[2] + dr, a[3] + dc];
  const own = clip.map((src) => src.layout.desktop.area);
  const right = Math.max(...own.map((a) => a[3]));
  let [dr, dc] = cell ? cellShift(clip, cell, rows) : [0, 0];
  for (let k = 0; !cell && !place && k < 50 && own.some((a) => taken(at(a, dr, dc))); k++) {
    dr++;
    dc = Math.min(dc + 1, lastLine - right);
  }
  return own.map((a) => at(a, dr, dc));
}
const outcome = (fn) => { try { return { ok: fn() }; } catch (e) { return { threw: e?.constructor?.name, message: e?.message }; } };
const blk = (area) => ({ layout: { desktop: { area } } });

// A clip of n blocks on n filler blocks plus a 50-step diagonal: the clip's last area stays taken for 49 steps.
const bigCase = (n) => {
  const clip = [...Array.from({ length: n - 1 }, (_, j) => blk([1000 + j, 1, 1001 + j, 2])), blk([1, 1, 2, 2])];
  const blocks = [...Array.from({ length: n }, (_, j) => blk([j + 1, 5000, j + 2, 5001])), ...Array.from({ length: 49 }, (_, k) => blk([1 + k, 1 + k, 2 + k, 2 + k]))];
  return { clip, blocks, opts: { rows: 10, lastLine: 100000 } };
};

// Rows that patch Array.prototype run in their own Node, so this run's built-ins stay as they are.
const CHILD = (beforeSrc) => `
const { pasteAreas } = await import(process.argv[1]);
const { cellShift } = await import(process.argv[2]);
${beforeSrc}
const blk = (area) => ({ layout: { desktop: { area } } });
const out = [];
for (const name of ['join', 'some']) {
  const real = Array.prototype[name];
  const counted = (fn) => {
    let calls = 0;
    Array.prototype[name] = function (...a) { calls++; return real.apply(this, a); };
    try { return { got: fn([blk([1, 1, 2, 2])], [blk([1, 1, 2, 2]), blk([2, 2, 3, 3]), blk([9, 9, 10, 10])], null, { lastLine: 30 }), calls }; } finally { Array.prototype[name] = real; }
  };
  out.push({ name, now: counted(pasteAreas), main: counted(before) });
}
process.stdout.write(JSON.stringify(out));
`;

// Array.prototype's join or some made a getter (one that throws when read off Array.prototype itself), or patched
// before paste-ghost.js loads: the steps run as main's did, with the same calls, areas or error.
const CHILD_EARLY = (beforeSrc) => `
const [, modUrl, cellUrl, mode] = process.argv;
const blk = (area) => ({ layout: { desktop: { area } } });
const real = { join: Array.prototype.join, some: Array.prototype.some };
let calls = 0;
const patch = () => {
  if (mode === 'nan-join') Array.prototype.join = function () { calls++; return NaN; };
  else if (mode === 'early-some') Array.prototype.some = function (...a) { calls++; return real.some.apply(this, a); };
  else {
    const name = mode === 'getter-join' ? 'join' : 'some';
    Object.defineProperty(Array.prototype, name, { configurable: true, get() { calls++; if (this === Array.prototype) throw new TypeError('read off the prototype'); return real[name]; } });
  }
};
if (mode === 'nan-join' || mode === 'early-some') patch();
const { pasteAreas } = await import(modUrl);
const { cellShift } = await import(cellUrl);
${beforeSrc}
if (!(mode === 'nan-join' || mode === 'early-some')) patch();
const run = (fn) => { calls = 0; let r; try { r = { ok: fn([blk([1, 1, 2, 2])], [blk([1, 1, 2, 2]), blk([2, 2, 3, 3]), blk([9, 9, 10, 10])], null, { lastLine: 30 }) }; } catch (e) { r = { threw: e?.constructor?.name, message: e?.message }; } return { ...r, calls }; };
const now = run(pasteAreas), main = run(before);
process.stdout.write(JSON.stringify({ now, main }, (k, v) => (typeof v === 'number' && !Number.isFinite(v) ? String(v) : v)));
`;
export default ({ errors }) => {
  const say = (what) => errors.push(`paste ghost linear: ${what}`);
  const same = (what, args) => {
    const g = outcome(() => pasteAreas(...args())), w = outcome(() => before(...args()));
    if (!isDeepStrictEqual(g, w) || (g.ok && !g.ok.every((a, i) => a.every((v, j) => Object.is(v, w.ok[i][j]))))) { say(`${what}: got ${JSON.stringify(g)}, want ${JSON.stringify(w)}`); return false; }
    return true;
  };

  // Time: 1,500 by 1,500 with 49 steps comes back fast and as main gives it.
  {
    const { clip, blocks, opts } = bigCase(1500);
    const t = performance.now();
    const got = pasteAreas(clip, blocks, null, opts);
    const ms = performance.now() - t;
    if (ms > 1000) say(`a 1,500-block clip on 1,500 blocks took ${Math.round(ms)} ms`);
    const want = clip.map((b) => { const a = b.layout.desktop.area; return [a[0] + 49, a[1] + 49, a[2] + 49, a[3] + 49]; });
    if (!isDeepStrictEqual(got, want)) say('a 1,500-block clip on 1,500 blocks did not step 49 times');
    const small = bigCase(60);
    if (!isDeepStrictEqual(pasteAreas(small.clip, small.blocks, null, small.opts), before(small.clip, small.blocks, null, small.opts))) say('a 60-block clip steps unlike main');
  }

  // Drawn clips and sections with odd values (NaN, -0, Infinity, strings, null, undefined, MAX_SAFE_INTEGER), cell and
  // place, and a small lastLine that holds the column still.
  let seed = 149;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const V = [1, 2, 3, 4, 5, 6, 1, 2, 3, 2, 3, 4, -0, 0, NaN, Infinity, -Infinity, '2', '3', null, undefined, 1.5, Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER - 1, true];
  const area = () => (rnd(3) ? (() => { const r = 1 + rnd(4), c = 1 + rnd(4); return [r, c, r + 1 + rnd(2), c + 1 + rnd(2)]; })() : Array.from({ length: 4 }, () => V[rnd(V.length)]));
  for (let k = 0; k < 20000; k++) {
    const clip = Array.from({ length: 1 + rnd(4) }, () => blk(area()));
    const blocks = Array.from({ length: rnd(8) }, () => blk(area()));
    for (let j = 0; j < rnd(6); j++) { const r = 1 + rnd(6), c = 1 + rnd(6); blocks.push(blk([r, c, r + 1, c + 1])); }
    if (rnd(4) === 0) blocks.push(...clip.map((b) => blk([...b.layout.desktop.area])));
    const cell = rnd(6) === 0 ? [1 + rnd(5), 1 + rnd(5)] : null;
    const opts = { rows: 1 + rnd(8), lastLine: [4, 6, 8, 30, 1e9, NaN, '9', -0][rnd(8)], place: rnd(8) === 0 };
    if (!same(`drawn ${k}`, () => [clip, blocks, cell, opts])) return;
  }

  // Blocks the old reads would throw on, before or after a match: the same error, or the same areas when a match comes first.
  const A = [1, 1, 2, 2];
  const rowsOdd = [
    ['a null block after a match', [blk(A), null]],
    ['a null block before a match', [null, blk(A)]],
    ['a block with no layout', [{}, blk(A)]],
    ['a block with no desktop, after a match', [blk(A), { layout: {} }]],
    ['an area that is a string', [{ layout: { desktop: { area: '1,1,2,2' } } }]],
    ['an area with a Symbol', [blk([Symbol('s'), 1, 2, 2]), blk(A)]],
    ['an area with a Symbol after a match', [blk(A), blk([Symbol('s'), 1, 2, 2])]],
    ['a hole in an area', [blk([1, , 2, 2]), blk(A)]], // eslint-disable-line no-sparse-arrays
    ['a hole in blocks', [, blk(A)]], // eslint-disable-line no-sparse-arrays
    ['the same block twice', (() => { const b = blk(A); return [b, b]; })()],
    ['an empty section', []],
    ['an area of three places', [blk([1, 1, 2])]],
    ['an area of five places', [blk([1, 1, 2, 2, 9])]],
    ['a nested area', [blk([[1], 1, 2, 2])]],
    ['a Proxy whose layout trap throws, after a match', [blk(A), new Proxy(blk([5, 5, 6, 6]), { get: (t, k) => { if (k === 'layout') throw new RangeError('trap'); return t[k]; } })]],
    ['a Proxy whose layout trap throws, before a match', [new Proxy(blk([5, 5, 6, 6]), { get: (t, k) => { if (k === 'layout') throw new RangeError('trap'); return t[k]; } }), blk(A)]],
    ['a Proxy whose layout trap gives another area', [new Proxy(blk([5, 5, 6, 6]), { get: (t, k) => (k === 'layout' ? { desktop: { area: [1, 1, 2, 2] } } : t[k]) })]],
    ['a Proxy area whose join trap gives another join', [blk(new Proxy([1, 1, 2, 2], { get: (t, k) => (k === 'join' ? () => 'zzz' : t[k]) })), blk([2, 2, 3, 3])]],
    ['a Proxy area whose join trap throws', [blk([2, 2, 3, 3]), blk(new Proxy([1, 1, 2, 2], { get: (t, k) => { if (k === 'join') throw new RangeError('join trap'); return t[k]; } }))]],
    ['a Proxy area whose join trap throws, after a match', [blk(A), blk(new Proxy([5, 5, 6, 6], { get: (t, k) => { if (k === 'join') throw new RangeError('join trap'); return t[k]; } }))]],
    ['a Proxy section whose some trap throws', new Proxy([blk(A)], { get: (t, k) => { if (k === 'some') throw new RangeError('some trap'); return t[k]; } })],
    ['a Proxy section whose some trap gives another some', new Proxy([blk(A), blk([2, 2, 3, 3])], { get: (t, k) => (k === 'some' ? () => false : t[k]) })],
    ['a Proxy area whose place trap throws', [blk(new Proxy([2, 2, 3, 3], { get: (t, k) => { if (k === '0') throw new RangeError('place'); return t[k]; } })), blk(A)]],
  ];
  for (const [what, blocks] of rowsOdd) same(what, () => [[blk(A)], blocks, null, { lastLine: 30 }]);
  for (const [what, clip] of [['a clip with no layout', [{}]], ['an empty clip', []], ['a clip area of two places', [blk([1, 1])]], ['a clip area with a Symbol', [blk([Symbol('c'), 1, 2, 2])]], ['a clip area with a BigInt', [blk([1n, 1n, 2n, 2n])]]]) {
    same(what, () => [clip, [blk(A), blk([2, 2, 3, 3])], null, { lastLine: 30 }]);
  }
  same('a clip whose map gives a Proxy list whose some trap throws', () => { const clip = [blk(A)]; clip.map = (f) => new Proxy([f(clip[0])], { get: (t, k) => { if (k === 'some') throw new RangeError('own some trap'); return t[k]; } }); return [clip, [blk(A)], null, { lastLine: 30 }]; });
  same('a section that is a Set', () => [[blk(A)], new Set([blk(A)]), null, { lastLine: 30 }]);
  same('a section with its own some', () => { const b = [blk(A)]; b.some = () => false; return [[blk(A)], b, null, { lastLine: 30 }]; });
  same('an area with its own join', () => { const a = [1, 1, 2, 2]; a.join = () => 'x'; return [[blk(A)], [blk(a)], null, { lastLine: 30 }]; });

  // Code the page owns runs as often, in the same order: getters on a block, an area place with valueOf and toString,
  // a lastLine with valueOf that moves a block between steps, and a clip place with valueOf.
  const logged = (make) => {
    const gl = [], wl = [];
    const g = outcome(() => pasteAreas(...make(gl))), w = outcome(() => before(...make(wl)));
    return { g, w, gl, wl };
  };
  const watch = (log, tag, v) => ({ valueOf: () => { log.push(`v${tag}`); return v; }, toString: () => { log.push(`s${tag}`); return String(v); } });
  const cases = [
    ['a layout getter', (log) => [[blk(A)], [blk([2, 2, 3, 3]), { get layout() { log.push('layout'); return { desktop: { area: [1, 1, 2, 2] } }; } }, blk([3, 3, 4, 4])], null, { lastLine: 30 }]],
    ['an area place with toString', (log) => [[blk(A)], [blk([watch(log, 'a', 1), 1, 2, 2]), blk([2, 2, 3, 3])], null, { lastLine: 30 }]],
    ['a getter on an area place', (log) => [[blk(A)], [blk(Object.defineProperty([0, 1, 2, 2], 0, { get: () => { log.push('g'); return 1; } })), blk([2, 2, 3, 3])], null, { lastLine: 30 }]],
    ['a lastLine with valueOf that moves a block', (log) => { const moving = blk([5, 5, 6, 6]); let n = 0; const lastLine = { valueOf: () => { log.push(`l${n}`); moving.layout.desktop.area = [2 + n, 2 + n, 3 + n, 3 + n]; n++; return 30; } }; return [[blk(A)], [blk(A), moving], null, { lastLine }]; }],
    ['a clip whose map gives a list with its own some, which moves a block', (log) => { const moving = blk([5, 5, 6, 6]); let n = 0; const clip = [blk(A)]; clip.map = (f) => { const own = [f(clip[0])]; own.some = (g) => { log.push(`some${n}`); moving.layout.desktop.area = [2 + n, 2 + n, 3 + n, 3 + n]; n++; return Array.prototype.some.call(own, g); }; return own; }; return [clip, [blk(A), moving], null, { lastLine: 30 }]; }],
    ['a clip place with valueOf', (log) => [[blk([watch(log, 'c', 1), 1, 2, 2])], [blk(A), blk([2, 2, 3, 3])], null, { lastLine: 30 }]],
  ];
  for (const [what, make] of cases) {
    const { g, w, gl, wl } = logged(make);
    if (!isDeepStrictEqual(g, w) || !isDeepStrictEqual(gl, wl)) say(`${what}: got ${JSON.stringify(g)} after ${JSON.stringify(gl)}, want ${JSON.stringify(w)} after ${JSON.stringify(wl)}`);
    if (!gl.length) say(`${what}: the page's code never ran, so the row checks nothing`);
  }

  // A patched join or some on Array.prototype is called as often as main called it (in a child Node).
  const src = (f) => fileURLToPath(new URL(`../../../app/src/${f}`, import.meta.url));
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', CHILD(before.toString()), src('paste-ghost.js'), src('section-menu.js')], { encoding: 'utf8' });
  let rowsC = null;
  try { rowsC = JSON.parse(run.stdout); } catch {}
  if (!Array.isArray(rowsC) || rowsC.length !== 2) say(`the child Node gave no rows: ${run.stderr.slice(0, 300)}`);
  else {
    for (const { name, now, main } of rowsC) {
      if (!main.calls) say(`a patched Array.prototype.${name} was never called on main, so the row checks nothing`);
      if (now.calls !== main.calls || !isDeepStrictEqual(now.got, main.got)) say(`a patched Array.prototype.${name}: ${now.calls} calls giving ${JSON.stringify(now.got)}, main ${main.calls} giving ${JSON.stringify(main.got)}`);
    }
    if (!isDeepStrictEqual(rowsC[0].main.got, [[3, 3, 4, 4]])) say(`the patched rows did not step twice: ${JSON.stringify(rowsC[0].main.got)}`);
  }
  for (const mode of ['getter-join', 'getter-some', 'nan-join', 'early-some']) {
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', CHILD_EARLY(before.toString()), src('paste-ghost.js'), src('section-menu.js'), mode], { encoding: 'utf8' });
    let got = null;
    try { got = JSON.parse(r.stdout); } catch {}
    if (!got) { say(`${mode}: the child Node gave nothing: ${r.stderr.slice(0, 300)}`); continue; }
    if (!got.main.calls) say(`${mode}: the patch never ran on main, so the row checks nothing`);
    if (!isDeepStrictEqual(got.now, got.main)) say(`${mode}: got ${JSON.stringify(got.now)}, main gives ${JSON.stringify(got.main)}`);
  }
};
