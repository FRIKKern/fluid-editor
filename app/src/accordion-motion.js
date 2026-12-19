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
  // only while every built-in the press runs on is the engine's own and where main finds it: Array.prototype's filter and
  // constructor, Array's species getter, the array iterator and its next, MutationRecord's target and oldValue getters,
  // and the MutationObserver that hands over the list. They are checked before for...of starts, again before each
  // record's target is read, and before each item's first record is taken, so page code run in between (an item's
  // classList or hasAttribute, a move) that swaps one is seen before main's line would run it.
  // A check that fails, a throw, or an item not in the table sends the press back to main's filter for the rest of it.
  // Nothing is read at the bind but main's MutationObserver. At the first press come the only plain reads: globalThis, its
  // Object and Reflect, and their getPrototypeOf, getOwnPropertyDescriptor, hasOwn and apply; those four are then called
  // before their own sources can be read (each must first sit on the engine's Function.prototype, taken from a function
  // made here). Every other built-in is read through its descriptor, so a getter put there never runs.
  // What this cannot see: one of those four swapped before the first press for one that lies about its source.
  const MO = win.MutationObserver;
  let K;
  // The built-ins, checked once: each the engine's own (its source reads 'function name() { [native code] }', white space
  // aside), on Function.prototype with no toString of its own, and each asked of plain values, so a same-named one from
  // another prototype throws or answers otherwise here.
  const kit = () => {
    if (K !== undefined) return K;
    K = null;
    try {
      const G = globalThis, O = G.Object, RF = G.Reflect;
      const protoOf = O.getPrototypeOf, gopd = O.getOwnPropertyDescriptor, hasOwn = O.hasOwn, apply = RF.apply;
      if (typeof protoOf !== 'function' || typeof gopd !== 'function' || typeof hasOwn !== 'function' || typeof apply !== 'function') return K;
      const FP = protoOf(kit);
      if (protoOf(protoOf) !== FP || protoOf(gopd) !== FP || protoOf(hasOwn) !== FP || protoOf(apply) !== FP) return K;
      const td = gopd(FP, 'toString');
      if (!td || !hasOwn(td, 'value')) return K;
      const source = td.value;
      const text = (s, names) => {
        if (typeof s !== 'string') return false;
        let bare = '';
        for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) bare += s[i];
        for (let i = 0; i < names.length; i++) if (bare === `function${names[i]}(){[nativecode]}`) return true;
        return false;
      };
      // f.toString is never read: f must sit on Function.prototype with no toString of its own, and source is applied to it.
      const native = (f, ...names) => typeof f === 'function' && protoOf(f) === FP && !hasOwn(f, 'toString') && text(apply(source, f, []), names);
      if (!native(source, 'toString') || !native(apply, 'apply') || !native(protoOf, 'getPrototypeOf') || !native(gopd, 'getOwnPropertyDescriptor')
        || !native(hasOwn, 'hasOwn')) return K;
      const own = (o, k) => { const d = o !== null && (typeof o === 'object' || typeof o === 'function') ? gopd(o, k) : undefined; return d && hasOwn(d, 'value') ? d.value : undefined; };
      const getOf = (o, k) => { const d = gopd(o, k); return d && !hasOwn(d, 'value') && hasOwn(d, 'get') ? own(d, 'get') : undefined; };
      const p = { a: 1 }, OP = protoOf(p), A = own(G, 'Array'), S = own(G, 'Symbol'), M = own(G, 'Map'), AP = protoOf([]);
      if (own(p, 'a') !== 1 || own(p, 'b') !== undefined || hasOwn(p, 'a') !== true || hasOwn(p, 'b') !== false || protoOf(OP) !== null
        || apply(protoOf, undefined, [AP]) !== OP || protoOf(FP) !== OP || own(FP, 'toString') !== source) return K;
      if (!native(A, 'Array') || own(A, 'prototype') !== AP || own(AP, 'constructor') !== A || !native(S, 'Symbol')) return K;
      const SPECIES = own(S, 'species'), ITER = own(S, 'iterator');
      if (typeof SPECIES !== 'symbol' || typeof ITER !== 'symbol' || SPECIES === ITER) return K;
      // Array's own species getter: the engine's, and not one of another built-in's (each returns this, but is not Array's).
      const SGET = getOf(A, SPECIES);
      if (!native(SGET, 'get[Symbol.species]', '[Symbol.species]') || apply(SGET, A, []) !== A) return K;
      const I8 = own(G, 'Int8Array'), others = ['Map', 'Set', 'Promise', 'RegExp', 'ArrayBuffer', 'SharedArrayBuffer'];
      if (typeof I8 === 'function' && getOf(protoOf(I8), SPECIES) === SGET) return K;
      for (let i = 0; i < others.length; i++) { const C = own(G, others[i]); if (typeof C === 'function' && getOf(C, SPECIES) === SGET) return K; }
      const filter = own(AP, 'filter'), values = own(AP, 'values');
      if (!native(filter, 'filter') || !native(values, 'values') || own(AP, ITER) !== values) return K;
      const a = {}, b = {}, kept = apply(filter, [a, b], [(x) => x === b]), it = apply(values, [a], []);
      if (protoOf(kept) !== AP || own(kept, 'length') !== 1 || own(kept, 0) !== b || !it || typeof it !== 'object') return K;
      const AIP = protoOf(it), next = own(AIP, 'next');
      if (!AIP || AIP === AP || AIP === OP || !native(next, 'next') || gopd(it, 'next')) return K;
      const s1 = apply(next, it, []), s2 = apply(next, it, []);
      if (own(s1, 'value') !== a || own(s1, 'done') !== false || own(s2, 'value') !== undefined || own(s2, 'done') !== true) return K;
      if (!native(M, 'Map')) return K;
      const MP = own(M, 'prototype'), get = own(MP, 'get'), set = own(MP, 'set'), has = own(MP, 'has');
      if (!MP || protoOf(MP) !== OP || !native(get, 'get') || !native(set, 'set') || !native(has, 'has')) return K;
      const m = new M();
      if (protoOf(m) !== MP || apply(set, m, [a, 1]) !== m || apply(get, m, [a]) !== 1 || apply(get, m, [b]) !== undefined
        || apply(has, m, [a]) !== true || apply(has, m, [b]) !== false) return K;
      const R = own(win, 'MutationRecord');
      if (!native(MO, 'MutationObserver') || !native(R, 'MutationRecord')) return K;
      const RP = own(R, 'prototype'), TGET = RP ? getOf(RP, 'target') : undefined, OGET = RP ? getOf(RP, 'oldValue') : undefined;
      if (!RP || typeof RP !== 'object' || !native(TGET, 'gettarget', 'target') || !native(OGET, 'getoldValue', 'oldValue') || TGET === OGET) return K;
      K = { apply, protoOf, gopd, hasOwn, own, getOf, A, AP, AIP, filter, values, next, SPECIES, ITER, SGET, M, get, set, has, RP, TGET, OGET };
    } catch { K = null; }
    return K;
  };
  // What main reads finds what it found when the kit was made: the same filter, constructor, species getter, and record
  // getters, and records with no filter or constructor of their own.
  const still = (k, records) => k.own(k.AP, 'filter') === k.filter && k.own(k.AP, 'constructor') === k.A && k.getOf(k.A, k.SPECIES) === k.SGET
    && k.getOf(k.RP, 'target') === k.TGET && k.getOf(k.RP, 'oldValue') === k.OGET && k.protoOf(records) === k.AP
    && !k.gopd(records, 'filter') && !k.gopd(records, 'constructor');
  // Before for...of: the iterator it is about to take off records, and its next, the engine's own, so no page code is
  // handed the list.
  const ready = (k, records) => k.own(k.AP, k.ITER) === k.values && !k.gopd(records, k.ITER) && k.own(k.AIP, 'next') === k.next && still(k, records);
  // records' first record by target, or null when a record is not the engine's own (an own target or oldValue, another
  // prototype).
  const tableOf = (k, records) => {
    const n = k.own(records, 'length'), m = new k.M();
    if (typeof n !== 'number') return null;
    for (let i = 0; i < n; i++) {
      const d = k.gopd(records, i);
      if (!d || !k.hasOwn(d, 'value')) return null;
      const x = d.value;
      if (x === null || typeof x !== 'object' || k.protoOf(x) !== k.RP || k.gopd(x, 'target') || k.gopd(x, 'oldValue')) return null;
      const t = k.apply(k.TGET, x, []);
      if (!k.apply(k.has, m, [t])) k.apply(k.set, m, [t, x]);
    }
    return m;
  };
  new MO((records) => {
    if (!pressed || win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new Set();
    let k = null, table = null, fast = false;
    try { k = kit(); fast = !!k && ready(k, records); } catch { fast = false; }
    const firstOf = (li) => {
      if (fast) {
        try {
          if (!table) table = tableOf(k, records);
          if (table && still(k, records) && k.apply(k.has, table, [li])) return k.apply(k.get, table, [li]);
        } catch {}
        fast = false;
      }
      return records.filter((x) => x.target === li)[0];
    };
    for (const r of records) {
      if (fast) try { fast = still(k, records); } catch { fast = false; }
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
