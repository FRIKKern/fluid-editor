// scripts/cases/chrome/phone-overlaps-linear.mjs: whether a section's blocks overlap on the phone (phone-order.js
// phoneOverlaps, read after each phone edit) is answered in n log n, or n log² n where areas are turned round on the
// rows. Every pair was read and every block copied the rest
// of the list, so a stack with no overlap, the usual answer, grew with the square of its blocks: 20,000 took about 1 s,
// 40,000 about 5 s, 60,000 about 10 s. Now every drawn section gives main's answer, main's error and main's getter calls;
// with Array.prototype's some or slice, Array's species or constructor swapped before or after the file loads, every swapped
// built-in is called as main calls it; with globalThis, Reflect, Function.prototype.toString, Object.getOwnPropertyDescriptor
// or the typed arrays gone, throwing, lying or from another realm before load the file still loads and answers as main.
// Loading the file calls Function.prototype.toString only as main's lines do (8 times), and no descriptor's get or value
// is read through Object.prototype; a stand-in species key, a block whose Proxy reads otherwise than its descriptors say,
// and areas with no width, no height or turned round (one, a tenth or all of 60,000) all answer as main, in n log n
// (n log² n for those turned round on the rows). A Proxy over the list that reads otherwise than its descriptors answers
// as main too, as does one whose length is not a whole number (2.5, Object(2), '2.5'), and one that throws leaves the
// sweep on for the next call.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { phoneOverlaps } from '../../../app/src/phone-order.js';

const ORDER = new URL('../../../app/src/phone-order.js', import.meta.url).href;
// phoneOverlaps as main has it: what the new one must match. Text, so a child Node process can make it too.
const OLD_SOURCE = `(() => {
  const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  return function phoneOverlaps(s) {
    const all = s.blocks;
    return all.some((b, k) => all.slice(k + 1).some((o) => overlaps(b.layout.mobile.area, o.layout.mobile.area)));
  };
})()`;
const oldOverlaps = (0, eval)(OLD_SOURCE);
const outcome = (fn) => { try { return { ok: fn() }; } catch (e) { return { throws: `${e?.constructor?.name}: ${e?.message}` }; } };
const section = (areas) => ({ blocks: areas.map((area, i) => ({ id: `b${i}`, layout: { mobile: { area } } })) });

// A seeded random, so a failing draw comes back the same.
const random = (seed) => () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };

// The child processes: code run before or after phone-order.js loads, then main's or the new phoneOverlaps on a fixed set
// of sections; the answers and every logged built-in call as JSON.
const childCode = (which, before, after) => `
const G = globalThis, calls = [];
const say = (s) => { const d = Object.create(null); d.value = s; d.writable = true; d.enumerable = true; d.configurable = true; Object.defineProperty(calls, calls.length, d); };
${before}
const fn = ${JSON.stringify(which)} === 'new' ? (await import(${JSON.stringify(ORDER)})).phoneOverlaps : (0, eval)(${JSON.stringify(OLD_SOURCE)});
${after}
const sec = (areas) => ({ blocks: areas.map((area, i) => ({ id: 'b' + i, layout: { mobile: { area } } })) });
const sections = [
  sec([[1, 2, 3, 10], [3, 2, 5, 10], [5, 2, 7, 10]]),
  sec([[1, 2, 3, 10], [3, 2, 5, 10], [4, 5, 6, 8]]),
  sec([[1, 2, 3, 6], [1, 6, 3, 10]]),
  sec([]),
  sec([[1, 2, 2, 10]]),
];
const out = [];
for (const s of sections) { try { out.push(fn(s)); } catch (e) { out.push(String(e && e.constructor && e.constructor.name) + ': ' + String(e && e.message)); } }
process.stdout.write(JSON.stringify({ out, calls }));
`;
const child = (which, before = '', after = '') => {
  try { return execFileSync(process.execPath, ['--input-type=module', '-e', childCode(which, before, after)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { return `child failed: ${e.stderr || e.message}`; }
};
// A built-in swapped for one that logs each call (what it is called on and with) and then runs the one it replaced.
const wrap = (where, key, label) => `{ const o = ${where}, k = ${key}, f = o[k]; let busy = false;
  Object.defineProperty(o, k, { value: function (...a) { if (!busy) { busy = true; try { say(${JSON.stringify(label)} + ' ' + JSON.stringify(Array.isArray(this) ? this.length : typeof this) + ' ' + a.length); } catch { say(${JSON.stringify(label)}); } busy = false; } return Reflect.apply(f, this, a); }, writable: true, configurable: true }); }`;
const SPECIES_LOG = `{ const d = Object.getOwnPropertyDescriptor(Array, Symbol.species), g = d.get; Object.defineProperty(Array, Symbol.species, { get() { say('species'); return Reflect.apply(g, this, []); }, configurable: true }); }`;
const SWAPS = {
  some: wrap('Array.prototype', "'some'", 'some'),
  slice: wrap('Array.prototype', "'slice'", 'slice'),
  'the species getter': SPECIES_LOG,
  'Array.prototype.constructor': `{ const A = Array; class LogArray extends A { constructor(...a) { super(...a); say('new ' + a.length); } } Object.defineProperty(Array.prototype, 'constructor', { value: LogArray, writable: true, configurable: true }); }`,
};
// Gone, throwing, lying or from another realm before phone-order.js loads: the file must load and answer as main.
const OTHER_REALM = "const vm = await import('node:vm');";
const BEFORE_ONLY = {
  'globalThis gone': "Reflect.deleteProperty(globalThis, 'globalThis');",
  'globalThis a throwing getter': "Object.defineProperty(globalThis, 'globalThis', { get() { throw new Error('no globalThis'); }, configurable: true });",
  'Reflect gone': "Reflect.deleteProperty(globalThis, 'Reflect');",
  'Function.prototype.toString throwing': "Function.prototype.toString = function () { throw new Error('no source'); };",
  'Object.getOwnPropertyDescriptor lying': "{ const f = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = (o, k) => (k === 'some' ? undefined : f(o, k)); }",
  'Float64Array from another realm': `${OTHER_REALM} globalThis.Float64Array = vm.runInNewContext('Float64Array');`,
  'Int32Array from another realm': `${OTHER_REALM} globalThis.Int32Array = vm.runInNewContext('Int32Array');`,
  'Float64Array.prototype with a numbered getter': "Object.defineProperty(Float64Array.prototype, '0', { get() { say('f64 0'); return 0; }, configurable: true });",
  'Symbol gone': "Reflect.deleteProperty(globalThis, 'Symbol');",
};
// Swaps made after the file loads that the new code must see through or not use at all.
const AFTER_ONLY = {
  'Object.create throwing': "Object.create = () => { throw new Error('no create'); };",
  'Object.getOwnPropertyDescriptor throwing': "Object.getOwnPropertyDescriptor = () => { throw new Error('no descriptor'); };",
  'numbered getters and setters on Array.prototype and Object.prototype': "for (const o of [Array.prototype, Object.prototype]) for (const k of ['0', '1', '2', '3']) Object.defineProperty(o, k, { get() { say('get ' + k); }, set(v) { say('set ' + k); }, configurable: true });",
  'Float64Array and Int32Array from another realm': `${OTHER_REALM} globalThis.Float64Array = vm.runInNewContext('Float64Array'); globalThis.Int32Array = vm.runInNewContext('Int32Array');`,
};

export default ({ errors }) => {
  const say = (what) => errors.push(`phone overlaps linear: ${what}`);

  // Time: tall phone stacks of 40,000 to 60,000 blocks, each answered well under a second (main: about 5 s and 10 s).
  {
    const budget = (label, areas, want) => {
      const s = section(areas), t = performance.now(), got = phoneOverlaps(s), ms = performance.now() - t;
      if (got !== want) say(`${label}: answered ${got}, want ${want}`);
      if (ms > 1500) say(`${label} took ${ms.toFixed(0)} ms (want under 1500)`);
    };
    budget('60,000 blocks one under the other', Array.from({ length: 60000 }, (_, i) => [1 + 2 * i, 2, 3 + 2 * i, 10]), false);
    budget('50,000 blocks in two columns, touching', Array.from({ length: 50000 }, (_, i) => (i % 2 ? [1 + i, 6, 2 + i, 10] : [1 + i, 2, 2 + i, 6])), false);
    const last = Array.from({ length: 40000 }, (_, i) => [1 + 3 * i, 2, 4 + 3 * i, 10]);
    last.push([last.at(-1)[0] + 1, 4, last.at(-1)[2] + 1, 6]);
    budget('40,000 blocks and one more over the last', last, true);
    budget('40,000 blocks in a shuffled order, NaN rows between', Array.from({ length: 40000 }, (_, i) => (i % 5 === 4 ? [NaN, 2, NaN, 10] : [1 + 2 * ((i * 7919) % 40000), 2, 3 + 2 * ((i * 7919) % 40000), 10])), false);
  }

  // Drawn sections against main's: answers and errors alike.
  {
    const rnd = random(20261219);
    const pick = (list) => list[Math.floor(rnd() * list.length)];
    const odd = [NaN, Infinity, -Infinity, 0, -0, 0.5, 2.25, -3];
    const num = () => (rnd() < 0.08 ? pick(odd) : Math.floor(rnd() * 12) + (rnd() < 0.1 ? 0.5 : 0));
    let bad = 0;
    for (let round = 0; round < 4000 && bad < 3; round++) {
      const n = Math.floor(rnd() * 14);
      const areas = [];
      for (let i = 0; i < n; i++) {
        const r0 = num(), c1 = num(), tall = rnd() < 0.85;
        // Mostly areas that start before they end; some with no height or width, or turned round, which the sweep reads too.
        areas.push(tall ? [r0, c1, r0 + 1 + Math.floor(rnd() * 4), c1 + 1 + Math.floor(rnd() * 5)] : [r0, c1, num(), num()]);
      }
      const got = outcome(() => phoneOverlaps(section(areas))), want = outcome(() => oldOverlaps(section(areas)));
      if (!isDeepStrictEqual(got, want)) { bad++; say(`drawn section ${JSON.stringify(areas)}: ${JSON.stringify(got)}, main ${JSON.stringify(want)}`); }
    }
  }

  // Odd sections: holes, one block twice, getters (their calls logged), keys named __proto__, layouts read through a
  // prototype, missing or null parts, areas not four numbers, lists that are not plain arrays.
  {
    const log = [];
    const getterBlocks = () => {
      const b = { id: 7, layout: { mobile: {} } };
      Object.defineProperty(b.layout.mobile, 'area', { get() { log.push('area'); return [1, 2, 3, 10]; }, enumerable: true });
      return [{ id: 1, layout: { mobile: { area: [3, 2, 5, 10] } } }, b, { id: null, layout: { mobile: { area: [5, 2, 7, 10] } } }];
    };
    const same = { id: 's', layout: { mobile: { area: [1, 2, 3, 10] } } };
    const holey = [{ layout: { mobile: { area: [1, 2, 3, 10] } } }];
    holey[2] = { layout: { mobile: { area: [3, 2, 5, 10] } } };
    const viaProto = Object.create({ layout: { mobile: { area: [1, 2, 3, 10] } } });
    const proto = JSON.parse('[{"__proto__": {"layout": {"mobile": {"area": [1, 2, 3, 10]}}}, "layout": {"mobile": {"area": [2, 3, 4, 9]}}}, {"layout": {"mobile": {"area": [3, 2, 5, 10], "__proto__": 1}}}]');
    const arrayLike = { length: 2, 0: same, 1: same, some(f) { log.push('own some'); return Array.prototype.some.call(this, f); }, slice(k) { log.push('own slice'); return Array.prototype.slice.call(this, k); } };
    const ownSome = [same, { layout: { mobile: { area: [5, 2, 6, 10] } } }];
    ownSome.some = function (f) { log.push('array own some'); return Array.prototype.some.call(this, f); };
    const cases = {
      'a hole between two': holey,
      'one block twice': [same, same],
      'a getter on an area': null,
      'a layout read through a prototype': [viaProto, { layout: { mobile: { area: [2, 2, 4, 10] } } }],
      'keys named __proto__': proto,
      'a block undefined': [same, undefined],
      'a block null first': [null, same],
      'a phone layout missing': [{ layout: {} }, same],
      'an area of three numbers': [{ layout: { mobile: { area: [1, 2, 3] } } }, same],
      'an area of strings': [{ layout: { mobile: { area: ['1', '2', '3', '10'] } } }, { layout: { mobile: { area: [2, 2, 4, 10] } } }],
      'an area of null and undefined': [{ layout: { mobile: { area: [null, undefined, 3, 10] } } }, same],
      'an area that is a string': [{ layout: { mobile: { area: '1234' } } }, same],
      'NaN, 0 and -0': [{ layout: { mobile: { area: [-0, 0, 1, 1] } } }, { layout: { mobile: { area: [0, -0, NaN, 1] } } }, { layout: { mobile: { area: [0.5, 0.5, 1, 1] } } }],
      'a list that is not an array': arrayLike,
      'an array with its own some': ownSome,
      'blocks a string': 'ab',
      'blocks missing': undefined,
    };
    for (const [label, blocks] of Object.entries(cases)) {
      const make = () => ({ blocks: label === 'a getter on an area' ? getterBlocks() : blocks });
      log.length = 0;
      const got = outcome(() => phoneOverlaps(make())), gotLog = [...log];
      log.length = 0;
      const want = outcome(() => oldOverlaps(make())), wantLog = [...log];
      if (!isDeepStrictEqual(got, want) || !isDeepStrictEqual(gotLog, wantLog)) say(`${label}: ${JSON.stringify(got)} ${JSON.stringify(gotLog)}, main ${JSON.stringify(want)} ${JSON.stringify(wantLog)}`);
    }
    if (!isDeepStrictEqual(outcome(() => phoneOverlaps(null)), outcome(() => oldOverlaps(null)))) say('no section: not main\'s error');
  }

  // Built-ins swapped, gone or lying, in child Node processes: the same answers and the same logged calls as main's.
  {
    const base = child('old');
    let want;
    try { want = JSON.parse(base); } catch { say(`main's child: ${base.slice(0, 300)}`); return; }
    if (!isDeepStrictEqual(want.out, [false, true, false, false, false])) say(`main's child answered ${JSON.stringify(want.out)}`);
    const same = (label, before, after) => {
      const a = child('old', before, after), b = child('new', before, after);
      let x, y;
      try { x = JSON.parse(a); } catch { say(`${label}, main: ${a.slice(0, 300)}`); return; }
      try { y = JSON.parse(b); } catch { say(`${label}: ${b.slice(0, 300)}`); return; }
      if (!isDeepStrictEqual(y, x)) say(`${label}: ${JSON.stringify(y).slice(0, 300)}, main ${JSON.stringify(x).slice(0, 300)}`);
      return x;
    };
    for (const [name, code] of Object.entries(SWAPS)) {
      const before = same(`${name} swapped before load`, code, '');
      if (before && !before.calls.length) say(`${name} swapped before load: main logged no call`);
      same(`${name} swapped after load`, '', code);
    }
    for (const [name, code] of Object.entries(BEFORE_ONLY)) same(`${name} before load`, code, '');
    for (const [name, code] of Object.entries(AFTER_ONLY)) same(`${name} after load`, '', code);
    // The species getter swapped before load and put back after: the sweep stays off, and main's calls are the same.
    same('the species getter swapped before load and put back after', `G.__sp = Object.getOwnPropertyDescriptor(Array, Symbol.species); ${SPECIES_LOG}`, "Object.defineProperty(Array, Symbol.species, G.__sp);");
    // Nothing swapped: a 40,000-block stack in a fresh process is still quick, so the sweep is on there.
    const quick = execFileSync(process.execPath, ['--input-type=module', '-e', `const { phoneOverlaps } = await import(${JSON.stringify(ORDER)});
const s = { blocks: Array.from({ length: 40000 }, (_, i) => ({ layout: { mobile: { area: [1 + 2 * i, 2, 3 + 2 * i, 10] } } })) };
const t = performance.now(), r = phoneOverlaps(s); process.stdout.write(JSON.stringify([r, performance.now() - t]));`], { encoding: 'utf8' });
    const [r, ms] = JSON.parse(quick);
    if (r !== false || ms > 1500) say(`a fresh process: 40,000 blocks answered ${r} in ${ms.toFixed(0)} ms (want false, under 1500)`);
  }
  // Many areas turned round (bottom above top, or right edge left of left edge, or both) take n log n (on the columns) or n log² n (on the rows), each with main's
  // answer: 60,000 all turned on the rows, on the columns or both, a tenth turned among the rest, and turned ones inside
  // one tall block (which meets every one of them). Each 2,000-block slice of them gives main's answer too.
  {
    const shapes = [
      ['60,000 turned round on the rows', (i) => [3 + 2 * i, 2, 1 + 2 * i, 10], false],
      ['60,000 turned round on the columns', (i) => [1 + 2 * i, 10, 3 + 2 * i, 2], false],
      ['60,000 turned round both ways', (i) => [3 + 2 * i, 10, 1 + 2 * i, 2], false],
      ['60,000 with every tenth turned round between two', (i) => (i % 10 ? [1 + 4 * i, 2, 3 + 4 * i, 10] : [3.5 + 4 * i, 2, 3.2 + 4 * i, 10]), false],
      ['60,000 with every tenth turned round inside one', (i) => (i % 10 ? [1 + 4 * i, 2, 3 + 4 * i, 10] : [2.5 + 4 * (i + 1), 3, 1.5 + 4 * (i + 1), 5]), true],
      ['60,000 turned round on the rows and one tall block', (i) => (i === 59999 ? [0, 0, 1e9, 100] : [3 + 2 * i, 2, 1 + 2 * i, 10]), true],
      ['60,000 turned round both ways, every tenth a plain block around the one before', (i) => (i % 10 === 5 ? [2 * (i - 1), 1, 4 + 2 * (i - 1), 11] : [3 + 2 * i, 10, 1 + 2 * i, 2]), true],
    ];
    for (const [label, f, want] of shapes) {
      const areas = Array.from({ length: 60000 }, (_, i) => f(i));
      const t = performance.now(), got = phoneOverlaps(section(areas)), ms = performance.now() - t;
      if (got !== want) say(`${label}: answered ${got}, want ${want}`);
      if (ms > 1500) say(`${label} took ${ms.toFixed(0)} ms (want under 1500)`);
      const slice = areas.slice(0, 2000);
      if (label.includes('tall')) slice.push(areas[59999]);
      if (phoneOverlaps(section(slice)) !== oldOverlaps(section(slice))) say(`${label}: a 2,000-block slice differs from main's`);
    }
    // Drawn sections where a half, a tenth or all of the areas are turned one way or both: main's answers.
    const rnd = random(4219);
    let bad = 0;
    for (let round = 0; round < 3000 && bad < 3; round++) {
      const n = 2 + Math.floor(rnd() * 24), share = [0.1, 0.5, 1][round % 3], way = round % 3;
      const areas = [];
      for (let i = 0; i < n; i++) {
        const r = Math.floor(rnd() * 14) + (rnd() < 0.2 ? 0.5 : 0), c = Math.floor(rnd() * 9);
        let a = [r, c, r + Math.floor(rnd() * 5), c + Math.floor(rnd() * 5)];
        if (rnd() < share) a = way === 0 ? [a[2], a[1], a[0], a[3]] : way === 1 ? [a[0], a[3], a[2], a[1]] : [a[2], a[3], a[0], a[1]];
        areas.push(a);
      }
      const got = phoneOverlaps(section(areas)), want = oldOverlaps(section(areas));
      if (got !== want) { bad++; say(`drawn section with areas turned round ${JSON.stringify(areas)}: ${got}, main ${want}`); }
    }
  }

  // Areas with no width or no height meet others as overlaps has it, and do not slow the sweep: 60,000 stacked blocks
  // and one with no width inside the middle one (overlapping it, as main says: 1 < 6 < 10), or on its edge (not).
  {
    const stack = (extra) => { const a = Array.from({ length: 60000 }, (_, i) => [1 + 2 * i, 2, 3 + 2 * i, 10]); a.push(extra); return a; };
    for (const [label, extra, want] of [
      ['60,000 blocks and one with no width inside one', [60001, 6, 60002, 6], true],
      ['60,000 blocks and one with no width on an edge', [60001, 10, 60002, 10], false],
      ['60,000 blocks and one with no height inside one', [60002, 3, 60002, 5], true],
      ['60,000 blocks and one with no height on a row line', [60001, 3, 60001, 5], false],
      ['60,000 blocks and one turned round over one', [60004, 3, 60000, 5], false],
      ['60,000 blocks and one turned round inside one', [60002.5, 3, 60001.5, 5], true],
    ]) {
      const s = section(stack(extra)), t = performance.now(), got = phoneOverlaps(s), ms = performance.now() - t;
      if (got !== want) say(`${label}: answered ${got}, want ${want}`);
      if (ms > 1500) say(`${label} took ${ms.toFixed(0)} ms (want under 1500)`);
      const small = section([...stack(extra).slice(29990, 30010), extra]);
      if (phoneOverlaps(small) !== oldOverlaps(small)) say(`${label}: 21 blocks of it differ from main's`);
    }
  }

  // A Proxy that reads otherwise than its descriptors say: the old walk runs and gives main's answer.
  {
    const one = { layout: { mobile: { area: [1, 2, 3, 10] } } }, two = { layout: { mobile: { area: [5, 2, 6, 10] } } };
    const list = new Proxy([one, two], { get: (t, k) => (k === '1' ? one : Reflect.get(t, k)) });
    if (phoneOverlaps({ blocks: list }) !== oldOverlaps({ blocks: list }) || oldOverlaps({ blocks: list }) !== true) say(`a Proxy over the list: ${phoneOverlaps({ blocks: list })}, main ${oldOverlaps({ blocks: list })}`);
    const longer = new Proxy([one, two], { get: (t, k) => (k === 'length' ? 3 : k === '2' ? one : Reflect.get(t, k)) });
    if (phoneOverlaps({ blocks: longer }) !== oldOverlaps({ blocks: longer })) say(`a Proxy over the list with another length: ${phoneOverlaps({ blocks: longer })}, main ${oldOverlaps({ blocks: longer })}`);
    // Proxies over the list whose some, slice, or has answer otherwise than the array under them: main's answers.
    const same = { layout: { mobile: { area: [1, 2, 3, 10] } } };
    const traps = {
      'its own some, always true': [[one, two], { get: (t, k) => (k === 'some' ? () => true : Reflect.get(t, k)) }],
      'its own slice, giving the whole list': [[one, two], { get: (t, k) => (k === 'slice' ? () => [one, one] : Reflect.get(t, k)) }],
      'its own constructor': [[one, two], { get: (t, k) => (k === 'constructor' ? undefined : Reflect.get(t, k)) }],
      'has saying place 1 is missing': [[same, same], { has: (t, k) => k !== '1' && Reflect.has(t, k) }],
      'has saying place 0 is missing': [[same, same], { has: (t, k) => k !== '0' && Reflect.has(t, k) }],
    };
    // Lengths that are not an array's: the old walk reads them as main does (some and slice read up to the length as a
    // whole number of it); one that throws in the sweep's reads leaves the sweep on for the next call.
    const flat = { layout: { mobile: { area: [NaN, 2, 3, 10] } } };
    const lengthOf = (v) => ({ get: (t, k) => (k === 'length' ? v : Reflect.get(t, k)), getOwnPropertyDescriptor: (t, k) => (k === 'length' ? { value: v, writable: true, enumerable: false, configurable: false } : Reflect.getOwnPropertyDescriptor(t, k)) });
    traps['a length of 2.5'] = [[same, flat, same], lengthOf(2.5)];
    traps['a length of Object(2)'] = [[same, same], lengthOf(Object(2))];
    traps["a length of '2.5'"] = [[same, flat, same], lengthOf('2.5')];
    traps['a length of -1'] = [[same, same], lengthOf(-1)];
    {
      const { proxy, revoke } = Proxy.revocable([same, same], {});
      revoke();
      const got = outcome(() => phoneOverlaps({ blocks: proxy })), want = outcome(() => oldOverlaps({ blocks: proxy }));
      if (!isDeepStrictEqual(got, want)) say(`a revoked Proxy as the list: ${JSON.stringify(got)}, main ${JSON.stringify(want)}`);
    }
    for (const [label, [target, handler]] of Object.entries(traps)) {
      const got = outcome(() => phoneOverlaps({ blocks: new Proxy([...target], handler) })), want = outcome(() => oldOverlaps({ blocks: new Proxy([...target], handler) }));
      if (!isDeepStrictEqual(got, want)) say(`a Proxy over the list with ${label}: ${JSON.stringify(got)}, main ${JSON.stringify(want)}`);
    }
    const big = section(Array.from({ length: 40000 }, (_, i) => [1 + 2 * i, 2, 3 + 2 * i, 10]));
    const t = performance.now(), r = phoneOverlaps(big), ms = performance.now() - t;
    if (r !== false || ms > 1500) say(`after those lists, 40,000 stacked blocks answered ${r} in ${ms.toFixed(0)} ms (want false, under 1500: the sweep still on)`);
    const lying = (area, seen) => new Proxy({ area: [1 + seen, 2, 2 + seen, 10] }, { get: (t, k) => (k === 'area' ? area : t[k]) });
    const s = { blocks: [0, 3].map((k) => ({ layout: { mobile: lying([1, 2, 3, 10], k) } })) };
    if (phoneOverlaps(s) !== oldOverlaps(s) || oldOverlaps(s) !== true) say(`a Proxy's area: ${phoneOverlaps(s)}, main ${oldOverlaps(s)}`);
    const hidden = { blocks: [{ layout: new Proxy({ mobile: { area: [1, 2, 3, 10] } }, { get: (t, k) => (k === 'mobile' ? { area: [5, 2, 6, 10] } : t[k]) }) }, { layout: { mobile: { area: [5, 2, 6, 10] } } }] };
    if (phoneOverlaps(hidden) !== oldOverlaps(hidden)) say(`a Proxy's phone layout: ${phoneOverlaps(hidden)}, main ${oldOverlaps(hidden)}`);
  }

  // At load: Function.prototype.toString called only by main's own lines (one per Array.prototype method it keeps, 8), as a
  // logger and as a thrower; Object.prototype's get and value never read, at load or in a call; a stand-in Symbol.species
  // key with the real species getter swapped after load answers as main (through the real getter).
  {
    const loadRun = (before, after = '', which = 'new') => {
      const code = `const G = globalThis, calls = [];
const say = (s) => { const d = Object.create(null); d.value = s; d.writable = true; d.enumerable = true; d.configurable = true; Object.defineProperty(calls, calls.length, d); };
${before}
const phoneOverlaps = ${JSON.stringify(which)} === 'new' ? (await import(${JSON.stringify(ORDER)})).phoneOverlaps : (0, eval)(${JSON.stringify(OLD_SOURCE)});
const atLoad = calls.length;
${after}
const out = [];
for (const s of [{ blocks: [{ layout: { mobile: { area: [1, 2, 3, 10] } } }, { layout: { mobile: { area: [2, 2, 4, 10] } } }] }, { blocks: [{ layout: { mobile: { area: [1, 2, 3, 10] } } }, { layout: { mobile: { area: [3, 2, 4, 10] } } }] }]) {
  try { out.push(phoneOverlaps(s)); } catch (e) { out.push(String(e && e.message)); }
}
if (G.__undo) G.__undo();
process.stdout.write(JSON.stringify({ atLoad, calls, out }));`;
      try { return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })); } catch (e) { return { failed: String(e.stderr || e.message).slice(0, 300) }; }
    };
    const logTS = "{ const f = Function.prototype.toString; Function.prototype.toString = function () { say('toString'); return Reflect.apply(f, this, []); }; }";
    const throwTS = "Function.prototype.toString = function () { say('toString'); throw new Error('no source'); };";
    for (const [label, code] of [['a logging toString', logTS], ['a throwing toString', throwTS]]) {
      const r = loadRun(code);
      if (r.failed) say(`${label}: ${r.failed}`);
      else {
        if (r.atLoad !== 8) say(`${label}: called ${r.atLoad} times at load (main's lines call it 8 times)`);
        if (!isDeepStrictEqual(r.out, [true, false])) say(`${label}: answered ${JSON.stringify(r.out)}`);
      }
    }
    const protoGet = "{ const ks = ['get', 'set', 'value']; for (const k of ks) Object.defineProperty(Object.prototype, k, { __proto__: null, get() { say('Object.prototype.' + k); }, configurable: true }); G.__undo = () => { for (const k of ks) delete Object.prototype[k]; }; }";
    const r = loadRun(protoGet);
    if (r.failed) say(`Object.prototype get, set and value getters: ${r.failed}`);
    else if (r.calls.length || !isDeepStrictEqual(r.out, [true, false])) say(`Object.prototype get, set and value getters: read ${JSON.stringify(r.calls)}, answered ${JSON.stringify(r.out)}`);
    // The stand-in key: the real getter is copied there before load, then the real one throws after load.
    const fake = "{ const fake = Symbol('stand-in'), S = Symbol; Object.defineProperty(Array, fake, Object.getOwnPropertyDescriptor(Array, S.species)); G.__real = S.species; globalThis.Symbol = { species: fake, iterator: S.iterator, toPrimitive: S.toPrimitive, hasInstance: S.hasInstance, for: S.for }; }";
    const throwReal = "Object.defineProperty(Array, G.__real, { get() { say('real species'); throw new Error('real species'); }, configurable: true });";
    const got = loadRun(fake, throwReal);
    const want = loadRun(fake, throwReal, 'old');
    if (got.failed || want.failed) say(`a stand-in species key: ${got.failed || want.failed}`);
    else {
      if (!isDeepStrictEqual(got.out, ['real species', 'real species'])) say(`a stand-in species key: answered ${JSON.stringify(got.out)} (main throws through the real getter)`);
      if (!isDeepStrictEqual(got.out, want.out) || !isDeepStrictEqual(got.calls, want.calls)) say(`a stand-in species key: ${JSON.stringify(got)}, main ${JSON.stringify(want)}`);
    }
  }
};
