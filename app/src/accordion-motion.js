// A published accordion item slides open and shut (ours, inferred: the published accordion was not read, 0005). ACCORDION_SCRIPT
// still only sets data-is-open; this watches that attribute and grows the item's dropdown from 0 to its height over 0.3 s, or
// shrinks it back, with Web Animations. Only a press on a title moves: a link's #id and Expand First open at once, and so does
// every press for a visitor who asks for less motion. While it shrinks, data-accordion-moving keeps the dropdown shown (site.css).
import { ACCORDION_ALL_SCRIPT } from './accordion-all.js';
import { FIND_REVEAL_SCRIPT } from './find-reveal.js';

export function bindAccordionMotion(doc) {
  const win = doc.defaultView;
  if (win.__accordionMotion) return;
  win.__accordionMotion = true;
  const runs = new WeakMap();
  let pressed = false;
  // Capture runs before ACCORDION_SCRIPT's own click handler, so the attribute changes it makes are known to come from a press;
  // Expand all and Collapse all (accordion-all.js) count as one.
  doc.addEventListener('click', (e) => {
    if (!e.target.closest?.('.accordion-item__click-target, .accordion-all') || (win.frameElement && !doc.body.classList.contains('is-preview'))) return;
    pressed = true;
    win.setTimeout(() => { pressed = false; }, 0);
  }, true);
  const move = (li, open) => {
    const dd = li.querySelector(':scope > .accordion-item__dropdown');
    if (!dd?.animate) return;
    const run = runs.get(dd);
    dd.setAttribute('data-accordion-moving', '');
    dd.style.overflow = 'hidden'; // first, so the heights read include the description's margins
    const now = dd.getBoundingClientRect().height;
    run?.cancel();
    const full = dd.getBoundingClientRect().height;
    const from = run ? now : open ? 0 : full, to = open ? full : 0;
    const a = dd.animate({ height: [`${from}px`, `${to}px`] }, { duration: 300, easing: 'ease' });
    runs.set(dd, a);
    // The plus's upright bar turns in step (the arrow has its own transition in site.css).
    li.querySelector(':scope > .accordion-item__title-wrapper .plus__vertical-line')?.animate({ transform: open ? ['rotate(90deg)', 'rotate(0deg)'] : ['rotate(0deg)', 'rotate(90deg)'] }, { duration: 300, easing: 'ease' });
    a.onfinish = () => {
      if (runs.get(dd) !== a) return;
      runs.delete(dd);
      dd.removeAttribute('data-accordion-moving');
      dd.style.overflow = '';
    };
  };
  // Each item's first record, from a table. Main asked records.filter((x) => x.target === li)[0] for each item, a scan of
  // every record: Expand all on n items brings n records, so a press took n² reads of the record's target getter. The table
  // holds, by target, the first record, read with the engine's own getter, so it answers as that filter does. It is used
  // only while every built-in that line runs on is the engine's own and where the line finds it: Array.prototype's filter
  // and constructor, Array's species getter, MutationRecord's target getter, and the iterator for...of reads off records.
  // The helpers and constructors are read here as plain reads, no call; Array.prototype's methods are read through their
  // descriptors (so a getter put there never runs), and every source is checked, at the first item a press moves, once.
  // A check that fails, a throw, or an item not in the table sends the press back to main's filter, which it then keeps.
  // What this cannot see: a helper read here swapped before this ran for one whose source is made to read as the engine's
  // own, and page code that swaps a built-in and puts it back between two reads (records come only from the engine's own
  // MutationObserver, so no page code holds the list or its records).
  const MO = win.MutationObserver;
  let B = null, K;
  try {
    const G = globalThis, F = G.Function, O = G.Object, A = G.Array, FP = F.prototype, AP = A.prototype;
    B = { FP, source: FP.toString, apply: G.Reflect.apply, protoOf: O.getPrototypeOf, gopd: O.getOwnPropertyDescriptor, hasOwn: O.hasOwn,
      A, AP, S: G.Symbol, M: G.Map, R: win.MutationRecord, MO };
  } catch { B = null; }
  // The built-ins, checked once: each the engine's own (its source reads 'function name() { [native code] }', white space
  // aside) on Function.prototype, and each asked of plain values, so a same-named one from another prototype throws here.
  const kit = () => {
    if (K !== undefined) return K;
    K = null;
    try {
      const { FP, source, apply, protoOf, gopd, hasOwn, A, AP, S, M, R } = B;
      const text = (s, names) => {
        if (typeof s !== 'string') return false;
        let bare = '';
        for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) bare += s[i];
        for (let i = 0; i < names.length; i++) if (bare === `function${names[i]}(){[nativecode]}`) return true;
        return false;
      };
      // toString and the four helpers first, asked as methods (f.toString(), no helper called before its source is read).
      const asMethod = (f, name) => typeof f === 'function' && f.toString === source && text(f.toString(), [name]);
      if (!asMethod(source, 'toString') || !asMethod(apply, 'apply') || !asMethod(protoOf, 'getPrototypeOf')
        || !asMethod(gopd, 'getOwnPropertyDescriptor') || !asMethod(hasOwn, 'hasOwn')) return K;
      const native = (f, ...names) => typeof f === 'function' && protoOf(f) === FP && text(apply(source, f, []), names);
      if (!native(source, 'toString') || !native(apply, 'apply') || !native(protoOf, 'getPrototypeOf') || !native(gopd, 'getOwnPropertyDescriptor')
        || !native(hasOwn, 'hasOwn')) return K;
      const own = (o, k) => { const d = o !== null && (typeof o === 'object' || typeof o === 'function') ? gopd(o, k) : undefined; return d && hasOwn(d, 'value') ? d.value : undefined; };
      const getOf = (o, k) => { const d = gopd(o, k); return d && !hasOwn(d, 'value') && hasOwn(d, 'get') ? own(d, 'get') : undefined; };
      const p = { a: 1 }, OP = protoOf(p);
      if (own(p, 'a') !== 1 || own(p, 'b') !== undefined || hasOwn(p, 'a') !== true || hasOwn(p, 'b') !== false || protoOf(OP) !== null
        || apply(protoOf, undefined, [[]]) !== AP || protoOf(AP) !== OP || protoOf(FP) !== OP || own(FP, 'toString') !== source) return K;
      if (!native(A, 'Array') || own(A, 'prototype') !== AP || own(AP, 'constructor') !== A || !native(S, 'Symbol')) return K;
      const SPECIES = own(S, 'species'), ITER = own(S, 'iterator');
      if (typeof SPECIES !== 'symbol' || typeof ITER !== 'symbol' || SPECIES === ITER) return K;
      const SGET = getOf(A, SPECIES);
      if (!native(SGET, 'get[Symbol.species]', '[Symbol.species]') || apply(SGET, A, []) !== A) return K;
      const filter = own(AP, 'filter'), values = own(AP, 'values');
      if (!native(filter, 'filter') || !native(values, 'values') || own(AP, ITER) !== values) return K;
      const a = {}, b = {}, kept = apply(filter, [a, b], [(x) => x === b]), it = apply(values, [a], []);
      if (protoOf(kept) !== AP || own(kept, 'length') !== 1 || own(kept, 0) !== b || !it || typeof it !== 'object' || protoOf(it) === AP) return K;
      if (!native(M, 'Map')) return K;
      const MP = own(M, 'prototype'), get = own(MP, 'get'), set = own(MP, 'set'), has = own(MP, 'has');
      if (!MP || protoOf(MP) !== OP || !native(get, 'get') || !native(set, 'set') || !native(has, 'has')) return K;
      const m = new M();
      if (protoOf(m) !== MP || apply(set, m, [a, 1]) !== m || apply(get, m, [a]) !== 1 || apply(get, m, [b]) !== undefined
        || apply(has, m, [a]) !== true || apply(has, m, [b]) !== false) return K;
      if (!native(B.MO, 'MutationObserver') || !native(R, 'MutationRecord')) return K;
      const RP = own(R, 'prototype'), TGET = RP ? getOf(RP, 'target') : undefined;
      if (!RP || typeof RP !== 'object' || !native(TGET, 'gettarget', 'target')) return K;
      K = { apply, protoOf, gopd, hasOwn, own, getOf, A, AP, filter, values, SPECIES, ITER, SGET, M, get, set, has, RP, TGET };
    } catch { K = null; }
    return K;
  };
  // Main's line finds what it found when the table was made: the same filter, constructor, species getter and target
  // getter, and records with no filter or constructor of their own.
  const still = (k, records) => k.own(k.AP, 'filter') === k.filter && k.own(k.AP, 'constructor') === k.A && k.getOf(k.A, k.SPECIES) === k.SGET
    && k.getOf(k.RP, 'target') === k.TGET && k.protoOf(records) === k.AP && !k.gopd(records, 'filter') && !k.gopd(records, 'constructor');
  // records' first record by target, or null when the list has its own iterator or a record is not the engine's own (an
  // own target, another prototype).
  const tableOf = (k, records) => {
    if (k.own(k.AP, k.ITER) !== k.values || k.gopd(records, k.ITER) || !still(k, records)) return null;
    const n = k.own(records, 'length'), m = new k.M();
    if (typeof n !== 'number') return null;
    for (let i = 0; i < n; i++) {
      const d = k.gopd(records, i);
      if (!d || !k.hasOwn(d, 'value')) return null;
      const x = d.value;
      if (x === null || typeof x !== 'object' || k.protoOf(x) !== k.RP || k.gopd(x, 'target')) return null;
      const t = k.apply(k.TGET, x, []);
      if (!k.apply(k.has, m, [t])) k.apply(k.set, m, [t, x]);
    }
    return m;
  };
  new MO((records) => {
    if (!pressed || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new Set();
    let fast = true, table = null, k = null;
    const firstOf = (li) => {
      if (fast) {
        try {
          if (!table) { k = kit(); table = k && tableOf(k, records); }
          if (table && still(k, records) && k.apply(k.has, table, [li])) return k.apply(k.get, table, [li]);
        } catch {}
        fast = false;
      }
      return records.filter((x) => x.target === li)[0];
    };
    for (const r of records) {
      const li = r.target;
      if (seen.has(li) || !li.classList?.contains('accordion-item')) continue;
      seen.add(li);
      // The item's first record holds its state before the press; move only when that state really changed.
      const open = li.hasAttribute('data-is-open'), was = firstOf(li).oldValue !== null;
      if (open !== was) move(li, open);
    }
  }).observe(doc.documentElement, { attributes: true, attributeFilter: ['data-is-open'], attributeOldValue: true, subtree: true });
}
export const ACCORDION_MOTION_SCRIPT = `(${bindAccordionMotion})(document);${ACCORDION_ALL_SCRIPT}\n${FIND_REVEAL_SCRIPT}`; // the browser's Find opens closed parts (find-reveal.js)
