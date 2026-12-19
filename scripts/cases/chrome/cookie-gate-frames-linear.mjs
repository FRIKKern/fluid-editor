// scripts/cases/chrome/cookie-gate-frames-linear.mjs: with the Cookie Banner on, an Embed block's pasted code has each
// frame's src made data-src (cookie-banner.js's gateFrames) in linear time. main's /<iframe\b([^>]*?)\ssrc=/gi read on to
// the next > or the end at every <iframe with no ' src=' before it, so a long run of '<iframe ' took the square of its
// length. gateFrames now walks the code once while main's replace could not differ (see the note above gateFrames).
// Each row runs main's gateFrames (copied in below) and this one in a child Node, on the same made-up code, with traps
// on Object.prototype that log any read they meet: every text given, thrown error and logged read is the same. Rows
// that change built-ins (in the child, so this Node is never touched) do it before the module loads, after it loads, or
// from inside the code's own toString; one row makes a logging exec read as native, so its count shows the walk at work.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const MOD = new URL('../../../app/src/cookie-banner.js', import.meta.url).href;

// main's gateFrames, as it was before this change.
const OLD_LINE = "export const gateFrames = (html) => String(html).replace(/<iframe\\b([^>]*?)\\ssrc=/gi, '<iframe$1 data-src=');";
const OLD_SRC = OLD_LINE.replace('export const gateFrames = ', 'return ');

const CHILD = String.raw`
const JOB = JSON.parse(JOB_JSON);
// The child's own globals and helpers, kept: a row puts lexical names over them, or swaps a helper.
const $ = { Object, Reflect, JSON, Array, String, RegExp, exec: RegExp.prototype.exec, gopd: Object.getOwnPropertyDescriptor, define: Object.defineProperty, apply: Reflect.apply, setProto: Object.setPrototypeOf };
const { runInThisContext } = await import('node:vm');
const OLD = new Function(OLD_SRC)();
const log = [];
const realToString = Function.prototype.toString, NATIVE = new Map();
const nativeLike = () => {
  const toString = function toString() { if (this === toString) return 'function toString() { [native code] }'; const n = NATIVE.get(this); return n !== undefined ? 'function ' + n + '() { [native code] }' : $.apply(realToString, this, []); };
  Function.prototype.toString = toString;
};
// A logging stand-in for a built-in method (it reads as native only when NATIVE has it and nativeLike ran). A wrap made
// from inside the code's toString is undone after its run, so main's run and this one each start alike.
const later = [];
const wrap = (o, k, name, look) => { const f = o[k]; const w = { [name]: function (...a) { log.push(name); return $.apply(f, this, a); } }[name]; o[k] = w; if (look) NATIVE.set(w, name); const undo = () => { o[k] = f; }; later.push(undo); return undo; };
// A helper that, once called, puts the one it stood for back (logged as 'helper ...').
const selfRestoring = (o, k, name) => () => { const f = o[k]; o[k] = { [name]: function (...a) { log.push('helper ' + name); o[k] = f; return $.apply(f, this, a); } }[name]; return () => { o[k] = f; }; };
// A getter on o's key that logs tag and wraps exec (main never reads it, so neither may this).
const tamper = (o, key, tag) => () => { $.define(o, key, { __proto__: null, get() { log.push(tag); wrap(RegExp.prototype, 'exec', 'exec'); return undefined; }, configurable: true }); return () => { delete o[key]; }; };
const asApply = (f) => () => { const was = Reflect.apply; Reflect.apply = f; return () => { Reflect.apply = was; }; };
const swap = (o, k, v) => () => { const was = o[k]; o[k] = v; return () => { o[k] = was; }; };
const getterAt = (o, k, d, tag, then = (g, t) => $.apply(g, t, [])) => () => { const was = $.gopd(o, k); $.define(o, k, { __proto__: null, get() { log.push(tag); return then(d.get, this); }, configurable: true }); return () => $.define(o, k, was); };
const EMBED = '<div class="x"><iframe width="560" height="315" src="https://www.youtube-nocookie.com/embed/abc" title="A"></iframe>\n<IFRAME\tSRC=https://player.vimeo.com/video/1></IFRAME><iframe data-src="kept"></iframe><iframe-x src=1><iframe></div>';
// Rows: { html() } run on plain built-ins; when: 'load' (before the module loads, the default for a row with odd),
// 'after' (after it loads, before the first call); then: set after load.
const ROWS = {
  'a pasted YouTube and Vimeo embed': { html: () => EMBED },
  'nothing to gate': { html: () => '<p>Hello</p>' },
  'empty': { html: () => '' },
  'null': { html: () => null },
  'a number': { html: () => 5 },
  'a String object': { html: () => new String(EMBED) },
  'an array': { html: () => ['<iframe', ' src=1>'] },
  'an object whose toString logs': { html: () => ({ toString() { log.push('toString'); return EMBED; } }) },
  'an object whose toString throws': { html: () => ({ toString() { log.push('toString'); throw new RangeError('no'); } }) },
  'a Proxy whose traps log': { html: () => new Proxy({}, { get(t, k) { log.push('get ' + $.String(k)); return k === Symbol.toPrimitive ? () => EMBED : undefined; } }) },
  'a long run of <iframe with no src': { html: () => '<iframe '.repeat(3000) + 'src=1>' },
  // Changed from inside String(html), after the kit's check could not see it.
  'the toString wraps exec': { html: () => ({ toString() { wrap(RegExp.prototype, 'exec', 'exec'); return EMBED; } }) },
  'the toString wraps String.prototype.replace': { html: () => ({ toString() { wrap(String.prototype, 'replace', 'replace'); return EMBED; } }) },
  'the toString swaps the global getter': { html: () => ({ toString() { const d = $.gopd(RegExp.prototype, 'global'); $.define(RegExp.prototype, 'global', { __proto__: null, get() { log.push('global'); return $.apply(d.get, this, []); }, configurable: true }); later.push(() => $.define(RegExp.prototype, 'global', d)); return EMBED; } }) },
  // Built-ins changed before the module loads or after it, before the first call.
  'String.prototype.replace wrapped before load': { html: () => EMBED, odd: () => wrap(String.prototype, 'replace', 'replace') },
  'String.prototype.replace wrapped after load': { html: () => EMBED, when: 'after', odd: () => wrap(String.prototype, 'replace', 'replace') },
  'RegExp.prototype[Symbol.replace] wrapped': { html: () => EMBED, when: 'after', odd: () => wrap(RegExp.prototype, Symbol.replace, '[Symbol.replace]') },
  'RegExp.prototype.exec wrapped before load': { html: () => EMBED, odd: () => wrap(RegExp.prototype, 'exec', 'exec') },
  'RegExp.prototype.exec wrapped after load': { html: () => EMBED, when: 'after', odd: () => wrap(RegExp.prototype, 'exec', 'exec') },
  'RegExp.prototype.exec a throwing getter': { html: () => EMBED, when: 'after', odd: () => { const was = $.gopd(RegExp.prototype, 'exec'); $.define(RegExp.prototype, 'exec', { __proto__: null, get() { log.push('get exec'); throw new TypeError('no exec'); }, configurable: true }); return () => $.define(RegExp.prototype, 'exec', was); } },
  'a RegExp flags getter swapped': { html: () => EMBED, when: 'after', odd: getterAt(RegExp.prototype, 'flags', $.gopd(RegExp.prototype, 'flags'), 'flags') },
  'the ignoreCase getter says false': { html: () => EMBED, when: 'after', odd: getterAt(RegExp.prototype, 'ignoreCase', $.gopd(RegExp.prototype, 'ignoreCase'), 'ignoreCase', () => false) },
  'RegExp.prototype.global deleted, a getter on Object.prototype': { html: () => EMBED, when: 'after', odd: () => { const d = $.gopd(RegExp.prototype, 'global'); delete RegExp.prototype.global; $.define(Object.prototype, 'global', { __proto__: null, get() { log.push('proto global'); return $.apply(d.get, this, []); }, configurable: true }); return () => { delete Object.prototype.global; $.define(RegExp.prototype, 'global', d); }; } },
  'String.prototype on another prototype': { html: () => EMBED, when: 'after', odd: () => { const P = { __proto__: Object.prototype }; $.setProto(String.prototype, P); return () => { $.setProto(String.prototype, Object.prototype); }; } },
  // A global getter that reads RegExp.$1 (seeded 'seed' before each call): a try that made a RegExp match before main's
  // replace ran would change what it gives.
  'a global getter that reads RegExp.$1': { html: () => '<iframe src=1><iframe src=2>', when: 'after', odd: getterAt(RegExp.prototype, 'global', $.gopd(RegExp.prototype, 'global'), 'global', () => { log.push('global sees ' + $.RegExp.$1); return $.RegExp.$1 === 'seed'; }) },
  'RegExp.$1 and the rest after many frames': { html: () => 'x <IFRAME a\tSRC=1> y '.repeat(50) + '<iframe (b) src=2> z <iframe c' },
  // Same-named look-alikes and others in the kit's places: its tries show them, running no code of the page's.
  'String.prototype.replaceAll as replace': { html: () => EMBED, when: 'after', odd: swap(String.prototype, 'replace', String.prototype.replaceAll) },
  'Object.prototype.toString as Function.prototype.toString': { html: () => EMBED, when: 'after', odd: swap(Function.prototype, 'toString', Object.prototype.toString) },
  'Error.prototype.toString as Function.prototype.toString': { html: () => EMBED, when: 'after', odd: swap(Function.prototype, 'toString', Error.prototype.toString) },
  "Reflect.getOwnPropertyDescriptor as Object's": { html: () => EMBED, odd: swap(Object, 'getOwnPropertyDescriptor', Reflect.getOwnPropertyDescriptor) },
  "Reflect.getPrototypeOf as Object's": { html: () => EMBED, odd: swap(Object, 'getPrototypeOf', Reflect.getPrototypeOf) },
  "Reflect.setPrototypeOf as Object's": { html: () => EMBED, odd: swap(Object, 'setPrototypeOf', Reflect.setPrototypeOf) },
  "Reflect.has as Object's hasOwn": { html: () => EMBED, odd: swap(Object, 'hasOwn', Reflect.has) },
  'Function.prototype.apply as Reflect.apply': { html: () => EMBED, odd: asApply(Function.prototype.apply) },
  'String.prototype.trim as toString, a Symbol.toPrimitive getter on Function.prototype': { html: () => EMBED, when: 'after', odd: swap(Function.prototype, 'toString', String.prototype.trim), then: tamper(Function.prototype, Symbol.toPrimitive, 'toPrimitive') },
  'Iterator.prototype.toArray as toString, a next getter on Function.prototype': { html: () => EMBED, when: 'after', odd: swap(Function.prototype, 'toString', Iterator.prototype.toArray), then: tamper(Function.prototype, 'next', 'next') },
  'String as Reflect.apply, a Symbol.toPrimitive getter on Function.prototype': { html: () => EMBED, odd: asApply(String), then: tamper(Function.prototype, Symbol.toPrimitive, 'toPrimitive') },
  'JSON.stringify as Reflect.apply, a toJSON getter on Object.prototype': { html: () => EMBED, odd: asApply(JSON.stringify), then: tamper(Object.prototype, 'toJSON', 'toJSON') },
  'Object.defineProperty as Reflect.apply, a value getter on Object.prototype': { html: () => EMBED, odd: asApply(Object.defineProperty), then: tamper(Object.prototype, 'value', 'value') },
  'an inherited toString getter on a swapped prototype of replace': { html: () => EMBED, when: 'after', odd: () => { const f = String.prototype.replace, P = { __proto__: Function.prototype, get toString() { log.push('toString getter'); return realToString; } }; $.setProto(f, P); return () => { $.setProto(f, Function.prototype); }; } },
  'a toString of its own on replace': { html: () => EMBED, when: 'after', odd: () => { const f = String.prototype.replace; f.toString = function toString() { log.push('own toString'); return 'function replace() { [native code] }'; }; return () => { delete f.toString; }; } },
  'a getter on globalThis.Object before load': { html: () => EMBED, helper: true, odd: () => { const d = $.gopd(globalThis, 'Object'); $.define(globalThis, 'Object', { __proto__: null, get() { log.push('helper get Object'); return d.value; }, configurable: true }); return () => $.define(globalThis, 'Object', d); } },
  'a self-restoring Object.getOwnPropertyDescriptor': { html: () => EMBED, helper: true, odd: selfRestoring(Object, 'getOwnPropertyDescriptor', 'getOwnPropertyDescriptor') },
  'a self-restoring Object.hasOwn': { html: () => EMBED, helper: true, odd: selfRestoring(Object, 'hasOwn', 'hasOwn') },
  'a self-restoring Object.getPrototypeOf': { html: () => EMBED, helper: true, odd: selfRestoring(Object, 'getPrototypeOf', 'getPrototypeOf') },
  'a self-restoring Object.setPrototypeOf': { html: () => EMBED, helper: true, odd: selfRestoring(Object, 'setPrototypeOf', 'setPrototypeOf') },
  'a self-restoring Reflect.apply': { html: () => EMBED, helper: true, odd: selfRestoring(Reflect, 'apply', 'apply') },
  'a self-restoring Function.prototype.toString': { html: () => EMBED, helper: true, when: 'after', odd: selfRestoring(Function.prototype, 'toString', 'toString') },
  // Lexical names over the globals: a let String meets both the same way; the others are never asked.
  'a lexical String that logs': { html: () => EMBED, when: 'after', odd: () => { globalThis.__log = log; runInThisContext("let String = (x) => { __log.push('let String'); return { replace(a, b) { __log.push('replace ' + a.source + ' ' + b); return 'replaced'; } }; }; true"); return () => {}; } },
  'lexical RegExp, Symbol, Object, Reflect, Function, JSON and Array': { html: () => '<iframe '.repeat(30000), fast: true, when: 'after', odd: () => { runInThisContext('let RegExp = 1, Symbol = 2, Object = 3, Reflect = 4, Function = 5, JSON = 6, Array = 7; true'); return () => {}; } },
};
// Helpers that put themselves back once called, made to read as native: only the check that each still sits where it was
// read shows them.
const nativeRestoring = (o, k, name) => () => { nativeLike(); const undo = selfRestoring(o, k, name)(); NATIVE.set(o[k], name); return () => { undo(); Function.prototype.toString = realToString; }; };
for (const [o, k, name] of [[Object, 'getOwnPropertyDescriptor'], [Object, 'hasOwn'], [Object, 'getPrototypeOf'], [Object, 'setPrototypeOf'], [Reflect, 'apply']].map(([o, k]) => [o, k, k])) {
  ROWS['a self-restoring ' + (o === Reflect ? 'Reflect.' : 'Object.') + k + ' that reads as native'] = { html: () => EMBED, helper: true, odd: nativeRestoring(o, k, name) };
}
// Each row changed after load runs again with the kit made by a call before the change, so only the check at each call
// can see it.
for (const name of $.Object.keys(ROWS)) {
  const row = ROWS[name];
  if (!row.helper && (row.when === 'after' || name.startsWith('the toString'))) ROWS[name + ', the kit made first'] = { ...row, warm: true };
}
// Traps on Object.prototype: a read that reaches one is logged (none should, but main's own reads where a row makes them).
const TRAPS = ['next', 'toString', 'valueOf', 'then', 'name', 'value', 'get', 'set', 'flags', 'global', 'ignoreCase', 'unicode', 'source', 'replace', 'exec', 'lastIndex', 'index', 'groups', 'input', 'toJSON', Symbol.toPrimitive, Symbol.replace, Symbol.toStringTag];
const trapOn = () => {
  const OP = $.Object.prototype, had = TRAPS.map((k) => [k, $.gopd(OP, k)]);
  for (const [k, d] of had) if (!d) $.define(OP, k, { __proto__: null, get() { log.push('trap ' + $.String(k)); return undefined; }, configurable: true });
  return () => { for (const [k, d] of had) if (!d) delete OP[k]; };
};
// RegExp's legacy statics, which every match sets: before each call a match of /(seed)/ sets them, and after it they
// must read as main's replace leaves them.
const STATICS = ['$1', '$2', '$3', '$4', '$5', '$6', '$7', '$8', '$9', 'lastMatch', 'lastParen', 'leftContext', 'rightContext', 'input'];
const seed = () => { $.apply($.exec, /(seed)/, ['seed']); };
const statics = () => STATICS.map((k) => $.RegExp[k]);
const call = (f, row) => {
  log.length = 0;
  const html = row.html();
  seed();
  const off = trapOn();
  let out, after;
  try { out = f(html); } catch (e) { out = { threw: e.constructor.name + ': ' + e.message }; }
  after = statics();
  off();
  while (later.length) later.pop()();
  return { out, log: [...log], statics: after };
};
const timed = (f, s) => { const t = performance.now(), out = f(s); return { ms: performance.now() - t, out }; };
let result;
if (JOB.list) result = { rows: $.Object.keys(ROWS) };
else if (JOB.count) {
  // Function.prototype.toString calls at load: this module's, or main's (the gate block put back to main's one line,
  // imported as a data: URL with its imports made absolute). The module's other exports make the same calls in both.
  if (JOB.count === 'main') {
    const { readFileSync } = await import('node:fs');
    const text = readFileSync(new URL(MOD), 'utf8'), a = text.indexOf('// gate:start\n'), b = text.indexOf('// gate:end\n');
    if (a < 0 || b < a) throw new Error('no gate:start / gate:end in the module');
    const main = text.slice(0, a) + OLD_LINE + '\n' + text.slice(b + 12);
    // A load hook serves main's text at the module's own address, so its imports (one imports it back) load as they do.
    const hook = 'export async function load(url, context, next) { return url === ' + $.JSON.stringify(MOD) + " ? { format: 'module', source: " + $.JSON.stringify(main) + ', shortCircuit: true } : next(url, context); }';
    (await import('node:module')).register('data:text/javascript,' + encodeURIComponent(hook));
  }
  let n = 0;
  const who = [];
  Function.prototype.toString = function toString() { n++; who.push(this.name); return Reflect.apply(realToString, this, []); };
  const m = await import(MOD);
  const atLoad = n, names = [...who];
  Function.prototype.toString = realToString;
  result = { atLoad, who: names, works: m.gateFrames('<iframe src=1>'), walk: typeof m.gateFrames === 'function' && realToString.call(m.gateFrames).includes('gateWalk') };
} else if (JOB.plain) {
  // Made-up code from pieces, then every code unit in each place the pattern reads one.
  const { gateFrames } = await import(MOD);
  const parts = ['<iframe', '<IFRAME', '<iFrAmE', ' src=', '\tSRC=', '\u00a0sRc=', '\u2028src=', '\u180esrc=', '>', ' ', 'a', '_', '1', '-', '<', 'src=', ' src', '\n', '\u0131', '\u017f', '\u212a', '"', "'", '<iframex', '<iframe-', '<iframe\u00e9'];
  let lcg = 7;
  const rand = (k) => { lcg = (lcg * 1103515245 + 12345) % 2147483648; return Math.floor(lcg / 65536) % k; };
  let texts = 0, gated = 0, bad = [];
  const same = (t) => {
    texts++;
    seed(); const a = OLD(t), sa = statics();
    seed(); const b = gateFrames(t), sb = statics();
    if (a !== t) gated++;
    let ok = a === b;
    for (let k = 0; k < STATICS.length; k++) if (sa[k] !== sb[k]) ok = false;
    if (!ok && bad.length < 5) bad.push([t, a, b, sa, sb]);
  };
  for (let r = 0; r < 20000; r++) { let t = ''; const len = 1 + rand(16); for (let k = 0; k < len; k++) t += parts[rand(parts.length)]; same(t); }
  for (let c = 0; c < 65536; c++) {
    const ch = $.String.fromCharCode(c);
    for (const t of ['<iframe' + ch + 'src=x', '<iframe x' + ch + 'src=y>', '<' + ch + 'frame src=1', '<ifram' + ch + ' src=1', '<iframe ' + ch + 'rc=1', '<iframe s' + ch + 'c=1', '<iframe sr' + ch + '=1', '<iframe src' + ch + '1', '<iframe' + ch]) same(t);
  }
  result = { texts, gated, bad };
} else if (JOB.native) {
  // A logging exec made to read as native before load: the kit takes it, so the walk shows by never calling it.
  nativeLike();
  wrap(RegExp.prototype, 'exec', 'exec', true);
  later.length = 0;
  const { gateFrames } = await import(MOD);
  const s = '<iframe '.repeat(JOB.native) + '<iframe src=1>'.repeat(JOB.native);
  const count = (f) => { log.length = 0; const out = f(s); return { out, exec: log.filter((l) => l === 'exec').length }; };
  // The first call's tries of exec (two: one throws, one finds 'b') are counted apart; the walk is the second call.
  log.length = 0;
  gateFrames('');
  const tries = log.filter((l) => l === 'exec').length;
  result = { old: count(OLD), now: count(gateFrames), tries };
} else if (JOB.scale) {
  const { gateFrames } = await import(MOD);
  result = {};
  for (const [name, unit, k, old] of JOB.scale) {
    const s = unit.repeat(k);
    result[name] = { length: s.length, now: timed(gateFrames, s), old: old ? timed(OLD, s) : null };
    result[name].same = old ? result[name].now.out === result[name].old.out : null;
    result[name].changed = result[name].now.out !== s;
    delete result[name].now.out; if (old) delete result[name].old.out;
  }
} else {
  const row = ROWS[JOB.row];
  let undo = null;
  if (row.odd && (row.when ?? 'load') === 'load') { undo = row.odd(); later.length = 0; }
  const { gateFrames } = await import(MOD);
  log.length = 0; // a getter read at load is a limit the note names; the calls are compared
  if (row.warm && gateFrames('<iframe src=1>') !== '<iframe data-src=1>') throw new Error('the warm call');
  if (row.odd && row.when === 'after') { undo = row.odd(); later.length = 0; }
  const undoThen = row.then ? row.then() : null;
  // Main first, then this one, with the odd built-in in place for both.
  const old = call(OLD, row), now = call(gateFrames, row);
  result = { old, now };
  // A helper row: the call after goes main's way (200,000 characters of '<iframe ': main about 0.8 s, the walk 4 ms).
  if (row.helper) { const s = '<iframe '.repeat(25000); log.length = 0; result.ms = timed(gateFrames, s).ms; result.helper = true; }
  if (row.fast) { result.ms = timed(gateFrames, '<iframe '.repeat(25000)).ms; result.fast = true; }
  if (undoThen) undoThen();
  if (undo) undo();
}
process.stdout.write($.JSON.stringify(result));
`;

const child = (job) => {
  const src = `const MOD = ${JSON.stringify(MOD)}, OLD_SRC = ${JSON.stringify(OLD_SRC)}, OLD_LINE = ${JSON.stringify(OLD_LINE)}, JOB_JSON = ${JSON.stringify(JSON.stringify(job))};\n${CHILD}`;
  // The scaling child gets a minute.
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: job.scale ? 60000 : 0 });
  if (r.error) return { failed: String(r.error.code || r.error.message) };
  if (r.status !== 0) throw new Error(`child failed: ${r.stderr.slice(0, 2000)}`);
  return JSON.parse(r.stdout);
};

export default ({ errors }) => {
  const say = (what) => errors.push(`cookie gate frames linear: ${what}`);
  const { rows } = child({ list: true });
  if (rows.length < 75) say(`only ${rows.length} rows`);
  const got = {};
  for (const row of rows) {
    const r = got[row] = child({ row });
    if (r.helper) {
      const mine = r.now.log.filter((l) => !l.startsWith('helper '));
      if (!isDeepStrictEqual(r.old.out, r.now.out) || !isDeepStrictEqual(r.old.log, mine)) say(`${row}: ${JSON.stringify(r.now).slice(0, 500)} want ${JSON.stringify(r.old).slice(0, 500)}`);
      if (!(r.ms >= 40)) say(`${row}: the next call took ${Math.round(r.ms)} ms, so the walk ran with the helper odd`);
      continue;
    }
    if (!isDeepStrictEqual(r.old, r.now)) say(`${row}: ${JSON.stringify(r.now).slice(0, 500)} want ${JSON.stringify(r.old).slice(0, 500)}`);
    if (r.fast && !(r.ms < 100)) say(`${row}: 200,000 characters took ${Math.round(r.ms)} ms, so the walk did not run`);
  }
  // The rows meet what they are made to: a throw, a logged call or read, where each is meant to be.
  const seen = (row, test) => { const o = got[row]?.old; if (!o || !test(o)) say(`${row} met nothing: ${JSON.stringify(o).slice(0, 300)}`); };
  const gatedEmbed = (o) => typeof o.out === 'string' && o.out.includes('<iframe width="560" height="315" data-src=') && o.out.includes('<iframe\tdata-src=') === false && o.out.includes('<iframe data-src=https://player');
  seen('a pasted YouTube and Vimeo embed', gatedEmbed);
  seen('an object whose toString throws', (o) => o.out.threw === 'RangeError: no');
  seen('a Proxy whose traps log', (o) => o.log.includes('get Symbol(Symbol.toPrimitive)'));
  seen('the toString wraps exec', (o) => o.log.includes('exec') && gatedEmbed(o));
  seen('the toString wraps String.prototype.replace', (o) => o.log.includes('replace'));
  seen('the toString swaps the global getter', (o) => o.log.includes('global'));
  seen('RegExp.prototype.exec wrapped after load', (o) => o.log.includes('exec'));
  seen('RegExp.prototype.exec a throwing getter', (o) => o.out.threw === 'TypeError: no exec');
  seen('RegExp.prototype.global deleted, a getter on Object.prototype', (o) => o.log.includes('proto global'));
  seen('String.prototype.replaceAll as replace', gatedEmbed);
  seen('a global getter that reads RegExp.$1', (o) => o.out === '<iframe data-src=1><iframe data-src=2>' && o.log.includes('global sees seed'));
  seen('RegExp.$1 and the rest after many frames', (o) => o.statics[0] === ' (b)' && o.statics[9] === '<iframe (b) src=');
  seen('nothing to gate', (o) => o.statics[0] === 'seed');
  seen('a lexical String that logs', (o) => o.out === 'replaced' && o.log.includes('let String'));
  for (const [row, tag] of [['String.prototype.trim as toString, a Symbol.toPrimitive getter on Function.prototype', 'toPrimitive'],
    ['Iterator.prototype.toArray as toString, a next getter on Function.prototype', 'next'],
    ['String as Reflect.apply, a Symbol.toPrimitive getter on Function.prototype', 'toPrimitive'],
    ['JSON.stringify as Reflect.apply, a toJSON getter on Object.prototype', 'toJSON'],
    ['Object.defineProperty as Reflect.apply, a value getter on Object.prototype', 'value']]) seen(row, (o) => gatedEmbed(o) && !o.log.includes(tag) && !o.log.includes('exec'));
  seen('an inherited toString getter on a swapped prototype of replace', (o) => gatedEmbed(o) && !got['an inherited toString getter on a swapped prototype of replace'].now.log.includes('toString getter'));
  seen('a toString of its own on replace', (o) => gatedEmbed(o) && !got['a toString of its own on replace'].now.log.includes('own toString'));
  // Made-up code: the same text as main for every one, many of them gated.
  const p = child({ plain: true });
  if (p.bad.length || p.texts < 600000 || p.gated < 5000) say(`plain: ${p.texts} texts, ${p.gated} gated, unlike main: ${JSON.stringify(p.bad).slice(0, 600)}`);
  // The walk runs: with a logging exec made to read as native, main calls it once a frame and once more, this one once
  // (the sticky run at the last frame that sets RegExp.$1 and the rest).
  const k = 2000, n = child({ native: k });
  if (n.old.out !== n.now.out || n.old.exec !== k + 1 || n.now.exec !== 1 || n.tries !== 2) say(`native exec: ${n.now.exec} calls (main ${n.old.exec}, first-call tries ${n.tries}), same text ${n.old.out === n.now.out}`);
  // No toString call at load of its own: the same count as main's module.
  const c = child({ count: 'now' }), m = child({ count: 'main' });
  if (c.atLoad !== m.atLoad || !isDeepStrictEqual(c.who, m.who) || c.works !== '<iframe data-src=1>' || m.works !== c.works || !c.walk || m.walk) {
    say(`toString calls at load ${c.atLoad} (${c.who}), main's ${m.atLoad} (${m.who})`);
  }
  // Scaling: 400,000 characters against main, 4,000,000 alone.
  const big = child({ scale: [['run', '<iframe ', 50000, true], ['mixed', 'a <iframe b', 40000, true], ['gated', '<iframe x src=1>', 25000, true], ['huge', '<iframe ', 500000, false]] });
  if (big.failed) { say(`scaling: ${big.failed}`); return; }
  for (const name of ['run', 'mixed']) {
    const r = big[name];
    if (!r.same || r.now.ms * 10 > r.old.ms) say(`${name} (${r.length} characters): ${Math.round(r.now.ms)} ms, main ${Math.round(r.old.ms)} ms, same ${r.same}`);
  }
  if (!big.gated.same || !big.gated.changed || big.gated.now.ms > 1000) say(`gated: ${JSON.stringify(big.gated)}`);
  if (big.huge.now.ms > 1000 || big.huge.changed) say(`4,000,000 characters: ${Math.round(big.huge.now.ms)} ms`);
};
