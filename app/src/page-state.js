// Back, Forward and a reload bring back what the visitor had open on a published page (ours, as apps keep their state on
// Back): the accordion items open (data-is-open), each Menu block's shown tab, each Read more and each accordion list past
// ten unfolded (Show more). The state rides in this page's history entry (history.state.fePageState, beside page.html's
// feScroll), per block, so it is never kept across visits or tabs, and a newer Save that dropped a block or item simply
// forgets it. An address naming an element
// (#button-…) leaves that element's block to the address; a ?find= search leaves the whole page to the search. Restored
// items open at once: no slide (accordion-motion.js moves only on a press) and no focus move. READ_MORE_SCRIPT carries
// it, so page.html, Preview and both exports run it. Each function names nothing outside itself but the others here.
// Charts' hidden series, tables' sort and filter, and Compare's split ride along too (page-state-more.js).
import { moreState, restoreMore } from './page-state-more.js';

// An accordion item's key: the block's element id and the item's number from 1, as in its #button-<block>-<n>.
export function stateKey(block, item) {
  return `${block}:${item}`;
}

// What is open now: { open: [keys], shut: [accordion blocks with none open], tabs: { block: shown tab from 0 }, more: [blocks],
// unfolded: [accordion blocks whose list past ten is shown (accordion-more.js's Show more)] }.
export function pageState(doc) {
  const blockOf = (el) => el.closest('[id^="block-"]')?.id;
  const state = { open: [], shut: [], tabs: {}, more: [], unfolded: [] };
  for (const ul of doc.querySelectorAll('.accordion-items-container')) {
    const id = blockOf(ul);
    if (!id) continue;
    const items = [...ul.children].filter((li) => li.classList.contains('accordion-item'));
    const before = state.open.length;
    items.forEach((li, i) => { if (li.hasAttribute('data-is-open')) state.open.push(stateKey(id, i + 1)); });
    if (state.open.length === before) state.shut.push(id);
    const fold = ul.nextElementSibling;
    if (fold?.classList.contains('accordion-more') && fold.getAttribute('aria-expanded') === 'true') state.unfolded.push(id);
  }
  for (const m of doc.querySelectorAll('.menu-block')) {
    const id = blockOf(m), k = [...m.querySelectorAll('.menu-select-labels')].findIndex((t) => t.classList.contains('is-on'));
    if (id && k > 0) state.tabs[id] = k;
  }
  for (const w of doc.querySelectorAll('.fe-more.is-open')) { const id = blockOf(w); if (id) state.more.push(id); }
  return Object.assign(state, moreState(doc));
}

// The built-ins restoreState's fast path stands in for, read once when this file loads (and again when PAGE_STATE_SCRIPT
// runs on a page), or null. Everything is read inside try/catch from own data properties, globalThis included, so a
// missing or throwing built-in leaves the fast path off and restoreState runs main's way. The prototypes come from engine
// literals ({}, [], ''), checked to chain to the same Object.prototype, and each function must read as the engine's own
// (its source 'function <name>() { [native code] }', spaces aside) and pass a probe with two distinct values.
// What this cannot see: a built-in swapped before this file loads for one whose source is made to read as native and
// that passes the probes, or Object.getOwnPropertyDescriptor, Object.hasOwn or Function.prototype.toString swapped
// before load for ones that lie. Like every function here it names nothing outside itself.
function stateBuiltins() {
  try {
    const GLOBAL = globalThis, GOPD = Object.getOwnPropertyDescriptor, HAS_OWN = Object.hasOwn;
    if (typeof GOPD !== 'function' || typeof HAS_OWN !== 'function') return null;
    const own = (o, k) => { if (o == null) return undefined; const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d.value : undefined; };
    const OBJECT = own(GLOBAL, 'Object'), REFLECT = own(GLOBAL, 'Reflect'), SYMBOL = own(GLOBAL, 'Symbol');
    if (typeof OBJECT !== 'function' || own(OBJECT, 'getOwnPropertyDescriptor') !== GOPD || own(OBJECT, 'hasOwn') !== HAS_OWN) return null;
    const PROTO_OF = own(OBJECT, 'getPrototypeOf'), CREATE = own(OBJECT, 'create'), DEFINE = own(OBJECT, 'defineProperty');
    const APPLY = own(REFLECT, 'apply'), CONSTRUCT = own(REFLECT, 'construct'), ITER = own(SYMBOL, 'iterator');
    if (typeof PROTO_OF !== 'function' || typeof CREATE !== 'function' || typeof DEFINE !== 'function' || typeof APPLY !== 'function'
      || typeof CONSTRUCT !== 'function' || typeof ITER !== 'symbol') return null;
    const OBJECT_PROTO = PROTO_OF({}), ARRAY_PROTO = PROTO_OF([]), STRING_PROTO = PROTO_OF(''), FUNCTION_PROTO = PROTO_OF(GOPD);
    if (!OBJECT_PROTO || PROTO_OF(OBJECT_PROTO) !== null || PROTO_OF(ARRAY_PROTO) !== OBJECT_PROTO || PROTO_OF(STRING_PROTO) !== OBJECT_PROTO
      || PROTO_OF(FUNCTION_PROTO) !== OBJECT_PROTO || own(OBJECT, 'prototype') !== OBJECT_PROTO) return null;
    const SOURCE = own(FUNCTION_PROTO, 'toString');
    if (typeof SOURCE !== 'function') return null;
    const native = (f, name) => {
      if (typeof f !== 'function') return false;
      const src = APPLY(SOURCE, f, []);
      if (typeof src !== 'string') return false;
      let bare = '';
      for (let i = 0; i < src.length; i++) { const c = src[i]; if (!(c === ' ' || c === '\n' || c === '\t' || c === '\r')) bare += c; }
      return bare === `function${name}(){[nativecode]}`;
    };
    const MAP = own(GLOBAL, 'Map'), MAP_PROTO = own(MAP, 'prototype'), U8 = own(GLOBAL, 'Uint8Array');
    const MAP_GET = own(MAP_PROTO, 'get'), MAP_SET = own(MAP_PROTO, 'set'), MAP_HAS = own(MAP_PROTO, 'has'), MAP_ITER = own(MAP_PROTO, ITER);
    const ARRAY_ITER = own(ARRAY_PROTO, ITER), SOME = own(ARRAY_PROTO, 'some'), INCLUDES = own(ARRAY_PROTO, 'includes'), FOR_EACH = own(ARRAY_PROTO, 'forEach');
    const names = [[PROTO_OF, 'getPrototypeOf'], [CREATE, 'create'], [DEFINE, 'defineProperty'], [APPLY, 'apply'], [CONSTRUCT, 'construct'],
      [MAP, 'Map'], [U8, 'Uint8Array'], [MAP_GET, 'get'], [MAP_SET, 'set'], [MAP_HAS, 'has'], [MAP_ITER, 'entries'], [ARRAY_ITER, 'values'],
      [SOME, 'some'], [INCLUDES, 'includes'], [FOR_EACH, 'forEach']];
    for (let i = 0; i < names.length; i++) if (!native(own(names[i], 0), own(names[i], 1))) return null;
    if (MAP_ITER !== own(MAP_PROTO, 'entries') || ARRAY_ITER !== own(ARRAY_PROTO, 'values') || PROTO_OF(MAP_PROTO) !== OBJECT_PROTO) return null;
    // Probes, each with two distinct values: a map's set, get, has and entries; an array's values, some, includes, forEach.
    const a = CREATE(null), b = CREATE(null), m = CONSTRUCT(MAP, []);
    if (PROTO_OF(m) !== MAP_PROTO) return null;
    APPLY(MAP_SET, m, ['a', a]); APPLY(MAP_SET, m, ['b', b]);
    if (APPLY(MAP_GET, m, ['a']) !== a || APPLY(MAP_GET, m, ['b']) !== b || !APPLY(MAP_HAS, m, ['b']) || APPLY(MAP_HAS, m, ['c'])) return null;
    const mi = APPLY(MAP_ITER, m, []), MAP_ITER_PROTO = PROTO_OF(mi), MAP_NEXT = own(MAP_ITER_PROTO, 'next');
    const ai = APPLY(ARRAY_ITER, [a, b], []), ARRAY_ITER_PROTO = PROTO_OF(ai), ARRAY_NEXT = own(ARRAY_ITER_PROTO, 'next');
    if (!native(MAP_NEXT, 'next') || !native(ARRAY_NEXT, 'next') || MAP_ITER_PROTO === ARRAY_ITER_PROTO || MAP_NEXT === ARRAY_NEXT) return null;
    const m1 = APPLY(MAP_NEXT, mi, []), m2 = APPLY(MAP_NEXT, mi, []), m3 = APPLY(MAP_NEXT, mi, []);
    if (own(own(m1, 'value'), 1) !== a || own(own(m2, 'value'), 0) !== 'b' || own(own(m2, 'value'), 1) !== b || own(m3, 'done') !== true) return null;
    const a1 = APPLY(ARRAY_NEXT, ai, []), a2 = APPLY(ARRAY_NEXT, ai, []), a3 = APPLY(ARRAY_NEXT, ai, []);
    if (own(a1, 'value') !== a || own(a2, 'value') !== b || own(a2, 'done') !== false || own(a3, 'done') !== true) return null;
    if (APPLY(INCLUDES, [1, 2], [1]) !== true || APPLY(INCLUDES, [1, 2], [2]) !== true || APPLY(INCLUDES, [1, 2], [3]) !== false) return null;
    if (APPLY(SOME, [1, 2], [(x) => x === 2]) !== true || APPLY(SOME, [1, 2], [(x) => x === 3]) !== false) return null;
    const seen = CREATE(null);
    APPLY(FOR_EACH, [a, b], [(x, i) => { if (i === 0) seen.first = x; else seen.second = x; }]);
    if (seen.first !== a || seen.second !== b) return null;
    const u = CONSTRUCT(U8, [3]);
    u[1] = 1;
    if (u[1] !== 1 || u[2] !== 0 || u.length !== 3) return null;
    const out = CREATE(null);
    out.GLOBAL = GLOBAL; out.GOPD = GOPD; out.HAS_OWN = HAS_OWN; out.CREATE = CREATE; out.DEFINE = DEFINE; out.APPLY = APPLY; out.CONSTRUCT = CONSTRUCT;
    out.ITER = ITER; out.MAP = MAP; out.MAP_PROTO = MAP_PROTO; out.MAP_GET = MAP_GET; out.MAP_SET = MAP_SET; out.MAP_HAS = MAP_HAS; out.MAP_ITER = MAP_ITER;
    out.MAP_ITER_PROTO = MAP_ITER_PROTO; out.MAP_NEXT = MAP_NEXT; out.ARRAY_PROTO = ARRAY_PROTO; out.ARRAY_ITER = ARRAY_ITER;
    out.ARRAY_ITER_PROTO = ARRAY_ITER_PROTO; out.ARRAY_NEXT = ARRAY_NEXT; out.SOME = SOME; out.INCLUDES = INCLUDES; out.FOR_EACH = FOR_EACH; out.U8 = U8;
    return out;
  } catch { return null; }
}
let STATE_BUILTINS = null;
try { STATE_BUILTINS = stateBuiltins(); } catch { STATE_BUILTINS = null; }

// Puts a kept state back. A block or item the page no longer has is passed over; skip is a block id left as it is.
// An accordion's open items are gathered into one list per block and looked up in a table of that list, so a block of
// many open items takes time with their count: main copied the block's list for each item and searched the whole list
// for each item, both in time the square of the count (40,000 open items took about 2 s on Back). The lists and tables
// never leave this function, so only the built-ins main called on them could tell the ways apart: Map's get, set, has
// and iterator, the array iterator, some, includes and forEach. The fast way is taken while each is still the one
// STATE_BUILTINS read, checked again before each use (a page's own code may run inside getElementById or setAttribute);
// once one is not, main's way runs for the rest of the call, on lists holding what main's would hold, and never the
// fast way again.
export function restoreState(doc, state, skip) {
  if (!state || typeof state !== 'object') return;
  const at = (id) => (id && id !== skip ? doc.getElementById(id) : null);
  const B = STATE_BUILTINS;
  const same = (o, k, v) => { const d = B.GOPD(o, k); return !!d && B.HAS_OWN(d, 'value') && d.value === v; };
  const live = () => same(B.MAP_PROTO, 'get', B.MAP_GET) && same(B.MAP_PROTO, 'set', B.MAP_SET) && same(B.MAP_PROTO, 'has', B.MAP_HAS)
    && same(B.MAP_PROTO, B.ITER, B.MAP_ITER) && same(B.MAP_ITER_PROTO, 'next', B.MAP_NEXT) && same(B.ARRAY_PROTO, B.ITER, B.ARRAY_ITER)
    && same(B.ARRAY_ITER_PROTO, 'next', B.ARRAY_NEXT) && same(B.ARRAY_PROTO, 'some', B.SOME) && same(B.ARRAY_PROTO, 'includes', B.INCLUDES)
    && same(B.ARRAY_PROTO, 'forEach', B.FOR_EACH);
  let fast = false;
  try { fast = !!B && live() && same(B.GLOBAL, 'Map', B.MAP); } catch { fast = false; }
  if (fast) fast = Map === B.MAP; // the Map main's next line makes (a page's own top-level Map may stand in for it)
  const open = new Map();
  // One more open item n of block id, in the fast way: the block's own list grows by one, as main's copy would.
  const add = (id, n) => {
    const had = B.APPLY(B.MAP_GET, open, [id]);
    if (had === undefined) { B.APPLY(B.MAP_SET, open, [id, [n]]); return; }
    const d = B.CREATE(null);
    d.value = n; d.writable = true; d.enumerable = true; d.configurable = true;
    B.DEFINE(had, had.length, d);
  };
  for (const key of Array.isArray(state.open) ? state.open : []) {
    const cut = String(key).lastIndexOf(':'), id = String(key).slice(0, cut), n = Number(String(key).slice(cut + 1));
    if (cut > 0 && Number.isInteger(n) && n > 0) {
      if (fast && (fast = live())) add(id, n);
      else open.set(id, [...(open.get(id) || []), n]);
    }
  }
  for (const id of Array.isArray(state.shut) ? state.shut : []) {
    if (fast) fast = live();
    if (!open.has(id)) open.set(id, []);
  }
  if (fast) fast = live();
  for (const entry of open) {
    if (fast) fast = live();
    const [id, ns] = entry;
    const items = [...(at(id)?.querySelectorAll('.accordion-item') || [])];
    if (fast) fast = live();
    if (!items.length || ns.some((n) => n > items.length)) continue; // a Save since then changed this block: forget it
    // Here every n is a whole number from 1 to items.length: the table marks each. No page code has run since the check
    // above, so some and forEach are still the engine's.
    let marks = null;
    if (fast) {
      marks = B.CONSTRUCT(B.U8, [items.length + 1]);
      for (let k = 0; k < ns.length; k++) marks[ns[k]] = 1;
    }
    items.forEach((li, i) => {
      const k = i + 1;
      const on = marks && fast && (fast = live()) ? typeof k === 'number' && marks[k] === 1 : ns.includes(k);
      if (on) li.setAttribute('data-is-open', 'true'); else li.removeAttribute('data-is-open');
      li.querySelector('.accordion-item__click-target')?.setAttribute('aria-expanded', String(on));
    });
  }
  // A list folded after ten (accordion-more.js) unfolds when it holds an open folded item or was unfolded: no scroll, no focus.
  const unfolded = Array.isArray(state.unfolded) ? state.unfolded : [];
  for (const id of new Set([...open.keys(), ...unfolded])) {
    const items = [...(at(id)?.querySelectorAll('.accordion-item') || [])], btn = items[0]?.parentElement?.nextElementSibling;
    if (!btn?.classList.contains('accordion-more')) continue;
    if (!unfolded.includes(id) && !items.some((li) => li.hasAttribute('hidden') && li.hasAttribute('data-is-open'))) continue;
    for (const li of items) li.removeAttribute('hidden');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = 'Show fewer';
  }
  for (const [id, k] of Object.entries(state.tabs && typeof state.tabs === 'object' ? state.tabs : {})) {
    const block = at(id), tabs = [...(block?.querySelectorAll('.menu-select-labels') || [])], menus = [...(block?.querySelectorAll('.menus > .menu') || [])];
    if (!Number.isInteger(k) || k < 0 || k >= tabs.length || tabs.length !== menus.length) continue;
    tabs.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      if (t.hasAttribute('role')) { t.setAttribute('aria-selected', String(i === k)); t.tabIndex = i === k ? 0 : -1; }
      menus[i].hidden = i !== k;
    });
  }
  for (const id of Array.isArray(state.more) ? state.more : []) {
    const w = at(id)?.querySelector('.fe-more'), btn = w?.querySelector('.fe-more-btn');
    if (!w || !btn) continue;
    w.classList.add('is-open');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = btn.dataset.less;
  }
  restoreMore(doc, state, skip);
}

// The page's script: puts the kept state back once, then keeps it after each press, key and #id change, and on leaving.
export function bindPageState(doc) {
  const win = doc.defaultView;
  if (win.__pageState) return;
  win.__pageState = true;
  const live = () => !win.frameElement || doc.body.classList.contains('is-preview');
  const plain = (s) => s === null || (typeof s === 'object' && !Array.isArray(s));
  let find = false, skip;
  try { find = new win.URLSearchParams(win.location.search).has('find'); } catch {}
  try { const id = decodeURIComponent(win.location.hash.slice(1)); skip = (id && doc.getElementById(id)?.closest('[id^="block-"]')?.id) || undefined; } catch {}
  const kept = plain(win.history.state) ? win.history.state?.fePageState : null;
  if (kept && !find && live()) {
    try { restoreState(doc, kept, skip); } catch {}
    // Again once the page's later scripts have made the legends, sort buttons and Filter boxes (presses made already stay).
    win.setTimeout(() => { try { restoreMore(doc, kept, skip); } catch {} }, 0);
  }
  const keep = () => {
    if (!live() || !plain(win.history.state)) return;
    try { win.history.replaceState({ ...win.history.state, fePageState: pageState(doc) }, ''); } catch {}
  };
  const soon = () => win.setTimeout(keep, 0); // after the accordion's, the Menu's and Read more's own handlers
  doc.addEventListener('click', soon);
  doc.addEventListener('keydown', soon);
  doc.addEventListener('input', soon); // a Filter box's pasted words
  doc.addEventListener('pointerup', soon); // a Compare handle let go
  win.addEventListener('hashchange', soon);
  win.addEventListener('pagehide', keep);
}
export const PAGE_STATE_SCRIPT = `(() => { const stateKey = ${stateKey}; const pageState = ${pageState}; const STATE_BUILTINS = (${stateBuiltins})(); const restoreState = ${restoreState}; const moreState = ${moreState}; const restoreMore = ${restoreMore}; (${bindPageState})(document); })();`;
