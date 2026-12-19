// A published page whose blocks share a row: a later block may start inside an earlier one's rows, as About's
// 'Co-founder, Chief Strategy Officer' starts on row 24 inside 'Chase Nevins-Agaro''s rows 23 to 24 on a phone, and the
// demo's 'The grid has 26 tracks.' starts inside the rows of its heading '24 columns and two gutter tracks' on a
// computer. Rows are minmax(<row height>, auto), so when the earlier block's words wrap its rows grow, but the later block
// still starts on its stored row and its words lie on the earlier block's: About at 320 (18 px), the demo's headings at
// 768 to 1280 (28 to 61 px), About's names at 768 to 900 (1 to 3 px), and both pages at every width with a reader's
// 200 % text (up to 64 px). The oracle's published grid does the same: its CSS is the one render.js writes, its editor
// only gives a block more rows at the phone width it was edited at (parity/findings/NORMALPHONE.json,
// CAP-X6PHONEROWS.json), and Gate B kept our boxes within 1 px of it at 768 and 1280.
// Ours, a deliberate difference from the oracle (docs/decisions/0010-words-never-on-words.md): such a later block gets
// a top margin as tall as the overlap, so its rows grow and the blocks under it move down. Gate B counts the blocks this
// moves at 768 and 1280 as ours (parity/gate-b-ours.json), not as fails.
// Only words count: a block whose words don't reach the next block's words keeps its stored place, so a layout as it
// was edited (text over an image, a block laid over another on purpose) is not changed; the demo, About, Contact and
// Services draw as before at 375, 390, 1440 and 1600. Each pass first takes every margin back off. Preview shows what
// the reader sees, so it runs there too: preview-scripts.js runs WORD_ROOM_SCRIPT in the editor's frame (#site-frame),
// where it moves blocks only while the frame is previewing (is-preview), and takes its margins off again on leaving.
// Only the editor's canvas keeps the stored layout. page-a11y.js appends WORD_ROOM_SCRIPT after the heading links, so a
// pass runs after theirs and sees where each '#' went (at 200 % text one drops under its heading's words, adding a
// line). The function imports nothing.
export function bindWordRoom(doc) {
  const win = doc.defaultView;
  if (win.__wordRoom) return;
  win.__wordRoom = true;
  // In the editor's frame only while previewing; the canvas keeps the stored layout.
  const live = () => win.frameElement?.id !== 'site-frame' || !!doc.body?.classList.contains('is-preview');
  // The boxes of a block's words: each line of each shown text node, and each heading '#'.
  const words = (blk) => {
    const out = [], walk = doc.createTreeWalker(blk, win.NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const p = n.parentElement;
      if (!n.data.trim() || !p || p.closest('.fe-hlink, style, script')) continue;
      const r = doc.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0.5 && q.height > 0.5) out.push(q);
    }
    // A heading's '#' (heading-links.js) that dropped under its words takes a line of its own.
    for (const b of blk.querySelectorAll('.fe-hlink')) { const q = b.getBoundingClientRect(); if (q.width > 0.5 && q.height > 0.5) out.push(q); }
    return out;
  };
  // The blocks above B (those that start on an earlier row, span B's first row and share a column with it) were found
  // with blocks.slice(0, i).filter(...) for every B, a copy and a scan of every block before it: a grid of n blocks took
  // the square of n each pass, and a pass runs on load, on resize and on every change to the page. The blocks come
  // sorted by their first row, so only the blocks that started on an earlier row and still span B's first row can be
  // above it. above(i, B) keeps that list as the rows go down, each block put in once and taken out once, and asks
  // main's filter of that list, so the same blocks come back in the same order.
  //
  // It does so only while that cannot differ from main's slice and filter. Nothing is called when this script starts:
  // globalThis, and off it Object, Reflect, Array, Function, Symbol, getOwnPropertyDescriptor, hasOwn, getPrototypeOf,
  // setPrototypeOf, Reflect.apply, Function.prototype and its toString, Array.prototype with its slice and filter, and
  // Symbol.species are saved as plain reads. At the first pass, in this order: getPrototypeOf and setPrototypeOf are
  // asked of { __proto__: null } literals; Reflect.apply calls a fresh arrow of ours whose prototype is null, with a
  // { __proto__: null, length: 0 } argument list, and adds two numbers through one of length 2; toString through it
  // must give a fresh null-prototype arrow's text and throw on ' a ', then 1, then { __proto__: null }. Then each
  // holder (globalThis's Object, Reflect, Array, Function and Symbol, and the helpers on them) must hold its value as
  // its own data and agree with a plain read; Array.prototype, Object.prototype and Function.prototype must sit as the
  // engine has them; Array.prototype.constructor must be Array, and Array[Symbol.species] its getter. Only then is each
  // helper's source asked, of the saved toString through the saved Reflect.apply, and only of one that sits right on
  // Function.prototype with no toString of its own: each must read as native. No RegExp is run.
  //
  // Then slice, filter, map, sort and forEach must do what Array.prototype's do on null-prototype array-likes of ours,
  // where String's slice and the typed arrays' and iterator helpers' versions throw, and another realm's give arrays of
  // that realm. The list's blocks are walked by for...of. Symbol must read as native, and Symbol.iterator and
  // Symbol.species must be symbols it holds as data that can't be written or moved; only then is
  // Array.prototype[Symbol.iterator] read, by its descriptor. It must read as native, and only then is it asked of a
  // null-prototype array-like of ours, where String's and the typed arrays' iterators throw: its iterator's prototype
  // must hold its own native next that reads the array-like place by place, sit on an iterator prototype right on
  // Object.prototype, and no return method may sit on that chain. A next that gives a promise (an async generator's) is
  // refused, and its rejection is handled through Promise.prototype's own then, asked only while the promise,
  // Promise.prototype's constructor and Promise's species getter are the engine's. The kit's own record has a null
  // prototype, so no setter on Object.prototype runs when it is written.
  //
  // At each block it checks again that Array.prototype's slice, filter, constructor and Symbol.iterator, Array's species
  // getter and the array iterator's next are the ones checked (and no return method has been added on its chain). Once
  // a pass it checks that map, sort and forEach are too (so no function of the page's was handed the records), and that
  // blocks is a plain array in row order, with no holes, each entry an object whose rows and columns are its own data.
  // Each place written in the list must be free on Array.prototype and Object.prototype. Otherwise, or on any throw,
  // blocks.slice(0, i).filter(...) is asked as main asks it, and from then on for the rest of that pass.
  //
  // Known limits:
  // - A getter put before this script starts on one of the saved slots runs once when it starts; a `let globalThis`
  //   declared before it is what gets saved.
  // - getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf, Reflect.apply or toString swapped before it
  //   starts for a function of the page's (a logging wrapper, say) is called by the first-pass checks above before it
  //   is refused. One that is async (as Array.fromAsync is) gives a promise, so it is refused, but the promise's
  //   rejection is left unhandled (only the array iterator's next has its promise's rejection handled, as above).
  // - A toString swapped before it starts that gives the engine's text for every function, itself included, is not
  //   refused, and every stand-in it vouches for is trusted: the list can then answer otherwise than main's filter.
  // - A Proxy whose traps log or change their answers runs on other reads than main's: around blocks or its entries, or
  //   in a helper's slot (a function, or a getter). A transparent Proxy put on globalThis around Object, Reflect or
  //   Function before this script starts passes the holder checks: its traps run on the reads above when the script
  //   starts and at the first pass (in Node 12 times for Object, 3 for Reflect and for Function), and the list is used.
  //   One around Array runs its traps 3 times and one around Symbol 6 times, and each is then refused
  //   (Array.prototype.constructor is not the Proxy, and a Proxy's source does not read as Symbol's), so main's slice and
  //   filter are asked. One put there after the script starts is never read.
  // - map, filter, sort and forEach are checked when each pass starts its list, after they have run, and
  //   Array.prototype[Symbol.iterator] and the array iterator's next at each block: one of the page's swapped in for a
  //   call and back out before the next check (from a DOM call the pass makes, say) has been handed the records and can
  //   change them unseen.
  // - No RegExp is replaced, so RegExp.$1 to $9 and lastMatch are as main leaves them.
  let K = null;
  try {
    const G = globalThis, O = G.Object, R = G.Reflect, A = G.Array, F = G.Function, Y = G.Symbol;
    const fnProto = F.prototype, ap = A.prototype, itSym = Y.iterator;
    K = {
      __proto__: null, G, O, R, A, F, Y, gopd: O.getOwnPropertyDescriptor, has: O.hasOwn, proto: O.getPrototypeOf,
      setProto: O.setPrototypeOf, apply: R.apply, fnProto, src: fnProto.toString, ap, slice: ap.slice, filter: ap.filter,
      map: ap.map, sort: ap.sort, forEach: ap.forEach, species: Y.species, itSym, iter: null, op: null, get: null,
      aip: null, ip: null, next: null,
    };
  } catch { K = null; }
  let kit = 0; // 0 not asked yet, 1 checked, -1 off for good
  const NO_ARGS = { __proto__: null, length: 0 };
  const bare = (t) => {
    if (typeof t !== 'string') return '';
    let out = '';
    for (let j = 0; j < t.length; j++) { const c = t[j]; if (c !== ' ' && c !== '\n' && c !== '\t' && c !== '\r') out += c; }
    return out;
  };
  const kitGood = () => {
    if (kit) return kit > 0;
    kit = -1;
    try {
      if (!K) return false;
      const { G, O, R, A, F, Y, gopd, has, proto, setProto, apply, fnProto, src, ap, slice, filter, map, sort, forEach, species, itSym } = K;
      if (typeof proto !== 'function' || typeof setProto !== 'function' || typeof apply !== 'function' || typeof src !== 'function') return false;
      // (1) getPrototypeOf and setPrototypeOf on null-prototype literals only.
      const z = { __proto__: null };
      if (proto(z) !== null || setProto(z, null) !== z || proto(z) !== null) return false;
      // (2) Reflect.apply on a fresh null-prototype arrow, with null-prototype argument lists.
      const seven = () => 7, add = (a, b) => a + b;
      if (setProto(seven, null) !== seven || setProto(add, null) !== add) return false;
      if (apply(seven, undefined, NO_ARGS) !== 7 || apply(add, undefined, { __proto__: null, length: 2, 0: 2, 1: 3 }) !== 5) return false;
      // (3) toString on a fresh null-prototype arrow, then on ' a ', 1 and a null-prototype object, which must throw.
      const arrow = () => {};
      if (setProto(arrow, null) !== arrow || apply(src, arrow, NO_ARGS) !== '() => {}') return false;
      const throws = (x) => { try { apply(src, x, NO_ARGS); } catch { return true; } return false; };
      if (!throws(' a ') || !throws(1) || !throws({ __proto__: null })) return false;
      // (4) Each holder holds its value as own data, agreeing with a plain read.
      const same = (o, k, v) => { const d = gopd(o, k); return !!d && has(d, 'value') && d.value === v && o[k] === v; };
      if (!same(G, 'Object', O) || !same(G, 'Reflect', R) || !same(G, 'Array', A) || !same(G, 'Function', F) || !same(G, 'Symbol', Y)
        || !same(O, 'getOwnPropertyDescriptor', gopd) || !same(O, 'hasOwn', has) || !same(O, 'getPrototypeOf', proto)
        || !same(O, 'setPrototypeOf', setProto) || !same(R, 'apply', apply) || !same(F, 'prototype', fnProto)
        || !same(fnProto, 'toString', src) || !same(A, 'prototype', ap) || !same(ap, 'slice', slice) || !same(ap, 'filter', filter)
        || !same(ap, 'map', map) || !same(ap, 'sort', sort) || !same(ap, 'forEach', forEach)
        || !same(ap, 'constructor', A)) return false;
      // Symbol.iterator and Symbol.species: symbols, held on Symbol as data that can't be written or moved (as the
      // engine holds them), and only then Array.prototype's own iterator, read by its descriptor.
      const fixed = (o, k, v) => { const d = gopd(o, k); return !!d && has(d, 'value') && d.value === v && d.writable === false && d.configurable === false; };
      if (typeof itSym !== 'symbol' || typeof species !== 'symbol' || !fixed(Y, 'iterator', itSym) || !fixed(Y, 'species', species)) return false;
      const id = gopd(ap, itSym), iter = id && has(id, 'value') ? id.value : undefined;
      if (typeof iter !== 'function') return false;
      const op = proto({});
      if (!op || proto(ap) !== op || proto(op) !== null || proto([]) !== ap || proto(fnProto) !== op) return false;
      const sd = gopd(A, species), get = sd && !has(sd, 'value') && has(sd, 'get') ? sd.get : undefined;
      if (typeof get !== 'function') return false;
      // Only then each helper's source, asked of the saved toString through the saved Reflect.apply.
      const native = (f, name, also = name) => {
        if (typeof f !== 'function' || proto(f) !== fnProto || has(f, 'toString')) return false;
        const t = bare(apply(src, f, NO_ARGS));
        return t === `function${name}(){[nativecode]}` || t === `function${also}(){[nativecode]}`;
      };
      if (!native(src, 'toString') || !native(apply, 'apply') || !native(gopd, 'getOwnPropertyDescriptor') || !native(has, 'hasOwn')
        || !native(proto, 'getPrototypeOf') || !native(setProto, 'setPrototypeOf') || !native(slice, 'slice') || !native(filter, 'filter')
        || !native(map, 'map') || !native(sort, 'sort') || !native(forEach, 'forEach') || !native(iter, 'values') || !native(Y, 'Symbol')
        || !native(A, 'Array') || !native(get, 'get[Symbol.species]', '[Symbol.species]')) return false;
      // (5) Array.prototype's own, by what they do on null-prototype array-likes of ours: String's slice, the typed
      // arrays' and the iterator helpers' slice, filter, map, sort and forEach throw there, and another realm's slice,
      // filter and map give an array of that realm.
      const list = (r, ...want) => {
        if (r === null || typeof r !== 'object' || proto(r) !== ap) return false;
        const d = gopd(r, 'length');
        if (!d || !has(d, 'value') || d.value !== want.length) return false;
        for (let j = 0; j < want.length; j++) { const e = gopd(r, j); if (!e || !has(e, 'value') || e.value !== want[j]) return false; }
        return true;
      };
      const yes = () => true, odd = (x) => x % 2 === 1, twice = (x) => 2 * x, one = (f) => ({ __proto__: null, length: 1, 0: f });
      const three = () => ({ __proto__: null, length: 3, 0: 5, 1: 6, 2: 7 }), none = { __proto__: null, length: 0 };
      if (!list(apply(slice, three(), { __proto__: null, length: 2, 0: 1, 1: 2 }), 6) || !list(apply(slice, { __proto__: null, length: 0 }, NO_ARGS))
        || !list(apply(filter, three(), one(odd)), 5, 7) || !list(apply(filter, { __proto__: null, length: 0 }, one(yes)))
        || !list(apply(map, three(), one(twice)), 10, 12, 14) || apply(sort, none, NO_ARGS) !== none
        || apply(forEach, { __proto__: null, length: 0 }, one(yes)) !== undefined) return false;
      // (6) The array iterator, asked only now its source is checked: Array.prototype[Symbol.iterator] on a
      // null-prototype array-like of ours (String's and the typed arrays' iterators throw there), its prototype's own
      // next reading it place by place (another iterator's next throws on it), and no return method on the chain.
      const it = apply(iter, { __proto__: null, length: 1, 0: 'x' }, NO_ARGS), aip = it !== null && typeof it === 'object' ? proto(it) : null;
      const nd = aip ? gopd(aip, 'next') : undefined, next = nd && has(nd, 'value') ? nd.value : undefined, ip = aip ? proto(aip) : null;
      if (!aip || !ip || ip === op || proto(ip) !== op || !native(next, 'next')) return false;
      // A next that answers with a promise (an async generator's) is refused, its rejection handled by Promise.prototype's
      // own then, asked only when the promise sits right on it with no then or constructor of its own, and its
      // constructor and species getter are the engine's, so no code of the page's runs.
      const data = (o, k) => { const d = o !== null && (typeof o === 'object' || typeof o === 'function') ? gopd(o, k) : undefined; return d && has(d, 'value') ? d.value : undefined; };
      const quiet = (r) => {
        try {
          const P = data(G, 'Promise'), pp = data(P, 'prototype'), then = data(pp, 'then'), pd = gopd(P, species);
          if (!native(P, 'Promise') || proto(r) !== pp || data(pp, 'constructor') !== P || !native(then, 'then') || has(r, 'then') || has(r, 'constructor')
            || !pd || has(pd, 'value') || !native(pd.get, 'get[Symbol.species]', '[Symbol.species]')) return;
          apply(then, r, { __proto__: null, length: 2, 0: undefined, 1: () => {} });
        } catch {}
      };
      const step = (value, done) => {
        const r = apply(next, it, NO_ARGS);
        if (r === null || typeof r !== 'object' || proto(r) !== op) { if (r !== null && typeof r === 'object') quiet(r); return false; }
        const v = gopd(r, 'value'), d = gopd(r, 'done');
        return !!v && has(v, 'value') && v.value === value && !!d && has(d, 'value') && d.value === done;
      };
      if (!step('x', false) || !step(undefined, true) || has(aip, 'return') || has(ip, 'return') || has(op, 'return')) return false;
      K.aip = aip; K.ip = ip; K.next = next; K.iter = iter;
      K.op = op; K.get = get;
      kit = 1;
      return true;
    } catch { return false; }
  };
  // Array.prototype's slice, filter and constructor and Array's species getter as checked; blocks right on Array.prototype
  // with none of them of its own.
  const stillPlain = (blocks) => {
    const { gopd, has, proto, A, ap, op, slice, filter, species, get, itSym, iter, aip, ip, next } = K, own = (o, k) => { const d = gopd(o, k); return d && has(d, 'value') ? d.value : undefined; };
    const sd = gopd(A, species);
    return own(ap, 'slice') === slice && own(ap, 'filter') === filter && own(ap, 'constructor') === A && !!sd && !has(sd, 'value') && sd.get === get
      && own(ap, itSym) === iter && own(aip, 'next') === next && proto(aip) === ip && !has(aip, 'return') && !has(ip, 'return') && !has(op, 'return')
      && proto(blocks) === ap && !has(blocks, 'slice') && !has(blocks, 'filter') && !has(blocks, 'constructor') && !has(blocks, species);
  };
  // above(i, B) for one pass over blocks: blocks.slice(0, i).filter(fits), asked in order of i.
  const aboveOf = (blocks) => {
    let fast = false, n = 0, act = [], p = 0, row = NaN;
    try {
      if (kitGood() && stillPlain(blocks)) {
        // The records were made by map, filter and sort and are walked by forEach: each must be the one checked, so no
        // function of the page's was handed them to keep (and change while a pass runs).
        const { gopd, has, ap } = K, ld = gopd(blocks, 'length'), own = (k, v) => { const d = gopd(ap, k); return !!d && has(d, 'value') && d.value === v; };
        n = ld && has(ld, 'value') ? ld.value : -1;
        fast = own('map', K.map) && own('sort', K.sort) && own('forEach', K.forEach) && own('filter', K.filter)
          && typeof n === 'number' && n >= 0 && n === blocks.length;
        for (let j = 0; fast && j < n; j++) {
          const d = gopd(blocks, j), k = d && has(d, 'value') ? d.value : null;
          if (k === null || typeof k !== 'object' || k !== blocks[j]) { fast = false; break; }
          const mine = (f) => { const e = gopd(k, f); return !!e && has(e, 'value') && e.value === k[f]; };
          if (!mine('rs') || !mine('re') || !mine('cs') || !mine('ce')) { fast = false; break; }
          if (fast && j && !(blocks[j - 1].rs <= k.rs)) fast = false;
        }
      }
    } catch { fast = false; }
    const free = (j) => K.gopd(K.ap, j) === undefined && K.gopd(K.op, j) === undefined;
    return (i, B, fits) => {
      if (fast) {
        try {
          if (stillPlain(blocks) && blocks.length === n && blocks[i] === B) {
            if (B.rs !== row) {
              row = B.rs;
              const next = [];
              let m = 0, ok = true;
              for (let j = 0; ok && j < act.length; j++) { const X = act[j]; if (row < X.re) { if (free(m)) next[m++] = X; else ok = false; } }
              for (; ok && p < n && blocks[p].rs < row; p++) { const X = blocks[p]; if (row < X.re) { if (free(m)) next[m++] = X; else ok = false; } }
              if (!ok) throw 0;
              act = next;
            }
            return K.apply(K.filter, act, { __proto__: null, length: 1, 0: fits });
          }
        } catch {}
        fast = false;
      }
      return blocks.slice(0, i).filter(fits);
    };
  };
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const run = () => {
    for (const b of doc.querySelectorAll('.fe-room')) { b.classList.remove('fe-room'); b.style.marginTop = ''; }
    if (!live()) return;
    for (const grid of new Set([...doc.querySelectorAll('.fe-block')].map((b) => b.parentElement))) {
      if (!grid) continue;
      const blocks = [...grid.children].filter((b) => b.classList.contains('fe-block') && b.getClientRects().length).map((b) => {
        const cs = win.getComputedStyle(b);
        return { b, rs: parseInt(cs.gridRowStart, 10), re: parseInt(cs.gridRowEnd, 10), cs: parseInt(cs.gridColumnStart, 10), ce: parseInt(cs.gridColumnEnd, 10) };
      }).filter((k) => k.rs > 0 && k.re > k.rs).sort((p, q) => p.rs - q.rs || p.cs - q.cs);
      // Top to bottom: each block is placed after the ones above it have moved, so a chain moves together.
      // A margin grows the rows the block spans, and the earlier block may span one of them: the grid then shares that
      // block's height out again and the row the later block starts on can move up. So it is measured again after each
      // margin, at most four times.
      const aboveAt = aboveOf(blocks);
      blocks.forEach((B, i) => {
        const above = aboveAt(i, B, (A) => A.rs < B.rs && B.rs < A.re && A.cs < B.ce && B.cs < A.ce);
        let margin = 0;
        for (let round = 0; above.length && round < 4; round++) {
          const mine = words(B.b);
          if (!mine.length) return;
          const top = Math.min(...mine.map((q) => q.top));
          let need = 0;
          for (const A of above) for (const a of words(A.b)) if (a.top < top && mine.some((q) => hit(a, q))) need = Math.max(need, a.bottom - top);
          if (need <= 0.5) return;
          margin += Math.ceil(need);
          B.b.classList.add('fe-room');
          B.b.style.marginTop = `${margin}px`;
        }
      });
    }
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  doc.fonts?.ready.then(later);
  // A redraw (page.html draws a newer Save in place) or a style added later (a reader's text spacing) moves the words.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
  new win.MutationObserver(later).observe(doc.head, { childList: true, subtree: true, characterData: true });
  // A reader's text size set on the root (as the checks set 200 %) changes no window size.
  new win.MutationObserver(later).observe(doc.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
}

export const WORD_ROOM_SCRIPT = `(${bindWordRoom})(document);`;
