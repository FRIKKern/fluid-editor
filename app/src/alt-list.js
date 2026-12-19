// Alt Text (ours, not read on the oracle): the developer menu's Alt Text, or Check Page's Fill all beside its 'Picture
// without alt text' rows, opens a list of every Image block's picture on the page, to describe them all in one place.
// Rows still without alt text come first, marked; then the rest in page order. Each row: a small thumbnail (a press
// selects that block on the canvas), the block and section name, an alt box, a Suggest button and a Decorative switch.
// Enter, or leaving the box (Tab), writes its words as one undo step. Suggest fills the box from the picture's own title,
// caption, link and file name (alt-context.js) without writing until Enter. Decorative marks the picture as decoration as
// the Image panel's Decoration does (alt text of a single space, alt-hint.js) and greys the box. The order a list opened
// with stays while it is open, so a row just filled does not jump away. Escape closes and gives the focus back.
import { isDecor, needsAlt } from './alt-hint.js';
import { altFromName, altSuggestions, isCameraName } from './alt-context.js';
import { sectionName } from './section-outline.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A section's blocks top to bottom, then left to right; a stack's blocks after it (as Check Page reads them).
const ordered = (s) => [...(s.blocks || [])].sort((a, b) => {
  const p = a.layout?.desktop?.area || [0, 0], q = b.layout?.desktop?.area || [0, 0];
  return p[0] - q[0] || p[1] - q[1];
}).flatMap((b) => [b, ...(b.children || [])]);
export { isDecor };
// Words for a picture's alt box: its own title, caption or link first, else its file name's words (not a camera name).
export const altSuggest = (b) => {
  const file = b.filename || (/^(?:data|blob):/.test(b.src || '') ? '' : String(b.src || '').split(/[?#]/)[0]), name = altFromName(file);
  return altSuggestions(b)[0] || (name && !isCameraName(name) && !isCameraName(file.split('/').pop()) ? name : '');
};

// The rows: { sid, bid, where, src, alt, decorative, missing, suggest }, the ones without alt text first, else page order.
export function altRows(model, words) {
  const out = [];
  for (const s of model?.sections || []) {
    let where = null;
    for (const b of ordered(s)) {
      if (b.type !== 'image' || !b.src || b.empty) continue;
      where ??= sectionName(s, words);
      const decorative = isDecor(b);
      out.push({ sid: s.id, bid: b.id, where, src: b.src, alt: !decorative && typeof b.alt === 'string' ? b.alt : '', decorative, missing: needsAlt(b), suggest: altSuggest(b) });
    }
  }
  return [...out.filter((r) => r.missing), ...out.filter((r) => !r.missing)];
}

export const altListHtml = (rows) => rows.map((r, i) => {
  const name = `picture ${i + 1} in ${r.where}`;
  return `<li class="alt-list-row${r.missing ? ' is-missing' : ''}${r.decorative ? ' is-decor' : ''}" data-row="${i}" data-bid="${esc(r.bid)}">`
    + `<button type="button" class="alt-list-thumb" data-alt-pick aria-label="Select ${esc(name)}"><img src="${esc(r.src)}" alt=""></button>`
    + `<span class="alt-list-where">Image in ${esc(r.where)}${r.missing ? ' <span class="alt-list-tag">No alt text</span>' : ''}</span>`
    + `<input type="text" class="alt-list-box" data-alt-box value="${esc(r.alt)}" aria-label="Alt text for ${esc(name)}"${r.decorative ? ' disabled' : ''}>`
    + (r.suggest && !r.decorative ? `<button type="button" class="alt-list-suggest" data-alt-suggest="${esc(r.suggest)}" title="${esc(r.suggest)}">Suggest</button>` : '')
    + `<label class="alt-list-decor"><input type="checkbox" role="switch" data-alt-decor${r.decorative ? ' checked' : ''}> Decorative</label></li>`;
}).join('');

// The order a list opened with, kept while it is open: each refresh sorted the rows with order.indexOf(r.bid) asked inside
// the sort's compare, so n pictures took about n log n scans of the whole order, on every update while the list is open
// (20,000 pictures moved about: about 5.4 s a refresh in Node, against 50 ms now). placeRows gives the same order from
// one pass: each id's first place in the order, read once, and the rows put by it, the ones not in the order last, ties
// kept as they came (a stable sort gives exactly that, as main's does).
// It runs only while nothing could make it differ from main's sort: the engine's own sort, indexOf, map, filter, values,
// array iterator, constructor and species getter still on Array.prototype (they run none of the page's code), the rows a
// plain array of plain objects, each id its own string, and the order a plain array that map made while those were the
// engine's own. Anything odd, or a throw, and that refresh sorts as main did, with main's own line.
// The helpers are read here as plain reads, with no call. Function.prototype.toString is first asked at the first sort
// (KIT), never at load; each built-in must sit on Function.prototype and read as the engine's own source when asked with
// Reflect.apply, so a fake given a native toString of its own, or a prototype that answers for it, does not pass; and each
// is asked once of a small list of this file's own with no prototype, so a native of the same name from another
// prototype does not either, and asking runs none of the page's code.
// What this cannot see: a helper read here (Object.getOwnPropertyDescriptor, Object.hasOwn, Object.getPrototypeOf,
// Object.create, Array.isArray, Reflect.apply, Function.prototype.toString) swapped before this file loaded for one that
// lies; a built-in swapped for one whose source is made to read as native; and an Array filter or iterator swapped while
// altRows runs that puts itself back before it returns.
let LOADED = null;
try {
  const OBJ = Object, ARR = Array;
  LOADED = { source: Function.prototype.toString, apply: Reflect.apply, gopd: OBJ.getOwnPropertyDescriptor, hasOwn: OBJ.hasOwn,
    protoOf: OBJ.getPrototypeOf, create: OBJ.create, isArray: ARR.isArray, A: ARR, species: Symbol.species, iter: Symbol.iterator };
} catch { LOADED = null; }
let KIT; // undefined until the first sort, then the kit, or null when anything is odd
const makeKit = () => {
  try {
    const L = LOADED;
    if (!L) return null;
    const { source, apply, gopd, hasOwn, protoOf, create, isArray, A, species, iter } = L;
    if (typeof source !== 'function' || typeof apply !== 'function' || typeof species !== 'symbol' || typeof iter !== 'symbol') return null;
    const bare = (s) => {
      if (typeof s !== 'string') return '';
      let out = '';
      for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
      return out;
    };
    const reads = (f, name) => typeof f === 'function' && bare(apply(source, f, [])) === `function${name}(){[nativecode]}`;
    if (!reads(source, 'toString') || !reads(apply, 'apply') || !reads(protoOf, 'getPrototypeOf')) return null;
    const FP = protoOf(makeKit), AP = protoOf([]), OP = protoOf({});
    const nat = (f, name) => reads(f, name) && protoOf(f) === FP;
    if (!nat(source, 'toString') || !nat(apply, 'apply') || !nat(protoOf, 'getPrototypeOf') || !nat(gopd, 'getOwnPropertyDescriptor')
      || !nat(hasOwn, 'hasOwn') || !nat(create, 'create') || !nat(isArray, 'isArray') || !nat(A, 'Array')) return null;
    const own = (o, k) => { const d = o === null || (typeof o !== 'object' && typeof o !== 'function') ? undefined : gopd(o, k); return d && hasOwn(d, 'value') ? d.value : undefined; };
    const getter = (o, k) => { const d = o === null || (typeof o !== 'object' && typeof o !== 'function') ? undefined : gopd(o, k); return d && !hasOwn(d, 'value') && hasOwn(d, 'get') ? d.get : undefined; };
    if (own(A, 'prototype') !== AP || protoOf(AP) !== OP || protoOf(OP) !== null) return null;
    const m = { sort: own(AP, 'sort'), indexOf: own(AP, 'indexOf'), map: own(AP, 'map'), filter: own(AP, 'filter'), values: own(AP, 'values') };
    const speciesGet = getter(A, species);
    if (!nat(m.sort, 'sort') || !nat(m.indexOf, 'indexOf') || !nat(m.map, 'map') || !nat(m.filter, 'filter') || !nat(m.values, 'values')
      || own(AP, iter) !== m.values || own(AP, 'constructor') !== A || !(nat(speciesGet, 'get[Symbol.species]') || nat(speciesGet, '[Symbol.species]'))) return null;
    const table = create(null);
    if (protoOf(table) !== null) return null;
    // Each built-in is asked once of a small list of this file's own with no prototype, holding only numbers, so a native
    // of the same name from another prototype finds nothing to read there: a typed array's throws, a string's finds no
    // way to be read as text (no Symbol.toPrimitive, toString or valueOf to run) and throws, an iterator helper finds no
    // next and throws. None of it reaches a prototype, so none of the page's code runs. A throw or a wrong answer and the
    // kit is null.
    const like = (...v) => { const t = create(null); for (let i = 0; i < v.length; i++) t[i] = v[i]; t.length = v.length; return t; };
    const AIP = protoOf(apply(m.values, like(), [])), next = own(AIP, 'next');
    if (!nat(next, 'next')) return null;
    if (apply(m.indexOf, like(1, 2), [2]) !== 1 || apply(m.indexOf, like(1, 2), [3]) !== -1 || apply(m.indexOf, like(5, 5), [5]) !== 0) return null;
    const three = like(3, 1, 2);
    if (apply(m.sort, three, [(p, q) => p - q]) !== three || own(three, 0) !== 1 || own(three, 1) !== 2 || own(three, 2) !== 3) return null;
    const mapped = apply(m.map, like(1, 2), [(v) => v * 10]), kept = apply(m.filter, like(1, 2), [(v) => v === 2]);
    if (!isArray(mapped) || protoOf(mapped) !== AP || own(mapped, 'length') !== 2 || own(mapped, 0) !== 10 || own(mapped, 1) !== 20) return null;
    if (!isArray(kept) || protoOf(kept) !== AP || own(kept, 'length') !== 1 || own(kept, 0) !== 2) return null;
    const it = apply(m.values, like(7), []), first = apply(next, it, []), done = apply(next, it, []);
    if (protoOf(it) !== AIP || own(first, 'value') !== 7 || own(first, 'done') !== false || own(done, 'done') !== true) return null;
    if (apply(speciesGet, A, []) !== A || isArray([1]) !== true || isArray(like(1)) !== false || hasOwn(like(1), '0') !== true
      || hasOwn(like(1), 'k') !== false || !gopd(like(1), 'length')) return null;
    // Everything still where it was read: main's sort, indexOf and the order's map run none of the page's code.
    const same = () => own(AP, 'sort') === m.sort && own(AP, 'indexOf') === m.indexOf && own(AP, 'map') === m.map
      && own(AP, 'filter') === m.filter && own(AP, 'values') === m.values && own(AP, iter) === m.values && own(AP, 'constructor') === A
      && getter(A, species) === speciesGet && own(AIP, 'next') === next && protoOf(AP) === OP && protoOf(OP) === null;
    const data = (o, k) => { const d = gopd(o, k); return d && hasOwn(d, 'value') ? d : null; };
    // A plain array of this realm with none of name, or constructor, of its own.
    const plain = (a, name) => isArray(a) && protoOf(a) === AP && !gopd(a, name) && !gopd(a, 'constructor') && !!data(a, 'length');
    return { same, data, plain, hasOwn, protoOf, create, OP };
  } catch { return null; }
};
const kit = () => { if (KIT === undefined) KIT = makeKit(); return KIT; };
// Whether map makes the order from the rows as a plain array: then nothing but this file ever holds it.
const mapsPlain = (fresh) => { try { const K = kit(); return !!K && K.same() && K.plain(fresh, 'map'); } catch { return false; } };
// The rows put in the order's places, as main's sort puts them; false, with the rows untouched, when anything is odd.
const placeRows = (fresh, order) => {
  try {
    const K = kit();
    if (!K || !K.same() || !K.plain(fresh, 'sort') || !K.plain(order, 'indexOf')) return false;
    const { data, hasOwn, protoOf, create, OP } = K;
    const n = data(fresh, 'length').value, m = data(order, 'length').value;
    if (typeof n !== 'number' || typeof m !== 'number') return false;
    const first = create(null); // each id's first place in the order, as indexOf finds it
    for (let k = 0; k < m; k++) {
      const d = data(order, k);
      if (!d) return false;
      const v = d.value;
      if (typeof v === 'string' && !(v in first)) first[v] = k;
    }
    const row = create(null), at = create(null), start = create(null);
    for (let k = 0; k <= m; k++) start[k] = 0;
    for (let i = 0; i < n; i++) {
      const d = data(fresh, i);
      if (!d || !hasOwn(d, 'writable') || d.writable !== true) return false;
      const r = d.value;
      if (r === null || typeof r !== 'object' || protoOf(r) !== OP) return false;
      const b = data(r, 'bid');
      if (!b || typeof b.value !== 'string') return false;
      const p = b.value in first ? first[b.value] : m; // not in the order: last, as indexOf's -1 gives order.length
      row[i] = r; at[i] = p; start[p]++;
    }
    for (let k = 0, s = 0; k <= m; k++) { const c = start[k]; start[k] = s; s += c; }
    const out = create(null);
    for (let i = 0; i < n; i++) out[start[at[i]]++] = row[i];
    for (let i = 0; i < n; i++) fresh[i] = out[i];
    return true;
  } catch { return false; }
};

// menu: #dev-pop; ed: { model(), words, busy(), change(sid, bid, fn, label) as one undo step, select(sid, bid) }.
export function bindAltList(menu, ed) {
  const toggle = document.getElementById('dev-toggle');
  const item = document.createElement('button');
  item.className = 'btn'; item.id = 'alt-list-open'; item.textContent = 'Alt Text';
  menu?.insertBefore(item, menu.querySelector('#page-check-open')?.nextSibling || null);
  const panel = document.createElement('div');
  panel.className = 'page-check alt-list'; panel.id = 'alt-list'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Alt Text');
  panel.innerHTML = '<div class="page-check-head"><h2>Alt Text</h2><button type="button" class="page-check-close" aria-label="Close Alt Text">×</button></div><p class="page-check-count" role="status" aria-live="polite"></p><ul class="alt-list-rows"></ul>';
  document.body.append(panel);
  let rows = [], order = null, orderOk = false, opener = null;
  const list = panel.querySelector('ul');
  const rowOf = (el) => { const li = el?.closest('[data-row]'); return li ? rows[Number(li.dataset.row)] : null; };
  function refresh() {
    if (panel.hidden || ed.busy()) return;
    const at = document.activeElement, was = panel.contains(at) ? rowOf(at) : null;
    const kind = was && ['data-alt-box', 'data-alt-pick', 'data-alt-suggest', 'data-alt-decor'].find((k) => at.hasAttribute(k));
    const typed = kind === 'data-alt-box' && at.value !== was.alt ? at.value : null;
    const fresh = altRows(ed.model(), ed.words);
    if (order == null) { orderOk = mapsPlain(fresh); order = fresh.map((r) => r.bid); }
    const place = (r) => { const i = order.indexOf(r.bid); return i < 0 ? order.length : i; };
    rows = orderOk && placeRows(fresh, order) ? fresh : fresh.sort((a, b) => place(a) - place(b));
    const left = rows.filter((r) => r.missing).length;
    panel.querySelector('.page-check-count').textContent = !rows.length ? 'No pictures on this page' : left ? `${left} of ${rows.length} without alt text` : `All ${rows.length} described`;
    list.innerHTML = altListHtml(rows);
    const li = was && list.querySelector(`[data-bid="${CSS.escape(was.bid)}"]`), back = li && kind && li.querySelector(`[${kind}]`);
    if (back) { if (typed != null) back.value = typed; back.focus({ preventScroll: true }); }
  }
  function open() {
    if (menu && !menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }
    if (panel.hidden) opener = document.activeElement;
    panel.hidden = false; order = null;
    refresh();
    (list.querySelector('[data-alt-box]:not(:disabled)') || panel.querySelector('.page-check-close')).focus();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true; order = null; // hidden first: the box's blur writes nothing (write)
    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });
  }
  // The box's words as the picture's alt text, one undo step; nothing when they are what it holds.
  function write(box) {
    const r = rowOf(box), v = box.value.trim();
    if (panel.hidden || !r || r.decorative || v === r.alt) return;
    ed.change(r.sid, r.bid, (b) => { b.alt = v; }, 'Image alt text changed');
  }
  item.addEventListener('click', open);
  panel.querySelector('.page-check-close').addEventListener('click', close);
  list.addEventListener('change', (e) => {
    if (e.target.matches('[data-alt-box]')) { write(e.target); return; }
    if (!e.target.matches('[data-alt-decor]')) return;
    const r = rowOf(e.target), on = e.target.checked;
    if (r) ed.change(r.sid, r.bid, (b) => { if (on) b.alt = ' '; else { delete b.decorative; if (b.alt === ' ') b.alt = ''; } }, on ? 'Image marked as decoration' : 'Image alt text changed');
  });
  list.addEventListener('click', (e) => {
    const r = rowOf(e.target);
    if (!r) return;
    if (e.target.closest('[data-alt-pick]')) { ed.select(r.sid, r.bid); return; }
    const s = e.target.closest('[data-alt-suggest]'), box = s && s.closest('[data-row]').querySelector('[data-alt-box]');
    if (box) { box.value = s.dataset.altSuggest; box.focus(); box.select(); }
  });
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the panel's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Enter' && e.target.matches('[data-alt-box]')) { e.preventDefault(); write(e.target); }
  });
  return { open, close, refresh, isOpen: () => !panel.hidden };
}
