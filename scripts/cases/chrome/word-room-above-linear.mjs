// scripts/cases/chrome/word-room-above-linear.mjs: the word room (word-room.js, docs/decisions/0010) finds the blocks above
// each block without a scan of every block before it. Each pass asked blocks.slice(0, i).filter(...) for every block of a grid, a copy and a scan of
// every block before it, so a grid of n blocks took the square of n on load, on resize and on every change (in Node, with
// the stand-in page below, best of three: about 26 ms at 5,000 blocks, 110 ms at 10,000, 840 ms at 20,000). Now the blocks still spanning
// a row are kept as the rows go down, each put in and taken out once, and main's filter is asked of them. This file compares bindWordRoom with main's
// (copied in below) on fixed and drawn grids, margins, classes and the order of every word read alike; times 60,000
// blocks; and in child Node processes swaps, logs or removes the built-ins the fast path leans on, before and after the
// first pass, with what they log held to main's except the limits the file's notes list.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { bindWordRoom, WORD_ROOM_SCRIPT } from '../../../app/src/word-room.js';

// The stand-in's own Array.from, read when this file (or a child's copy of fakePage) loads, before any swap.
const ARRAY_FROM = Array.from;
const SRC = readFileSync(new URL('../../../app/src/word-room.js', import.meta.url), 'utf8');

// main's bindWordRoom, as it was before this change.
function mainBindWordRoom(doc) {
  const win = doc.defaultView;
  if (win.__wordRoom) return;
  win.__wordRoom = true;
  const live = () => win.frameElement?.id !== 'site-frame' || !!doc.body?.classList.contains('is-preview');
  const words = (blk) => {
    const out = [], walk = doc.createTreeWalker(blk, win.NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const p = n.parentElement;
      if (!n.data.trim() || !p || p.closest('.fe-hlink, style, script')) continue;
      const r = doc.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0.5 && q.height > 0.5) out.push(q);
    }
    for (const b of blk.querySelectorAll('.fe-hlink')) { const q = b.getBoundingClientRect(); if (q.width > 0.5 && q.height > 0.5) out.push(q); }
    return out;
  };
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const run = () => {
    for (const b of doc.querySelectorAll('.fe-room')) { b.classList.remove('fe-room'); b.style.marginTop = ''; }
    if (!live()) return;
    for (const grid of new Set([...doc.querySelectorAll('.fe-block')].map((b) => b.parentElement))) {
      if (!grid) continue;
      const blocks = [...grid.children].filter((b) => b.classList.contains('fe-block') && b.getClientRects().length).map((b) => {
        const cs = win.getComputedStyle(b);
        return { b, rs: parseInt(cs.gridRowStart, 10), re: parseInt(cs.gridRowEnd, 10), cs: parseInt(cs.gridColumnStart, 10), ce: parseInt(cs.gridColumnEnd, 10) };
      }).filter((k) => k.rs > 0 && k.re > k.rs).sort((p, q) => p.rs - q.rs || p.cs - q.cs);
      blocks.forEach((B, i) => {
        const above = blocks.slice(0, i).filter((A) => A.rs < B.rs && B.rs < A.re && A.cs < B.ce && B.cs < A.ce);
        let margin = 0;
        for (let round = 0; above.length && round < 4; round++) {
          const mine = words(B.b);
          if (!mine.length) return;
          const top = Math.min(...mine.map((q) => q.top));
          let need = 0;
          for (const A of above) for (const a of words(A.b)) if (a.top < top && mine.some((q) => hit(a, q))) need = Math.max(need, a.bottom - top);
          if (need <= 0.5) return;
          margin += Math.ceil(need);
          B.b.classList.add('fe-room');
          B.b.style.marginTop = `${margin}px`;
        }
      });
    }
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  doc.fonts?.ready.then(later);
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
  new win.MutationObserver(later).observe(doc.head, { childList: true, subtree: true, characterData: true });
  new win.MutationObserver(later).observe(doc.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
}

// A stand-in page: one grid per spec list, each block with its grid lines (strings, as getComputedStyle gives them) and
// its word boxes. log keeps each word read and each class added, in order. again() runs the pass a resize asks for.
// Written with plain loops and null-prototype records, so a swapped built-in sees only the word room's own calls.
function fakePage(grids) {
  const log = { __proto__: null, n: 0 }, push = (x) => { log[log.n] = x; log.n += 1; };
  const all = { __proto__: null, n: 0 }, frames = { __proto__: null, n: 0 }, resize = { __proto__: null, f: null };
  const arr = (rec) => ARRAY_FROM(rec), rec = () => ({ __proto__: null, length: 0 }), put = (r, x) => { r[r.length] = x; r.length += 1; };
  const rect = (r) => ({ left: r[0], top: r[1], right: r[0] + r[2], bottom: r[1] + r[3], width: r[2], height: r[3] });
  for (let g = 0; g < grids.length; g++) {
    const kidRec = rec(), grid = { children: null };
    for (let i = 0; i < grids[g].length; i++) {
      const s = grids[g][i], id = `${g}.${i}`, cls = { __proto__: null, 'fe-block': true }, textRec = rec(), ws = s.words || [];
      for (let w = 0; w < ws.length; w++) put(textRec, { data: s.blank ? ' ' : 'w', parentElement: { closest: () => null }, rects: [rect(ws[w])] });
      const texts = arr(textRec);
      const b = {
        id, parentElement: grid, style: { marginTop: '' }, cls, texts,
        classList: { contains: (c) => cls[c] === true, add: (c) => { push(`add ${id} ${c}`); cls[c] = true; }, remove: (c) => { cls[c] = false; } },
        getClientRects: () => (s.hidden ? [] : [1]),
        querySelectorAll: () => [],
        cs: { gridRowStart: String(s.rs), gridRowEnd: String(s.re), gridColumnStart: String(s.cs), gridColumnEnd: String(s.ce) },
      };
      put(kidRec, b);
      all[all.n] = b; all.n += 1;
    }
    grid.children = arr(kidRec);
  }
  const list = (room) => { const out = rec(); for (let j = 0; j < all.n; j++) if (!room || all[j].cls['fe-room'] === true) put(out, all[j]); return arr(out); };
  const win = {
    frameElement: null, NodeFilter: { SHOW_TEXT: 4 },
    getComputedStyle: (b) => { const h = globalThis.__onStyle; if (typeof h === 'function') { globalThis.__onStyle = null; h(); } return b.cs; },
    requestAnimationFrame: (f) => { frames[frames.n] = f; frames.n += 1; },
    addEventListener: (k, f) => { if (k === 'resize') resize.f = f; },
    MutationObserver: class { observe() {} },
  };
  const doc = {
    defaultView: win, body: { classList: { contains: () => false } }, head: {}, documentElement: {}, fonts: undefined,
    querySelectorAll: (sel) => list(sel === '.fe-room'),
    createTreeWalker: (blk) => { push(`walk ${blk.id}`); const hook = globalThis.__onWalk; if (typeof hook === 'function') { globalThis.__onWalk = null; hook(); } const each = globalThis.__onEachWalk; if (typeof each === 'function') each(blk.id); let k = 0; return { nextNode: () => blk.texts[k++] || null }; },
    createRange: () => { let n = null; return { selectNodeContents: (x) => { n = x; }, getClientRects: () => n.rects }; },
  };
  const again = () => { if (resize.f) resize.f(); for (let j = 0; j < frames.n; j++) { const f = frames[j]; frames[j] = null; if (f) f(); } };
  const state = () => { let out = ''; for (let j = 0; j < all.n; j++) out += `${all[j].id}:${all[j].style.marginTop}:${all[j].cls['fe-room'] === true ? 1 : 0};`; return out; };
  const read = () => { let out = ''; for (let j = 0; j < log.n; j++) out += `${log[j]}|`; return out; };
  return { doc, again, state, read };
}

// Fixed grids: chains, ties on a row, a block spanning many rows, columns that touch but don't share, 'auto' columns
// (NaN), hidden blocks, rows of 0 and a row end before its start (left out), blank words, and two grids on one page.
const W = (l, t, w = 60, h = 18) => [l, t, w, h];
const FIXED = [
  [[{ rs: 1, re: 4, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 2, re: 3, cs: 2, ce: 8, words: [W(10, 20)] }]],
  [[{ rs: 1, re: 9, cs: 2, ce: 14, words: [W(10, 10), W(10, 30), W(10, 50)] }, { rs: 2, re: 4, cs: 2, ce: 8, words: [W(12, 24)] }, { rs: 3, re: 5, cs: 4, ce: 10, words: [W(30, 40)] }, { rs: 5, re: 7, cs: 2, ce: 6, words: [W(10, 60)] }]],
  [[{ rs: 1, re: 3, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 1, re: 3, cs: 8, ce: 14, words: [W(80, 10)] }, { rs: 2, re: 4, cs: 8, ce: 14, words: [W(80, 20)] }, { rs: 2, re: 4, cs: 2, ce: 8, words: [W(10, 20)] }]],
  [[{ rs: 1, re: 4, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 2, re: 3, cs: 8, ce: 12, words: [W(10, 20)] }]],
  [[{ rs: 1, re: 4, cs: 'auto', ce: 8, words: [W(10, 10)] }, { rs: 2, re: 3, cs: 2, ce: 'auto', words: [W(10, 20)] }, { rs: 2, re: 3, cs: 2, ce: 8, words: [W(10, 22)] }]],
  [[{ rs: 1, re: 4, cs: 2, ce: 8, hidden: true, words: [W(10, 10)] }, { rs: 2, re: 3, cs: 2, ce: 8, words: [W(10, 20)] }, { rs: 0, re: 5, cs: 2, ce: 8, words: [W(10, 5)] }, { rs: 3, re: 2, cs: 2, ce: 8, words: [W(10, 30)] }]],
  [[{ rs: 1, re: 4, cs: 2, ce: 8, blank: true, words: [W(10, 10)] }, { rs: 2, re: 3, cs: 2, ce: 8, words: [W(10, 20)] }, { rs: 3, re: 5, cs: 2, ce: 8, words: [] }]],
  [[{ rs: 1, re: 3, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 2, re: 4, cs: 2, ce: 8, words: [W(10, 20)] }], [{ rs: 1, re: 6, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 3, re: 4, cs: 2, ce: 8, words: [W(10, 14)] }]],
  [Array.from({ length: 12 }, (_, i) => ({ rs: 1 + i, re: 3 + i, cs: 2, ce: 8, words: [W(10, 10 + 12 * i)] }))],
  [Array.from({ length: 12 }, (_, i) => ({ rs: 1 + (i >> 2), re: 20, cs: 2 + i, ce: 4 + i, words: [W(10 * i, 10 + 5 * i)] }))],
  [[{ rs: '2', re: '3.9', cs: ' 2', ce: '8px', words: [W(10, 20)] }, { rs: 1, re: 3, cs: 2, ce: 8, words: [W(10, 10)] }]],
  [[]],
  // A block whose rows end before a later block starts, then one that walks words in between (where a page function
  // handed the records may lengthen the first block's rows).
  [[{ rs: 1, re: 2, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 1, re: 4, cs: 10, ce: 14, words: [W(200, 10)] }, { rs: 2, re: 3, cs: 10, ce: 14, words: [W(200, 20)] }, { rs: 3, re: 4, cs: 2, ce: 8, words: [W(10, 20)] }]],
  // A block walked as another's above (0.0 under 0.1), whose rows then end, a block (0.3) whose words are read on a
  // later row, and one (0.4) its rows would reach if they grew.
  [[{ rs: 1, re: 3, cs: 2, ce: 8, words: [W(10, 10)] }, { rs: 2, re: 3, cs: 2, ce: 8, words: [W(10, 40)] }, { rs: 2, re: 4, cs: 10, ce: 14, words: [W(200, 20)] }, { rs: 3, re: 4, cs: 10, ce: 14, words: [W(200, 30)] }, { rs: 4, re: 5, cs: 2, ce: 8, words: [W(10, 20)] }]],
];

// A drawn grid, from a small fixed-seed generator (the same on every machine).
const drawn = (count, seed0) => {
  let seed = seed0;
  const rnd = (k) => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % k; };
  const out = [];
  for (let r = 0; r < count; r++) {
    const g = [];
    for (let i = 0, n = 1 + rnd(40); i < n; i++) {
      const rs = 1 + rnd(12), cs = 1 + rnd(20);
      g.push({ rs, re: rs + 1 + rnd(5), cs, ce: cs + 1 + rnd(8), hidden: rnd(15) === 0, words: rnd(4) ? [W(cs * 10 + rnd(30), rs * 20 + rnd(30), 20 + rnd(40))] : [] });
    }
    out.push([g]);
  }
  return out;
};

const fakeUrl = `data:text/javascript,${encodeURIComponent(`const ARRAY_FROM = Array.from;\nexport ${fakePage}`)}`;
const mainUrl = `data:text/javascript,${encodeURIComponent(`export ${mainBindWordRoom}\nexport { mainBindWordRoom as bindWordRoom };`)}`;
const newUrl = `data:text/javascript,${encodeURIComponent(SRC)}`;

// One child Node for one side: at 'import' the code runs before anything is loaded, at 'start' after the modules are
// loaded and before the word room starts (as an author's script before it on a published page), at 'between' after each
// page's first pass, before the pass a resize asks for, and at 'during' at the first word read of each page's first pass
// (as a page's own code run by a DOM call can), with the built-ins it may change put back before each page. What the
// built-ins log while the word room runs is __seen.
const child = (side, stage, code, grids = FIXED) => {
  const at = (s) => (s === stage ? code : '');
  const src = `const ARRAY_FROM = Array.from;
${at('import')}
const { fakePage } = await import(${JSON.stringify(fakeUrl)});
const { bindWordRoom } = await import(${JSON.stringify(side === 'main' ? mainUrl : newUrl)});
const KEYS = [[Array.prototype, 'slice'], [Array.prototype, 'filter'], [Array.prototype, '0'], [Array.prototype, 'constructor'], [Array, Symbol.species], [Object.prototype, '1']];
const SNAP = KEYS.map(([o, k]) => [o, k, Object.getOwnPropertyDescriptor(o, k)]);
${at('start')}
const GRIDS = ${JSON.stringify(grids)};
const rows = { __proto__: null, length: 0 };
const rejected = { n: 0 };
process.on('unhandledRejection', () => { rejected.n += 1; });
for (let g = 0; g < GRIDS.length; g++) {
  const p = fakePage(GRIDS[g]);
  globalThis.__kept = null;
  if (typeof globalThis.__styleSwap === 'function') globalThis.__onStyle = globalThis.__styleSwap;
  if (globalThis.__arm) globalThis.__onWalk = () => { ${GROW} };
  if (${JSON.stringify(stage)} === 'during') { for (const [o, k, d] of SNAP) { if (d) Object.defineProperty(o, k, d); else delete o[k]; } globalThis.__onWalk = () => { ${code} }; }
  globalThis.__seen = '';
  globalThis.__watch = true;
  let err = '';
  try { bindWordRoom(p.doc); } catch (e) { err = String(e && e.message); }
  globalThis.__watch = false;
  const first = globalThis.__seen;
  ${at('between')}
  globalThis.__seen = '';
  globalThis.__watch = true;
  try { p.again(); } catch (e) { err += '|' + String(e && e.message); }
  globalThis.__watch = false;
  rows[rows.length] = { state: p.state(), read: p.read(), err, first, second: globalThis.__seen }; rows.length += 1;
}
await new Promise((r) => setTimeout(r, 20));
process.stdout.write(JSON.stringify({ rows: ARRAY_FROM(rows), rejected: rejected.n }));`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'] }));
};

// A logging wrapper of name at holder.key: each watched call is noted in __seen.
const wrap = (holder, key, name) => `{ const h = ${holder}, f = h[${JSON.stringify(key)}], ap = Reflect.apply;
  Object.defineProperty(h, ${JSON.stringify(key)}, { value: function (...a) { if (globalThis.__watch) globalThis.__seen += ${JSON.stringify(name)} + ';'; return ap(f, this, a); }, writable: true, configurable: true }); }`;

// [name, stage, code, how]: how 'same' holds every log to main's; 'limit' (a limit the file's notes list) holds margins,
// classes and words read to main's, and must log more than main does or leave a rejection, as the notes say.
const SPECIES = `{ const d = Object.getOwnPropertyDescriptor(Array, Symbol.species), g = d.get, ap = Reflect.apply; Object.defineProperty(Array, Symbol.species, { get() { if (globalThis.__watch) globalThis.__seen += 'species;'; return ap(g, this, []); }, configurable: true }); }`;
const SUBCLASS = `{ const A = Array; class S extends A {} Object.defineProperty(S, Symbol.species, { get() { if (globalThis.__watch) globalThis.__seen += 'S;'; return S; } }); Object.defineProperty(Array.prototype, 'constructor', { value: S, writable: true, configurable: true }); }`;
const SET0 = `Object.defineProperty(Array.prototype, '0', { set(v) { if (globalThis.__watch) globalThis.__seen += 'set0;'; }, get() { return undefined; }, configurable: true });`;
const SET1 = `Object.defineProperty(Object.prototype, '1', { set(v) { if (globalThis.__watch) globalThis.__seen += 'set1;'; }, get() { return undefined; }, configurable: true });`;
const TRIM = `Object.defineProperty(Function.prototype, 'toString', { value: String.prototype.trim, writable: true, configurable: true }); Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { if (globalThis.__watch) globalThis.__seen += 'toPrimitive;'; return undefined; }, configurable: true });`;
const TOARRAY = `Object.defineProperty(Function.prototype, 'toString', { value: Iterator.prototype.toArray, writable: true, configurable: true }); Object.defineProperty(Object.prototype, 'next', { get() { if (globalThis.__watch) globalThis.__seen += 'next;'; return undefined; }, configurable: true });`;
const PROXY_OBJECT = `{ const O = Object, rg = Reflect.get, rd = Reflect.getOwnPropertyDescriptor; globalThis.Object = new Proxy(O, { get(t, k, r) { if (globalThis.__watch) globalThis.__seen += 'get ' + String(k) + ';'; return rg(t, k, r); }, getOwnPropertyDescriptor(t, k) { if (globalThis.__watch) globalThis.__seen += 'gopd ' + String(k) + ';'; return rd(t, k); } }); }`;
const STRING_SLICE = `Object.defineProperty(Array.prototype, 'slice', { value: String.prototype.slice, writable: true, configurable: true });`;
const TYPED_SLICE = `Object.defineProperty(Array.prototype, 'slice', { value: Object.getPrototypeOf(Uint8Array.prototype).slice, writable: true, configurable: true });`;
// sort wrapped to keep the records it sorts; at the first word read of each page the first record's rows are made long.
const KEEP_SORT = `{ const s0 = Array.prototype.sort, ap = Reflect.apply; Object.defineProperty(Array.prototype, 'sort', { value: function sort(...a) { const r = ap(s0, this, a); globalThis.__kept = r; return r; }, writable: true, configurable: true }); }`;
const GROW = `{ const k = globalThis.__kept; if (k && k[0] && typeof k[0] === 'object' && 're' in k[0]) k[0].re = 1000; }`;
const OP_SETTERS = `for (const k of ['op', 'get']) Object.defineProperty(Object.prototype, k, { set(v) { if (globalThis.__watch) globalThis.__seen += 'set ' + k + ';'; }, configurable: true });`;
// Array.prototype[Symbol.iterator], or the array iterator's next, wrapped to keep the first list of records for...of
// walks; at each word read of block 0.3 the first kept record's rows are made long.
const GROW_AT = `globalThis.__onEachWalk = (id) => { if (id !== '0.3') return; const k = globalThis.__kept; if (k && k[0] && typeof k[0] === 'object' && 're' in k[0]) k[0].re = 1000; };`;
const KEEP_ITER = `{ const v = Array.prototype[Symbol.iterator], ap = Reflect.apply; Object.defineProperty(Array.prototype, Symbol.iterator, { value: function values() { if (!globalThis.__kept && this && this[0] && typeof this[0] === 'object' && 're' in this[0] && 'b' in this[0]) globalThis.__kept = this; return ap(v, this, []); }, writable: true, configurable: true }); } ${GROW_AT}`;
const KEEP_NEXT = `{ const aip = Object.getPrototypeOf([][Symbol.iterator]()), n = aip.next, ap = Reflect.apply; Object.defineProperty(aip, 'next', { value: function next() { const r = ap(n, this, []); const x = r && r.value; if (!globalThis.__kept && x && typeof x === 'object' && 're' in x && 'b' in x) globalThis.__kept = [x]; return r; }, writable: true, configurable: true }); } ${GROW_AT}`;
// A Symbol of the page's in place of the engine's: one with no iterator (Array.prototype['undefined'] and
// Object.prototype['undefined'] log a read), and one whose iterator is another symbol, put on Array.prototype as its
// own values, while the real Symbol.iterator keeps the records for...of walks.
const NO_ITERATOR = `{ const S = Symbol, F = function Symbol(d) { return S(d); }; F.species = S.species; for (const o of [Array.prototype, Object.prototype]) Object.defineProperty(o, 'undefined', { get() { if (globalThis.__watch) globalThis.__seen += 'undefined;'; return undefined; }, configurable: true }); globalThis.Symbol = F; }`;
const OTHER_ITERATOR = `${KEEP_ITER} { const S = Symbol, fake = S('iterator'), F = function Symbol(d) { return S(d); }; F.species = S.species; F.iterator = fake; Object.defineProperty(Array.prototype, fake, { value: Array.prototype.values, writable: true, configurable: true }); globalThis.Symbol = F; }`;
// The array iterator's next swapped for an async generator's when the first block's style is read (before the list is
// asked for), and put back at the first word read, so main's own for...of never meets it.
const ASYNC_NEXT = `{ const aip = Object.getPrototypeOf([][Symbol.iterator]()), n0 = aip.next, agn = Object.getPrototypeOf(async function* () {}).prototype.next;
  globalThis.__styleSwap = () => { Object.defineProperty(aip, 'next', { value: agn, writable: true, configurable: true }); };
  globalThis.__onEachWalk = () => { Object.defineProperty(aip, 'next', { value: n0, writable: true, configurable: true }); }; }`;
const SETUPS = [
  ['a Symbol of the page\'s with no iterator before the start', 'start', NO_ITERATOR, 'same'],
  ['a Symbol of the page\'s whose iterator is another symbol before the start', 'start', OTHER_ITERATOR, 'same'],
  ['the array iterator\'s next an async generator\'s while the list is asked for', 'start', ASYNC_NEXT, 'same', [FIXED[0], FIXED[1]]],
  ['Symbol.iterator keeping the records for...of walks, which grow at a later word read', 'start', KEEP_ITER, 'same'],
  ['the array iterator\'s next keeping the records it gives, which grow at a later word read', 'start', KEEP_NEXT, 'same'],
  ['slice as String.prototype.slice before load', 'import', STRING_SLICE, 'same'],
  ['slice as String.prototype.slice before the start', 'start', STRING_SLICE, 'same'],
  ['slice as String.prototype.slice after the first pass', 'between', STRING_SLICE, 'same'],
  ['slice as the typed arrays\' slice before the start', 'start', TYPED_SLICE, 'same'],
  ['sort keeping the records, which change at the first word read', 'start', `${KEEP_SORT} globalThis.__arm = true;`, 'same'],
  ['setters for op and get on Object.prototype before the start', 'start', OP_SETTERS, 'same'],
  ['nothing swapped', 'start', '', 'same'],
  ['slice logged during a pass', 'during', wrap('Array.prototype', 'slice', 'slice'), 'same'],
  ['filter logged during a pass', 'during', wrap('Array.prototype', 'filter', 'filter'), 'same'],
  ['species getter logged during a pass', 'during', SPECIES, 'same'],
  ['Array.prototype.constructor a subclass during a pass', 'during', SUBCLASS, 'same'],
  ['a setter at Array.prototype[0] during a pass', 'during', SET0, 'same'],
  ['a setter at Object.prototype[1] during a pass', 'during', SET1, 'same'],
  ['slice logged before the start', 'start', wrap('Array.prototype', 'slice', 'slice'), 'same'],
  ['slice logged before load', 'import', wrap('Array.prototype', 'slice', 'slice'), 'same'],
  ['slice logged after the first pass', 'between', wrap('Array.prototype', 'slice', 'slice'), 'same'],
  ['filter logged before the start', 'start', wrap('Array.prototype', 'filter', 'filter'), 'same'],
  ['filter logged after the first pass', 'between', wrap('Array.prototype', 'filter', 'filter'), 'same'],
  ['species getter logged before the start', 'start', SPECIES, 'same'],
  ['species getter logged after the first pass', 'between', SPECIES, 'same'],
  ['Array.prototype.constructor a subclass before the start', 'start', SUBCLASS, 'same'],
  ['Array.prototype.constructor a subclass after the first pass', 'between', SUBCLASS, 'same'],
  ['a setter at Array.prototype[0] before the start', 'start', SET0, 'same'],
  ['a setter at Array.prototype[0] after the first pass', 'between', SET0, 'same'],
  ['a setter at Object.prototype[1] after the first pass', 'between', SET1, 'same'],
  ['Reflect.apply removed before the start', 'start', 'delete Reflect.apply;', 'same'],
  ['globalThis.Array removed before the start', 'start', 'delete globalThis.Array;', 'same'],
  ['globalThis.Array removed after the first pass', 'between', 'delete globalThis.Array;', 'same'],
  ['Object.hasOwn not native before the start', 'start', `{ const h = Object.hasOwn; Object.hasOwn = (o, k) => h(o, k); }`, 'same'],
  ['Object behind a throwing getter before the start', 'start', `Object.defineProperty(globalThis, 'Object', { get() { throw new Error('no Object'); }, configurable: true });`, 'same'],
  ['toString as String.prototype.trim before the start', 'start', TRIM, 'same'],
  ['toString as Iterator.prototype.toArray before the start', 'start', TOARRAY, 'same'],
  ['toString as String.prototype.trim after the first pass', 'between', TRIM, 'same'],
  ['setPrototypeOf as Array.fromAsync before the start', 'start', 'Object.setPrototypeOf = Array.fromAsync;', 'limit'],
  ['getPrototypeOf logged before the start', 'start', wrap('Object', 'getPrototypeOf', 'getPrototypeOf'), 'limit'],
  ['setPrototypeOf logged before the start', 'start', wrap('Object', 'setPrototypeOf', 'setPrototypeOf'), 'limit'],
  ['getOwnPropertyDescriptor logged before the start', 'start', wrap('Object', 'getOwnPropertyDescriptor', 'gopd'), 'limit'],
  ['Reflect.apply logged before the start', 'start', wrap('Reflect', 'apply', 'apply'), 'limit'],
  ['toString logged before the start', 'start', wrap('Function.prototype', 'toString', 'toString'), 'limit'],
  ['a transparent Proxy around Object before the start', 'start', PROXY_OBJECT, 'limit'],
];

export default ({ errors }) => {
  // Every grid: the same margins, classes and words read, in the same order, as main's.
  let rows = 0, moved = 0;
  for (const grids of [...FIXED, ...drawn(2000, 7)]) {
    const a = fakePage(grids), b = fakePage(grids);
    mainBindWordRoom(a.doc); bindWordRoom(b.doc);
    a.again(); b.again();
    rows++;
    moved += (a.state().match(/:1;/g) || []).length;
    if (a.state() !== b.state() || a.read() !== b.read()) { errors.push(`word room: ${JSON.stringify(grids).slice(0, 300)} gives ${b.state().slice(0, 200)}, main ${a.state().slice(0, 200)}`); break; }
  }
  if (rows !== FIXED.length + 2000 || moved < 1000) errors.push(`word room: ${rows} grids ran with ${moved} blocks moved, fewer than the ${FIXED.length + 2000} and 1000 the rows hold`);

  // The published script still is the function, and parses.
  if (WORD_ROOM_SCRIPT !== `(${bindWordRoom})(document);`) errors.push('word room: WORD_ROOM_SCRIPT is no longer bindWordRoom called on the document');
  try { new Function(WORD_ROOM_SCRIPT); } catch (e) { errors.push(`word room: WORD_ROOM_SCRIPT does not parse (${e.message})`); }

  // 60,000 blocks down one column, each starting under the one before: main took 3 s or more here, the square of n.
  const column = Array.from({ length: 60000 }, (_, i) => ({ rs: 1 + 2 * i, re: 3 + 2 * i, cs: 2, ce: 8, words: [W(0, 20 * i, 50)] }));
  const p = fakePage([column]), t0 = performance.now();
  bindWordRoom(p.doc);
  const ms = performance.now() - t0;
  if (ms > 1500) errors.push(`word room: one pass over 60,000 blocks took ${Math.round(ms)} ms, over 1,500 ms`);

  // Child Nodes: built-ins swapped, logged or removed, before load, before the start or after the first pass; each side
  // in a child of its own.
  for (const [name, stage, code, how, grids = FIXED] of SETUPS) {
    let main, now;
    try { main = child('main', stage, code, grids); now = child('now', stage, code, grids); } catch (e) { errors.push(`word room child (${name}): ${String(e.message).slice(-400)}`); continue; }
    let bad = 0, more = 0;
    if (main.rows.length !== grids.length || now.rows.length !== grids.length) errors.push(`word room child (${name}): ${now.rows.length} and ${main.rows.length} grids ran, not ${grids.length}`);
    now.rows.forEach((n, g) => {
      const m = main.rows[g];
      if (!m || !n) { bad++; return; }
      if (m.state !== n.state || m.read !== n.read || m.err !== n.err) { if (!bad++) errors.push(`word room child (${name}): grid ${g} gives ${n.state} ${n.err}, main ${m.state} ${m.err}`); }
      if (m.first !== n.first || m.second !== n.second) {
        more++;
        if (how === 'same' && !bad++) errors.push(`word room child (${name}): grid ${g} logged ${n.first.slice(0, 200)} / ${n.second.slice(0, 200)}, main ${m.first.slice(0, 200)} / ${m.second.slice(0, 200)}`);
      }
    });
    if (main.rejected) errors.push(`word room child (${name}): main's side left ${main.rejected} unhandled rejections`);
    if (how === 'same' && now.rejected) errors.push(`word room child (${name}): ${now.rejected} unhandled rejections`);
    if (how === 'limit' && !more && !now.rejected) errors.push(`word room child (${name}): listed as a limit, but logs as main does: take it out of the limits`);
  }
};
