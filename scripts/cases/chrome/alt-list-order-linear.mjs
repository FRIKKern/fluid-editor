// scripts/cases/chrome/alt-list-order-linear.mjs: the Alt Text list (alt-list.js) keeps the order it opened with in
// linear time. Each refresh sorted the rows with order.indexOf(r.bid) inside the sort's compare, so n pictures took about
// n log n scans of the whole order on every update while the list was open. placeRows now reads each id's place once
// while nothing could make that differ (see the note above placeRows). Each row runs main's bindAltList (copied in below)
// and this one in a child Node, on the same made-up page and fake document: every list drawn, count line and logged read
// is the same. The odd built-ins are made in the child only, so this Node is never touched. Fixtures are made up.
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';

const ALT = new URL('../../../app/src/alt-list.js', import.meta.url).href;
const DEPS = ['alt-hint.js', 'alt-context.js', 'section-outline.js'].map((f) => new URL(`../../../app/src/${f}`, import.meta.url).href);

// main's bindAltList, as it was before this change.
const OLD_SRC = "function bindAltList(menu, ed) {\n  const toggle = document.getElementById('dev-toggle');\n  const item = document.createElement('button');\n  item.className = 'btn'; item.id = 'alt-list-open'; item.textContent = 'Alt Text';\n  menu?.insertBefore(item, menu.querySelector('#page-check-open')?.nextSibling || null);\n  const panel = document.createElement('div');\n  panel.className = 'page-check alt-list'; panel.id = 'alt-list'; panel.hidden = true;\n  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Alt Text');\n  panel.innerHTML = '<div class=\"page-check-head\"><h2>Alt Text</h2><button type=\"button\" class=\"page-check-close\" aria-label=\"Close Alt Text\">\u00d7</button></div><p class=\"page-check-count\" role=\"status\" aria-live=\"polite\"></p><ul class=\"alt-list-rows\"></ul>';\n  document.body.append(panel);\n  let rows = [], order = null, opener = null;\n  const list = panel.querySelector('ul');\n  const rowOf = (el) => { const li = el?.closest('[data-row]'); return li ? rows[Number(li.dataset.row)] : null; };\n  function refresh() {\n    if (panel.hidden || ed.busy()) return;\n    const at = document.activeElement, was = panel.contains(at) ? rowOf(at) : null;\n    const kind = was && ['data-alt-box', 'data-alt-pick', 'data-alt-suggest', 'data-alt-decor'].find((k) => at.hasAttribute(k));\n    const typed = kind === 'data-alt-box' && at.value !== was.alt ? at.value : null;\n    const fresh = altRows(ed.model(), ed.words);\n    order ??= fresh.map((r) => r.bid);\n    const place = (r) => { const i = order.indexOf(r.bid); return i < 0 ? order.length : i; };\n    rows = fresh.sort((a, b) => place(a) - place(b));\n    const left = rows.filter((r) => r.missing).length;\n    panel.querySelector('.page-check-count').textContent = !rows.length ? 'No pictures on this page' : left ? `${left} of ${rows.length} without alt text` : `All ${rows.length} described`;\n    list.innerHTML = altListHtml(rows);\n    const li = was && list.querySelector(`[data-bid=\"${CSS.escape(was.bid)}\"]`), back = li && kind && li.querySelector(`[${kind}]`);\n    if (back) { if (typed != null) back.value = typed; back.focus({ preventScroll: true }); }\n  }\n  function open() {\n    if (menu && !menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }\n    if (panel.hidden) opener = document.activeElement;\n    panel.hidden = false; order = null;\n    refresh();\n    (list.querySelector('[data-alt-box]:not(:disabled)') || panel.querySelector('.page-check-close')).focus();\n  }\n  function close() {\n    if (panel.hidden) return;\n    panel.hidden = true; order = null; // hidden first: the box's blur writes nothing (write)\n    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });\n  }\n  // The box's words as the picture's alt text, one undo step; nothing when they are what it holds.\n  function write(box) {\n    const r = rowOf(box), v = box.value.trim();\n    if (panel.hidden || !r || r.decorative || v === r.alt) return;\n    ed.change(r.sid, r.bid, (b) => { b.alt = v; }, 'Image alt text changed');\n  }\n  item.addEventListener('click', open);\n  panel.querySelector('.page-check-close').addEventListener('click', close);\n  list.addEventListener('change', (e) => {\n    if (e.target.matches('[data-alt-box]')) { write(e.target); return; }\n    if (!e.target.matches('[data-alt-decor]')) return;\n    const r = rowOf(e.target), on = e.target.checked;\n    if (r) ed.change(r.sid, r.bid, (b) => { if (on) b.alt = ' '; else { delete b.decorative; if (b.alt === ' ') b.alt = ''; } }, on ? 'Image marked as decoration' : 'Image alt text changed');\n  });\n  list.addEventListener('click', (e) => {\n    const r = rowOf(e.target);\n    if (!r) return;\n    if (e.target.closest('[data-alt-pick]')) { ed.select(r.sid, r.bid); return; }\n    const s = e.target.closest('[data-alt-suggest]'), box = s && s.closest('[data-row]').querySelector('[data-alt-box]');\n    if (box) { box.value = s.dataset.altSuggest; box.focus(); box.select(); }\n  });\n  panel.addEventListener('keydown', (e) => {\n    e.stopPropagation(); // the panel's keys are its own\n    if (e.key === 'Escape') { e.preventDefault(); close(); return; }\n    if (e.key === 'Enter' && e.target.matches('[data-alt-box]')) { e.preventDefault(); write(e.target); }\n  });\n  return { open, close, refresh, isOpen: () => !panel.hidden };\n}";

// The child: a fake document (just what bindAltList touches), a page model that changes between refreshes, and what each
// refresh drew. An odd row changes a built-in at the step it names and puts it back after that run.
const CHILD = String.raw`
const { bindAltList, altRows, altListHtml } = await import(ALT);
const OLD = new Function('altRows', 'altListHtml', 'return (' + OLD_SRC + ')')(altRows, altListHtml);
const fakeDoc = () => {
  const el = (tag) => {
    const e = { tag, hidden: false, className: '', id: '', textContent: '', html: '', kids: {}, focus() {}, contains: () => false,
      setAttribute() {}, addEventListener() {}, querySelector: (sel) => e.kids[sel] || null };
    Object.defineProperty(e, 'innerHTML', { get: () => e.html, set: (h) => {
      e.html = h;
      if (tag === 'div') { const ul = el('ul'); e.kids = { ul, '.page-check-close': el('button'), '.page-check-count': el('p') }; }
    } });
    return e;
  };
  const body = el('body');
  body.append = () => {};
  return { body, activeElement: body, getElementById: () => null, createElement: el };
};
const lay = (r, c) => ({ desktop: { area: [r, c, r + 2, c + 4] } });
const pic = (id, alt, r = 1, c = 1) => ({ id, type: 'image', src: 'pic-' + String(id) + '.png', alt, layout: lay(r, c) });
const sec = (id, blocks) => ({ id, name: 'Part ' + id, blocks });
// Rows: a list of models, one per refresh (the first is the one the list opens with).
const ROWS = {
  'filled ones keep their place': () => { const m0 = [sec('a', [pic('p1', ''), pic('p2', 'two', 3), pic('p3', '', 5)]), sec('b', [pic('p4', ''), pic('p5', 'five', 3)])];
    const m1 = structuredClone(m0); m1[0].blocks[0].alt = 'one'; m1[1].blocks[0].alt = 'four';
    const m2 = structuredClone(m1); m2[0].blocks[2].alt = 'three'; m2[1].blocks[1].alt = '';
    return [m0, m1, m2]; },
  'new pictures go last, gone ones drop': () => { const m0 = [sec('a', [pic('p1', ''), pic('p2', 'x', 3)]), sec('b', [pic('p3', '')])];
    const m1 = [sec('a', [pic('new1', ''), pic('p2', 'x', 3)]), sec('b', [pic('p3', 'y'), pic('new2', 'z', 3), pic('new3', '', 5)])];
    return [m0, m1, structuredClone(m1)]; },
  'sections moved': () => { const m0 = [sec('a', [pic('p1', ''), pic('p2', 'x', 3)]), sec('b', [pic('p3', ''), pic('p4', 'q', 3)]), sec('c', [pic('p5', '')])];
    return [m0, [m0[2], m0[0], m0[1]].map((s) => structuredClone(s)), [m0[1], m0[2], m0[0]].map((s) => structuredClone(s))]; },
  'an id twice': () => { const m0 = [sec('a', [pic('d', ''), pic('e', 'x', 3), pic('d', 'y', 5)]), sec('b', [pic('e', '')])];
    const m1 = structuredClone(m0); m1[0].blocks[0].alt = 'filled'; m1[1].blocks.push(pic('d', '', 3));
    return [m0, m1]; },
  'odd ids': () => { const ids = ['__proto__', 'constructor', '0', '', 'toString', 'hasOwnProperty', '-1', 'length'];
    const m0 = [sec('a', ids.map((id, i) => pic(id, i % 2 ? 'x' : '', 1 + 2 * i)))];
    const m1 = structuredClone(m0); m1[0].blocks.forEach((b, i) => { b.alt = i % 3 ? '' : 'y'; }); m1[0].blocks.reverse().forEach((b, i) => { b.layout = lay(1 + 2 * i, 1); });
    return [m0, m1]; },
  'ids that are not strings': () => { const m0 = [sec('a', [pic(5, ''), pic(null, 'x', 3), pic(undefined, '', 5), pic(NaN, '', 7), pic('5', 'y', 9)])];
    const m1 = structuredClone(m0); m1[0].blocks[0].alt = 'five'; m1[0].blocks[3].alt = 'nan';
    return [m0, m1]; },
  'no pictures, then some': () => [[sec('a', [])], [sec('a', [pic('p1', ''), pic('p2', 'x', 3)])], [sec('a', [pic('p2', ''), pic('p1', 'x', 3)])]],
  'one picture': () => { const m0 = [sec('a', [pic('p1', '')])]; const m1 = structuredClone(m0); m1[0].blocks[0].alt = 'one'; return [m0, m1]; },
  'decorative and empty': () => { const m0 = [sec('a', [pic('p1', ''), { ...pic('p2', ''), decorative: true }, { ...pic('p3', ''), empty: true }, pic('p4', ' ', 7)])];
    const m1 = structuredClone(m0); m1[0].blocks[1].decorative = false; m1[0].blocks[0].alt = ' '; return [m0, m1]; },
  'many, shuffled': () => { const n = 60, m0 = [sec('a', Array.from({ length: n }, (_, i) => pic('q' + i, i % 3 ? 'w' : '', 1 + 2 * i)))];
    const m1 = structuredClone(m0); m1[0].blocks.forEach((b, i) => { b.alt = (i * 7) % 5 ? '' : 'z'; b.layout = lay(1 + 2 * ((i * 37) % n), 1); });
    return [m0, m1]; },
};
// Odd built-ins: [step it starts at, make(log) gives what undoes it, kept for the whole run, the row's page when not
// the default]. Step 0 is open().
const wrap = (o, k, log, what, at = 0) => [at, () => { const f = o[k]; o[k] = function (...a) { log.push(what); return Reflect.apply(f, this, a); }; return () => { o[k] = f; }; }];
const ODD = {
  'Array.prototype.indexOf wrapped': (log) => wrap(Array.prototype, 'indexOf', log, 'indexOf'),
  'Array.prototype.indexOf wrapped at the second refresh': (log) => wrap(Array.prototype, 'indexOf', log, 'indexOf', 1),
  'Array.prototype.sort wrapped': (log) => wrap(Array.prototype, 'sort', log, 'sort'),
  'Array.prototype.sort wrapped at the second refresh': (log) => wrap(Array.prototype, 'sort', log, 'sort', 1),
  'a sort that gives another list': () => [1, () => { const f = Array.prototype.sort; Array.prototype.sort = function (c) { Reflect.apply(f, this, [c]); return [...this].reverse(); }; return () => { Array.prototype.sort = f; }; }],
  'Array.prototype.map wrapped at open': (log) => wrap(Array.prototype, 'map', log, 'map'),
  'Array.prototype.filter wrapped': (log) => wrap(Array.prototype, 'filter', log, 'filter'),
  'Array.prototype.values wrapped': (log) => [0, () => { const f = Array.prototype.values, g = function values() { log.push('values'); return Reflect.apply(f, this, []); }; Array.prototype.values = g; Array.prototype[Symbol.iterator] = g; return () => { Array.prototype.values = f; Array.prototype[Symbol.iterator] = f; }; }],
  'the array iterator next wrapped': (log) => { const AIP = Object.getPrototypeOf([].values()); return wrap(AIP, 'next', log, 'next'); },
  'an indexOf that changes the order as it goes': (log) => [1, () => { const f = Array.prototype.indexOf; let done = false; Array.prototype.indexOf = function (...a) { if (!done) { done = true; this.reverse(); log.push('reversed'); } return Reflect.apply(f, this, a); }; return () => { Array.prototype.indexOf = f; }; }],
  'Array species swapped at open': (log) => [0, () => { const d = Object.getOwnPropertyDescriptor(Array, Symbol.species); Object.defineProperty(Array, Symbol.species, { get() { log.push('species'); return this; }, configurable: true }); return () => Object.defineProperty(Array, Symbol.species, d); }],
  'a Proxy order from species': (log) => [0, () => {
    const d = Object.getOwnPropertyDescriptor(Array, Symbol.species);
    const trap = { get(t, k, r) { log.push('get ' + String(k)); return Reflect.get(t, k, r); }, has(t, k) { log.push('has ' + String(k)); return Reflect.has(t, k); },
      getOwnPropertyDescriptor(t, k) { log.push('gopd ' + String(k)); return Reflect.getOwnPropertyDescriptor(t, k); }, defineProperty(t, k, v) { log.push('define ' + String(k)); return Reflect.defineProperty(t, k, v); } };
    const P = function (n) { return new Proxy(new Array(n), trap); };
    Object.defineProperty(Array, Symbol.species, { get() { return P; }, configurable: true });
    return () => Object.defineProperty(Array, Symbol.species, d);
  }],
  'Proxy rows from filter': (log) => [0, () => {
    const f = Array.prototype.filter, trap = { get(t, k, r) { log.push('row get ' + String(k)); return Reflect.get(t, k, r); }, getOwnPropertyDescriptor(t, k) { log.push('row gopd ' + String(k)); return Reflect.getOwnPropertyDescriptor(t, k); }, getPrototypeOf(t) { log.push('row proto'); return Reflect.getPrototypeOf(t); } };
    Array.prototype.filter = function (...a) { const out = Reflect.apply(f, this, a); return out.map((r) => (r && typeof r === 'object' && 'bid' in r ? new Proxy(r, trap) : r)); };
    return () => { Array.prototype.filter = f; };
  }],
  'a constructor of its own on Array.prototype': (log) => [0, () => { const d = Object.getOwnPropertyDescriptor(Array.prototype, 'constructor'); const C = function (n) { log.push('ctor'); return new Array(n); }; C[Symbol.species] = C; Array.prototype.constructor = C; return () => Object.defineProperty(Array.prototype, 'constructor', d); }],
  // These count in a plain object (a push on the log would meet them), and the counts go in the log when they are taken out.
  'a numbered getter on Array.prototype': (log) => [0, () => { const hits = { get: 0, set: 0 }; Object.defineProperty(Array.prototype, '1', { get() { hits.get++; }, set() { hits.set++; }, configurable: true }); return () => { delete Array.prototype[1]; log.push('one ' + JSON.stringify(hits)); }; }],
  'a -1 and 0 getter on Object.prototype': (log) => [0, () => { const hits = { get: 0, set: 0 }; for (const k of ['-1', '0']) Object.defineProperty(Object.prototype, k, { get() { hits.get++; }, set() { hits.set++; }, configurable: true }); return () => { delete Object.prototype['-1']; delete Object.prototype['0']; log.push('proto ' + JSON.stringify(hits)); }; }],
  'a bid getter on Object.prototype': (log) => [0, () => { Object.defineProperty(Object.prototype, 'bid', { get() { log.push('proto bid'); }, configurable: true }); return () => { delete Object.prototype.bid; }; }],
  'a fake indexOf with its own native toString': (log) => [0, () => { const f = Array.prototype.indexOf, g = function indexOf(...a) { log.push('fake'); return Reflect.apply(f, this, a); }; g.toString = () => 'function indexOf() { [native code] }'; Array.prototype.indexOf = g; return () => { Array.prototype.indexOf = f; }; }],
  'a fake sort on a prototype that reads native': (log) => [0, () => { const f = Array.prototype.sort, g = function sort(...a) { log.push('fake'); return Reflect.apply(f, this, a); }; Object.setPrototypeOf(g, { toString: () => 'function sort() { [native code] }', __proto__: Function.prototype }); Array.prototype.sort = g; return () => { Array.prototype.sort = f; }; }],
  // A native of the same name from another prototype, put in before the list first opens: its source reads as native.
  'a typed array indexOf on Array.prototype': () => [0, () => { const f = Array.prototype.indexOf; Array.prototype.indexOf = Object.getPrototypeOf(Int8Array.prototype).indexOf; return () => { Array.prototype.indexOf = f; }; }, true],
  'a string indexOf on Array.prototype': () => [0, () => { const f = Array.prototype.indexOf; Array.prototype.indexOf = String.prototype.indexOf; return () => { Array.prototype.indexOf = f; }; }, true, 'new pictures go last, gone ones drop'],
  'a typed array sort on Array.prototype': () => [0, () => { const f = Array.prototype.sort; Array.prototype.sort = Object.getPrototypeOf(Int8Array.prototype).sort; return () => { Array.prototype.sort = f; }; }, true],
  'a typed array map on Array.prototype': () => [0, () => { const f = Array.prototype.map; Array.prototype.map = Object.getPrototypeOf(Int8Array.prototype).map; return () => { Array.prototype.map = f; }; }, true],
  'a typed array values on Array.prototype': () => [0, () => { const f = Array.prototype.values; Array.prototype.values = Object.getPrototypeOf(Int8Array.prototype).values; return () => { Array.prototype.values = f; }; }, true],
  // A string's indexOf with an Object.prototype that runs code when a list is read as text. The first: a Symbol.toPrimitive
  // getter, on a list of one picture main never compares, so main runs it 0 times. The second: a toString that answers
  // so a string's indexOf would pass a probe made of plain arrays and objects.
  'a string indexOf with a Symbol.toPrimitive getter on Object.prototype': (log) => [0, () => {
    const f = Array.prototype.indexOf;
    Array.prototype.indexOf = String.prototype.indexOf;
    Object.defineProperty(Object.prototype, Symbol.toPrimitive, { get() { log.push('toPrimitive'); return undefined; }, configurable: true });
    return () => { delete Object.prototype[Symbol.toPrimitive]; Array.prototype.indexOf = f; };
  }, true, 'one picture'],
  'a string indexOf with a toString on Object.prototype that answers for it': (log) => [0, () => {
    const f = Array.prototype.indexOf, t = Object.prototype.toString, seen = new WeakMap();
    let k = 0; // each object met gets '', then 'b', then 'z'
    Array.prototype.indexOf = String.prototype.indexOf;
    Object.prototype.toString = function toString() { if (!seen.has(this)) seen.set(this, ['', 'b'][k++] ?? 'z'); log.push('toString'); return seen.get(this); };
    return () => { Object.prototype.toString = t; Array.prototype.indexOf = f; };
  }, true, 'new pictures go last, gone ones drop'],
  'Function.prototype.toString swapped for one that counts': (log) => [0, () => { const f = Function.prototype.toString; Function.prototype.toString = function toString() { log.push('toString'); return Reflect.apply(f, this, []); }; return () => { Function.prototype.toString = f; }; }],
};
const ODD_PAGE = ROWS['filled ones keep their place'];
const runOnce = (bind, rowName, oddName) => {
  const oddPage = oddName ? ODD[oddName]([])[3] : undefined;
  const log = [], steps = (ROWS[rowName] || ROWS[oddPage] || ODD_PAGE)(), doc = fakeDoc();
  drawn = { html: '', count: '' };
  globalThis.document = doc;
  globalThis.CSS = { escape: (s) => String(s) };
  let model = { sections: steps[0] };
  const ed = { model: () => model, words: () => '', busy: () => false, change() {}, select() {} };
  const odd = oddName ? ODD[oddName](log) : null, [at, make, whole] = odd || [-1, null, false];
  const out = [];
  let api = null, undo = null;
  for (let k = 0; k < steps.length; k++) {
    model = { sections: steps[k] };
    if (k === at) undo = make();
    try {
      if (k === 0) { api = bind(null, ed); api.open(); } else api.refresh();
      out.push('ok');
    } catch (e) { out.push(e.constructor.name + ': ' + e.message); }
    if (undo && !(whole && k < steps.length - 1)) { undo(); undo = null; }
    log.push('-- step ' + k);
    out.push(drawn.html, drawn.count);
  }
  return { out, log };
};
// The list and count line as the last open or refresh left them.
let drawn = { html: '', count: '' };
const JOB = JSON.parse(JOB_JSON);
const hook = (bind) => (menu, ed) => {
  const doc = globalThis.document, make = doc.createElement;
  let panel = null;
  doc.createElement = (tag) => { const e = make(tag); if (tag === 'div') panel = e; return e; };
  const api = bind(menu, ed);
  const look = (f) => (...a) => { const r = f(...a); drawn = { html: panel.kids.ul?.html ?? '', count: panel.kids['.page-check-count']?.textContent ?? '' }; return r; };
  return { ...api, open: look(api.open), refresh: look(api.refresh) };
};
let result;
if (JOB.list) result = { rows: Object.keys(ROWS), odd: Object.keys(ODD) };
else if (JOB.count) {
  // Function.prototype.toString calls while alt-list.js loads (its imports loaded first) and while bindAltList binds.
  let n = 0; const real = Function.prototype.toString;
  Function.prototype.toString = function toString() { n++; return Reflect.apply(real, this, []); };
  for (const d of DEPS) await import(d + '?count');
  const before = n, m = await import(ALT + '?count');
  const atLoad = n - before;
  globalThis.document = fakeDoc(); globalThis.CSS = { escape: String };
  const ed = { model: () => ({ sections: [] }), words: () => '', busy: () => false };
  m.bindAltList(null, ed);
  const atBind = n - before;
  Function.prototype.toString = real;
  result = { atLoad, atBind };
} else if (JOB.scale) {
  const n = JOB.scale, blocks = Array.from({ length: n }, (_, i) => pic('s' + i, i % 2 ? 'w' : '', 1 + 2 * i));
  const m0 = [sec('a', blocks)], m1 = structuredClone(m0);
  m1[0].blocks.forEach((b, i) => { b.alt = i % 2 ? '' : 'z'; b.layout = lay(1 + 2 * ((i * 7919) % n), 1); }); // filled half, and moved about
  globalThis.document = fakeDoc(); globalThis.CSS = { escape: String };
  let model = { sections: m0 };
  const ed = { model: () => model, words: () => '', busy: () => false };
  const api = hook(JOB.main ? OLD : bindAltList)(null, ed);
  api.open();
  model = { sections: m1 };
  const t = performance.now();
  api.refresh();
  result = { ms: Math.round(performance.now() - t), head: drawn.html.slice(0, 300) };
} else result = { old: runOnce(hook(OLD), JOB.row, JOB.odd), now: runOnce(hook(bindAltList), JOB.row, JOB.odd) };
process.stdout.write(JSON.stringify(result));
`;

const child = (job) => {
  const src = `const ALT = ${JSON.stringify(ALT)}, DEPS = ${JSON.stringify(DEPS)}, OLD_SRC = ${JSON.stringify(OLD_SRC)}, JOB_JSON = ${JSON.stringify(JSON.stringify(job))};\n${CHILD}`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', src], { encoding: 'utf8', maxBuffer: 64 << 20 });
  if (r.status !== 0) throw new Error(`child failed: ${r.stderr.slice(0, 2000)}`);
  return JSON.parse(r.stdout);
};

export default ({ errors }) => {
  const say = (what) => errors.push(`alt list order linear: ${what}`);
  const { rows, odd: odds } = child({ list: true });
  if (rows.length < 10 || odds.length < 20) say(`only ${rows.length} rows and ${odds.length} odd built-ins`);
  for (const row of rows) {
    const r = child({ row });
    if (!isDeepStrictEqual(r.old, r.now)) say(`${row}: ${JSON.stringify(r.now).slice(0, 600)} want ${JSON.stringify(r.old).slice(0, 600)}`);
    // No skip-pass: each row draws a list at every step, and the later steps differ from a plain re-sort somewhere.
    if (!r.now.out.every((x, i) => i % 3 !== 0 || x === 'ok')) say(`${row}: a step threw: ${JSON.stringify(r.now.out).slice(0, 300)}`);
  }
  for (const odd of odds) {
    const r = child({ odd });
    if (!isDeepStrictEqual(r.old, r.now)) say(`${odd}: ${JSON.stringify(r.now).slice(0, 600)} want ${JSON.stringify(r.old).slice(0, 600)}`);
    // The odd built-in was met at all: something was logged. Main never reads a bid getter on Object.prototype nor calls
    // toString, a sort that gives another list logs nothing, and main reads no list as text on a string's indexOf here;
    // those show in the lists drawn instead.
    if (!r.old.log.some((l) => !l.startsWith('-- step')) && !/bid getter|toString swapped|another list| on Array\.prototype$|^a string indexOf with/.test(odd)) say(`${odd}: nothing odd was met`);
  }
  // The kept order shows: a picture filled after open stays where it was, above the rows still without alt text after it.
  const kept = child({ row: 'filled ones keep their place' }).now.out;
  if (!/data-bid="p1"[^]*data-bid="p3"[^]*data-bid="p4"/.test(kept[4] ?? '')) say(`the order the list opened with did not stay: ${String(kept[4]).slice(0, 300)}`);
  // No Function.prototype.toString call while alt-list.js loads or binds; the first is at the first sort.
  const c = child({ count: true });
  if (c.atLoad !== 0 || c.atBind !== 0) say(`toString calls at load ${c.atLoad}, at bind ${c.atBind}, want 0 and 0`);
  // Scaling: 20,000 pictures, the list refreshed once after open with half of them filled.
  const big = child({ scale: 20000 });
  if (big.ms > 1500) say(`20,000 pictures: a refresh took ${big.ms} ms`);
};
