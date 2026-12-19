// Site Styles > Miscellaneous > Animations (siteStyles.anim): with a style picked, each block on the published page,
// the export and Preview comes in once as it first scrolls into view. Ours, not read on the oracle: what each style
// draws and the timings. Fade starts at opacity 0, Scale at 0.9, Slide 40px lower, Clip hidden and then uncovered
// from the bottom up, Flex scaled and slid. A block with its own animation rows (data-site-anim-skip)
// and blocks already in view at load stay still, and so does the page for a visitor who asks for less motion. The rules
// hang on body[data-site-anim], which only the page, the export and Preview set: the editor canvas never plays it.
// Blocks of one section that come into view together can come in one after another (site-anim-stagger.js).
import { staggerDelays, staggerAttr, staggerStep } from './site-anim-stagger.js';
export const FROM = { fade: 'opacity: 0;', scale: 'transform: scale(0.9);', slide: 'transform: translateY(40px);', clip: 'clip-path: inset(100% 0 0 0);', flex: 'transform: translateY(40px) scale(0.9);' };
export const SPEED = { Slow: 1.2, Medium: 0.8, Fast: 0.5 };
export const EASE = 'cubic-bezier(0.2, 0.6, 0.2, 1)';

// The picked style as the body's data-site-anim value, or '' for None or no pick.
export const siteAnimStyle = (styles) => { const s = String(styles?.anim?.style || '').toLowerCase(); return FROM[s] ? s : ''; };
export const siteAnimAttr = (styles) => (siteAnimStyle(styles) ? ` data-site-anim="${siteAnimStyle(styles)}"${staggerAttr(styles)}` : '');

// The rules, after the other Site Styles rules. The block's content moves, not the .fe-block, so a block's own
// transforms (designCss on .fe-block) stay as they are.
export function siteAnimCss(styles) {
  const s = siteAnimStyle(styles);
  if (!s) return '';
  const t = `${SPEED[styles.anim.speed] || SPEED.Medium}s ${EASE}`;
  return `@media (prefers-reduced-motion: no-preference) { body[data-site-anim] .fe-block.site-anim-wait > :not(style) { ${FROM[s]} } }\n`
    + `body[data-site-anim] .fe-block.site-anim-in > :not(style) { transition: opacity ${t}, transform ${t}, clip-path ${t}; }\n`;
}

// Marks each block below the fold as waiting and lets it in when a tenth of it shows. Run as text on the page and in
// the export, so it uses nothing from outside. Running it again first lets go of the last run (win.__siteAnimOff).
//
// Stagger groups a batch's blocks by section. Each section found was asked again of every block in the batch
// (ins.map((e) => e.target).filter((el) => el.closest('section') === sec)), so a batch of n blocks over n sections read
// e.target and called closest n * n times: a batch of 20,000 blocks one to a section took about 7.5 s (in Node, against
// 40 ms now; a long page scrolled to its end at once brings such a batch). Now each block's section, read once in the
// first pass, puts it in its section's list, in batch order, while that cannot differ from asking again: nothing the
// page wrote runs between the first pass and the asks skipped, and the asks skipped run none of the page's code. The kit (read at the first batch, never at load, so the module
// calls no toString when it loads) checks with Function.prototype.toString, asked as a method, that every built-in in
// play is the engine's own: Object's getPrototypeOf, getOwnPropertyDescriptor, hasOwn and getOwnPropertyNames,
// Reflect.apply, Array.isArray, Symbol, Array with its species getter and its map, filter, sort, flatMap, forEach, push
// and values (in this realm and in the window's, when the page runs in a frame), the array iterator's next, Set with add,
// values and its iterator's next, Map with get and set, Math's min and round, Element's closest and
// getBoundingClientRect, DOMRectReadOnly's top and left getters, and IntersectionObserverEntry's target getter. At each
// batch they must still sit where they were read (Set, Map and Math as data on the global, and the names Set, Map and
// Math giving them), Array.prototype and Object.prototype must hold no numbered key and no '-1', the batch must be a
// plain array whose own keys are all data, each entry's target its own data or the native getter, each block's closest
// and getBoundingClientRect the native ones on its chain and each box a plain DOMRect. Anything odd, or a throw, and
// that batch asks as before, from its first section; a box that is odd asks as before from the next section on. Every
// block, delay and thrown error is the same; only the reads skipped are gone.
//
// What this cannot see: a built-in swapped before then for one that lies, or whose source is made to read as native; a
// Proxy entry, block or box (its traps are read by the checks); and a getter put on globalThis.Object,
// globalThis.Function or their own getOwnPropertyDescriptor, hasOwn or toString, read once at the first batch.
export function bindSiteAnim(doc) {
  const win = doc.defaultView;
  win.__siteAnimOff?.();
  if (!doc.body.dataset.siteAnim || !win.IntersectionObserver || win.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const marked = [];
  const step = Number(doc.body.dataset.siteAnimStagger) || 0;
  let kit; // the stagger groups' kit: undefined until the first batch, null when anything is odd
  const makeKit = () => {
    try {
      const G = globalThis, source = G.Function.prototype.toString;
      const bare = (s) => {
        if (typeof s !== 'string') return '';
        let out = '';
        for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
        return out;
      };
      const named = (f, name) => typeof f === 'function' && f.toString === source && bare(f.toString()) === `function${name}(){[nativecode]}`;
      if (typeof source !== 'function' || !named(source, 'toString')) return null;
      const GOPD = G.Object.getOwnPropertyDescriptor, HAS = G.Object.hasOwn;
      if (!named(GOPD, 'getOwnPropertyDescriptor') || !named(HAS, 'hasOwn')) return null;
      const own = (o, k) => { const d = o == null ? undefined : GOPD(o, k); return d && HAS(d, 'value') ? d.value : undefined; };
      const getter = (o, k) => { const d = o == null ? undefined : GOPD(o, k); return d && !HAS(d, 'value') && HAS(d, 'get') ? own(d, 'get') : undefined; };
      const OBJECT = own(G, 'Object'), REFLECT = own(G, 'Reflect'), SYMBOL = own(G, 'Symbol'), isArray = own(own(G, 'Array'), 'isArray');
      const protoOf = own(OBJECT, 'getPrototypeOf'), names = own(OBJECT, 'getOwnPropertyNames'), apply = own(REFLECT, 'apply');
      if (own(OBJECT, 'getOwnPropertyDescriptor') !== GOPD || own(OBJECT, 'hasOwn') !== HAS || !named(protoOf, 'getPrototypeOf')
        || !named(names, 'getOwnPropertyNames') || !named(apply, 'apply') || !named(isArray, 'isArray') || !named(SYMBOL, 'Symbol')) return null;
      // From here a source is read with apply, so a function of the window's realm is read as one of this realm.
      const nat = (f, a, b) => {
        if (typeof f !== 'function') return false;
        const s = bare(apply(source, f, []));
        return s === `function${a}(){[nativecode]}` || (b !== undefined && s === `function${b}(){[nativecode]}`);
      };
      const ITER = own(SYMBOL, 'iterator'), SPECIES = own(SYMBOL, 'species');
      if (typeof ITER !== 'symbol' || typeof SPECIES !== 'symbol') return null;
      // One realm's Array, its prototype's methods in play and its array iterator.
      const realm = (R) => {
        const A = own(R, 'Array'), AP = own(A, 'prototype');
        if (!nat(A, 'Array') || AP === null || typeof AP !== 'object') return null;
        const OP = protoOf(AP), species = getter(A, SPECIES);
        const m = { map: own(AP, 'map'), filter: own(AP, 'filter'), sort: own(AP, 'sort'), flatMap: own(AP, 'flatMap'), forEach: own(AP, 'forEach'), push: own(AP, 'push'), values: own(AP, 'values') };
        if (!OP || protoOf(OP) !== null || own(AP, 'constructor') !== A || !nat(species, 'get[Symbol.species]', '[Symbol.species]')
          || !nat(m.map, 'map') || !nat(m.filter, 'filter') || !nat(m.sort, 'sort') || !nat(m.flatMap, 'flatMap') || !nat(m.forEach, 'forEach')
          || !nat(m.push, 'push') || !nat(m.values, 'values') || own(AP, ITER) !== m.values) return null;
        const AIP = protoOf(apply(m.values, [], [])), next = own(AIP, 'next');
        return nat(next, 'next') ? { A, AP, OP, species, m, AIP, next } : null;
      };
      const C = realm(G), W = win === G ? C : realm(win);
      if (!C || !W || protoOf({}) !== C.OP) return null;
      const SET = own(G, 'Set'), MAP = own(G, 'Map'), MATH = own(G, 'Math');
      if (!nat(SET, 'Set') || !nat(MAP, 'Map') || MATH === null || typeof MATH !== 'object') return null;
      const SP = own(SET, 'prototype'), MP = own(MAP, 'prototype');
      const s = { add: own(SP, 'add'), values: own(SP, 'values'), get: own(MP, 'get'), set: own(MP, 'set'), min: own(MATH, 'min'), round: own(MATH, 'round') };
      if (!nat(s.add, 'add') || !nat(s.values, 'values') || own(SP, ITER) !== s.values || !nat(s.get, 'get') || !nat(s.set, 'set')
        || !nat(s.min, 'min') || !nat(s.round, 'round')) return null;
      const SIP = protoOf(apply(s.values, new SET(), [])), snext = own(SIP, 'next');
      if (!nat(snext, 'next')) return null;
      // The window's Element, DOMRect and IntersectionObserverEntry.
      const EP = own(own(win, 'Element'), 'prototype'), closest = own(EP, 'closest'), box = own(EP, 'getBoundingClientRect');
      if (!nat(own(win, 'Element'), 'Element') || !nat(closest, 'closest') || !nat(box, 'getBoundingClientRect')) return null;
      const DRP = own(own(win, 'DOMRect'), 'prototype'), DRRP = own(own(win, 'DOMRectReadOnly'), 'prototype');
      const top = getter(DRRP, 'top'), left = getter(DRRP, 'left');
      if (!nat(own(win, 'DOMRect'), 'DOMRect') || !nat(own(win, 'DOMRectReadOnly'), 'DOMRectReadOnly') || protoOf(DRP) !== DRRP
        || !nat(top, 'gettop', 'top') || !nat(left, 'getleft', 'left')) return null;
      const IOE = own(win, 'IntersectionObserverEntry'), IOEP = typeof IOE === 'function' ? own(IOE, 'prototype') : undefined, target = getter(IOEP, 'target');
      const entryProto = nat(IOE, 'IntersectionObserverEntry') && nat(target, 'gettarget', 'target') ? IOEP : null;
      const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
      const numbered = (o) => { const ks = names(o); for (let i = 0; i < ks.length; i++) if (ks[i] === '-1' || digits(ks[i])) return true; return false; };
      const same = (r) => own(r.AP, 'map') === r.m.map && own(r.AP, 'filter') === r.m.filter && own(r.AP, 'sort') === r.m.sort
        && own(r.AP, 'flatMap') === r.m.flatMap && own(r.AP, 'forEach') === r.m.forEach && own(r.AP, 'push') === r.m.push
        && own(r.AP, 'values') === r.m.values && own(r.AP, ITER) === r.m.values && own(r.AP, 'constructor') === r.A
        && getter(r.A, SPECIES) === r.species && protoOf(r.AP) === r.OP && own(r.AIP, 'next') === r.next && !numbered(r.AP) && !numbered(r.OP);
      const dataOn = (o, k, v) => { const d = GOPD(o, k); return !!d && HAS(d, 'value') && d.value === v; };
      // A plain array of this realm or the window's whose own keys are all data, its methods its prototype's.
      const plain = (a) => {
        if (!isArray(a) || (protoOf(a) !== C.AP && protoOf(a) !== W.AP)) return false;
        if (GOPD(a, ITER) || GOPD(a, 'map') || GOPD(a, 'filter') || GOPD(a, 'constructor')) return false;
        const ks = names(a);
        for (let i = 0; i < ks.length; i++) if (!HAS(GOPD(a, ks[i]), 'value')) return false;
        return true;
      };
      // Where k is first found on o's chain, it is data and holds v.
      const finds = (o, k, v) => { for (let p = o; p !== null; p = protoOf(p)) { const d = GOPD(p, k); if (d) return HAS(d, 'value') && d.value === v; } return false; };
      return {
        // At each batch, before its first pass: everything still where it was read.
        ready: (ins, delay) => {
          try {
            return same(C) && (W === C || same(W)) && plain(ins) && protoOf(delay) === MP && !GOPD(delay, 'set')
              && dataOn(G, 'Set', SET) && dataOn(G, 'Map', MAP) && dataOn(G, 'Math', MATH) && Set === SET && Map === MAP && Math === MATH
              && own(SP, 'add') === s.add && own(SP, 'values') === s.values && own(SP, ITER) === s.values && own(SIP, 'next') === snext
              && own(MP, 'get') === s.get && own(MP, 'set') === s.set && own(MATH, 'min') === s.min && own(MATH, 'round') === s.round
              && own(EP, 'closest') === closest && own(EP, 'getBoundingClientRect') === box && protoOf(DRP) === DRRP
              && getter(DRRP, 'top') === top && getter(DRRP, 'left') === left && (!entryProto || getter(entryProto, 'target') === target);
          } catch { return false; }
        },
        // e.target is its own data, or the native getter on IntersectionObserverEntry.prototype: reading it runs nothing.
        entry: (e) => {
          try {
            if (e === null || typeof e !== 'object') return false;
            const d = GOPD(e, 'target');
            if (d) return HAS(d, 'value');
            return !!entryProto && protoOf(e) === entryProto && getter(entryProto, 'target') === target;
          } catch { return false; }
        },
        // A block whose closest and getBoundingClientRect are the native ones.
        block: (t) => { try { return t !== null && typeof t === 'object' && finds(t, 'closest', closest) && finds(t, 'getBoundingClientRect', box); } catch { return false; } },
        // A box that is a DOMRect whose top and left are the native getters.
        box: (r) => {
          try {
            return r !== null && typeof r === 'object' && protoOf(r) === DRP && !GOPD(r, 'top') && !GOPD(r, 'left') && !GOPD(DRP, 'top') && !GOPD(DRP, 'left')
              && getter(DRRP, 'top') === top && getter(DRRP, 'left') === left;
          } catch { return false; }
        },
        // Each section's blocks, in batch order.
        groups: (tg, sg, n) => {
          const m = new MAP();
          for (let k = 0; k < n; k++) {
            let g = apply(s.get, m, [sg[k]]);
            if (g === undefined) { g = []; apply(s.set, m, [sg[k], g]); }
            g[g.length] = tg[k];
          }
          return m;
        },
        of: (m, sec) => apply(s.get, m, [sec]) || [],
      };
    } catch { return null; }
  };
  const seen = new win.IntersectionObserver((entries) => {
    const ins = entries.filter((e) => e.isIntersecting), delay = new Map();
    if (kit === undefined) kit = makeKit();
    // Stagger: the blocks of one section in this batch wait in reading order.
    let ok = !!kit && kit.ready(ins, delay), n = 0, groups = null;
    const tg = [], sg = [];
    const secs = ins.map((e) => {
      if (ok) ok = kit.entry(e);
      const t = e.target;
      if (ok) ok = kit.block(t);
      const sec = t.closest('section');
      if (ok) { tg[n] = t; sg[n] = sec; n++; }
      return sec;
    });
    if (ok) { try { groups = kit.groups(tg, sg, n); } catch { groups = null; } }
    for (const sec of new Set(secs)) {
      const els = groups ? kit.of(groups, sec) : ins.map((e) => e.target).filter((el) => el.closest('section') === sec);
      staggerDelays(els.map((el) => { const r = el.getBoundingClientRect(); if (groups && !kit.box(r)) groups = null; return r; }), step).forEach((d, i) => delay.set(els[i], d));
    }
    for (const e of ins) {
      const el = e.target, kid = el.querySelector(':scope > :not(style)'), d = delay.get(el) || 0;
      seen.unobserve(el);
      if (kid) {
        win.getComputedStyle(kid).opacity; // the waiting state is styled before the move starts
        if (d) kid.style.transitionDelay = `${d}s`;
        // Once in, the transition goes, so nothing else on the block moves slowly after.
        kid.addEventListener('transitionend', function done(t) { if (t.target !== kid) return; kid.removeEventListener('transitionend', done); el.classList.remove('site-anim-in'); if (d) kid.style.transitionDelay = ''; });
      }
      el.classList.replace('site-anim-wait', 'site-anim-in');
    }
  }, { threshold: 0.1 });
  for (const el of doc.querySelectorAll('.fe-block')) {
    if (el.hasAttribute('data-site-anim-skip') || el.querySelector(':scope > [data-has-block-animations]')) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom > 0 && r.top < win.innerHeight) continue; // in view at load: it stays still
    el.classList.add('site-anim-wait');
    marked.push(el);
    seen.observe(el);
  }
  win.__siteAnimOff = () => { seen.disconnect(); for (const el of marked) el.classList.remove('site-anim-wait', 'site-anim-in'); win.__siteAnimOff = null; };
}
// The page script carries staggerDelays as text beside it, in a block of its own.
export const SITE_ANIM_SCRIPT = `{ const staggerDelays = ${staggerDelays};\n(${bindSiteAnim})(document); }`;

// The page and Preview: set or clear the body's data-site-anim for these styles and play it (on), or let it go.
export function playSiteAnim(doc, styles, on = true) {
  doc.defaultView.__siteAnimOff?.();
  const s = on && siteAnimStyle(styles);
  if (s) doc.body.dataset.siteAnim = s; else delete doc.body.dataset.siteAnim;
  if (s && staggerStep(styles)) doc.body.dataset.siteAnimStagger = staggerStep(styles); else delete doc.body.dataset.siteAnimStagger;
  if (s) bindSiteAnim(doc);
}
