// scripts/cases/chrome/layers-picked-linear.mjs: the Layers panel (layerRows, editor.js) marks its picked rows in linear
// time. Each row asked picked.includes(b.id), a scan of the whole group, so with all n blocks of a section picked every
// Layers draw took the square of n. It now asks hasPickedId(picked) (group-has.js), one Set of the group per draw, while that
// cannot differ from includes; otherwise, and from then on, picked.includes(b.id) is asked as before, picked.includes
// read before b.id as main reads them.
// layerRows is read out of editor.js as it stands, and main's is that same text with picked.includes(b.id) put back, so
// the two differ in that one ask. Every row, answer, throw and logged read comes out as main's: on drawn sections in this
// Node, and in child Nodes that change built-ins before the module loads, after it loads, or in the middle of a draw
// (so this Node's built-ins are never touched). Fixtures are made up: ids, types and places only.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { hasPickedId } from '../../../app/src/group-has.js';

const EDITOR = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
// The child Nodes load the module from a data: URL of its text, as group-has-linear.mjs does: Node's loader for a file:
// URL turns objects to text on its own, which is no read of the page's.
const HAS = `data:text/javascript,${encodeURIComponent(readFileSync(new URL('../../../app/src/group-has.js', import.meta.url), 'utf8'))}`;

// layerRows as editor.js has it, from its line to the first line that is only a closing brace.
function sources(editor) {
  const draw = editor.match(/^function layerRows\(s\) \{[^]*?^}/m)?.[0] ?? '';
  // The optional two-revision profile also accepts the hasId implementation preceding hasPickedId.
  const scan = draw.replace(/, isPicked = has(?:Picked)?Id\(picked, [^;\n]*\);/, ';').replace(/on: isPicked\(b(?:\.id)?\),/, 'on: picked.includes(b.id),');
  return { draw, scan };
}
const { draw: NOW_SRC, scan: MAIN_SRC } = sources(EDITOR);
// The names layerRows reads from editor.js, given as arguments; rowWithWords gives back the row it is handed.
const NAMES = ['sel', 'lay', 'tileName', 'rowWithWords', 'blockWords', 'hasOverrides', 'onlyIn', 'bp', 'ONLY_LABEL', 'layerLabel', 'hasPickedId'];
// The stand-ins: each a plain function of the fixture, so nothing but layerRows' own asks differ.
const STUBS = `({
  lay: (b) => b.layout.desktop,
  tileName: (b) => b.type,
  rowWithWords: (r) => r,
  blockWords: () => '',
  hasOverrides: (b) => !!b.own,
  onlyIn: () => false,
  ONLY_LABEL: { desktop: 'Desktop only', mobile: 'Phone only' },
  layerLabel: (b) => b.type + ' ' + b.id,
})`;
const stubs = (0, eval)(STUBS);
function rowsWith(src, sel, helpers = { hasPickedId }) {
  const deps = { sel, ...stubs, bp: 'desktop', ...helpers };
  return new Function(...Object.keys(deps), `${src}\nreturn layerRows;`)(...Object.values(deps));
}

function mulberry32(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// A drawn section: blocks, some of them stacks with children, z values that tie, ids that repeat now and then.
const section = (r, n) => {
  const blocks = [];
  for (let i = 0; i < n; i++) {
    const id = r() < 0.05 && i ? blocks[Math.floor(r() * i)].id : `b${i}`;
    const b = { id, type: r() < 0.2 ? 'stack' : r() < 0.5 ? 'text' : 'image', layout: { desktop: { area: [i + 1, 1, i + 2, 3], z: Math.floor(r() * n), hidden: r() < 0.1 } }, own: r() < 0.2, locked: r() < 0.1 };
    if (b.type === 'stack') b.children = Array.from({ length: 1 + Math.floor(r() * 3) }, (_, k) => ({ id: `${id}-${k}`, type: 'text', layout: { desktop: { area: [1, 1, 2, 2], z: k } } }));
    blocks.push(b);
  }
  return { id: 's1', blocks };
};
// The picked group: blocks of the section, children, ids not there, a repeat; or another section's, or none.
const pick = (r, s) => {
  if (r() < 0.1) return null;
  if (r() < 0.1) return { sid: 's2', bid: 'b0', more: ['b1'] };
  const all = s.blocks.flatMap((b) => [b.id, ...(b.children || []).map((c) => c.id)]), ids = [];
  for (let i = 0, k = 1 + Math.floor(r() * (all.length + 2)); i < k; i++) ids.push(r() < 0.9 ? all[Math.floor(r() * all.length)] : r() < 0.5 ? 'gone' : i);
  return r() < 0.1 ? { sid: 's1', bid: ids[0] } : { sid: 's1', bid: ids[0], more: ids.slice(1) };
};

// One child Node: before runs ahead of the module's load, after once it loaded, during from inside the draw (at the
// third row), tweak on the fixture once it is made, cleanup before the result is written (a getter Node's own streams would meet). It runs main's layerRows or now's on fixed sections and prints the rows, a throw, and every logged read.
const child = (side, before, after, during = '', cleanup = '', tweak = '') => {
  const src = `
const log0 = [];
const snap = () => { const o = []; for (let i = 0; i < log0.length; i++) o.push(log0[i]); return o; };
${before}
${side === 'old' ? 'const hasPickedId = null;' : `const { hasPickedId } = await import(${JSON.stringify(HAS)});`}
const load = snap();
${after}
const stubs = ${STUBS};
let seen = 0;
const tileName = (b) => { seen++; if (seen === 3) { ${during} } return b.type; };
const layerRows = new Function(${NAMES.map((n) => JSON.stringify(n)).join(', ')}, ${JSON.stringify(side === 'old' ? MAIN_SRC : NOW_SRC)} + '\\nreturn layerRows;');
const blk = (id, z, kids) => ({ id, type: kids ? 'stack' : 'text', layout: { desktop: { area: [1, 1, 2, 2], z } }, ...(kids ? { children: kids } : {}) });
const S = { id: 's1', blocks: [blk('a', 3), blk('b', 1, [blk('b-0', 0), blk('b-1', 1)]), blk('c', 2), blk('d', 5), blk('e', 4)] };
${tweak}
const out = [];
for (const sel of [{ sid: 's1', bid: 'a', more: ['b-1', 'd', 'gone'] }, { sid: 's1', bid: 'c' }, { sid: 's2', bid: 'a' }, null]) {
  seen = 0;
  globalThis.SELNOW = sel;
  let rows;
  try { rows = layerRows(sel, stubs.lay, tileName, stubs.rowWithWords, stubs.blockWords, stubs.hasOverrides, stubs.onlyIn, 'desktop', stubs.ONLY_LABEL, stubs.layerLabel, hasPickedId)(S); } catch (e) { rows = { threw: String(e?.constructor?.name) + ': ' + String(e?.message) }; }
  out.push({ rows, log: snap() });
  log0.length = 0;
}
${cleanup}
process.stdout.write(JSON.stringify({ load, out }));`;
  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', timeout: 60000 }));
};

export default ({ errors }) => {
  const say = (what) => errors.push(`layers picked linear: ${what}`);
  // editor.js asks the module, and main's scan of the group per row is gone.
  if (!NOW_SRC) { say('no layerRows in editor.js'); return; }
  if (!NOW_SRC.includes('isPicked = hasPickedId(picked, (o) => picked.includes(o.id));') || !NOW_SRC.includes('on: isPicked(b),')) say('layerRows does not ask group-has.js');
  // Its one picked.includes is the ask main's way falls back to, and no row asks it while the Set stands.
  if ((NOW_SRC.replace(/\/\/.*$/gm, '').match(/picked\.includes\(/g) || []).length !== 1) say('layerRows still scans the group per row');
  if (MAIN_SRC === NOW_SRC || !MAIN_SRC.includes('on: picked.includes(b.id),') || /hasId|hasItem|hasPickedId|isPicked/.test(MAIN_SRC)) say('main\'s layerRows could not be made from editor.js');

  // 2,000 drawn sections and picks: the same rows, in the same order, as main's.
  let drawn = 0;
  for (let seed = 1; seed <= 2000; seed++) {
    const r = mulberry32(seed * 7919), s = section(r, 1 + Math.floor(r() * 30)), sel = pick(r, s);
    const a = rowsWith(MAIN_SRC, sel)(s), b = rowsWith(NOW_SRC, sel)(s);
    if (!isDeepStrictEqual(a, b)) { say(`seed ${seed}: ${JSON.stringify(b).slice(0, 300)}, main gave ${JSON.stringify(a).slice(0, 300)}`); break; }
    if (a.some((x) => x.on)) drawn++;
  }
  if (drawn < 1200) say(`only ${drawn} of 2,000 drawn sections had a picked row`);

  // Child Nodes: built-ins wrapped, swapped, behind getters or let names, before load, after it, or in the middle of a
  // draw. Each side runs in a child of its own, and the two must give the same rows and the same log.
  const LOG_INCLUDES = `{ const f = Array.prototype.includes; Array.prototype.includes = function includes(x) { log0.push('includes ' + this.length); return f.call(this, x); }; }`;
  const TO_PRIMITIVE = `Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); return undefined; }, configurable: true });`;
  const REAL_APPLY = 'const realApply = Reflect.apply;', BACK_APPLY = 'Reflect.apply = realApply;';
  const APPLY_AS = (f) => `${REAL_APPLY} Reflect.apply = ${f};`;
  // Block d's id as a getter that logs each read and runs odd on its second.
  const ID_GETTER = (odd) => `{ const d = S.blocks[3]; let n = 0; Object.defineProperty(d, 'id', { get() { n++; log0.push('id ' + n); if (n === 2) { ${odd} } return 'd'; }, configurable: true, enumerable: true }); }`;
  const CHILDREN = [
    ['nothing changed', '', ''],
    ['includes logged before load', LOG_INCLUDES, ''],
    ['includes logged after load', '', LOG_INCLUDES],
    ['includes logged in the middle of a draw', '', '', LOG_INCLUDES],
    // Once a replacement has seen the private list, even a restored native includes must see its edits.
    ['includes changes the list and restores itself', '', '', `{
      const original = Array.prototype.includes;
      Array.prototype.includes = function (x) {
        Array.prototype.includes = original;
        this.length = 0;
        return original.call(this, x);
      };
    }`],
    ['includes swapped for String.prototype.includes in the middle of a draw', '', '', 'Array.prototype.includes = String.prototype.includes;'],
    ['includes behind a getter after load', '', `{ const f = Array.prototype.includes; Object.defineProperty(Array.prototype, 'includes', { get() { log0.push('get includes'); return f; }, configurable: true }); }`],
    ['includes taken off before load', 'delete Array.prototype.includes;', ''],
    ['the typed arrays’ includes as Array includes before load', 'Array.prototype.includes = Object.getPrototypeOf(Uint8Array.prototype).includes;', ''],
    ['Set add and has logged after load', '', `for (const k of ['add', 'has']) { const f = Set.prototype[k]; Set.prototype[k] = function (...a) { log0.push('Set ' + k); return f.apply(this, a); }; }`],
    ['Set.prototype.has swapped in the middle of a draw', '', '', `Set.prototype.has = function has() { log0.push('odd has'); return true; };`],
    ['a script’s let Set, Array and Reflect before load', `{ const vm = await import('node:vm'); vm.runInThisContext("let Set = class { constructor() { log0.push('let Set'); } }; let Array = 1; let Reflect = { apply() { log0.push('let Reflect'); } };"); }`, ''],
    ['Array[Symbol.species] logged before load', `{ const A = Array; Object.defineProperty(Array, Symbol.species, { get() { log0.push('species'); return A; }, configurable: true }); }`, ''],
    ['Array.prototype[Symbol.iterator] logged before load', `{ const f = Array.prototype[Symbol.iterator]; Array.prototype[Symbol.iterator] = function values() { log0.push('iterator'); return f.call(this); }; }`, ''],
    // tileName pushes onto sel.more mid-draw; layerRows' picked is its own copy, so neither side marks the new ones.
    ['the picked group grown in the middle of a draw', '', '', `if (globalThis.SELNOW?.more) globalThis.SELNOW.more.push('c', 'e');`],
    // Natives of other prototypes in the helpers' places, with the page's getters waiting where they would look.
    ['toString as String.prototype.trim, with a Symbol.toPrimitive getter, before load', `Function.prototype.toString = String.prototype.trim; ${TO_PRIMITIVE}`, ''],
    ['toString as Iterator.prototype.toArray, with a next getter, before load', `Function.prototype.toString = Iterator.prototype.toArray; Object.defineProperty(Object.prototype, 'next', { get() { log0.push('next'); return undefined; }, configurable: true });`, ''],
    ['String as Reflect.apply, with a Symbol.toPrimitive getter on Function.prototype, before load', `${APPLY_AS('String')} Object.defineProperty(Function.prototype, Symbol.toPrimitive, { get() { log0.push('toPrimitive'); return undefined; }, configurable: true });`, BACK_APPLY],
    ['JSON.stringify as Reflect.apply, with a toJSON getter, before load', `${APPLY_AS('JSON.stringify')} Object.defineProperty(Object.prototype, 'toJSON', { get() { log0.push('toJSON'); return undefined; }, configurable: true });`, BACK_APPLY],
    ['Object.defineProperty as Reflect.apply, with a value getter, before load', APPLY_AS('Object.defineProperty'), `${BACK_APPLY} Object.defineProperty(Object.prototype, 'value', { get() { log0.push('value'); return undefined; }, configurable: true });`, '', 'delete Object.prototype.value;'],
    ['Function.prototype.apply as Reflect.apply before load', APPLY_AS('Function.prototype.apply'), BACK_APPLY],
    ['Reflect.getPrototypeOf as Object.getPrototypeOf before load', 'Object.getPrototypeOf = Reflect.getPrototypeOf;', ''],
    ['Object.assign as Object.setPrototypeOf before load', 'Object.setPrototypeOf = Object.assign;', ''],
    ['Reflect.has as Object.hasOwn before load', 'Object.hasOwn = Reflect.has;', ''],
    // A row should only read the id. Looking up its descriptor as well runs a Proxy trap the original draw never called.
    ['a block that logs descriptor probes', '', '', '', '', `S.blocks[3] = new Proxy(S.blocks[3], {
      getOwnPropertyDescriptor(target, key) { log0.push('descriptor ' + String(key)); return Reflect.getOwnPropertyDescriptor(target, key); },
    });`],
    // main reads picked.includes before the row's second b.id, so changes there reach only later rows.
    ['a b.id getter that throws on its second read', '', '', '', '', ID_GETTER("throw new RangeError('id read');")],
    ['a b.id getter that deletes Array.prototype.includes on its second read', '', '', '', '', ID_GETTER('delete Array.prototype.includes;')],
    ['a b.id getter that swaps Array.prototype.includes on its second read', '', '', '', '', ID_GETTER("Array.prototype.includes = function includes() { log0.push('swapped includes'); return false; };")],
    ['an inherited toString getter on includes’ prototype after load', '', `{ const t = Function.prototype.toString, P = Object.create(Function.prototype, { toString: { get() { log0.push('toString getter'); return t; } } }); Object.setPrototypeOf(Array.prototype.includes, P); }`],
    ['a toString of its own on includes after load', '', `Array.prototype.includes.toString = function toString() { log0.push('own toString'); return 'function includes() { [native code] }'; };`],
  ];
  let ran = 0;
  for (const [name, before, after, during = '', cleanup = '', tweak = ''] of CHILDREN) {
    let a, b;
    try { a = child('old', before, after, during, cleanup, tweak); b = child('new', before, after, during, cleanup, tweak); } catch (e) { say(`${name}: the child failed: ${String(e.message).slice(0, 400)}`); continue; }
    ran++;
    if (!isDeepStrictEqual(a.out, b.out)) say(`${name}: ${JSON.stringify(b.out).slice(0, 600)}, main gave ${JSON.stringify(a.out).slice(0, 600)}`);
    if (a.load.length || b.load.length) say(`${name}: read at load ${JSON.stringify(b.load)}, main ${JSON.stringify(a.load)}`);
  }
  if (ran !== CHILDREN.length) say(`only ${ran} of ${CHILDREN.length} child rows ran`);
  // The rows meet what they are made to: main's own log shows the wrapped includes, and the getters never run on main.
  {
    const a = child('old', LOG_INCLUDES, '');
    if (!a.out[0].log.some((x) => x.startsWith('includes '))) say(`includes logged before load met nothing: ${JSON.stringify(a.out[0])}`);
    const b = child('new', LOG_INCLUDES, '');
    // A logged includes is not the engine's, so now's draw asks it just as main's does.
    if (!isDeepStrictEqual(a.out, b.out)) say('includes logged before load: now\'s draw asked otherwise than main\'s');
    const c = child('new', `Function.prototype.toString = String.prototype.trim; ${TO_PRIMITIVE}`, '');
    // The id getter rows: d is the first row. Main reads d's includes before its second id read, so d's row is made
    // (its label reads the id a third time) and the deleted includes throws only at the next row; the swapped one is
    // first called for the next row, and d stays picked.
    const del = child('old', '', '', '', '', ID_GETTER('delete Array.prototype.includes;'));
    if (!isDeepStrictEqual(del.out[0].log, ['id 1', 'id 2', 'id 3']) || del.out[0].rows.threw !== 'TypeError: picked.includes is not a function') say(`the deleting id getter met nothing: ${JSON.stringify(del.out).slice(0, 300)}`);
    const swp = child('old', '', '', '', '', ID_GETTER("Array.prototype.includes = function includes() { log0.push('swapped includes'); return false; };"));
    const s0 = Array.isArray(swp.out[0].rows) && swp.out[0].rows.find((x) => x.id === 'd');
    if (!s0 || s0.on !== true || !swp.out[0].log.includes('swapped includes')) say(`the swapping id getter met nothing: ${JSON.stringify(swp.out[0]).slice(0, 300)}`);
    if (c.out.some((o) => o.log.includes('toPrimitive'))) say('toString as String.prototype.trim: a Symbol.toPrimitive getter ran');
  }

  // No toString at load, and the first draw asks a logged toString five times (the arrow, ' a ', 1, a null-prototype
  // object, itself), then never again; a toString that vouches for itself is asked for every source, fifteen times.
  {
    const LOGGED = `{ const t = Function.prototype.toString; Function.prototype.toString = function toString() { log0.push('toString'); return t.call(this); }; }`;
    const a = child('old', LOGGED, ''), b = child('new', LOGGED, '');
    const count = (o) => o.log.filter((x) => x === 'toString').length;
    if (b.load.length) say(`a logged toString was asked at load: ${JSON.stringify(b.load)}`);
    const asked = b.out.map(count), main = a.out.map(count);
    if (!isDeepStrictEqual(asked, [5, 0, 0, 0]) || !isDeepStrictEqual(main, [0, 0, 0, 0])) say(`a logged toString was asked ${JSON.stringify(asked)} times by draw, main ${JSON.stringify(main)}`);
    const drop = (r) => r.out.map((o) => ({ rows: o.rows, log: o.log.filter((x) => x !== 'toString') }));
    if (!isDeepStrictEqual(drop(a), drop(b))) say('a logged toString: the rows or the log differ from main\'s');
    const VOUCH = `{ const t = Function.prototype.toString, f = function toString() { log0.push('toString'); return this === f ? 'function toString() { [native code] }' : t.call(this); }; Function.prototype.toString = f; }`;
    const v = child('new', VOUCH, '');
    if (!isDeepStrictEqual(v.out.map(count), [15, 0, 0, 0]) || v.load.length) say(`a self-vouching toString was asked ${JSON.stringify(v.out.map(count))} times by draw`);
  }

  // Keep the 10x boundary inclusive. One isolated stall on either side must not decide the result.
  if (!margin([1, 10, 10, 10, 10, 10, 10, 10, 10]).ok || margin([9, 9, 9, 9, 9.99, 10, 10, 10, 100]).ok) {
    say('incorrect paired median or 10x boundary');
  }
  const [result] = profileLayers([{ editor: EDITOR, helpers: { hasPickedId } }]);
  if (!result.ok) say(result.report);
  else console.log('layers picked linear ok: ' + result.report);

  const { s, sel } = big(200000), b = time(() => rowsWith(NOW_SRC, sel)(s));
  if (b.ms > 1500 || b.rows.length !== 200000 || !b.rows.every((x) => x.on)) say(`200,000 blocks: ${Math.round(b.ms)} ms (budget 1500)`);
};

// All blocks picked, as Cmd+A picks them. Build the fixture and compile the functions outside the timer.
const big = (n) => {
  const blocks = [];
  for (let i = 0; i < n; i++) blocks.push({ id: `block-${i}`, type: 'text', layout: { desktop: { area: [i + 1, 1, i + 2, 3], z: i } } });
  return { s: { id: 's1', blocks }, sel: { sid: 's1', bid: blocks[0].id, more: blocks.slice(1).map((b) => b.id) } };
};
function time(draw) {
  const start = performance.now(), rows = draw();
  return { ms: performance.now() - start, rows };
}

const PAIRS = 9;
function margin(ratios) {
  if (ratios.length !== PAIRS || !ratios.every(r => Number.isFinite(r) && r > 0)) {
    throw new Error('layers picked linear: missing or invalid timing pairs');
  }
  const median = ratios.toSorted((a, b) => a - b)[Math.floor(PAIRS / 2)], bar = 10;
  const samples = ratios.map(x => x.toFixed(2)).join(', ');
  return { ok: median >= bar, report: `20,000 blocks: median ${median.toFixed(2)}x, margin ${(median - bar).toFixed(2)}x vs ${bar}x (scan/draw pairs: ${samples})` };
}

// Measure the median of nine paired wall-time ratios after one discarded warmup pair.
// Alternate revision order every round and draw order every two, so neither revision always
// goes first when the scan does. Compilation and row checks stay outside both timers.
// The all-picked fixture has unique ascending z values. Check literal ids in reverse order
// as well as complete equality with the scan, even during warmup. No browser or DOM work.
export function profileLayers(revisions) {
  if (!revisions.length) throw new Error('layers picked linear: no revisions');
  const variants = revisions.map(({ editor, helpers }) => {
    const { draw, scan } = sources(editor);
    if (!draw || scan === draw || scan.includes('isPicked') || !scan.includes('on: picked.includes(b.id),')) {
      throw new Error('cannot reconstruct the layerRows scan');
    }
    const { s, sel } = big(20000);
    const compile = src => rowsWith(src, sel, helpers).bind(null, s);
    return { draw: compile(draw), scan: compile(scan), ratios: [] };
  });
  for (let round = -1; round < PAIRS; round++) {
    const drawFirst = (round & 2) !== 0;
    for (const variant of round % 2 ? variants.toReversed() : variants) {
      const first = time(drawFirst ? variant.draw : variant.scan);
      const second = time(drawFirst ? variant.scan : variant.draw);
      const [scan, draw] = drawFirst ? [second, first] : [first, second];
      if (draw.rows.length !== 20000 || !isDeepStrictEqual(scan.rows, draw.rows)) {
        throw new Error('layers picked linear: 20,000 blocks: the rows differ from the scan');
      }
      for (let i = 0; i < 20000; i++) {
        const row = draw.rows[i];
        if (row?.on !== true || row.id !== 'block-' + (19999 - i)) throw new Error('wrong picked row at ' + i);
      }
      if (round >= 0) variant.ratios.push(scan.ms / draw.ms);
    }
  }
  return variants.map(v => margin(v.ratios));
}
