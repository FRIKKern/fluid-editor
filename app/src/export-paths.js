// File names used in site archives and their links.
const SITE_FILES = new Set(['site.css', 'site.js', 'search-index.js', 'llms.txt', 'sitemap.xml', 'robots.txt', 'feed.xml', '_redirects']);

export const encodeFilePath = (path) => path.split('/').map((part) => encodeURIComponent(part.toWellFormed())
  .replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join('/');

export function siteRootPath(address) {
  const path = new URL(address).pathname.replace(/\/?$/, '/');
  // A site mounted at a path starting with // still needs a same-origin link.
  return path.startsWith('//') ? `/.${path}` : path;
}

export const archiveUp = (name) => '../'.repeat(name.split('/').length - 1);

const ASCII_BYTE = /^[0-7][\da-f]$/i;

// Resolve nested ASCII escapes for validation without changing literal percent signs in the archive name.
function decodedPathPart(part) {
  if (!part.includes('%')) return part;
  const chars = [];
  for (let c of part) {
    while (chars.at(-2) === '%' && ASCII_BYTE.test(chars.at(-1) + c)) {
      c = String.fromCharCode(parseInt(chars.pop() + c, 16));
      chars.pop();
    }
    chars.push(c);
  }
  return chars.join('');
}

export const isExportPath = (name) => typeof name === 'string' && name.isWellFormed() && name.split('/').every((part) => {
  const decoded = decodedPathPart(part);
  return decoded.length > 0 && !/^[. ]+$|[:/\\\u0000-\u001f\u007f]/.test(decoded);
});

export const exportPathKey = (path) => path.normalize('NFC').toLowerCase();
export const isSiteAssetPath = (path) => SITE_FILES.has(exportPathKey(path.split('/', 1)[0]));

// The built-ins assertExportPaths' folder check stands for, read once here from their own data properties (globalThis
// saved as GLOBAL). The check asked paths.has(key.slice(0, slash)) at every '/' of every key, a new copy of the key's
// head each time, so a name n folders deep took time with n times its length (200 names 2,000 folders deep took about
// 1 s). The fast path walks a table of the keys' folders instead, and is taken only while Set.prototype.has, the Set's
// iterator and its next, String.prototype.indexOf and String.prototype.slice are still the engine's own functions read
// here, so skipping their calls cannot be seen. If any read here throws or comes back odd, the fast path is never taken.
// What this cannot see: a helper read here (Object.getOwnPropertyDescriptor, Object.hasOwn, Object.getPrototypeOf,
// Object.create, Reflect.ownKeys, Reflect.apply, Function.prototype.toString) swapped before this file loaded for one
// that lies, one of the functions above swapped before then for one whose toString reads as the engine's own and that
// passes the probes below, or a stand-in Symbol whose iterator was also put on Array's, Set's and String's prototypes
// before then. Functions from another realm (node:vm) are refused where they would read another realm's prototypes.
let GLOBAL = null, FAST = false, GOPD = null, HAS_OWN = null, PROTO_OF = null, CREATE = null, OWN_KEYS = null, APPLY = null, SIZE = null;
let SET_PROTO = null, SET_HAS = null, SET_VALUES = null, ITER = null, SET_ITER_PROTO = null, SET_NEXT = null;
let STRING_PROTO = null, STR_INDEX_OF = null, STR_SLICE = null;
try {
  GLOBAL = globalThis; // read here, so a globalThis taken away or made to throw only turns the fast path off
  const GOPD0 = Object.getOwnPropertyDescriptor, HAS0 = Object.hasOwn; // the first reads
  const isObj = (o) => o !== null && (typeof o === 'object' || typeof o === 'function');
  const own = (o, k) => { if (!isObj(o)) return undefined; const d = GOPD0(o, k); return d && HAS0(d, 'value') ? d.value : undefined; };
  const getter = (o, k) => { if (!isObj(o)) return undefined; const d = GOPD0(o, k); return d && HAS0(d, 'get') ? d.get : undefined; };
  const OBJECT = own(GLOBAL, 'Object'), REFLECT = own(GLOBAL, 'Reflect'), FUNCTION = own(GLOBAL, 'Function');
  const SET = own(GLOBAL, 'Set'), SYMBOL = own(GLOBAL, 'Symbol');
  const gopd = own(OBJECT, 'getOwnPropertyDescriptor'), hasOwn = own(OBJECT, 'hasOwn'), protoOf = own(OBJECT, 'getPrototypeOf');
  const create = own(OBJECT, 'create'), ownKeys = own(REFLECT, 'ownKeys'), apply = own(REFLECT, 'apply');
  const fnProto = own(FUNCTION, 'prototype'), source = own(fnProto, 'toString');
  if (typeof GOPD0 === 'function' && typeof HAS0 === 'function' && gopd === GOPD0 && hasOwn === HAS0 && typeof protoOf === 'function'
    && typeof create === 'function' && typeof ownKeys === 'function' && typeof apply === 'function' && typeof source === 'function'
    && apply !== own(fnProto, 'apply') && protoOf !== own(REFLECT, 'getPrototypeOf')) {
    // An engine function: its source reads 'function <name>() { [native code] }', spaces aside.
    const native = (f, name) => {
      if (typeof f !== 'function') return false;
      const src = apply(source, f, []);
      if (typeof src !== 'string') return false;
      let bare = '';
      for (let i = 0; i < src.length; i++) if (!(src[i] === ' ' || src[i] === '\n' || src[i] === '\t' || src[i] === '\r')) bare += src[i];
      return bare === `function${name}(){[nativecode]}`;
    };
    if (native(gopd, 'getOwnPropertyDescriptor') && native(hasOwn, 'hasOwn') && native(protoOf, 'getPrototypeOf') && native(create, 'create')
      && native(ownKeys, 'ownKeys') && native(apply, 'apply') && native(source, 'toString') && native(SET, 'Set')) {
      // The String and Array prototypes are the engine's, read off a string and an array, not off globalThis.String or
      // globalThis.Array, which may be stand-ins. Set's is the one a new Set made here has. Each must sit right on this
      // file's Object.prototype (read off {}, which is always this realm's): a getPrototypeOf from another realm boxes ''
      // with that realm's String.prototype, whose own prototype is that realm's Object.prototype, and is refused.
      const objectProto = protoOf({}), stringProto = protoOf(''), arrayProto = protoOf([]), setProto = own(SET, 'prototype');
      const probe = new SET(), probe2 = new SET();
      // No 'length' and no numbered key on the Set's chain, so an Array iterator (this realm's or another's) put in as the
      // Set's reads no values off a Set and is refused by the probes below.
      const plainChain = (o) => { const ks = ownKeys(o); for (let i = 0; i < ks.length; i++) { const k = ks[i]; if (typeof k !== 'string') continue;
        if (k === 'length') return false; let digits = k.length > 0; for (let j = 0; j < k.length; j++) if (!(k[j] >= '0' && k[j] <= '9')) digits = false; if (digits) return false; } return true; };
      // The iterator symbol is the engine's: Array's and Set's own values sit under it, and String's own iterator, whose
      // source names it [Symbol.iterator], does too. A stand-in Symbol's iterator is under none of them.
      const iter = own(SYMBOL, 'iterator'), isSym = typeof iter === 'symbol';
      const arrayValues = own(arrayProto, 'values'), values = isSym ? own(setProto, iter) : undefined;
      const has = own(setProto, 'has'), add = own(setProto, 'add'), size = getter(setProto, 'size');
      const indexOf = own(stringProto, 'indexOf'), slice = own(stringProto, 'slice');
      if (isSym && objectProto !== null && protoOf(objectProto) === null && protoOf(stringProto) === objectProto && protoOf(arrayProto) === objectProto
        && protoOf(setProto) === objectProto && plainChain(setProto) && plainChain(objectProto)
        && protoOf(probe) === setProto && protoOf(probe2) === setProto && ownKeys(probe).length === 0 && ownKeys(probe2).length === 0
        && native(arrayValues, 'values') && own(arrayProto, iter) === arrayValues
        && native(own(stringProto, iter), '[Symbol.iterator]')
        && native(has, 'has') && native(add, 'add') && native(values, 'values') && values === own(setProto, 'values') && values !== arrayValues
        && native(size, 'getsize') && native(indexOf, 'indexOf') && native(slice, 'slice')) {
        // Probes that only the Set's and the String's own functions pass (Map's, Array's, Reflect's and the typed arrays'
        // functions of the same names throw or answer otherwise here). The Set holds one value, so an iterator that
        // does not read the Set's own values ends at once and is refused. Two Sets with different values, so no fixed answer
        // passes both.
        apply(add, probe, ['x']);
        apply(add, probe2, ['y']);
        const it = apply(values, probe, []), itProto = protoOf(it), next = own(itProto, 'next');
        const first = native(next, 'next') && ownKeys(it).length === 0 ? apply(next, it, []) : null;
        const last = isObj(first) ? apply(next, it, []) : null;
        const it2 = apply(values, probe2, []), second = protoOf(it2) === itProto && ownKeys(it2).length === 0 ? apply(next, it2, []) : null;
        const end2 = isObj(second) ? apply(next, it2, []) : null;
        if (apply(size, probe, []) === 1 && apply(has, probe, ['x']) === true && apply(has, probe, ['y']) === false
          && apply(size, probe2, []) === 1 && apply(has, probe2, ['y']) === true && apply(has, probe2, ['x']) === false
          && isObj(first) && own(first, 'done') === false && own(first, 'value') === 'x' && isObj(last) && own(last, 'done') === true
          && isObj(second) && own(second, 'done') === false && own(second, 'value') === 'y' && isObj(end2) && own(end2, 'done') === true
          && apply(indexOf, 'ab/c', ['/c']) === 2 && apply(indexOf, 'ab/c', ['/', 3]) === -1 && apply(slice, 'ab/c', [0, 2]) === 'ab') {
          GOPD = gopd; HAS_OWN = hasOwn; PROTO_OF = protoOf; CREATE = create; OWN_KEYS = ownKeys; APPLY = apply; SIZE = size;
          SET_PROTO = setProto; SET_HAS = has; SET_VALUES = values; ITER = iter; SET_ITER_PROTO = itProto; SET_NEXT = next;
          STRING_PROTO = stringProto; STR_INDEX_OF = indexOf; STR_SLICE = slice;
          FAST = true;
        }
      }
    }
  }
} catch { FAST = false; }
const sameValue = (o, k, v) => { const d = GOPD(o, k); return !!d && HAS_OWN(d, 'value') && d.value === v; };
// The keys of paths, in its order, when the fast path may stand for the old loop: paths is a real Set with no own
// properties whose has, iterator and next are the ones read above, String's indexOf and slice are too, and every key is a
// string. Read with the functions read above, so nothing outside this file runs. null otherwise: the old loop runs.
function plainKeys(paths) {
  if (!FAST) return null;
  try {
    APPLY(SIZE, paths, []); // throws unless paths is a real Set (a Proxy's traps are not run)
    if (PROTO_OF(paths) !== SET_PROTO || OWN_KEYS(paths).length !== 0) return null;
    if (!sameValue(SET_PROTO, 'has', SET_HAS) || !sameValue(SET_PROTO, ITER, SET_VALUES) || !sameValue(SET_ITER_PROTO, 'next', SET_NEXT)
      || !sameValue(STRING_PROTO, 'indexOf', STR_INDEX_OF) || !sameValue(STRING_PROTO, 'slice', STR_SLICE)) return null;
    const keys = CREATE(null), it = APPLY(SET_VALUES, paths, []);
    let n = 0, slashes = false;
    for (let r = APPLY(SET_NEXT, it, []); !r.done; r = APPLY(SET_NEXT, it, [])) {
      const key = r.value;
      if (typeof key !== 'string') return null;
      keys[n++] = key;
      if (!slashes) for (let i = 0; i < key.length; i++) if (key[i] === '/') { slashes = true; break; }
    }
    return { keys, n, slashes };
  } catch { return null; }
}
// The folders of every key as a tree, one node per folder name: node.k its folders by name, node.e true when a key ends
// there. A folder of a key is a key exactly when its node is one a key ends on.
function folderTree(keys, n) {
  const root = CREATE(null);
  root.k = CREATE(null);
  for (let j = 0; j < n; j++) {
    const key = keys[j];
    let node = root;
    for (let a = 0, i = 0; i <= key.length; i++) {
      if (i < key.length && key[i] !== '/') continue;
      const name = APPLY(STR_SLICE, key, [a, i]);
      let next = node.k[name];
      if (!next) { next = CREATE(null); next.k = CREATE(null); next.e = false; node.k[name] = next; }
      node = next;
      a = i + 1;
    }
    node.e = true;
  }
  return root;
}

export function assertExportPaths(names) {
  const paths = new Set();
  for (const name of names) {
    if (!isExportPath(name)) throw new TypeError(`Invalid export path: ${name}`);
    const key = exportPathKey(name);
    if (paths.has(key)) throw new Error(`Duplicate export path: ${name}`);
    paths.add(key);
  }
  const plain = plainKeys(paths);
  if (plain) {
    if (!plain.slashes) return; // no key has a folder: nothing to find
    const root = folderTree(plain.keys, plain.n);
    // The same keys in the same order, and at each '/' the same folder found or not, as the loop below; only the work per
    // '/' is one step down the tree, not a copy of the key's head.
    for (const key of paths) {
      let node = root;
      for (let a = 0, i = 0; i < key.length; i++) {
        if (key[i] !== '/') continue;
        node = node.k[APPLY(STR_SLICE, key, [a, i])];
        if (node.e) throw new Error(`Export file also used as a folder: ${key.slice(0, i)}`);
        a = i + 1;
      }
    }
    return;
  }
  for (const key of paths) {
    for (let slash = key.indexOf('/'); slash >= 0; slash = key.indexOf('/', slash + 1)) {
      const folder = key.slice(0, slash);
      if (paths.has(folder)) throw new Error(`Export file also used as a folder: ${folder}`);
    }
  }
}
