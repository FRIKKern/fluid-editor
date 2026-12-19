// Phone order (ours, not read on the oracle): a 'Phone order' switch beside the Mobile view's width chip puts a small round
// number on every block a phone shows, 1 for the one it shows first in its section, counting top to bottom and then left to
// right as a visitor scrolls. A stack is one block; a block hidden on the phone is left out and the count closes up. The
// numbers are editor marks (.fe-phone-num), drawn again with the labels after every redraw (a move, a drag, Restack, an
// undo), never in the model or on the published page, and off in Preview and on desktop. The switch is kept for the session.

const KEY = 'fluid-editor:phone-order:v1';

// The built-ins the numbers' block lookup leans on, read once here from their own data properties (globalThis saved as
// GLOBAL, read inside the try, so a globalThis taken off or behind a throwing getter only leaves the lookup off). The
// lookup stands for s.blocks.find((x) => x.id === bid) and, between two numbers, for the reads of
// b.layout.mobile.area.join(' / '), so it is taken only while find and join are still the functions read here and those
// are the engine's own Array find and join: a native source, and they answer on a plain array, which the typed arrays'
// find and join of any realm refuse with a TypeError. The helpers read here must have native sources too. If any read
// here throws or comes back odd, the lookup is never taken and every number asks find, as before; a throw while a draw
// uses the lookup turns it off for the rest of that draw, and that number asks find.
// What this cannot see: a helper read here (Object.getOwnPropertyDescriptor, Object.hasOwn, Object.getPrototypeOf,
// Object.getOwnPropertyNames, Object.create, Array.isArray, Reflect.apply, Function.prototype.toString) swapped before this
// file loaded for one that lies, or whose toString is made to read as native; a find or join swapped in before then
// that lies the same way and still answers the probe as the engine's own would; a section, blocks list or block that is
// a Proxy (its descriptor reads are new); and page code run between two numbers (a DOMNodeInserted listener, a fake
// host's append, a getter it put in) that, in place, gives a block before the one a number found that number's id, or
// takes a block's id away when no block was found. A block put in place of the found one, or the found one losing its
// id, a new list, or a list of another length is seen at the next number, which then asks find.
let GLOBAL = null, GOPD = null, HAS_OWN = null, PROTO_OF = null, CREATE = null, KEYS = null, IS_ARRAY = null;
let ARRAY_PROTO = null, OBJECT_PROTO = null, FIND = null, JOIN = null;
try {
  GLOBAL = globalThis;
  const OBJECT_D = Object.getOwnPropertyDescriptor(GLOBAL, 'Object'), GOPD0 = Object.getOwnPropertyDescriptor, HAS0 = Object.hasOwn; // the first reads
  const OBJECT = OBJECT_D && HAS0(OBJECT_D, 'value') && typeof OBJECT_D.value === 'function' ? OBJECT_D.value : null;
  const ownValue = (o, k) => { const d = o == null ? undefined : GOPD0(o, k); return d && HAS0(d, 'value') ? d.value : undefined; };
  const gopd = OBJECT && ownValue(OBJECT, 'getOwnPropertyDescriptor'), hasOwn = OBJECT && ownValue(OBJECT, 'hasOwn');
  const protoOf = OBJECT && ownValue(OBJECT, 'getPrototypeOf'), create = OBJECT && ownValue(OBJECT, 'create'), keys = OBJECT && ownValue(OBJECT, 'getOwnPropertyNames');
  const ARRAY = ownValue(GLOBAL, 'Array'), isArray = typeof ARRAY === 'function' ? ownValue(ARRAY, 'isArray') : undefined;
  if (gopd === GOPD0 && hasOwn === HAS0 && typeof gopd === 'function' && typeof hasOwn === 'function' && typeof protoOf === 'function'
    && typeof create === 'function' && typeof keys === 'function' && typeof isArray === 'function') {
    const arrayProto = ownValue(ARRAY, 'prototype'), objectProto = ownValue(OBJECT, 'prototype');
    // The engine's own Array find and join: each source reads 'function find() { [native code] }' (spaces aside), it is
    // not this realm's typed arrays' find or join, whose sources read the same, and it answers on a plain array (the typed
    // arrays' of any realm throw there).
    const apply = ownValue(ownValue(GLOBAL, 'Reflect'), 'apply'), source = ownValue(protoOf(gopd), 'toString');
    const u8 = ownValue(GLOBAL, 'Uint8Array'), typed = typeof u8 === 'function' ? protoOf(ownValue(u8, 'prototype')) : null;
    const typedFind = ownValue(typed, 'find'), typedJoin = ownValue(typed, 'join');
    const native = (f, name) => {
      if (typeof f !== 'function' || typeof apply !== 'function' || typeof source !== 'function' || f === typedFind || f === typedJoin) return false;
      const src = apply(source, f, []);
      if (typeof src !== 'string') return false;
      let bare = '';
      for (let i = 0; i < src.length; i++) if (!(src[i] === ' ' || src[i] === '\n' || src[i] === '\t' || src[i] === '\r')) bare += src[i];
      return bare === `function${name}(){[nativecode]}`;
    };
    const find = ownValue(arrayProto, 'find'), join = ownValue(arrayProto, 'join');
    if (arrayProto && objectProto && protoOf(arrayProto) === objectProto && protoOf(objectProto) === null
      && find !== join && native(find, 'find') && native(join, 'join') && native(protoOf, 'getPrototypeOf') && native(create, 'create')
      && native(keys, 'getOwnPropertyNames') && native(isArray, 'isArray')
      && apply(find, [5, 6], [(x) => x === 6]) === 6 && apply(join, [5, 6], ['-']) === '5-6') {
      GOPD = gopd; HAS_OWN = hasOwn; PROTO_OF = protoOf; CREATE = create; KEYS = keys; IS_ARRAY = isArray;
      ARRAY_PROTO = arrayProto; OBJECT_PROTO = objectProto; FIND = find; JOIN = join;
    }
  }
} catch { FIND = null; }
// A key made only of digits, as an array index is ('0' to '4294967294'); longer ones are counted too, to be safe.
const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
const hasIndex = (o) => { const ks = KEYS(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
const ownData = (o, k) => { const d = GOPD(o, k); return d && HAS_OWN(d, 'value') ? d : null; };
const sameBuiltins = () => {
  if (!FIND || PROTO_OF(ARRAY_PROTO) !== OBJECT_PROTO || PROTO_OF(OBJECT_PROTO) !== null || hasIndex(ARRAY_PROTO) || hasIndex(OBJECT_PROTO)) return false;
  const f = ownData(ARRAY_PROTO, 'find'), j = ownData(ARRAY_PROTO, 'join');
  return !!f && !!j && f.value === FIND && j.value === JOIN;
};
// A plain array: Array.prototype its prototype, with no find or join of its own.
const plainArray = (a) => IS_ARRAY(a) && PROTO_OF(a) === ARRAY_PROTO && !HAS_OWN(a, 'find') && !HAS_OWN(a, 'join');
// Whether reading b.layout.mobile.area.join(' / ') runs no code of the page's: every step an own data property, each
// value an object or null/undefined (where the read throws a TypeError, as before), the area a plain array of
// primitives with no holes.
const plainLayout = (b) => {
  const ld = ownData(b, 'layout'), layout = ld && ld.value;
  if (!ld) return false;
  if (layout == null) return true;
  if (typeof layout !== 'object') return false;
  const md = ownData(layout, 'mobile'), mobile = md && md.value;
  if (!md) return false;
  if (mobile == null) return true;
  if (typeof mobile !== 'object') return false;
  const d = ownData(mobile, 'area');
  if (!d) return false;
  const area = d.value;
  if (area == null) return true;
  if (!plainArray(area)) return false;
  for (let i = 0, n = ownData(area, 'length').value; i < n; i++) {
    const e = ownData(area, i);
    if (!e || (e.value !== null && (typeof e.value === 'object' || typeof e.value === 'function'))) return false;
  }
  return true;
};
// The place in s.blocks of the first block for each string id and each number id (NaN left out, as === never matched
// it), in one pass: { s, blocks, n, strs, nums }. null when the table could answer differently from find: blocks behind a getter or not a
// plain array, a hole, a block that is not an object, an id behind a getter or not its own, an id neither a string nor a
// number, or a layout whose reads could run the page's code.
const tableOf = (s) => {
  if (s === null || typeof s !== 'object') return null;
  const d = ownData(s, 'blocks'), blocks = d && d.value;
  if (!d || !plainArray(blocks)) return null;
  const n = ownData(blocks, 'length').value, strs = CREATE(null), nums = CREATE(null);
  for (let i = 0; i < n; i++) {
    const at = ownData(blocks, i), b = at && at.value;
    if (!at || b === null || typeof b !== 'object') return null;
    const idd = ownData(b, 'id');
    if (!idd || !plainLayout(b)) return null;
    const id = idd.value;
    if (typeof id === 'string') { if (!(id in strs)) strs[id] = i; }
    else if (typeof id === 'number') { const k = '' + id; if (id === id && !(k in nums)) nums[k] = i; }
    else return null;
  }
  return { s, blocks, n, strs, nums };
};
// Whether the table made for this section still answers as find would: the same list, as long, built-ins unchanged.
const still = (t) => {
  const d = ownData(t.s, 'blocks');
  return !!d && d.value === t.blocks && plainArray(t.blocks) && ownData(t.blocks, 'length').value === t.n && sameBuiltins();
};

// The block now at place i of the table's list when it is a plain object whose own id is still bid; else false.
const blockAt = (t, i, bid) => {
  const at = ownData(t.blocks, i), b = at && at.value;
  if (!at || b === null || typeof b !== 'object') return false;
  const idd = ownData(b, 'id');
  return !!idd && idd.value === bid && b;
};
// For one draw: lookIn(s) gives look(bid), s.blocks.find((x) => x.id === bid) for one section's numbers. The section's
// blocks go into a table at its first number, so a section's numbers take time with its block count, not with its square
// (40,000 blocks took about 1.7 s). Each number reads the block now at the place the table holds, so a block put there
// since is the one found, as find would find it. Once a number asks find (a check above fails, or one throws), every
// later number in this draw asks it too, and the table is never used again.
const blockFinder = () => {
  let off = !FIND;
  return (s) => {
    let t = null;
    return (bid) => {
      if (!off) {
        try {
          if (!t && sameBuiltins()) t = tableOf(s);
          if (t && still(t)) {
            const i = typeof bid === 'string' ? (bid in t.strs ? t.strs[bid] : -1)
              : typeof bid === 'number' && bid === bid && ('' + bid) in t.nums ? t.nums['' + bid] : -1;
            if (i < 0) return undefined;
            const b = blockAt(t, i, bid);
            if (b) return b;
          }
        } catch {}
        off = true; t = null;
      }
      return s.blocks.find((x) => x.id === bid);
    };
  };
};

// The ids of a section's blocks in the order a phone shows them: by the phone row they start on, then the column.
export function phoneOrder(blocks, lay = (b) => b.layout?.mobile) {
  return (blocks || [])
    .map((b) => ({ id: b.id, l: lay(b) }))
    .filter((x) => x.l && !x.l.hidden && Array.isArray(x.l.area))
    .sort((x, y) => x.l.area[0] - y.l.area[0] || x.l.area[1] - y.l.area[1])
    .map((x) => x.id);
}

// sections(): the model's sections; view(): 'desktop' or 'mobile'; fe(sid): the section's grid element, or null.
// Returns the switch (the editor sets it beside the width chip) and draw(sids), which marks those sections (all without).
export function bindPhoneOrder({ sections, view, fe }) {
  let on = false;
  try { on = sessionStorage.getItem(KEY) === '1'; } catch {}
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pw-order';
  button.setAttribute('role', 'switch');
  button.textContent = 'Phone order';
  const draw = (sids) => {
    button.setAttribute('aria-checked', String(on));
    const all = sections(), want = new Set(sids || all.map((s) => s.id));
    for (const sid of want) for (const el of fe(sid)?.querySelectorAll(':scope > .fe-phone-num') || []) el.remove();
    if (!on || view() !== 'mobile') return;
    const lookIn = blockFinder();
    for (const s of all) {
      if (!want.has(s.id)) continue;
      const host = fe(s.id);
      if (!host) continue;
      const look = lookIn(s);
      phoneOrder(s.blocks).forEach((bid, k) => {
        const b = look(bid);
        const box = host.ownerDocument.createElement('div');
        box.className = 'fe-phone-num';
        box.dataset.for = bid;
        box.setAttribute('aria-hidden', 'true');
        box.style.gridArea = b.layout.mobile.area.join(' / ');
        const n = host.ownerDocument.createElement('span');
        n.textContent = String(k + 1);
        box.append(n);
        host.append(box);
      });
    }
  };
  button.addEventListener('click', () => {
    on = !on;
    try { sessionStorage.setItem(KEY, on ? '1' : '0'); } catch {}
    draw();
  });
  button.setAttribute('aria-checked', String(on));
  return { button, draw, get on() { return on; } };
}
