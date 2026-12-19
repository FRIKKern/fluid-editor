// scripts/cases/chrome/changes-view-rings-linear.mjs: Changes (changes-view.js) finds each ringed block once. paint found
// every added, moved or edited block with a find over the section's blocks, so a section of many such blocks took time
// with the square of its blocks: 16,000 added blocks about 0.6 s, 40,000 about 6 s each time Changes drew. The blocks are
// now read once into a map of each id's first block; anything unusual is read by find as before.
// The checks run in child Node processes: Changes keeps its on/off state in the module, one row patches
// Array.prototype.find and one sets Object.prototype.value, and two children put a getter on Array.prototype.find
// before changes-view.js is imported (one that returns find, one that throws): the import must not read it. The child compares the new paint with main's: main's is this same file with its one lookup line
// put back as main wrote it, so both run the same diff, the same DOM calls and the same callbacks. Every DOM call, view()
// call, getter read and thrown error is logged in order and the logs compared with isDeepStrictEqual (Object.is on ids).
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';

const ME = fileURLToPath(import.meta.url);
const SRC = new URL('../../../app/src/changes-view.js', import.meta.url);
const MAIN_LINE = '      const area = (id) => { const l = s.blocks.find((b) => b.id === id)?.layout?.[view()]; return l && !l.hidden ? l.area : null; };';
const NEW_LINE = '      const area = (id) => { const l = blockOf(id)?.layout?.[view()]; return l && !l.hidden ? l.area : null; };';

// Modes: 'main' (every row below), 'find-getter' and 'find-getter-throws' (a getter on Array.prototype.find set before
// changes-view.js is imported, each in a child of its own).
export default ({ errors }) => {
  for (const mode of ['main', 'find-getter', 'find-getter-throws']) {
    let out;
    try {
      out = execFileSync(process.execPath, [ME], { env: { ...process.env, CHANGES_VIEW_RINGS_CHILD: mode }, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', maxBuffer: 1 << 26, timeout: 120000 });
    } catch (e) {
      errors.push(`changes view rings linear (${mode}): the child failed: ${String(e.stderr || e.message).replace(/data:text\/javascript\S*/g, 'data:…').slice(0, 600)}`);
      continue;
    }
    const got = JSON.parse(out.trim().split('\n').at(-1));
    for (const m of got.errors) errors.push(`changes view rings linear (${mode}): ${m}`);
    if (!got.done) errors.push(`changes view rings linear (${mode}): the child did not finish`);
  }
};

async function child(mode) {
  const errs = [], say = (m) => errs.push(m);
  // A getter on Array.prototype.find, set before either module is imported. Each read is logged in the running row's log;
  // in find-getter-throws every read throws. main reads it only at a lookup, so the import must not read it.
  let sink = null;
  if (mode !== 'main') {
    const native = Array.prototype.find, throws = mode === 'find-getter-throws';
    Object.defineProperty(Array.prototype, 'find', { configurable: true, get() {
      sink?.push(['find getter', this === Array.prototype ? 'prototype' : 'array']);
      if (throws) throw new Error('find getter');
      return native;
    } });
  }
  const text = readFileSync(SRC, 'utf8');
  // main's module: this file with main's lookup line (on main itself, the file as it is).
  let mainText;
  if (text.includes(MAIN_LINE)) mainText = text;
  else if (text.split(NEW_LINE).length === 2) mainText = text.replace(NEW_LINE, MAIN_LINE);
  else { say('changes-view.js holds neither main\'s lookup line nor the new one once'); mainText = null; }
  const abs = (t) => t.replace(/from '\.\/([\w-]+\.js)'/g, (_, f) => `from '${new URL(`../../../app/src/${f}`, import.meta.url).href}'`);
  const load = (t, tag) => import(`data:text/javascript;charset=utf-8,${encodeURIComponent(`${abs(t)}\n// ${tag}`)}`);
  const NEW = await load(text, 'new'), MAIN = mainText ? await load(mainText, 'main') : null;
  if (!MAIN) { console.log(JSON.stringify({ errors: errs, done: true })); return; }

  // Changes starts off for every run: a run that threw may have left it on (toggle sets it before it paints).
  const off = (mod) => {
    if (mod.changesShown()) mod.bindChanges({ saved: () => '{}', sections: () => [], view: () => 'desktop', fe: () => null, preview: () => false, button: null }).toggle();
    if (mod.changesShown()) say('Changes could not be switched off');
  };
  // A grid host and document that log every call; a ring is logged as it is appended.
  const run = (mod, make, { restore = false, viewName = 'desktop' } = {}) => {
    off(mod);
    const log = [], { sections, saved } = make(log);
    sink = log;
    const el = () => {
      const e = { dataset: {}, style: {}, attrs: {} };
      e.setAttribute = (k, v) => { log.push(['attr', e.dataset.for, k, v]); };
      e.addEventListener = (t) => { log.push(['listen', e.dataset.for, t]); };
      return e;
    };
    const doc = { createElement: (t) => { log.push(['create', t]); return el(); } };
    const host = { ownerDocument: doc, querySelectorAll: () => [], append: (e) => { log.push(['append', e.className, e.dataset.for, e.style.gridArea]); } };
    try {
      const api = mod.bindChanges({
        saved: () => saved, sections: () => sections, view: () => { log.push(['view']); return viewName; },
        fe: (sid) => { log.push(['fe', sid]); return host; }, preview: () => false, button: null,
        restore: restore ? (sid, id) => log.push(['restore', sid, id]) : null,
      });
      log.push(['on', api.toggle()]);
      api.redraw();
      log.push(['off', api.toggle()]);
    } catch (e) { log.push(['threw', e?.constructor?.name, String(e?.message)]); }
    sink = null;
    return log;
  };
  const same = (what, make, opts) => {
    const a = run(NEW, make, opts), b = run(MAIN, make, opts);
    if (!isDeepStrictEqual(a, b)) {
      let k = 0; while (k < a.length && isDeepStrictEqual(a[k], b[k])) k++;
      say(`${what}: differs from main at call ${k}: ${JSON.stringify(a[k]) ?? 'end'} vs ${JSON.stringify(b[k]) ?? 'end'}`);
    }
    return a;
  };
  const appended = (log) => log.filter((x) => x[0] === 'append').map((x) => x.slice(1));
  const plain = (sections, saved = { sections: [] }) => () => ({ sections, saved: JSON.stringify(saved) });
  const area = (r, c = 1) => ({ area: [r, c, r + 1, c + 4] });

  if (mode !== 'main') {
    const getterId = (log, id, r) => { const b = { layout: { desktop: area(r) } }; Object.defineProperty(b, 'id', { get() { log.push(['id', id]); return id; }, enumerable: true }); return b; };
    const rows = {
      'all added': () => plain([{ id: 's1', blocks: [{ id: 'a', layout: { desktop: area(1) } }, { id: 'a', layout: { desktop: area(2) } }, { id: NaN, layout: { desktop: area(3) } }, { id: 'b', layout: { desktop: area(4) } }] }])(),
      'moved and edited': () => plain([{ id: 's1', blocks: [{ id: 'm', layout: { desktop: area(5) } }, { id: 'e', text: 'new', layout: { desktop: area(2) } }] }],
        { sections: [{ id: 's1', blocks: [{ id: 'm', layout: { desktop: area(1) } }, { id: 'e', text: 'old', layout: { desktop: area(2) } }, { id: 'r', layout: { desktop: area(9) } }] }] })(),
      'id getters': (log) => plain([{ id: 's1', blocks: [getterId(log, 'g', 1), { id: 'p', layout: { desktop: area(2) } }] }])(),
    };
    let reads = 0;
    for (const [what, make] of Object.entries(rows)) for (const restore of [false, true]) {
      const log = same(`${what}${restore ? ', restore' : ''}`, make, { restore });
      reads += log.filter((x) => x[0] === 'find getter').length;
    }
    if (!reads) say('the find getter was never read: the rows do not reach a lookup');
    console.log(JSON.stringify({ errors: errs, done: true }));
    return;
  }

  // 1. Small sections with their rings written out.
  {
    const blocks = [
      { id: 'a', layout: { desktop: area(1) } }, { id: 'a', layout: { desktop: area(9) } }, // the first 'a' rings, twice
      { id: NaN, layout: { desktop: area(2) } }, // find never finds NaN: no ring
      { id: 0, layout: { desktop: area(3) } }, { id: -0, layout: { desktop: area(4) } }, // -0 === 0: the first, twice
      { id: 1, layout: { desktop: area(5) } }, { id: '1', layout: { desktop: area(6) } },
      { id: 'h', layout: { desktop: { ...area(7), hidden: true } } }, { id: 'p', layout: { mobile: area(8) } },
      { id: 's', layout: { desktop: { area: '1 / 1 / 2 / 5' } } }, { id: 'z', layout: { desktop: area(10, 3) } },
    ];
    const log = same('small section, all added', plain([{ id: 's1', blocks }]));
    const want = [
      ['a', '1 / 1 / 2 / 5'], ['a', '1 / 1 / 2 / 5'], [0, '3 / 1 / 4 / 5'], [-0, '3 / 1 / 4 / 5'],
      [1, '5 / 1 / 6 / 5'], ['1', '6 / 1 / 7 / 5'], ['z', '10 / 3 / 11 / 7'],
    ];
    const rings = appended(log);
    const on = rings.slice(0, rings.length / 2);
    if (rings.length !== 2 * want.length || !on.every((r, k) => r[0] === 'fe-change-ring is-added' && Object.is(r[1], want[k][0]) && r[2] === want[k][1]))
      say(`small section rings: ${JSON.stringify(on.map((r) => [String(r[1]), r[2]]))}`);
    if (!Object.is(on[3]?.[1], -0)) say('the -0 ring is not for -0');
  }
  {
    // Added, moved, edited and removed in one section, with a Save that holds a section of the same id.
    const saved = { sections: [{ id: 's1', blocks: [
      { id: 'm', text: 'x', layout: { desktop: area(1) } }, { id: 'e', text: 'old', layout: { desktop: area(2) } },
      { id: 'r', text: 'gone', layout: { desktop: area(3) } }, { id: 'r2', layout: { desktop: area(20) } },
    ] }] };
    const now = [{ id: 's1', blocks: [
      { id: 'n', layout: { desktop: area(4) } }, { id: 'm', text: 'x', layout: { desktop: area(5) } },
      { id: 'e', text: 'new', layout: { desktop: area(2) } }, { id: 'over', text: 'y', layout: { desktop: area(3) } },
    ] }];
    const log = same('added, moved, edited, removed', plain(now, saved), { restore: true });
    const on = appended(log).slice(0, 5).map((r) => r.join(' | '));
    const want = ['fe-change-ring is-added | n | 4 / 1 / 5 / 5', 'fe-change-ring is-added | over | 3 / 1 / 4 / 5', 'fe-change-ring is-moved | m | 5 / 1 / 6 / 5',
      'fe-change-ring is-edited | e | 2 / 1 / 3 / 5', 'fe-change-removed | r | 3 / 1 / 4 / 5'];
    if (!isDeepStrictEqual(on, want)) say(`mixed section rings: ${JSON.stringify(on)}`);
    if (!log.some((x) => x[0] === 'listen' && x[1] === 'r2')) say('the removed r2 box with nothing on it cannot be pressed');
    if (log.some((x) => x[0] === 'listen' && x[1] === 'r')) say('the removed r box under a block can be pressed');
    same('added, moved, edited, removed, mobile view', plain(now, saved), { restore: true, viewName: 'mobile' });
  }

  // 2. Shapes read by find as before: getters (each read logged), holes, accessor elements, subclasses, own find,
  // non-object blocks, null, a section with a blocks getter. Logs and errors must match main's call for call.
  const getterBlock = (log, id, r) => { const b = { layout: { desktop: area(r) } }; Object.defineProperty(b, 'id', { get() { log.push(['id', id]); return id; }, enumerable: true }); return b; };
  const shapes = {
    'id getters': (log) => plain([{ id: 's1', blocks: [getterBlock(log, 'a', 1), getterBlock(log, 'b', 2), getterBlock(log, 'a', 3)] }])(),
    'one id getter among plain blocks': (log) => plain([{ id: 's1', blocks: [{ id: 'x', layout: { desktop: area(1) } }, getterBlock(log, 'y', 2), { id: 'z', layout: { desktop: area(3) } }] }])(),
    'id on the prototype': () => plain([{ id: 's1', blocks: [Object.create({ id: 'p' }, { layout: { value: { desktop: area(1) }, enumerable: true } }), { id: 'q', layout: { desktop: area(2) } }] }])(),
    'a block with a class': () => { class B { constructor(id, r) { this.id = id; this.layout = { desktop: area(r) }; } } return plain([{ id: 's1', blocks: [new B('a', 1), new B('b', 2)] }])(); },
    'a null-prototype block': () => plain([{ id: 's1', blocks: [Object.assign(Object.create(null), { id: 'n', layout: { desktop: area(1) } }), { id: 'm', layout: { desktop: area(2) } }] }])(),
    'a hole': () => plain([{ id: 's1', blocks: [{ id: 'a', layout: { desktop: area(1) } }, , { id: 'b', layout: { desktop: area(2) } }] }])(),
    'a null block': () => plain([{ id: 's1', blocks: [{ id: 'a', layout: { desktop: area(1) } }, null] }])(),
    'number and string blocks': () => plain([{ id: 's1', blocks: [{ id: 'a', layout: { desktop: area(1) } }, 7, 'w', { id: undefined, layout: { desktop: area(2) } }] }])(),
    'an accessor element': (log) => { const blocks = [{ id: 'a', layout: { desktop: area(1) } }, { id: 'b', layout: { desktop: area(2) } }]; const b1 = blocks[1]; Object.defineProperty(blocks, 1, { get() { log.push(['el', 1]); return b1; }, enumerable: true }); return plain([{ id: 's1', blocks }])(); },
    'an Array subclass': (log) => { class L extends Array { find(f) { log.push(['find']); return super.find(f); } } const blocks = L.from([{ id: 'a', layout: { desktop: area(1) } }, { id: 'b', layout: { desktop: area(2) } }]); return plain([{ id: 's1', blocks }])(); },
    'an own find': (log) => { const blocks = [{ id: 'a', layout: { desktop: area(1) } }, { id: 'b', layout: { desktop: area(2) } }]; blocks.find = function (f) { log.push(['own find']); return Array.prototype.find.call(this, f); }; return plain([{ id: 's1', blocks }])(); },
    'a blocks getter': (log) => { const blocks = [{ id: 'a', layout: { desktop: area(1) } }, { id: 'b', layout: { desktop: area(2) } }]; const s = { id: 's1' }; Object.defineProperty(s, 'blocks', { get() { log.push(['blocks']); return blocks; }, enumerable: true }); return plain([s])(); },
    'a layout getter': (log) => { const b = { id: 'a' }; Object.defineProperty(b, 'layout', { get() { log.push(['layout']); return { desktop: area(1) }; }, enumerable: true }); return plain([{ id: 's1', blocks: [b, { id: 'c', layout: { desktop: area(2) } }] }])(); },
    'NaN and -0 ids, moved': () => plain([{ id: 's1', blocks: [{ id: NaN, layout: { desktop: area(1) } }, { id: -0, layout: { desktop: area(2) } }, { id: 0, layout: { desktop: area(3) } }] }],
      { sections: [{ id: 's1', blocks: [{ id: NaN, layout: { desktop: area(9) } }, { id: 0, layout: { desktop: area(8) } }] }] })(),
    'a section twice': () => plain([{ id: 's1', blocks: [{ id: 'a', layout: { desktop: area(1) } }] }, { id: 's1', blocks: [{ id: 'b', layout: { desktop: area(2) } }] }])(),
    'blocks not an array': () => plain([{ id: 's1', blocks: { 0: { id: 'a' }, length: 1 } }])(),
    'no sections': () => plain([])(),
  };
  for (const [what, make] of Object.entries(shapes)) same(what, (log) => make(log));
  // Array.prototype.find changed after load: both call it once per lookup.
  {
    const had = Object.getOwnPropertyDescriptor(Array.prototype, 'find');
    let calls = 0;
    Object.defineProperty(Array.prototype, 'find', { ...had, value: function find(f) { calls++; return had.value.call(this, f); } });
    try {
      const make = () => plain([{ id: 's1', blocks: [{ id: 'a', layout: { desktop: area(1) } }, { id: 'b', layout: { desktop: area(2) } }] }])();
      calls = 0; same('a patched Array.prototype.find', make);
      const both = calls; calls = 0; run(MAIN, make); const mainCalls = calls; calls = 0; run(NEW, make);
      if (calls !== mainCalls || both !== 2 * mainCalls) say(`a patched Array.prototype.find is called ${calls} times, main ${mainCalls}`);
    } finally { Object.defineProperty(Array.prototype, 'find', had); }
    if (Array.prototype.find !== had.value) say('Array.prototype.find was not put back');
  }
  // A value on Object.prototype: a getter's descriptor then answers 'value' in it, but the id is still a getter.
  {
    const make = (log) => {
      const g = { layout: { desktop: area(2) } };
      Object.defineProperty(g, 'id', { __proto__: null, get() { log.push(['id', 'g']); return 'g'; }, enumerable: true });
      return plain([{ id: 's1', blocks: [{ id: 'x', layout: { desktop: area(1) } }, g, { id: 1, layout: { desktop: area(3) } }] }])();
    };
    Object.prototype.value = 1;
    let log;
    try { log = same('Object.prototype.value = 1 with an id getter', make); } finally { delete Object.prototype.value; }
    if ('value' in {}) say('Object.prototype.value was not taken off');
    const on = appended(log).slice(0, 3).map((r) => [r[1], r[2]]);
    if (!isDeepStrictEqual(on, [['x', '1 / 1 / 2 / 5'], ['g', '2 / 1 / 3 / 5'], [1, '3 / 1 / 4 / 5']])) say(`Object.prototype.value rings: ${JSON.stringify(on)}`);
  }

  // 3. Seeded random pages: duplicate, NaN, -0, number and string ids, hidden and missing layouts, odd areas, both views.
  let seed = 0x2468ace1;
  const rnd = (n) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed % n; };
  const ID = () => [`b${rnd(30)}`, `b${rnd(30)}`, rnd(20), NaN, -0, 0, '0', 'NaN', `b${rnd(30)}`][rnd(9)];
  const lay = () => { const r = rnd(10); if (r === 0) return undefined; const one = () => (rnd(6) ? { area: rnd(8) ? [1 + rnd(20), 1 + rnd(20), 2 + rnd(20), 2 + rnd(20)] : ['x', 2], ...(rnd(7) ? {} : { hidden: true }), ...(rnd(4) ? {} : { z: rnd(3) }) } : undefined); return { desktop: one(), mobile: one() }; };
  const block = () => { const b = { id: ID(), text: `t${rnd(3)}` }; const l = lay(); if (l) b.layout = l; return b; };
  const page = () => Array.from({ length: 1 + rnd(4) }, () => ({ id: `s${rnd(4)}`, blocks: Array.from({ length: rnd(25) }, block), ...(rnd(5) ? {} : { look: rnd(2) }) }));
  let compared = 0, ringed = 0;
  for (let k = 0; k < 3000; k++) {
    const now = page(), saved = rnd(4) ? { sections: page() } : { sections: [] }, viewName = rnd(2) ? 'desktop' : 'mobile';
    // JSON.stringify writes NaN and -0 as null and 0 in the Save, as the editor's Save does.
    const log = same(`random page ${k}`, plain(now, saved), { restore: !!rnd(2), viewName });
    compared++;
    if (appended(log).some((r) => r[0].startsWith('fe-change-ring'))) ringed++;
    if (errs.length > 20) break;
  }
  if (compared < 3000 || ringed < 2000) say(`only ${compared} random pages compared, ${ringed} with rings`);

  // 4. Time: 40,000 added blocks, and 30,000 moved and 30,000 edited ones (main: about 6 s, 3.5 s and 3.5 s).
  const timed = (what, make, want, budget) => {
    const { sections, saved } = make();
    const host = { ownerDocument: { createElement: () => ({ dataset: {}, style: {} }) }, querySelectorAll: () => [], append() {} };
    off(NEW);
    let rings = 0;
    host.append = () => { rings++; };
    const api = NEW.bindChanges({ saved: () => saved, sections: () => sections, view: () => 'desktop', fe: () => host, preview: () => false, button: null });
    const t = performance.now(); api.toggle(); const ms = performance.now() - t; api.toggle();
    if (rings !== want) say(`${what}: ${rings} rings drawn, want ${want}`);
    if (ms > budget) say(`${what} took ${Math.round(ms)} ms (over ${budget})`);
  };
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  timed('40,000 added blocks', () => plain([{ id: 's1', blocks: many(40000, (i) => ({ id: `b${i}`, layout: { desktop: area(i + 1) } })) }])(), 40000, 1500);
  timed('30,000 moved blocks', () => plain([{ id: 's1', blocks: many(30000, (i) => ({ id: `b${i}`, layout: { desktop: area(i + 2) } })) }],
    { sections: [{ id: 's1', blocks: many(30000, (i) => ({ id: `b${i}`, layout: { desktop: area(i + 1) } })) }] })(), 30000, 1500);
  timed('30,000 edited blocks', () => plain([{ id: 's1', blocks: many(30000, (i) => ({ id: `b${i}`, text: 'new', layout: { desktop: area(i + 1) } })) }],
    { sections: [{ id: 's1', blocks: many(30000, (i) => ({ id: `b${i}`, text: 'old', layout: { desktop: area(i + 1) } })) }] })(), 30000, 1500);

  console.log(JSON.stringify({ errors: errs, done: true }));
}

const MODE = process.env.CHANGES_VIEW_RINGS_CHILD;
if (['main', 'find-getter', 'find-getter-throws'].includes(MODE) && process.argv[1] === ME) await child(MODE);
