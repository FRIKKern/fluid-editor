// scripts/cases/chrome/page-free-name-linear.mjs: New Page, Duplicate Page, a starter's page and Rename (page-list.js's
// freeName) find a free name in linear time. Each title tried ('Untitled', 'Untitled 2' ...) was checked against every
// listed page, so k listed pages of one name took k * k checks. freeName now looks each title up in a table of the
// listed titles and addresses, made again after each stored call that says taken (see the note above freeName).
// Each row runs main's freeName (copied in below) and this one in a child Node, on the same made-up pages, with traps
// on Object.prototype that log any read they meet: every name given, stored call, thrown error and trapped read is the
// same. Rows that change built-ins (in the child, so this Node is never touched) do it before the module loads, after
// it loads, or from inside stored; one row makes logging fakes read as native, so the count of toLowerCase calls shows
// the table at work.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const LIST = new URL('../../../app/src/page-list.js', import.meta.url).href;

// main's freeName and the slug it uses, as they were before this change.
const OLD_SRC = `const DEMO_SLUG = 'how-fluid-engine-works';
const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'page';
const freeName = (typed, pages, stored = () => false) => {
  const base = typed.trim(), taken = (t) => pages.some((p) => p.title.toLowerCase() === t.toLowerCase() || (p.name ?? DEMO_SLUG) === slug(t)) || stored(slug(t));
  let title = base;
  for (let n = 2; taken(title); n++) title = \`\${base} \${n}\`;
  return { name: slug(title), title };
};
return freeName;`;

const CHILD = String.raw`
const JOB = JSON.parse(JOB_JSON);
// The child's own globals and helpers, kept: a row puts lexical names over them, or swaps a helper.
const $ = { Object, Reflect, JSON, Array, String, gopd: Object.getOwnPropertyDescriptor, define: Object.defineProperty, apply: Reflect.apply, setProto: Object.setPrototypeOf };
let current = []; // the pages of the run going on
const { runInThisContext } = await import('node:vm');
const OLD = new Function(OLD_SRC)();
const log = [];
const realToString = Function.prototype.toString, NATIVE = new Map();
const nativeLike = () => {
  const toString = function toString() { if (this === toString) return 'function toString() { [native code] }'; const n = NATIVE.get(this); return n !== undefined ? 'function ' + n + '() { [native code] }' : $.apply(realToString, this, []); };
  Function.prototype.toString = toString;
};
// A logging stand-in for a built-in method (it reads as native only when NATIVE has it and nativeLike ran).
// A wrap made from inside stored is undone after its run (later), so main's run and this one each start alike; a
// row's odd built-in stays for both runs.
const later = [];
const wrap = (o, k, name, look) => { const f = o[k]; const w = { [name]: function (...a) { if (!look || $.Array.isArray(this) || typeof this === 'string') log.push(name); return $.apply(f, this, a); } }[name]; o[k] = w; if (look) NATIVE.set(w, name); const undo = () => { o[k] = f; }; later.push(undo); return undo; };
// A helper that, once called, puts the one it stood for back (logged as 'helper ...').
const selfRestoring = (o, k, name) => () => { const f = o[k]; o[k] = { [name]: function (...a) { log.push('helper ' + name); o[k] = f; return $.apply(f, this, a); } }[name]; return () => { o[k] = f; }; };
// A getter on o's key that logs tag and renames the page Home of the run going on (main never reads it).
const renamer = (o, key, tag) => () => { $.define(o, key, { __proto__: null, get() { log.push(tag); for (const p of current) if (p.title === 'Home') p.title = 'Homestead'; return undefined; }, configurable: true }); return () => { delete o[key]; }; };
// A built-in put in Reflect.apply's place before load.
const asApply = (f) => () => { const was = Reflect.apply; Reflect.apply = f; return () => { Reflect.apply = was; }; };
const SITE = () => [{ name: null, title: 'How Fluid Engine works' }, ...['About', 'Contact', 'Home', 'Services'].map((title) => ({ name: title.toLowerCase(), title }))];
const many = (base, k) => $.Array.from({ length: k }, (_, i) => ({ name: (base.toLowerCase() + (i ? '-' + (i + 1) : '')), title: base + (i ? ' ' + (i + 1) : '') }));
const said = (answer) => (n) => { log.push('stored ' + n); return answer(n); };
// Rows: { typed, pages(), stored(pages) } run on plain built-ins; when: 'load' (before the module loads), 'after' (after
// it loads, before the first call), or nothing.
const ROWS = {
  'a free name': { typed: 'Pricing', pages: SITE },
  'a taken title, any case': { typed: 'HOME', pages: SITE },
  'spaces round the typed name': { typed: '  About  ', pages: SITE },
  'nothing typed': { typed: '   ', pages: () => [...SITE(), { name: 'page', title: 'Page' }] },
  'nothing listed': { typed: 'Home', pages: () => [] },
  'the demo address, its name null': { typed: 'How fluid-engine works!', pages: SITE },
  'an address taken under another title': { typed: 'Our Story', pages: () => [...SITE(), { name: 'our-story', title: 'Story' }] },
  'many of one name': { typed: 'Untitled', pages: () => [...SITE(), ...many('Untitled', 40)] },
  'a gap in the numbers': { typed: 'Untitled', pages: () => [...SITE(), ...many('Untitled', 9).filter((p, i) => i !== 4)] },
  'stored says taken twice': { typed: 'Notes', pages: SITE, stored: () => said((n) => n === 'notes' || n === 'notes-2') },
  'stored always gives a string': { typed: 'Home', pages: SITE, stored: () => said((n) => (n === 'home-2' ? 'yes' : '')) },
  'titles and names like keys of an object': { typed: '__proto__', pages: () => [{ name: '__proto__', title: 'constructor' }, { name: 'tostring', title: '__proto__' }, { name: 'hasownproperty', title: 'valueOf' }] },
  'a title that slugs to nothing': { typed: 'Ærø', pages: () => [{ name: 'page', title: 'x' }, { name: 'page-2', title: 'y' }] },
  'names that are no string': { typed: '5', pages: () => [{ name: 5, title: 'Five' }, { name: undefined, title: 'u' }, { name: { a: 1 }, title: 'o' }] },
  'an undefined name stands for the demo': { typed: 'how fluid engine works', pages: () => [{ name: undefined, title: 'Other' }] },
  'a number title after the match': { typed: 'Home', pages: () => [...SITE(), { name: 'x', title: 7 }] },
  'a number title before the match throws': { typed: 'Home', pages: () => [{ name: 'x', title: 7 }, ...SITE()] },
  'a null page throws': { typed: 'Zed', pages: () => [...SITE(), null] },
  'a hole in pages is passed over': { typed: 'Zed', pages: () => { const a = SITE(); a.length = 7; return a; } },
  'a hole in pages, a numbered getter on Array.prototype': { typed: 'Zed', pages: () => { const a = SITE(); a.length = 7; return a; }, when: 'after', odd: () => { Object.defineProperty(Array.prototype, '5', { get() { log.push('get 5'); return { name: 'zed', title: 'Zed' }; }, configurable: true }); return () => { delete Array.prototype[5]; }; } },
  'a page whose title is a getter': { typed: 'Home', pages: () => [...SITE(), { name: 'g', get title() { log.push('get title'); return 'G'; } }] },
  'a page whose name it inherits': { typed: 'Zed', pages: () => { class P { get name() { log.push('get name'); return 'zed'; } } const p = new P(); p.title = 'P'; return [p, ...SITE()]; } },
  'pages with a some of their own': { typed: 'Home', pages: () => { const a = SITE(); a.some = function some(f) { log.push('own some'); return Array.prototype.some.call(this, f); }; return a; } },
  'pages an array-like, not an array': { typed: 'Home', pages: () => ({ length: 1, 0: { name: 'home', title: 'Home' }, some(f) { log.push('like some'); return f(this[0]); } }) },
  'a typed name whose trim gives an object': { typed: { trim: () => ({ toString() { log.push('toString'); return 'Home'; } }) }, pages: SITE },
  'stored throws': { typed: 'Zed', pages: SITE, stored: () => () => { log.push('stored'); throw new RangeError('no'); } },
  // Changed from inside stored: the table is made again, or main's way takes over, at the next title.
  'stored adds the next title': { typed: 'Notes', pages: SITE, stored: (pages) => said((n) => { if (n === 'notes') { pages.push({ name: 'x', title: 'NOTES 2' }); return true; } return false; }) },
  'stored makes a title a getter': { typed: 'Notes', pages: SITE, stored: (pages) => said((n) => { if (n === 'notes') { Object.defineProperty(pages[1], 'title', { get() { log.push('get title'); return 'Notes 2'; } }); return true; } return false; }) },
  'stored wraps Array.prototype.some': { typed: 'Notes', pages: SITE, stored: () => said((n) => { if (n === 'notes') { wrap(Array.prototype, 'some', 'some'); return true; } return false; }) },
  'stored wraps String.prototype.toLowerCase': { typed: 'Notes', pages: SITE, stored: () => said((n) => { if (n === 'notes') { wrap(String.prototype, 'toLowerCase', 'toLowerCase'); return true; } return false; }) },
  'stored wraps RegExp.prototype.exec': { typed: 'Notes', pages: SITE, stored: () => said((n) => { if (n === 'notes') { wrap(RegExp.prototype, 'exec', 'exec'); return true; } return false; }) },
  'stored makes pages a hole': { typed: 'Notes', pages: SITE, stored: (pages) => said((n) => { if (n === 'notes') { delete pages[2]; return true; } return false; }) },
  // Built-ins changed before the module loads (a row with no when) or after it, before the first call.
  'Array.prototype.some wrapped before load': { typed: 'Home', pages: SITE, odd: () => wrap(Array.prototype, 'some', 'some') },
  'Array.prototype.some wrapped after load': { typed: 'Home', pages: SITE, when: 'after', odd: () => wrap(Array.prototype, 'some', 'some') },
  'String.prototype.toLowerCase wrapped': { typed: 'Home', pages: SITE, odd: () => wrap(String.prototype, 'toLowerCase', 'toLowerCase') },
  'String.prototype.replace wrapped': { typed: 'Home', pages: SITE, when: 'after', odd: () => wrap(String.prototype, 'replace', 'replace') },
  'RegExp.prototype[Symbol.replace] wrapped': { typed: 'Home', pages: SITE, when: 'after', odd: () => wrap(RegExp.prototype, Symbol.replace, '[Symbol.replace]') },
  'RegExp.prototype.exec wrapped': { typed: 'Home', pages: SITE, when: 'after', odd: () => wrap(RegExp.prototype, 'exec', 'exec') },
  'a RegExp flags getter swapped': { typed: 'Home', pages: SITE, when: 'after', odd: () => { const d = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags'); Object.defineProperty(RegExp.prototype, 'flags', { get() { log.push('flags'); return Reflect.apply(d.get, this, []); }, configurable: true }); return () => Object.defineProperty(RegExp.prototype, 'flags', d); } },
  'RegExp.prototype.global deleted, a getter on Object.prototype': { typed: 'Home', pages: SITE, when: 'after', odd: () => { const d = Object.getOwnPropertyDescriptor(RegExp.prototype, 'global'); delete RegExp.prototype.global; Object.defineProperty(Object.prototype, 'global', { get() { log.push('proto global'); return Reflect.apply(d.get, this, []); }, configurable: true }); return () => { delete Object.prototype.global; Object.defineProperty(RegExp.prototype, 'global', d); }; } },
  // Look-alikes of the same name, native and of another prototype: the kit's tries show them, running no page code.
  'Iterator.prototype.some as Array.prototype.some': { typed: 'Home', pages: SITE, odd: () => { const f = Array.prototype.some; Array.prototype.some = Iterator.prototype.some; return () => { Array.prototype.some = f; }; } },
  'Object.prototype.toString as Function.prototype.toString': { typed: 'Home', pages: SITE, when: 'load', odd: () => { Function.prototype.toString = Object.prototype.toString; return () => { Function.prototype.toString = realToString; }; } },
  'Error.prototype.toString as Function.prototype.toString': { typed: 'Home', pages: SITE, when: 'load', odd: () => { Function.prototype.toString = Error.prototype.toString; return () => { Function.prototype.toString = realToString; }; } },
  'Reflect.getOwnPropertyDescriptor as Object\'s': { typed: 'Home', pages: SITE, when: 'load', odd: () => { const f = Object.getOwnPropertyDescriptor; Object.getOwnPropertyDescriptor = Reflect.getOwnPropertyDescriptor; return () => { Object.getOwnPropertyDescriptor = f; }; } },
  'Reflect.getPrototypeOf as Object\'s': { typed: 'Home', pages: SITE, when: 'load', odd: () => { const f = Object.getPrototypeOf; Object.getPrototypeOf = Reflect.getPrototypeOf; return () => { Object.getPrototypeOf = f; }; } },
  'Function.prototype.apply as Reflect.apply': { typed: 'Home', pages: SITE, when: 'load', odd: () => { const f = Reflect.apply; Reflect.apply = Function.prototype.apply; return () => { Reflect.apply = f; }; } },
  'String.prototype.toLocaleLowerCase as toLowerCase': { typed: 'HOME', pages: SITE, odd: () => { const f = String.prototype.toLowerCase; String.prototype.toLowerCase = String.prototype.toLocaleLowerCase; return () => { String.prototype.toLowerCase = f; }; } },
  'String.prototype.replaceAll as replace': { typed: 'Home', pages: SITE, when: 'after', odd: () => { const f = String.prototype.replace; String.prototype.replace = String.prototype.replaceAll; return () => { String.prototype.replace = f; }; } },
  // The first call's tries: a look-alike of toString meets nothing of the page's, a getter inherited by a function
  // never runs, and a helper that puts itself back once called is still found odd (helper: its own calls aside, the
  // log is main's, and the call goes main's way).
  'String.prototype.trim as Function.prototype.toString, a Symbol.toPrimitive getter that renames a page': { typed: 'Home', pages: SITE, odd: () => { Function.prototype.toString = String.prototype.trim; return () => { Function.prototype.toString = realToString; }; }, then: () => { $.define(Function.prototype, Symbol.toPrimitive, { __proto__: null, get() { log.push('toPrimitive'); for (const p of current) if (p.title === 'Home') p.title = 'Homestead'; return undefined; }, configurable: true }); return () => { delete Function.prototype[Symbol.toPrimitive]; }; } },
  'Iterator.prototype.toArray as Function.prototype.toString, a next getter on Function.prototype': { typed: 'Home', pages: SITE, odd: () => { Function.prototype.toString = Iterator.prototype.toArray; return () => { Function.prototype.toString = realToString; }; }, then: () => { $.define(Function.prototype, 'next', { __proto__: null, get() { log.push('next'); for (const p of current) if (p.title === 'Home') p.title = 'Homestead'; return undefined; }, configurable: true }); return () => { delete Function.prototype.next; }; } },
  'an inherited toString getter on a swapped prototype': { typed: 'Home', pages: SITE, when: 'after', odd: () => { const f = Array.prototype.some, P = { __proto__: Function.prototype, get toString() { log.push('toString getter'); return realToString; } }; $.setProto(f, P); return () => { $.setProto(f, Function.prototype); }; } },
  'a toString of its own on a built-in': { typed: 'Home', pages: SITE, when: 'after', odd: () => { const f = String.prototype.toLowerCase; f.toString = function toString() { log.push('own toString'); return 'function toLowerCase() { [native code] }'; }; return () => { delete f.toString; }; } },
  'String as Reflect.apply, a Symbol.toPrimitive getter on Function.prototype that renames a page': { typed: 'Home', pages: SITE, odd: asApply(String), then: renamer(Function.prototype, Symbol.toPrimitive, 'toPrimitive') },
  'JSON.stringify as Reflect.apply, a toJSON getter on Object.prototype that renames a page': { typed: 'Home', pages: SITE, odd: asApply(JSON.stringify), then: renamer(Object.prototype, 'toJSON', 'toJSON') },
  'Object.defineProperty as Reflect.apply, a value getter on Object.prototype that renames a page': { typed: 'Home', pages: SITE, odd: asApply(Object.defineProperty), then: renamer(Object.prototype, 'value', 'value') },
  'a self-restoring Object.getOwnPropertyDescriptor': { typed: 'Home', pages: SITE, helper: true, odd: selfRestoring(Object, 'getOwnPropertyDescriptor', 'getOwnPropertyDescriptor') },
  'a self-restoring Object.hasOwn': { typed: 'Home', pages: SITE, helper: true, odd: selfRestoring(Object, 'hasOwn', 'hasOwn') },
  'a self-restoring Object.getPrototypeOf': { typed: 'Home', pages: SITE, helper: true, odd: selfRestoring(Object, 'getPrototypeOf', 'getPrototypeOf') },
  'a self-restoring Object.setPrototypeOf': { typed: 'Home', pages: SITE, helper: true, odd: selfRestoring(Object, 'setPrototypeOf', 'setPrototypeOf') },
  'a self-restoring Reflect.apply': { typed: 'Home', pages: SITE, helper: true, odd: selfRestoring(Reflect, 'apply', 'apply') },
  'a self-restoring Function.prototype.toString': { typed: 'Home', pages: SITE, helper: true, odd: selfRestoring(Function.prototype, 'toString', 'toString') },
  // Lexical names over the globals: never asked, so the table still runs and nothing differs.
  'lexical Array, String, Object, RegExp, Symbol, Reflect and Function': { typed: 'Untitled', pages: () => [...SITE(), ...many('Untitled', 30)], when: 'after', odd: () => { runInThisContext("let Array = 1, String = 2, Object = 3, RegExp = 4, Symbol = 5, Reflect = 6, Function = 7, JSON = 8, Map = 9, Set = 10, Math = 11; true"); return () => {}; } },
};
// Traps on Object.prototype: a read that reaches one is logged (none should, but main's own reads where a row makes them).
const TRAPS = ['next', 'toString', 'valueOf', 'name', 'message', 'value', 'get', 'set', 'flags', 'source', 'some', 'toLowerCase', 'replace', 'exec', 'lastIndex', 'index', 'groups', 'input', Symbol.toPrimitive, Symbol.replace, Symbol.toStringTag];
const trapOn = () => {
  const OP = $.Object.prototype, had = TRAPS.map((k) => [k, $.gopd(OP, k)]);
  for (const [k, d] of had) if (!d) $.define(OP, k, { __proto__: null, get() { log.push('trap ' + $.String(k)); return undefined; }, configurable: true });
  return () => { for (const [k, d] of had) if (!d) delete OP[k]; };
};
const call = (f, row) => {
  log.length = 0;
  const pages = row.pages(), stored = row.stored ? row.stored(pages) : undefined, off = trapOn();
  current = pages;
  let out;
  try { out = stored ? f(row.typed, pages, stored) : f(row.typed, pages); } catch (e) { out = { threw: e }; }
  off();
  while (later.length) later.pop()();
  if (out && out.threw) out = { threw: out.threw.constructor.name + ': ' + out.threw.message };
  return { out, log: [...log] };
};
let result;
if (JOB.list) result = { rows: Object.keys(ROWS) };
else if (JOB.count) {
  // Function.prototype.toString calls at load.
  let n = 0;
  Function.prototype.toString = function toString() { n++; return Reflect.apply(realToString, this, []); };
  await import(LIST);
  Function.prototype.toString = realToString;
  result = { atLoad: n };
} else if (JOB.native) {
  // Logging toLowerCase and some, made to read as native before load: the table runs, so its count is linear.
  nativeLike();
  const undo = [wrap(String.prototype, 'toLowerCase', 'toLowerCase', true), wrap(Array.prototype, 'some', 'some', true)];
  later.length = 0;
  const { freeName } = await import(LIST);
  const k = JOB.native, pages = () => [...SITE(), ...many('Untitled', k)];
  const count = (f) => { log.length = 0; const r = f('Untitled', pages()); return { r, lower: log.filter((l) => l === 'toLowerCase').length, some: log.filter((l) => l === 'some').length }; };
  result = { old: count(OLD), now: count(freeName) };
  for (const u of undo) u();
} else if (JOB.scale) {
  const { freeName } = await import(LIST);
  result = {};
  for (const k of JOB.scale) {
    const pages = [...SITE(), ...many('Untitled', k)], time = (f) => { const t = performance.now(), r = f('Untitled', pages); return { ms: performance.now() - t, r }; };
    result[k] = { now: time(freeName), old: k <= 4000 ? time(OLD) : null };
  }
} else {
  const row = ROWS[JOB.row];
  let undo = null;
  if (row.odd && (row.when ?? 'load') === 'load') { undo = row.odd(); later.length = 0; }
  const { freeName } = await import(LIST);
  if (row.odd && row.when === 'after') { undo = row.odd(); later.length = 0; }
  const undoThen = row.then ? row.then() : null;
  // Main first, then this one, with the odd built-in in place for both (a row with no when sets it before load).
  const old = call(OLD, row), now = call(freeName, row);
  if (undoThen) undoThen();
  if (undo) undo();
  result = { old, now };
  // A helper row: the call after goes main's way too (2,000 pages of one name: main's way takes about 200 ms, the table 1).
  if (row.helper) { const pages = [...SITE(), ...many('Untitled', 2000)], t = performance.now(); freeName('Untitled', pages); result.ms = performance.now() - t; result.helper = true; }
}
process.stdout.write($.JSON.stringify(result));
`;

const child = (job) => {
  const src = `const LIST = ${JSON.stringify(LIST)}, OLD_SRC = ${JSON.stringify(OLD_SRC)}, JOB_JSON = ${JSON.stringify(JSON.stringify(job))};\n${CHILD}`;
  // The scaling child gets a minute: main's way at 100,000 pages would take hours.
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', maxBuffer: 64 << 20, timeout: job.scale ? 60000 : 0 });
  if (r.error) return { failed: String(r.error.code || r.error.message) };
  if (r.status !== 0) throw new Error(`child failed: ${r.stderr.slice(0, 2000)}`);
  return JSON.parse(r.stdout);
};

export default ({ errors }) => {
  const say = (what) => errors.push(`page free name linear: ${what}`);
  const { rows } = child({ list: true });
  if (rows.length < 62) say(`only ${rows.length} rows`);
  for (const row of rows) {
    const { old, now, helper, ms } = child({ row });
    if (helper) {
      const mine = now.log.filter((l) => !l.startsWith('helper '));
      if (!isDeepStrictEqual(old.out, now.out) || !isDeepStrictEqual(old.log, mine)) say(`${row}: ${JSON.stringify(now).slice(0, 500)} want ${JSON.stringify(old).slice(0, 500)}`);
      if (!(ms >= 40)) say(`${row}: the next call took ${Math.round(ms)} ms, so the table ran with the helper odd`);
      continue;
    }
    if (!isDeepStrictEqual(old, now)) say(`${row}: ${JSON.stringify(now).slice(0, 500)} want ${JSON.stringify(old).slice(0, 500)}`);
  }
  // The rows meet what they are made to: a throw, a stored call, a logged read, where each is meant to be.
  const seen = (row, test) => { const { old } = child({ row }); if (!test(old)) say(`${row} met nothing: ${JSON.stringify(old).slice(0, 300)}`); };
  seen('a number title before the match throws', (o) => !!o.out.threw);
  seen('Iterator.prototype.some as Array.prototype.some', (o) => !!o.out.threw);
  seen('stored says taken twice', (o) => o.log.length === 3 && o.out.title === 'Notes 3');
  seen('stored adds the next title', (o) => o.out.title === 'Notes 3');
  seen('stored wraps Array.prototype.some', (o) => o.log.includes('some'));
  seen('RegExp.prototype.global deleted, a getter on Object.prototype', (o) => o.log.includes('proto global'));
  seen('a page whose name it inherits', (o) => o.log.includes('get name'));
  seen('String.prototype.trim as Function.prototype.toString, a Symbol.toPrimitive getter that renames a page', (o) => o.out.title === 'Home 2' && !o.log.includes('toPrimitive'));
  for (const [row, tag] of [['String as Reflect.apply, a Symbol.toPrimitive getter on Function.prototype that renames a page', 'toPrimitive'],
    ['JSON.stringify as Reflect.apply, a toJSON getter on Object.prototype that renames a page', 'toJSON'],
    ['Object.defineProperty as Reflect.apply, a value getter on Object.prototype that renames a page', 'value']]) seen(row, (o) => o.out.title === 'Home 2' && !o.log.includes(tag));
  seen('an inherited toString getter on a swapped prototype', (o) => o.out.title === 'Home 2' && !o.log.includes('toString getter'));
  seen('a hole in pages, a numbered getter on Array.prototype', (o) => o.log.includes('get 5') && o.out.title === 'Zed 2');
  // The table runs: with toLowerCase and some made to read as native, main lower-cases about k * k / 2 times, this one
  // about 2k; some is never asked. Same name given.
  const k = 300, n = child({ native: k });
  if (!isDeepStrictEqual(n.old.r, n.now.r) || n.now.r.title !== `Untitled ${k + 1}`) say(`native fakes: ${JSON.stringify(n.now.r)} want ${JSON.stringify(n.old.r)}`);
  if (n.old.lower < (k * k) / 2 || n.now.lower > 3 * k + 20 || n.now.some !== 0) say(`native fakes: toLowerCase ${n.now.lower} (main ${n.old.lower}), some ${n.now.some}`);
  // No toString at load, as on main.
  const c = child({ count: true });
  if (c.atLoad !== 0) say(`toString calls at load ${c.atLoad}, want 0`);
  // Scaling: 4,000 pages of one name, against main; 100,000 alone.
  const big = child({ scale: [4000, 100000] });
  if (big.failed) { say(`scaling: ${big.failed}`); return; }
  if (big[4000].now.r.title !== 'Untitled 4001' || !isDeepStrictEqual(big[4000].now.r, big[4000].old.r)) say(`4,000 pages: ${JSON.stringify(big[4000])}`);
  if (big[4000].now.ms * 10 > big[4000].old.ms) say(`4,000 pages: ${Math.round(big[4000].now.ms)} ms, main ${Math.round(big[4000].old.ms)} ms`);
  if (big[100000].now.ms > 1500 || big[100000].now.r.title !== 'Untitled 100001') say(`100,000 pages: ${Math.round(big[100000].now.ms)} ms`);
};
