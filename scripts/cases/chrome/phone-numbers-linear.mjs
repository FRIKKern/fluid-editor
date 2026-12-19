// scripts/cases/chrome/phone-numbers-linear.mjs: Phone order's numbers (phone-numbers.js bindPhoneOrder's draw) find
// each number's block once per section, not with a scan of the section per number. draw() set each number's grid area
// from s.blocks.find((x) => x.id === bid), so a section of n shown blocks took the square of n: 20,000 blocks took about
// 0.35 s, 40,000 about 1.7 s, each time the switch went on or a section redrew in the Mobile view. The blocks now go
// into a table at a section's first number, while find and join are still the engine's own and no read of a section,
// its blocks or their layouts can run the page's code; otherwise, and from then on in that draw, find is asked as before.
// Every box, attribute, grid area, number, error and logged read comes out as main's (its draw is copied in below).
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { bindPhoneOrder, phoneOrder } from '../../../app/src/phone-numbers.js';

const MODULE = new URL('../../../app/src/phone-numbers.js', import.meta.url).href;
const KEY = 'fluid-editor:phone-order:v1';

// main's bindPhoneOrder, as it was before this change.
const OLD_SOURCE = `(phoneOrder, document, sessionStorage) => function oldBindPhoneOrder({ sections, view, fe }) {
  let on = false;
  try { on = sessionStorage.getItem(KEY) === '1'; } catch {}
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pw-order';
  button.setAttribute('role', 'switch');
  button.textContent = 'Phone order';
  const draw = (sids) => {
    button.setAttribute('aria-checked', String(on));
    const all = sections(), want = new Set(sids || all.map((s) => s.id));
    for (const sid of want) for (const el of fe(sid)?.querySelectorAll(':scope > .fe-phone-num') || []) el.remove();
    if (!on || view() !== 'mobile') return;
    for (const s of all) {
      if (!want.has(s.id)) continue;
      const host = fe(s.id);
      if (!host) continue;
      phoneOrder(s.blocks).forEach((bid, k) => {
        const b = s.blocks.find((x) => x.id === bid);
        const box = host.ownerDocument.createElement('div');
        box.className = 'fe-phone-num';
        box.dataset.for = bid;
        box.setAttribute('aria-hidden', 'true');
        box.style.gridArea = b.layout.mobile.area.join(' / ');
        const n = host.ownerDocument.createElement('span');
        n.textContent = String(k + 1);
        box.append(n);
        host.append(box);
      });
    }
  };
  button.addEventListener('click', () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    draw();
  });
  button.setAttribute('aria-checked', String(on));
  return { button, draw, get on() { return on; } };
}`;

// A fake page that logs every step: each created element, attribute, grid area, number and append, in order. The
// sessionStorage is a fake too, so the switch starts off in every run (Node 25 has one of its own, Node 22 none).
// HARNESS is source text so the child Nodes below run the very same page.
const HARNESS = `(KEY) => {
  const desc = (v) => (v !== null && (typeof v === 'object' || typeof v === 'function') ? 'obj:' + String(v.name ?? '?')
    : Object.is(v, -0) ? 'number:-0' : typeof v + ':' + String(v));
  return (bind, phoneOrderFn, sections, { view = 'mobile', redraw, edit } = {}) => {
    const log = [], hosts = new Map();
    const el = (tag) => {
      const e = { tag, dataset: {}, style: {}, kids: [], on: {}, setAttribute(k, v) { log.push(['attr', tag, k, String(v)]); },
        addEventListener(t, f) { e.on[t] = f; }, querySelectorAll: () => [],
        append(x) { e.kids.push(x); log.push(['append', tag, x.tag, String(x.className), desc(x.dataset.for), String(x.style.gridArea), x.kids.map((k) => String(k.textContent)).join()]); if (e.host) edit?.(e, log); } };
      log.push(['create', tag]);
      return e;
    };
    const doc = { createElement: el }, store = { v: null, getItem: () => store.v, setItem: (k, v) => { store.v = v; } };
    const fe = (sid) => { log.push(['fe', desc(sid)]); if (sid === 'none') return null; if (!hosts.has(sid)) hosts.set(sid, Object.assign(el('section'), { ownerDocument: doc, host: true })); return hosts.get(sid); };
    try {
      const p = bind(phoneOrderFn, doc, store)({ sections: () => sections, view: () => view, fe });
      p.button.on.click();
      if (redraw) p.draw(redraw);
      return { log };
    } catch (e) { return { log, threw: (e?.constructor?.name ?? typeof e) + ': ' + String(e?.message ?? e) }; }
  };
}`;
const makeRunner = (0, eval)(HARNESS)(KEY);
const oldBind = (0, eval)(`(KEY) => ${OLD_SOURCE}`)(KEY);
// The new draw under the same fake page: bindPhoneOrder reads document and sessionStorage from the global scope.
const newBind = () => (_po, doc, store) => (opts) => {
  const had = Object.getOwnPropertyDescriptor(globalThis, 'document'), hadS = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'sessionStorage', { value: store, configurable: true, writable: true });
  try { return bindPhoneOrder(opts); } finally {
    if (had) Object.defineProperty(globalThis, 'document', had); else delete globalThis.document;
    if (hadS) Object.defineProperty(globalThis, 'sessionStorage', hadS); else delete globalThis.sessionStorage;
  }
};

const mulberry32 = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export default ({ errors }) => {
  const say = (what) => errors.push(`phone numbers linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  // Each model is made twice, once per draw, so a draw that edits it (or a getter that logs) meets a fresh copy.
  const both = (make, opts = {}) => {
    const a = make(), b = make();
    const got = makeRunner(newBind(), phoneOrder, a.sections, { ...opts, ...a.opts });
    const want = makeRunner(oldBind, phoneOrder, b.sections, { ...opts, ...b.opts });
    got.reads = a.reads; want.reads = b.reads;
    return { got, want };
  };
  const check = (what, make, opts) => {
    const { got, want } = both(make, opts);
    if (!isDeepStrictEqual(got, want)) say(`${what}: got ${j(got)}, want ${j(want)}`);
    return want;
  };
  const block = (id, area, hidden) => ({ id, layout: { desktop: { area: [1, 1, 2, 2] }, mobile: { area, hidden } } });
  const plain = (secs) => () => ({ sections: secs() });

  // Fixed rows.
  const fixed = [
    ['one section in order', () => [{ id: 's', blocks: [block('a', [1, 1, 2, 5]), block('b', [2, 1, 3, 5]), block('c', [3, 1, 4, 5])] }]],
    ['reversed rows and a column tie', () => [{ id: 's', blocks: [block('a', [3, 1, 4, 5]), block('b', [1, 3, 2, 5]), block('c', [1, 1, 2, 3])] }]],
    ['one id twice, the first hidden', () => [{ id: 's', blocks: [block('a', [1, 1, 2, 5], true), block('a', [2, 1, 3, 5])] }]],
    ['one id twice, both shown', () => [{ id: 's', blocks: [block('a', [4, 1, 5, 5]), block('b', [2, 1, 3, 5]), block('a', [1, 1, 2, 5])] }]],
    ['0 and -0 ids', () => [{ id: 's', blocks: [block(0, [2, 1, 3, 5]), block(-0, [1, 1, 2, 5])] }]],
    ['1 and "1" ids', () => [{ id: 's', blocks: [block(1, [2, 1, 3, 5]), block('1', [1, 1, 2, 5])] }]],
    ['"__proto__" and "constructor" ids', () => [{ id: 's', blocks: [block('__proto__', [2, 1, 3, 5]), block('constructor', [1, 1, 2, 5]), block('toString', [3, 1, 4, 5])] }]],
    ['a NaN id (find gives nothing: a TypeError)', () => [{ id: 's', blocks: [block('a', [1, 1, 2, 5]), block(NaN, [2, 1, 3, 5])] }]],
    ['an undefined id', () => [{ id: 's', blocks: [block(undefined, [2, 1, 3, 5]), block('a', [1, 1, 2, 5])] }]],
    ['an object id', () => { const o = { name: 'o' }; return [{ id: 's', blocks: [block('a', [1, 1, 2, 5]), block(o, [2, 1, 3, 5])] }]; }],
    ['a null block (phoneOrder throws)', () => [{ id: 's', blocks: [block('a', [1, 1, 2, 5]), null] }]],
    ['a hole before a shown block (find reads undefined.id)', () => { const bl = [block('a', [2, 1, 3, 5])]; bl[2] = block('b', [1, 1, 2, 5]); return [{ id: 's', blocks: bl }]; }],
    ['a hole after the shown blocks', () => { const bl = [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])]; bl.length = 4; return [{ id: 's', blocks: bl }]; }],
    ['a block with no layout beside shown ones', () => [{ id: 's', blocks: [{ id: 'x' }, block('a', [1, 1, 2, 5])] }]],
    ['a block with layout null', () => [{ id: 's', blocks: [{ id: 'x', layout: null }, block('a', [1, 1, 2, 5])] }]],
    ['a shown id shared with a block with no phone layout first', () => [{ id: 's', blocks: [{ id: 'a', layout: { mobile: null } }, block('a', [1, 1, 2, 5])] }]],
    ['an area with holes, null and words', () => [{ id: 's', blocks: [block('a', [1, , null, 'x']), block('b', [2, undefined, 3, Symbol.iterator.description])] }]],
    ['an area with a symbol (join throws)', () => [{ id: 's', blocks: [block('a', [1, 1, 2, 5]), block('b', [2, Symbol('x'), 3, 5])] }]],
    ['an area of a string (not shown)', () => [{ id: 's', blocks: [block('a', '1/1/2/5'), block('b', [2, 1, 3, 5])] }]],
    ['two sections, one not in the redraw', () => [{ id: 's1', blocks: [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])] }, { id: 's2', blocks: [block('a', [1, 1, 2, 5])] }]],
    ['a section whose host is missing', () => [{ id: 'none', blocks: [block('a', [1, 1, 2, 5])] }, { id: 's', blocks: [block('a', [1, 1, 2, 5])] }]],
    ['the same section twice', () => { const s = { id: 's', blocks: [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])] }; return [s, s]; }],
    ['two sections sharing one blocks list', () => { const bl = [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])]; return [{ id: 's1', blocks: bl }, { id: 's2', blocks: bl }]; }],
    ['no blocks', () => [{ id: 's', blocks: [] }]],
    ['blocks undefined', () => [{ id: 's' }]],
    ['every block hidden', () => [{ id: 's', blocks: [block('a', [1, 1, 2, 5], true)] }]],
    ['a frozen section', () => [Object.freeze({ id: 's', blocks: Object.freeze([Object.freeze(block('a', [2, 1, 3, 5])), block('b', [1, 1, 2, 5])]) })]],
    ['blocks made with a null prototype', () => [{ id: 's', blocks: [Object.assign(Object.create(null), block('a', [2, 1, 3, 5])), block('b', [1, 1, 2, 5])] }]],
  ];
  for (const [what, secs] of fixed) {
    check(what, plain(secs));
    check(`${what}, redrawn by id`, plain(secs), { redraw: ['s', 's1', 'none'] });
    check(`${what}, on desktop`, plain(secs), { view: 'desktop' });
  }

  // Getters and own find/join on the section, its blocks and their layouts: main's reads, logged, in main's order.
  const told = (reads, o, k, v, tag) => Object.defineProperty(o, k, { get() { reads.push(`get ${tag}`); return v; }, enumerable: true, configurable: true });
  const traps = [
    ['blocks behind a getter', (r) => { const s = { id: 's' }; told(r, s, 'blocks', [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])], 'blocks'); return [s]; }],
    ['blocks behind a getter that gives a new list each time', (r) => { const s = { id: 's' }; let n = 0;
      Object.defineProperty(s, 'blocks', { get() { r.push('blocks'); n++; return [block('a', [2, n, 3, 5]), block('b', [1, n, 2, 5])]; } }); return [s]; }],
    ['an id behind a getter', (r) => { const b = block(null, [2, 1, 3, 5]); told(r, b, 'id', 'a', 'id a'); return [{ id: 's', blocks: [block('b', [1, 1, 2, 5]), b, block('c', [3, 1, 4, 5])] }]; }],
    ['an id from the prototype', (r) => { const b = Object.create({ get id() { r.push('proto id'); return 'a'; } }); b.layout = block('a', [2, 1, 3, 5]).layout; return [{ id: 's', blocks: [block('b', [1, 1, 2, 5]), b] }]; }],
    ['a block behind a getter in the list', (r) => { const bl = [block('a', [2, 1, 3, 5])]; told(r, bl, 1, block('b', [1, 1, 2, 5]), 'block 1'); return [{ id: 's', blocks: bl }]; }],
    ['a layout behind a getter', (r) => { const b = { id: 'a' }; told(r, b, 'layout', { mobile: { area: [1, 1, 2, 5] } }, 'layout'); return [{ id: 's', blocks: [block('b', [2, 1, 3, 5]), b] }]; }],
    ['a mobile behind a getter', (r) => { const b = { id: 'a', layout: {} }; told(r, b.layout, 'mobile', { area: [1, 1, 2, 5] }, 'mobile'); return [{ id: 's', blocks: [b, block('b', [2, 1, 3, 5])] }]; }],
    ['an area behind a getter', (r) => { const b = { id: 'a', layout: { mobile: {} } }; told(r, b.layout.mobile, 'area', [1, 1, 2, 5], 'area'); return [{ id: 's', blocks: [b, block('b', [2, 1, 3, 5])] }]; }],
    ['an area cell that logs its words', (r) => [{ id: 's', blocks: [block('a', [1, { toString() { r.push('cell'); return '7'; } }, 2, 5]), block('b', [2, 1, 3, 5])] }]],
    ['an area with its own join', (r) => { const a = [1, 1, 2, 5]; a.join = (s) => { r.push(`join ${s}`); return 'x'; }; return [{ id: 's', blocks: [block('a', a), block('b', [2, 1, 3, 5])] }]; }],
    ['a list with its own find', (r) => { const bl = [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])]; bl.find = function (f) { r.push('own find'); return Array.prototype.find.call(this, f); }; return [{ id: 's', blocks: bl }]; }],
    ['a list made from a class', (r) => { class L extends Array { find(f) { r.push('class find'); return super.find(f); } } return [{ id: 's', blocks: L.from([block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])]) }]; }],
    ['a layout read on a primitive', (r) => [{ id: 's', blocks: [{ id: 'a', layout: 'x' }, block('b', [2, 1, 3, 5])] }]],
    ['a getter on a later block only', (r) => { const b = block('z', [9, 1, 10, 5]); told(r, b, 'id', 'z', 'late id'); return [{ id: 's', blocks: [block('a', [1, 1, 2, 5]), b] }]; }],
    ['a getter in the first section, then a plain one', (r) => { const s = { id: 's1' }; told(r, s, 'blocks', [block('a', [1, 1, 2, 5])], 'blocks s1'); return [s, { id: 's2', blocks: [block('b', [2, 1, 3, 5]), block('c', [1, 1, 2, 5])] }]; }],
  ];
  for (const [what, make] of traps) {
    const mk = () => { const reads = []; return { sections: make(reads), reads }; };
    const want = check(what, mk);
    check(`${what}, redrawn`, mk, { redraw: ['s', 's1', 's2'] });
    if (!/primitive/.test(what) && !want.reads.length && !want.threw) say(`${what}: main logged no read`);
  }

  // A host whose append changes the section's list (a new list, a block more, the list cut): from the next number on,
  // find is asked of the new list, as main asked it.
  for (const [what, edit] of [
    ['a new list', (s) => { s.blocks = [block('b', [5, 5, 6, 6]), ...s.blocks]; }],
    ['a block put in front', (s) => { s.blocks.unshift(block('c', [7, 7, 8, 8])); }],
    ['the list cut', (s) => { s.blocks.length = 1; }],
    ['blocks put behind a getter', (s) => { const bl = s.blocks; Object.defineProperty(s, 'blocks', { get: () => [block('a', [9, 9, 9, 9]), ...bl], configurable: true }); }],
  ]) {
    const mk = () => {
      const s = { id: 's', blocks: [block('a', [1, 1, 2, 5]), block('b', [2, 1, 3, 5]), block('c', [3, 1, 4, 5])] };
      let done = false;
      return { sections: [s], opts: { edit: () => { if (!done) { done = true; edit(s); } } } };
    };
    check(`a host whose first append makes ${what}`, mk);
  }

  // A host whose append puts another block in a place of the list, the length kept: the next number reads the place
  // again, so it gets the block now there, as find does.
  for (const [what, at, put] of [
    ['the next block, same id, another area', 1, () => block('b', [9, 9, 10, 10])],
    ['the next block, another id', 1, () => block('z', [9, 9, 10, 10])],
    ['the next block, its id behind a getter', 1, () => { const b = block(null, [9, 9, 10, 10]); Object.defineProperty(b, 'id', { get: () => 'b' }); return b; }],
    ['the last block, same id, another area', 2, () => block('c', [8, 8, 9, 9])],
    ['the next block, null', 1, () => null],
  ]) {
    const mk = () => {
      const s = { id: 's', blocks: [block('a', [1, 1, 2, 5]), block('b', [2, 1, 3, 5]), block('c', [3, 1, 4, 5])] };
      let done = false;
      return { sections: [s], opts: { edit: () => { if (!done) { done = true; s.blocks[at] = put(); } } } };
    };
    check(`a host whose first append puts in ${what}`, mk);
  }
  // A section or list whose descriptor read throws (a Proxy whose trap throws, where main's reads still work): the draw
  // asks find, as main did, and does not break.
  for (const [what, make] of [
    ['a section', () => [new Proxy({ id: 's', blocks: [block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])] }, { getOwnPropertyDescriptor() { throw new Error('no descriptor'); } })]],
    ['a blocks list', () => [{ id: 's', blocks: new Proxy([block('a', [2, 1, 3, 5]), block('b', [1, 1, 2, 5])], { getOwnPropertyDescriptor() { throw new Error('no descriptor'); } }) }]],
  ]) check(`${what} whose descriptor read throws`, plain(make));

  // Drawn models against main's draw: shared, missing and odd ids, hidden and broken phone places, getters that log.
  const rnd = mulberry32(0x9e4b11);
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const IDS = ['a', 'b', 'c', 'd', 0, -0, 1, '1', '', '__proto__', NaN, undefined, null, true];
  let same = 0, thrown = 0, reads = 0, boxes = 0;
  const ROUNDS = 3000;
  for (let round = 0; round < ROUNDS; round++) {
    const seed = Math.floor(rnd() * 2 ** 31);
    const make = () => {
      const r = mulberry32(seed), p = (a) => a[Math.floor(r() * a.length)], log = [];
      const sections = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, si) => {
        const blocks = Array.from({ length: Math.floor(r() * 9) }, (_, bi) => {
          if (r() < 0.01) return null;
          const id = r() < 0.7 ? `b${bi}` : p(IDS);
          const row = 1 + Math.floor(r() * 5), col = 1 + Math.floor(r() * 4);
          const area = r() < 0.06 ? p([null, undefined, 'x', [row, NaN, 3, 4], [row]]) : [row, col, row + 1, col + 2];
          const b = r() < 0.04 ? { id } : r() < 0.03 ? { id, layout: { mobile: null } } : block(id, area, r() < 0.12);
          if (r() < 0.04) told(log, b, 'id', id, `id ${si}.${bi}`);
          if (r() < 0.03 && b.layout) told(log, b, 'layout', b.layout, `layout ${si}.${bi}`);
          return b;
        });
        if (r() < 0.02) blocks.length += 1; // a hole at the end
        const s = { id: r() < 0.9 ? `s${si}` : 'none' };
        if (r() < 0.05) told(log, s, 'blocks', blocks, `blocks ${si}`); else if (r() < 0.97) s.blocks = blocks;
        return s;
      });
      return { sections, reads: log };
    };
    const opts = { view: rnd() < 0.95 ? 'mobile' : 'desktop', redraw: rnd() < 0.3 ? [pick(['s0', 's1', 's2', 'none'])] : undefined };
    const { got, want } = both(make, opts);
    if (want.threw) thrown++;
    if (want.reads.length) reads++;
    boxes += want.log.filter((x) => x[0] === 'append' && x[1] === 'section').length;
    if (isDeepStrictEqual(got, want)) same++;
    else if (same >= 0) { say(`drawn model ${round}: got ${j(got)}, want ${j(want)}`); same = -Infinity; }
  }
  if (same !== ROUNDS) say(`${same} of ${ROUNDS} drawn models drew as main's`);
  if (thrown < 100 || reads < 300 || boxes < 10000) say(`the drawn models met too few cases: ${thrown} that throw, ${reads} with reads, ${boxes} numbers`);

  // A long section in time: in phone order the n-th number's old scan ran n blocks.
  const N = 60000;
  const tall = () => ({ sections: [{ id: 's', blocks: Array.from({ length: N }, (_, i) => block(`b${i}`, [i + 1, 1, i + 2, 5])) }] });
  const t = performance.now();
  const r = makeRunner(newBind(), phoneOrder, tall().sections);
  const ms = performance.now() - t;
  const nums = r.log.filter((x) => x[0] === 'append' && x[1] === 'section');
  if (r.threw || nums.length !== N || !nums.every((x, k) => x[4] === `string:b${k}` && x[5] === `${k + 1} / 1 / ${k + 2} / 5` && x[6] === String(k + 1))) say(`${N} blocks drew wrong`);
  if (ms > 1500) say(`${N} blocks took ${Math.round(ms)} ms to number`);

  // Array.prototype.find, join and the prototypes changed, before or after phone-numbers.js loads (it imports nothing),
  // each in its own Node so the change stays there. The change is made again before each draw, so one that puts itself
  // back is met by both. Every step, error and logged read must be main's.
  const child = (before, install, model) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `
    const G = globalThis, vm = await import('node:vm');
    const { isDeepStrictEqual } = await import('node:util');
    const log = [], realFind = Array.prototype.find, realJoin = Array.prototype.join;
    const HARNESS = ${j(HARNESS)}, OLD = ${j(`(KEY) => ${OLD_SOURCE}`)};
    const makeRunner = (0, eval)(HARNESS)(${j(KEY)}), oldBind = (0, eval)(OLD)(${j(KEY)});
    ${before}
    const { bindPhoneOrder, phoneOrder } = await import(${j(MODULE)});
    const newBind = (_po, doc, store) => (opts) => { G.document = doc; G.sessionStorage = store; try { return bindPhoneOrder(opts); } finally { delete G.document; delete G.sessionStorage; } };
    const model = () => (${model});
    const install = () => { ${install} };
    install();
    const got = makeRunner(newBind, phoneOrder, model()); got.reads = log.splice(0);
    install();
    const want = makeRunner(oldBind, phoneOrder, model()); want.reads = log.splice(0);
    console.log(JSON.stringify({ same: isDeepStrictEqual(got, want), got, want }));
  `], { encoding: 'utf8' }));
  const MODEL = `[{ id: 's', blocks: [{ id: 'a', layout: { mobile: { area: [3, 1, 4, 5] } } }, { id: 'b', layout: { mobile: { area: [1, 1, 2, 5] } } }, { id: 'c', layout: { mobile: { area: [2, 1, 3, 5] } } }, { id: 'b', layout: { mobile: { area: [9, 9, 9, 9] } } }] }]`;
  const FIND_SWAP = 'Array.prototype.find = function find(f) { log.push("find " + this.length); return realFind.call(this, f); };';
  const JOIN_SWAP = 'Array.prototype.join = function join(s) { log.push("join " + s); return realJoin.call(this, "|"); };';
  // [before load, after load, main logs a read, model]
  const cases = {
    'find swapped after load': ['', FIND_SWAP, true],
    'find swapped before load': [FIND_SWAP, '', true],
    'find that throws': ['', 'Array.prototype.find = function find() { log.push("throw"); throw new RangeError("no find"); };', true],
    'find as a getter': ['', 'Object.defineProperty(Array.prototype, "find", { get() { log.push("get find"); return realFind; }, configurable: true });', true],
    'find taken off, one on Object.prototype': ['', 'delete Array.prototype.find; Object.prototype.find = function (f) { log.push("object find"); return realFind.call(this, f); };', true],
    // A find that puts a block in front of the list and the engine's own find back: later numbers must see that block.
    'find that adds a block and puts itself back': ['', 'Array.prototype.find = function find(f) { log.push("add"); this.unshift({ id: "b", layout: { mobile: { area: [7, 7, 7, 7] } } }); Array.prototype.find = realFind; return realFind.call(this, f); };', true],
    'join swapped after load': ['', JOIN_SWAP, true],
    'join swapped before load': [JOIN_SWAP, '', true],
    // A join that edits the next block's id: the table must not answer for it.
    'join that changes an id and puts itself back': ['', 'Array.prototype.join = function join(s) { log.push("edit"); Array.prototype.join = realJoin; G.__m[0].blocks[2].id = "b"; return realJoin.call(this, s); };', true,
      `G.__m = [{ id: 's', blocks: [{ id: 'a', layout: { mobile: { area: [1, 1, 2, 5] } } }, { id: 'b', layout: { mobile: { area: [3, 1, 4, 5] } } }, { id: 'c', layout: { mobile: { area: [2, 1, 3, 5] } } }] }]`],
    // The typed arrays' find and join read as 'function find() { [native code] }' too, and refuse a plain array.
    "the typed arrays' find as the arrays' find, before load": ['Array.prototype.find = Object.getPrototypeOf(Uint8Array.prototype).find;', '', false],
    "the typed arrays' join as the arrays' join, before load": ['Array.prototype.join = Object.getPrototypeOf(Uint8Array.prototype).join;', '', false],
    'join put in as find, before load': ['Array.prototype.find = Array.prototype.join;', '', false],
    // A built-in this file reads at load gone or throwing: the file still loads, and asks find.
    'Object.hasOwn taken off, before load': ['delete Object.hasOwn;', '', false],
    'Reflect.apply that throws, before load': ['Reflect.apply = () => { throw new Error("no apply"); };', '', false],
    'Array.isArray behind a throwing getter, before load': ['Object.defineProperty(Array, "isArray", { get() { throw new Error("no isArray"); }, configurable: true });', '', false],
    'Function.prototype.toString that throws, before load': ['Function.prototype.toString = () => { throw new Error("no source"); };', '', false],
    'globalThis.Array behind a getter, before load': ['{ const A = Array; Object.defineProperty(globalThis, "Array", { get() { log.push("get Array"); return A; }, configurable: true }); }', '', false],
    'Object.prototype behind no Object, before load': ['{ const O = Object; delete globalThis.Object; globalThis.__O = O; }', 'if (G.__O && !G.Object) G.Object = G.__O;', false],
    // A numbered key on a prototype: a hole in the list or an area is read through it.
    'a numbered key on Array.prototype': ['', 'Array.prototype[1] = { id: "b", layout: { mobile: { area: [8, 8, 8, 8] } } };', false,
      `(() => { const bl = [{ id: 'a', layout: { mobile: { area: [1, 1, 2, 5] } } }]; bl[2] = { id: 'b', layout: { mobile: { area: [2, 1, 3, 5] } } }; return [{ id: 's', blocks: bl }]; })()`],
    'a numbered key on Object.prototype': ['', 'Object.prototype[1] = "x";', false,
      `[{ id: 's', blocks: [{ id: 'a', layout: { mobile: { area: [1, , 2, 5] } } }, { id: 'b', layout: { mobile: { area: [2, 1, 3, 5] } } }] }]`],
    'Array.prototype given another prototype': ['', 'Object.setPrototypeOf(Array.prototype, Object.create(Object.prototype, { 1: { value: { id: "b", layout: { mobile: { area: [8, 8, 8, 8] } } }, writable: true } }));', false,
      `(() => { const bl = [{ id: 'a', layout: { mobile: { area: [1, 1, 2, 5] } } }]; bl[2] = { id: 'b', layout: { mobile: { area: [2, 1, 3, 5] } } }; return [{ id: 's', blocks: bl }]; })()`],
    'a Map and Set that log, before load': ['globalThis.Map = class extends Map { get(k) { log.push("map " + k); return super.get(k); } }; globalThis.Set = class extends Set { has(k) { log.push("set " + k); return super.has(k); } };', '', false],
    'Object.create swapped after load': ['', 'Object.create = () => { log.push("create"); return {}; };', false],
    // globalThis itself taken off or behind a throwing getter before load: the file still loads (main's read no
    // globalThis), and asks find.
    'globalThis taken off, before load': ['delete globalThis.globalThis;', '', false],
    'globalThis behind a throwing getter, before load': ['Object.defineProperty(globalThis, "globalThis", { get() { throw new Error("no globalThis"); }, configurable: true });', '', false],
    // Another realm's typed arrays' find or join (a node:vm context) reads as native and is not this realm's; on a plain
    // array it throws a TypeError, as main's draw does. So does this realm's once Uint8Array is gone.
    "another realm's typed arrays' find as the arrays' find, before load": ['Array.prototype.find = Object.getPrototypeOf(vm.runInNewContext("Uint8Array").prototype).find;', '', false],
    "another realm's typed arrays' join as the arrays' join, before load": ['Array.prototype.join = Object.getPrototypeOf(vm.runInNewContext("Uint8Array").prototype).join;', '', false],
    "the typed arrays' find, then Uint8Array taken off, before load": ['Array.prototype.find = Object.getPrototypeOf(Uint8Array.prototype).find; delete globalThis.Uint8Array;', '', false],
    // Another realm's own Array find and join act as this realm's: the table may answer.
    "another realm's Array find and join, before load": ['{ const P = vm.runInNewContext("Array.prototype"); Array.prototype.find = P.find; Array.prototype.join = P.join; }', '', false],
    // A helper this file reads at load that throws when called: the file loads, and the draw asks find, unbroken.
    'Object.create that throws, before load': ['Object.create = () => { throw new Error("no create"); };', '', false],
    'Object.getOwnPropertyNames that throws, before load': ['Object.getOwnPropertyNames = () => { throw new Error("no names"); };', '', false],
    'Object.getPrototypeOf that throws, before load': ['{ const p = Object.getPrototypeOf; Object.getPrototypeOf = function getPrototypeOf(o) { if (G.__boom) throw new Error("no proto"); return p(o); }; }', 'G.__boom = true;', false],
    'nothing changed': ['', '', false],
  };
  for (const [what, [before, install, logs, model = MODEL]] of Object.entries(cases)) {
    let r;
    try { r = child(before, install, model); } catch (e) { say(`${what}: the child Node failed: ${String(e?.stderr || e?.message).slice(0, 400)}`); continue; }
    if (!r.same) say(`${what}: got ${j(r.got)}, want ${j(r.want)}`);
    if (logs && !r.want.reads.length && !r.want.threw) say(`${what}: main logged no read`);
  }
};
