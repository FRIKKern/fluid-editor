// scripts/cases/chrome/md-delim-linear.mjs: Markdown folds (code-fold.js foldRanges) read a '|' line under a '|' line in
// linear time. DELIM, the table delimiter row, read a line that fails after a long run of spaces once for each way to
// share the run between its ' *' and '[ \t]*' (or its ':?[ \t]*' and '\|?[ \t]*$'): 'a | b' and then 40,000 spaces and
// '|x' took about 0.95 s on each key. delimShape reads the line once, and a line it turns down skips DELIM.test while
// that test could show nothing (see the note above delimShape).
// Main's code-fold.js is this one with the new block taken out and DELIM.test put back (built below, in each child, from
// the file itself). Each row runs main's foldRanges and this one in a child Node, so this Node's built-ins are never
// changed, with traps on Object.prototype and String.prototype's prototype that log any read they meet: every fold,
// thrown error, logged read and RegExp.$1-$9 / lastMatch / lastParen / leftContext / rightContext / input after the call
// is the same. The known limits in the note are each measured here, and held to what the note says.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const FOLD = new URL('../../../app/src/code-fold.js', import.meta.url).href;
const BLANK = new URL('../../../app/src/md-blank-runs.js', import.meta.url).href;
const DELIM_SRC = String.raw`/^ *\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/`;

const CHILD = String.raw`
const JOB = JSON.parse(JOB_JSON);
// The child's own globals and helpers, kept: rows put lexical names over them or swap a helper.
const $ = { Object, Reflect, JSON, Array, String, RegExp, Proxy, Buffer, Symbol, process, gopd: Object.getOwnPropertyDescriptor, define: Object.defineProperty,
  apply: Reflect.apply, setProto: Object.setPrototypeOf, get: Reflect.get, protoOf: Object.getPrototypeOf, exec: RegExp.prototype.exec, test: RegExp.prototype.test, from: Array.from };
const { readFileSync } = await import('node:fs');
const { runInThisContext } = await import('node:vm');
const log = [], said = (s) => { log[log.length] = s; };
const realToString = Function.prototype.toString, NATIVE = new Map();
// Main's code-fold.js: the new block out, DELIM.test back at its one call.
const SRC = readFileSync(new URL(FOLD), 'utf8');
const MAIN = (() => {
  const a = SRC.indexOf("\n// A table's delimiter row, as DELIM reads it"), b = SRC.indexOf('\n// Rows are { n: line number');
  const call = 'delimTest(rows[i + 1].t)';
  if (a < 0 || b < a || SRC.split(call).length !== 2) return null;
  return (SRC.slice(0, a) + SRC.slice(b)).replace(call, 'DELIM.test(rows[i + 1].t)');
})();
const load = async (which) => {
  if (which === 'now') return import(FOLD);
  if (!MAIN) throw new Error('no new block or delimTest call to take out of code-fold.js');
  const src = MAIN.replace("from './md-blank-runs.js'", 'from ' + $.JSON.stringify(BLANK));
  return import('data:text/javascript;base64,' + $.Buffer.from(src).toString('base64'));
};
const wrap = (o, k, name, look) => { const f = o[k]; const w = { [name]: function (...a) { said(name); return $.apply(f, this, a); } }[name]; o[k] = w; if (look) NATIVE.set(w, name); return () => { o[k] = f; }; };
const helper = (o, k, name, restore) => () => { const f = o[k]; o[k] = { [name]: function (...a) { said('helper ' + name); if (restore) o[k] = f; return $.apply(f, this, a); } }[name]; return () => { o[k] = f; }; };
const nativeLike = () => { const toString = function toString() { if (this === toString) return 'function toString() { [native code] }'; const n = NATIVE.get(this); return n !== undefined ? 'function ' + n + '() { [native code] }' : $.apply(realToString, this, []); }; Function.prototype.toString = toString; return () => { Function.prototype.toString = realToString; }; };
const getterOn = (o, key, tag) => () => { $.define(o, key, { __proto__: null, get() { said(tag); return undefined; }, configurable: true }); return () => { delete o[key]; }; };
const asHelper = (o, k, f) => () => { const was = o[k]; o[k] = f; return () => { o[k] = was; }; };
// A Proxy over a holder or a function: every trap logs and passes through.
const passThrough = (target, tag) => new $.Proxy(target, { __proto__: null,
  get(t, k, r) { said(tag + ' get ' + $.String(k)); return $.apply($.get, null, [t, k, r]); },
  getOwnPropertyDescriptor(t, k) { said(tag + ' gopd ' + $.String(k)); return $.gopd(t, k); },
  getPrototypeOf(t) { said(tag + ' getPrototypeOf'); return $.protoOf(t); },
  has(t, k) { said(tag + ' has ' + $.String(k)); return k in t; },
  apply(t, self, args) { said(tag + ' apply'); return $.apply(t, self, args); } });
const holder = (name) => () => { const was = globalThis[name]; globalThis[name] = passThrough(was, name); return () => { globalThis[name] = was; }; };

const many = (n) => 'a | b\n' + ' '.repeat(n) + '|x\n';
const BASE = 'a | b\n--- | ---\nc | d\n\np | q\n  | x\n\nx | y\n|-|-|\n\n- a | b\n  | :-: | --- |\n  c | d\n- e | f\n  |-\t | x\n\n' + many(300) + '\ng | h\n  |\t:--   |  --:  |   \n';
const ROWS = {
  'a table, a failed one, a list with both': {},
  'only lines DELIM turns down': { text: 'a | b\n  | x\n\nc | d\n|-x\n\ne | f\n' + ' '.repeat(50) + '|' + ' '.repeat(50) + 'x\n' },
  'the last line fails, so main leaves RegExp.$1 as the fold before it set it': { text: 'x | y\n|-|-|\n\na | b\n|  x\n' },
  'a table with no outer pipes, tabs and colons': { text: 'a | b\n:---\t|\t---:\n' },
  'tabs before the first pipe': { text: 'a | b\n\t|---|\n' },
  'a long run of dashes and spaces': { text: 'a | b\n|' + '- '.repeat(2000) + 'x\n' },
  'out-of-range reads would reach a numbered getter on String.prototype': { text: 'a | b\n|-\n\nc | d\n   \n', odd: () => { const P = $.protoOf(String.prototype); $.setProto(String.prototype, new $.Proxy(P, { __proto__: null, get(t, k, r) { if (typeof k === 'string' && k >= '0' && k <= '9999999') said('string index ' + k); return $.apply($.get, null, [t, k, r]); } })); return () => { $.setProto(String.prototype, P); }; } },
  'a Proxy as a line': { proxyLine: true },
  // Built-ins changed before load (no when), after load (when: 'after'), or between two calls (when: 'between').
  'RegExp.prototype.test wrapped before load': { odd: () => wrap(RegExp.prototype, 'test', 'test') },
  'RegExp.prototype.test wrapped after load': { when: 'after', odd: () => wrap(RegExp.prototype, 'test', 'test') },
  'RegExp.prototype.exec wrapped after load': { when: 'after', odd: () => wrap(RegExp.prototype, 'exec', 'exec') },
  'RegExp.prototype.test wrapped after the first call': { when: 'between', odd: () => wrap(RegExp.prototype, 'test', 'test') },
  'RegExp.prototype.exec wrapped after the first call': { when: 'between', odd: () => wrap(RegExp.prototype, 'exec', 'exec') },
  'RegExp.prototype.exec deleted, a getter on Object.prototype': { when: 'after', odd: () => { const f = RegExp.prototype.exec; delete RegExp.prototype.exec; $.define(Object.prototype, 'exec', { __proto__: null, get() { said('proto exec'); return f; }, configurable: true }); return () => { delete Object.prototype.exec; RegExp.prototype.exec = f; }; } },
  'RegExp.prototype.test as a getter': { when: 'after', odd: () => { const f = RegExp.prototype.test; $.define(RegExp.prototype, 'test', { __proto__: null, get() { said('get test'); return f; }, configurable: true }); return () => { $.define(RegExp.prototype, 'test', { __proto__: null, value: f, writable: true, configurable: true }); }; } },
  'exec as test': { when: 'after', odd: () => { const f = RegExp.prototype.test; RegExp.prototype.test = RegExp.prototype.exec; return () => { RegExp.prototype.test = f; }; } },
  'a toString of its own on RegExp.prototype.test': { when: 'after', odd: () => { const f = RegExp.prototype.test; f.toString = function toString() { said('own toString'); return 'function test() { [native code] }'; }; return () => { delete f.toString; }; } },
  'an inherited toString getter on a swapped prototype of test': { when: 'after', odd: () => { const f = RegExp.prototype.test, P = { __proto__: Function.prototype, get toString() { said('toString getter'); return realToString; } }; $.setProto(f, P); return () => { $.setProto(f, Function.prototype); }; } },
  // Look-alikes of the helpers, before load: the kit's tries show them and meet nothing of the page's.
  'Reflect.getOwnPropertyDescriptor as Object\'s': { odd: asHelper(Object, 'getOwnPropertyDescriptor', Reflect.getOwnPropertyDescriptor) },
  'Reflect.getPrototypeOf as Object\'s': { odd: asHelper(Object, 'getPrototypeOf', Reflect.getPrototypeOf) },
  'Reflect.has as Object.hasOwn': { odd: asHelper(Object, 'hasOwn', Reflect.has) },
  'Function.prototype.apply as Reflect.apply': { odd: asHelper(Reflect, 'apply', Function.prototype.apply) },
  'Object.prototype.toString as Function.prototype.toString': { odd: asHelper(Function.prototype, 'toString', Object.prototype.toString) },
  'Error.prototype.toString as Function.prototype.toString': { odd: asHelper(Function.prototype, 'toString', Error.prototype.toString) },
  'String.prototype.trim as Function.prototype.toString, a Symbol.toPrimitive getter on Function.prototype': { odd: asHelper(Function.prototype, 'toString', String.prototype.trim), then: getterOn(Function.prototype, Symbol.toPrimitive, 'toPrimitive') },
  'Iterator.prototype.toArray as Function.prototype.toString, a next getter on Function.prototype': { odd: asHelper(Function.prototype, 'toString', Iterator.prototype.toArray), then: getterOn(Function.prototype, 'next', 'next getter') },
  'String as Reflect.apply, a Symbol.toPrimitive getter on Function.prototype': { odd: asHelper(Reflect, 'apply', String), then: getterOn(Function.prototype, Symbol.toPrimitive, 'toPrimitive') },
  'JSON.stringify as Reflect.apply, a toJSON getter on Object.prototype': { odd: asHelper(Reflect, 'apply', JSON.stringify), then: getterOn(Object.prototype, 'toJSON', 'toJSON') },
  'Object.defineProperty as Reflect.apply, a value getter on Object.prototype': { odd: asHelper(Reflect, 'apply', Object.defineProperty), then: getterOn(Object.prototype, 'value', 'value getter') },
  // Helpers wrapped before load, honest or putting the real one back once called: they see the kit's tries (logged
  // 'helper ...'), the rest of the log is main's, and the call goes main's way (helper: true).
  ...$.Object.fromEntries([[Object, 'getOwnPropertyDescriptor'], [Object, 'hasOwn'], [Object, 'getPrototypeOf'], [Object, 'setPrototypeOf'], [Reflect, 'apply'], [Function.prototype, 'toString']]
    .flatMap(([o, k]) => [['a logging ' + k + ' before load', { helper: true, odd: helper(o, k, k, false) }], ['a self-restoring ' + k + ' before load', { helper: true, odd: helper(o, k, k, true) }]])),
  // Set up again before each run (each): a test that, at DELIM's first call, leaves DELIM.lastIndex an object with a
  // valueOf and puts the real test back; main's later tests run that valueOf (ToLength), so those lines go to DELIM.
  'a self-restoring test that leaves DELIM.lastIndex an object with a valueOf': { each: () => { const f = RegExp.prototype.test, src = ${DELIM_SRC}.source; RegExp.prototype.test = function test(s) { if (this.source === src) { RegExp.prototype.test = f; this.lastIndex = { valueOf() { said('lastIndex valueOf'); return 0; } }; } return $.apply(f, this, [s]); }; return () => { RegExp.prototype.test = f; }; } },
  // A self-restoring test that, at DELIM's first call, compiles DELIM again in place (RegExp.prototype.compile): to
  // '.*', which takes every line, or to its own source with g, which then reads from lastIndex and writes it. Under a
  // paragraph a '===' or '---' line makes a heading, which folds on to the next heading; under a table it does not, so
  // the folds show which way each line went (the plain row has the same text).
  'the compile rows\' text, plain': { text: 'a | b\n|-|-|\n\nc | d\n| x\ny\n===\nz\n\ne | f\n|---|---|\ng\n---\nh\n' },
  ...$.Object.fromEntries([['.*', ''], [${DELIM_SRC}.source, 'g']].map(([to, fl]) => ['a self-restoring test that compiles DELIM to /' + to + '/' + fl, { text: 'a | b\n|-|-|\n\nc | d\n| x\ny\n===\nz\n\ne | f\n|---|---|\ng\n---\nh\n', each: () => { const f = RegExp.prototype.test, src = ${DELIM_SRC}.source; RegExp.prototype.test = function test(s) { if (this.source === src && !this.global) { RegExp.prototype.test = f; said('compiled'); this.compile(to, fl); } return $.apply(f, this, [s]); }; return () => { RegExp.prototype.test = f; }; } }])),
  'lexical Object, Reflect, Function, RegExp, Symbol, String and Array': { when: 'after', odd: () => { runInThisContext('let Object = 1, Reflect = 2, Function = 3, RegExp = 4, Symbol = 5, String = 6, Array = 7, Proxy = 8;'); return null; } },
};
// Traps on Object.prototype: a read that reaches one is logged.
const TRAPS = ['next', 'toString', 'valueOf', 'value', 'get', 'set', 'flags', 'source', 'test', 'exec', 'lastIndex', 'index', 'input', 'global', 'sticky', 'then', 'toJSON', Symbol.toPrimitive, Symbol.match, Symbol.toStringTag];
const trapOn = () => {
  const OP = $.Object.prototype, had = $.from(TRAPS, (k) => [k, $.gopd(OP, k)]);
  for (const [k, d] of had) if (!d) $.define(OP, k, { __proto__: null, get() { said('trap ' + $.String(k)); return undefined; }, configurable: true });
  return () => { for (const [k, d] of had) if (!d) delete OP[k]; };
};
const STATICS = ['$1', '$2', '$3', '$4', '$5', '$6', '$7', '$8', '$9', 'lastMatch', 'lastParen', 'leftContext', 'rightContext', 'input'];
const statics = () => $.from(STATICS, (k) => $.RegExp[k]);
const proxyText = () => {
  const line = new $.Proxy({ includes: () => true, toString: () => '|-x' }, { __proto__: null, get(t, k) { said('line get ' + $.String(k)); return t[k]; }, has(t, k) { said('line has ' + $.String(k)); return k in t; }, getPrototypeOf(t) { said('line getPrototypeOf'); return $.protoOf(t); } });
  return { split: () => ['a | b', line], indexOf: () => -1, length: 0 };
};
const call = (f, row, text) => {
  log.length = 0;
  $.apply($.exec, /(p)(q)(r)?/, ['xpqy']); // RegExp.$1 and the rest before the call
  const undoEach = row.each ? row.each() : null, off = trapOn();
  let out;
  try { out = $.from(f(text, 'markdown')); } catch (e) { out = { threw: e.constructor.name + ': ' + e.message }; }
  off();
  if (undoEach) undoEach();
  return { out, log: $.from(log), statics: statics() };
};
const time = (f, text) => { const t = performance.now(), r = f(text, 'markdown'); return { ms: performance.now() - t, size: r.size }; };
let result;
if (JOB.list) result = { rows: $.Object.keys(ROWS), main: !!MAIN };
else if (JOB.count) {
  // Function.prototype.toString calls at load, main and this one.
  let n = 0;
  Function.prototype.toString = function toString() { n++; return $.apply(realToString, this, []); };
  await load(JOB.count);
  Function.prototype.toString = realToString;
  result = { atLoad: n };
} else if (JOB.diff) {
  // delimShape against DELIM on every string of up to JOB.diff of ' ', '\t', '|', ':', '-', 'x'.
  const { delimShape } = await load('now');
  const D = ${DELIM_SRC}, A = [' ', '\t', '|', ':', '-', 'x'];
  let n = 0, yes = 0;
  const bad = [];
  const go = (s) => { n++; const want = D.test(s); if (want) yes++; if (delimShape(s) !== want && bad.length < 5) bad.push(s); if (s.length < JOB.diff) for (const c of A) go(s + c); };
  go('');
  result = { n, yes, bad };
} else if (JOB.native) {
  // test and exec as logging stand-ins, made to read as native before load (the note's first limit): main's way asks
  // test for every '|' line under a '|' line, this one only for those delimShape takes.
  const undo = [nativeLike(), wrap(RegExp.prototype, 'test', 'test', true), wrap(RegExp.prototype, 'exec', 'exec', true)];
  const main = await load('main'), now = await load('now');
  const text = 'a | b\n|-|-|\n\n' + 'c | d\n| x\n\n'.repeat(JOB.native);
  const count = (f) => { log.length = 0; const r = $.from(f(text, 'markdown')); return { r, test: log.filter((l) => l === 'test').length }; };
  result = { old: count(main.foldRanges), now: count(now.foldRanges) };
  for (const u of undo) u();
} else if (JOB.holder) {
  // A pass-through Proxy over globalThis[holder], put in before load or after, then one call: the traps at load and at the call.
  const undo = JOB.when === 'load' ? holder(JOB.holder)() : null;
  const m = await load(JOB.which);
  const atLoad = $.from(log); log.length = 0;
  const undoAfter = JOB.when === 'after' ? holder(JOB.holder)() : null;
  const t = time(m.foldRanges, many(JOB.n));
  result = { atLoad, atCall: $.from(log), ms: t.ms, size: t.size };
  if (undo) undo(); if (undoAfter) undoAfter();
} else if (JOB.stateful) {
  // A Proxy over Function, before load, whose getOwnPropertyDescriptor trap (main never meets it) wraps test.
  const was = globalThis.Function;
  let undoTest = null;
  globalThis.Function = new $.Proxy(was, { __proto__: null, getOwnPropertyDescriptor(t, k) { if (!undoTest) undoTest = wrap(RegExp.prototype, 'test', 'test'); return $.gopd(t, k); } });
  const m = await load(JOB.which);
  log.length = 0;
  const out = $.from(m.foldRanges(BASE, 'markdown'));
  result = { out, log: $.from(log) };
  globalThis.Function = was; if (undoTest) undoTest();
} else if (JOB.fnProxy) {
  // A Proxy in test's place, after load.
  const m = await load(JOB.which);
  const f = RegExp.prototype.test;
  RegExp.prototype.test = passThrough(f, 'test');
  log.length = 0;
  const out = $.from(m.foldRanges(BASE, 'markdown'));
  RegExp.prototype.test = f;
  result = { out, log: $.from(log) };
} else if (JOB.slot) {
  // A pass-through Proxy (or, with getter, a getter that gives the real one) in a helper's place, put in before load or
  // after it (before the first call): the traps or getter calls at load and at the call.
  const [path, key] = JOB.slot, o = path === 'Function.prototype' ? Function.prototype : globalThis[path], was = o[key];
  const put = () => { if (JOB.getter) $.define(o, key, { __proto__: null, get() { said('getter ' + key); return was; }, configurable: true }); else o[key] = passThrough(was, key); };
  if (JOB.when === 'load') put();
  const m = await load(JOB.which);
  const atLoad = $.from(log); log.length = 0;
  if (JOB.when === 'after') put();
  const out = $.from(m.foldRanges(BASE, 'markdown'));
  const atCall = $.from(log);
  $.define(o, key, { __proto__: null, value: was, writable: true, configurable: true });
  const t = time(m.foldRanges, many(20000));
  result = { out, atLoad, atCall, ms: t.ms };
} else if (JOB.accessor) {
  // A pass-through Proxy as the get of one of RegExp.prototype's source and flag accessors, put in before load or
  // after it (before the first call): the traps at the first call and at a second one.
  const key = JOB.accessor, d = $.gopd(RegExp.prototype, key);
  const put = () => { $.define(RegExp.prototype, key, { __proto__: null, get: passThrough(d.get, key), configurable: true }); };
  if (JOB.when === 'load') put();
  const m = await load(JOB.which);
  log.length = 0;
  if (JOB.when === 'after') put();
  const out = $.from(m.foldRanges(BASE, 'markdown'));
  const first = $.from(log); log.length = 0;
  const again = $.from(m.foldRanges(BASE + '\n', 'markdown'));
  const second = $.from(log);
  $.define(RegExp.prototype, key, d);
  result = { out, again, first, second };
} else if (JOB.throwing) {
  // A getter that throws, put in a helper's place before load: the module still loads, as main does, and goes main's way.
  const [path, key] = JOB.throwing, o = path === 'Function.prototype' ? Function.prototype : globalThis[path], was = o[key];
  $.define(o, key, { __proto__: null, get() { said('getter ' + key); throw new Error('no ' + key); }, configurable: true });
  let m = null, failed = null;
  try { m = await load(JOB.which); } catch (e) { failed = e.message; }
  const atLoad = $.from(log); log.length = 0;
  $.define(o, key, { __proto__: null, value: was, writable: true, configurable: true });
  result = failed ? { loaded: false, failed } : { loaded: true, atLoad, out: $.from(m.foldRanges(BASE, 'markdown')), ms: time(m.foldRanges, many(20000)).ms };
} else if (JOB.async) {
  // Array.fromAsync in a helper's place before load: rejections nobody catches, once the call is over.
  let rejected = 0;
  $.process.on('unhandledRejection', () => { rejected++; });
  const [path, key] = JOB.async, o = path === 'Function.prototype' ? Function.prototype : globalThis[path];
  const was = o[key];
  o[key] = Array.fromAsync;
  const m = await load(JOB.which);
  let out;
  try { out = $.from(m.foldRanges(BASE, 'markdown')); } catch (e) { out = { threw: e.constructor.name }; }
  o[key] = was;
  for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  result = { out, rejected };
} else if (JOB.scale) {
  // The file as it stands first, alone, so a slow one fails on its own time; then main, where it can be built.
  const now = await load('now'), n = JOB.scale;
  result = { now: time(now.foldRanges, many(n)), old: JOB.main && MAIN ? time((await load('main')).foldRanges, many(n)) : null };
} else {
  const row = ROWS[JOB.row];
  let undo = null;
  if (row.odd && !row.when) undo = row.odd();
  const main = await load('main'), now = await load('now');
  if (row.odd && row.when === 'after') undo = row.odd();
  const undoThen = row.then ? row.then() : null;
  const text = row.proxyLine ? proxyText() : row.text ?? BASE;
  if (row.when === 'between') {
    // A first call (the kit is made), the built-in changed, then a second call on a new text.
    const first = { old: call(main.foldRanges, row, BASE + '\n'), now: call(now.foldRanges, row, BASE + '\n') };
    undo = row.odd();
    result = { first, old: call(main.foldRanges, row, text), now: call(now.foldRanges, row, text) };
  } else result = { old: call(main.foldRanges, row, text), now: call(now.foldRanges, row, text) };
  if (undoThen) undoThen();
  if (undo) undo();
  // A helper row: the next call goes main's way too (20,000 spaces: main's way takes about 240 ms, delimShape under 2).
  if (row.helper) { const t = time(now.foldRanges, many(20000)); result.ms = t.ms; result.helper = true; }
}
process.stdout.write($.JSON.stringify(result));
`;

const child = (job) => {
  const src = `const FOLD = ${JSON.stringify(FOLD)}, BLANK = ${JSON.stringify(BLANK)}, JOB_JSON = ${JSON.stringify(JSON.stringify(job))};\n${CHILD}`;
  // The scaling child gets a minute: main's way at 400,000 spaces would take minutes.
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: 60000 });
  if (r.error) return { failed: String(r.error.code || r.error.message) };
  if (r.status !== 0) return { failed: `exit ${r.status}: ${r.stderr.slice(0, 1500)}` };
  try { return JSON.parse(r.stdout); } catch { return { failed: `no answer: ${r.stdout.slice(0, 300)}` }; }
};

export default ({ errors }) => {
  const say = (what) => errors.push(`md delim linear: ${what}`);
  const list = child({ list: true });
  if (list.failed) { say(list.failed); return; }
  if (!list.main) say('code-fold.js has no new block or delimTest call to take out, so main cannot be built');
  if (list.rows.length < 46) say(`only ${list.rows.length} rows`);
  for (const row of list.rows) {
    const r = child({ row });
    if (r.failed) { say(`${row}: ${r.failed}`); continue; }
    const { old, now } = r;
    if (r.first && !isDeepStrictEqual(r.first.old, r.first.now)) say(`${row}, first call: ${JSON.stringify(r.first.now).slice(0, 400)} want ${JSON.stringify(r.first.old).slice(0, 400)}`);
    if (r.helper) {
      const mine = { ...now, log: now.log.filter((l) => !l.startsWith('helper ')) };
      if (!isDeepStrictEqual(old, mine)) say(`${row}: ${JSON.stringify(now).slice(0, 500)} want ${JSON.stringify(old).slice(0, 500)}`);
      if (!now.log.some((l) => l.startsWith('helper '))) say(`${row}: the kit never called the wrapped helper`);
      if (!(r.ms >= 60)) say(`${row}: the next call took ${Math.round(r.ms)} ms, so delimShape ran with the helper odd`);
      continue;
    }
    if (!isDeepStrictEqual(old, now)) say(`${row}: ${JSON.stringify(now).slice(0, 500)} want ${JSON.stringify(old).slice(0, 500)}`);
  }
  // The rows meet what they are made to.
  const seen = (row, test) => { const r = child({ row }); if (r.failed || !test(r.old)) say(`${row} met nothing: ${JSON.stringify(r).slice(0, 300)}`); };
  seen('a table, a failed one, a list with both', (o) => o.out.length >= 4 && o.statics[0] !== 'p');
  seen('the last line fails, so main leaves RegExp.$1 as the fold before it set it', (o) => o.statics[10] !== 'xpqy');
  seen('RegExp.prototype.test wrapped after load', (o) => o.log.filter((l) => l === 'test').length >= 1);
  seen('RegExp.prototype.exec wrapped after the first call', (o) => o.log.includes('exec'));
  seen('RegExp.prototype.exec deleted, a getter on Object.prototype', (o) => o.log.includes('proto exec'));
  seen('a Proxy as a line', (o) => o.log.some((l) => l.startsWith('line get')));
  seen('only lines DELIM turns down', (o) => o.out.length === 3);
  const plain = child({ row: 'the compile rows\' text, plain' }).old?.out;
  // To '.*' main's folds change; to its own source with g they are main's plain ones (main resets lastIndex on each
  // failed line), but only while every line still goes to DELIM.
  seen('a self-restoring test that compiles DELIM to /.*/', (o) => o.log.includes('compiled') && !!plain && !isDeepStrictEqual(o.out, plain));
  seen(`a self-restoring test that compiles DELIM to /${DELIM_SRC.slice(1, -1)}/g`, (o) => o.log.includes('compiled') && isDeepStrictEqual(o.out, plain));
  seen('a self-restoring test that leaves DELIM.lastIndex an object with a valueOf', (o) => o.log.filter((l) => l === 'lastIndex valueOf').length >= 2);
  // delimShape and DELIM agree on every short string (the PR ran up to 9 characters, 12,093,235 strings).
  const d = child({ diff: 7 });
  if (d.failed || d.bad.length || d.n !== 335923 || d.yes < 5000) say(`delimShape against DELIM: ${JSON.stringify(d)}`);
  // No toString at load, as on main.
  for (const which of ['main', 'now']) { const c = child({ count: which }); if (c.atLoad !== 0) say(`${which}: toString calls at load ${JSON.stringify(c)}, want 0`); }
  // The fast way runs: with test and exec logging and made to read as native (a lying toString, the first limit), main
  // asks test (DELIM's and every other regex's) once more for each of the k failed lines; this one skips those k and
  // the kit tries the stand-in twice (on an object with no prototype, and /b/ against 'a').
  const k = 200, n = child({ native: k });
  if (n.failed || !isDeepStrictEqual(n.old.r, n.now.r) || n.old.r.length !== k + 1 || n.old.test - n.now.test !== k - 2) say(`native fakes: test ${n.now?.test} times, main ${n.old?.test}; ${JSON.stringify(n).slice(0, 300)}`);
  // The limits, measured: a pass-through Proxy holder before load is read at load and at the first call and passes;
  // after load it is a different holder, turned down before any trap; main meets neither.
  for (const name of ['Object', 'Reflect', 'Function']) {
    const pre = child({ holder: name, when: 'load', which: 'now', n: 20000 }), post = child({ holder: name, when: 'after', which: 'now', n: 20000 });
    const old = child({ holder: name, when: 'load', which: 'main', n: 4000 });
    if (pre.failed || !pre.atLoad.length || !pre.atCall.length || !(pre.ms < 60) || pre.size !== 1) say(`a ${name} Proxy before load: ${JSON.stringify(pre).slice(0, 400)}`);
    if (post.failed || post.atLoad.length || post.atCall.length || !(post.ms >= 60) || post.size !== 1) say(`a ${name} Proxy after load: ${JSON.stringify(post).slice(0, 400)}`);
    if (old.failed || old.atLoad.length || old.atCall.length) say(`main with a ${name} Proxy: ${JSON.stringify(old).slice(0, 400)}`);
  }
  // A stateful trap on a holder can make the call read otherwise than main: here it wraps test, which main never meets.
  const sm = child({ stateful: true, which: 'main' }), sn = child({ stateful: true, which: 'now' });
  if (sm.failed || sn.failed || !isDeepStrictEqual(sm.out, sn.out) || sm.log.length || !sn.log.includes('test')) say(`a stateful Function Proxy: main ${JSON.stringify(sm).slice(0, 300)}, now ${JSON.stringify(sn).slice(0, 300)}`);
  // A Proxy in test's place: the kit runs its getPrototypeOf and getOwnPropertyDescriptor (toString) traps, once, then
  // goes main's way; the rest of the log is main's.
  const pm = child({ fnProxy: true, which: 'main' }), pn = child({ fnProxy: true, which: 'now' });
  const extra = pn.log && pn.log.filter((l) => !l.endsWith(' apply'));
  if (pm.failed || pn.failed || !isDeepStrictEqual(pm.out, pn.out) || !isDeepStrictEqual(pm.log, pn.log.filter((l) => l.endsWith(' apply')))
    || !isDeepStrictEqual(extra, ['test getPrototypeOf', 'test gopd toString'])) say(`a Proxy as test: main ${JSON.stringify(pm).slice(0, 300)}, now ${JSON.stringify(pn).slice(0, 300)}`);
  // A Proxy in a helper's place: after load (before the first call) its getPrototypeOf and getOwnPropertyDescriptor
  // ('toString') traps run once each; before load, apply traps too (the kit's tries: 10, 15, 9, 3, 12 and 5 times). A getter there before load runs
  // once, at load, and never at the call. Each time the call then goes main's way; main meets none of them.
  const SLOTS = [['Object', 'getOwnPropertyDescriptor'], ['Object', 'hasOwn'], ['Object', 'getPrototypeOf'], ['Object', 'setPrototypeOf'], ['Reflect', 'apply'], ['Function.prototype', 'toString']];
  for (const [path, key] of SLOTS) {
    const at = (when, which, getter) => child({ slot: [path, key], when, which, getter });
    const old = at('load', 'main'), pre = at('load', 'now'), post = at('after', 'now'), get = at('load', 'now', true);
    const two = [`${key} getPrototypeOf`, `${key} gopd toString`], tag = `a Proxy as ${path}.${key}`;
    if (old.failed || old.atLoad.length || old.atCall.length) say(`${tag}, main: ${JSON.stringify(old).slice(0, 300)}`);
    for (const r of [pre, post, get]) if (r.failed || !isDeepStrictEqual(r.out, old.out) || !(r.ms >= 60)) say(`${tag}: ${JSON.stringify(r).slice(0, 300)}`);
    const applies = { getOwnPropertyDescriptor: 10, hasOwn: 15, getPrototypeOf: 9, setPrototypeOf: 3, apply: 12, toString: 5 }[key];
    if (pre.failed || pre.atLoad.length || !isDeepStrictEqual(pre.atCall.filter((l) => l !== `${key} apply`), two) || pre.atCall.filter((l) => l === `${key} apply`).length !== applies) say(`${tag} before load: ${JSON.stringify(pre).slice(0, 300)}`);
    if (post.failed || post.atLoad.length || !isDeepStrictEqual(post.atCall, two)) say(`${tag} after load: ${JSON.stringify(post).slice(0, 300)}`);
    if (get.failed || !isDeepStrictEqual(get.atLoad, [`getter ${key}`]) || get.atCall.length) say(`a getter as ${path}.${key} before load: ${JSON.stringify(get).slice(0, 300)}`);
  }
  // A Proxy as the get of RegExp.prototype's source or a flag accessor, before load or after: the kit's getter check runs
  // its getPrototypeOf and getOwnPropertyDescriptor ('toString') traps once each at the first call, none at the second;
  // main runs none; the folds are main's.
  for (const key of ['source', 'hasIndices', 'global', 'ignoreCase', 'multiline', 'dotAll', 'unicode', 'unicodeSets', 'sticky']) {
    for (const when of ['load', 'after']) {
      const am = child({ accessor: key, when, which: 'main' }), an = child({ accessor: key, when, which: 'now' });
      if (am.failed || an.failed || am.first.length || am.second.length || !isDeepStrictEqual(am.out, an.out) || !isDeepStrictEqual(am.again, an.again)
        || !isDeepStrictEqual(an.first, [`${key} getPrototypeOf`, `${key} gopd toString`]) || an.second.length)
        say(`a Proxy as RegExp.prototype.${key}'s getter (${when}): main ${JSON.stringify(am).slice(0, 200)}, now ${JSON.stringify(an).slice(0, 300)}`);
    }
  }
  // A throwing getter in a helper's place before load: main loads, and so does this one, with main's folds and time.
  for (const [path, key] of SLOTS) {
    const tm = child({ throwing: [path, key], which: 'main' }), tn = child({ throwing: [path, key], which: 'now' });
    if (tm.failed || !tm.loaded || tn.failed || !tn.loaded || !isDeepStrictEqual(tm.out, tn.out) || !(tn.ms >= 60) || !isDeepStrictEqual(tn.atLoad, [`getter ${key}`]))
      say(`a throwing getter as ${path}.${key} before load: main ${JSON.stringify(tm).slice(0, 200)}, now ${JSON.stringify(tn).slice(0, 200)}`);
  }
  // Array.fromAsync in a helper's place before load: the folds are main's, and the slots the note names leave a
  // rejection nobody catches (main: none).
  const ASYNC_LEAVES = ['Object.getOwnPropertyDescriptor', 'Object.hasOwn', 'Object.setPrototypeOf', 'Reflect.apply', 'Function.prototype.toString'];
  for (const [path, key] of [['Object', 'getOwnPropertyDescriptor'], ['Object', 'hasOwn'], ['Object', 'getPrototypeOf'], ['Object', 'setPrototypeOf'], ['Reflect', 'apply'], ['Function.prototype', 'toString']]) {
    const am = child({ async: [path, key], which: 'main' }), an = child({ async: [path, key], which: 'now' });
    const leaves = ASYNC_LEAVES.includes(`${path}.${key}`);
    if (am.failed || an.failed || !isDeepStrictEqual(am.out, an.out) || am.rejected !== 0 || (an.rejected > 0) !== leaves) say(`Array.fromAsync as ${path}.${key}: main ${JSON.stringify(am).slice(0, 200)}, now ${JSON.stringify(an).slice(0, 200)}`);
  }
  // Scaling: a '|' line under a '|' line, then n spaces and '|x'. 40,000 against main (about 0.95 s there); 400,000
  // alone (main's way would take minutes, past the child's minute).
  const mid = child({ scale: 40000, main: true }), big = child({ scale: 400000 });
  if (mid.failed) say(`40,000 spaces: ${mid.failed}`);
  else {
    if (mid.now.size !== 1 || mid.old?.size !== 1) say(`40,000 spaces: ${JSON.stringify(mid)}`);
    if (mid.now.ms > 100 || !(mid.now.ms * 10 < mid.old?.ms)) say(`40,000 spaces: ${Math.round(mid.now.ms)} ms, main ${Math.round(mid.old?.ms)} ms`);
  }
  if (big.failed) say(`400,000 spaces: ${big.failed}`);
  else if (big.now.ms > 200 || big.now.size !== 1) say(`400,000 spaces: ${Math.round(big.now.ms)} ms`);
};
