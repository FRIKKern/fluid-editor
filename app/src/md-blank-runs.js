// Markdown folds (code-fold.js scanMd) over a list item's blank lines (ours, not read on the oracle). At each blank line
// inside a list item, scanMd looked ahead through every blank line after it, to see whether more of the item follows:
// a run of n blank lines read the square of n lines (in Node, 10,000 blank lines after '- a' and before an indented line
// took about 2 s, 20,000 about 5.4 s, and the Code editor folds again on every key). The look-ahead from the run's first
// blank line already found where the run ends and what follows it, so the rest of the run can take that answer, which
// is what each look-ahead would read again, line for line, as long as nothing that look-ahead runs can differ.
//
// blankRunsQuick(text) says, at the start of foldRanges(text, 'markdown'), whether the call may take that answer. Only
// when text is a string with a long run of lines that could be blank at some depth of the scan (64 or more lines in a
// row made only of white space and the characters a list or quote marker takes off: > - * + . ) and digits; read with
// text[i], which runs no code), and only when every built-in the whole call runs is the engine's own. Then no code but
// the engine's and code-fold.js's runs from here until foldRanges returns, so no row, string or answer can change
// between one look-ahead and the next, and skipping the repeats reads the same. Otherwise every look-ahead runs as on
// main.
//
// The built-ins: globalThis's own data Map and RegExp (new Map(), new RegExp()); String.prototype's split, slice,
// includes and indexOf; Array.prototype's map, push, at, some, find, forEach, constructor (Array) and Symbol.iterator
// (values), Array's Symbol.species getter (map makes its array through it), and the array iterator's next (scanMd takes
// [o] apart from OTHER's rows); RegExp.prototype's test and exec; Map.prototype's get and set. No Symbol.split on
// String.prototype or Object.prototype (split asks the separator for one); no numbered key on Array.prototype or
// Object.prototype (push and a read past a list's end look there); no 'return' on the iterator's chain (taking [o] apart
// asks for it). The prototypes sit as the engine has them, Object.prototype last.
//
// The first time it is needed (never at load) the kit reads Function.prototype.toString and asks it as a method
// (f.toString()) of itself, Object.getOwnPropertyDescriptor, Object.hasOwn, Object.getPrototypeOf, Reflect.apply and
// Object.getOwnPropertyNames, each before it is first called; every function is then asked with Reflect.apply(source,
// f, []) and must read as native, by its name, and sit right on Function.prototype (another realm's, a bound function or
// a Proxy fails). Then each is asked once on small values of its own, so a native of the same name from another
// prototype (Array.prototype.slice put in as String.prototype.slice) fails too. Each descriptor's value or get is read
// only when the descriptor holds it as its own. The kit keeps
// each function it found; each later call reads the descriptors again (no code runs for that) and must find the same
// ones. A kit that fails, or a throw, leaves every later call on main's loop.
//
// What this cannot see: a stand-in put in before the first such call whose source is made to read as native; and the
// first call's own reads of globalThis.Object, globalThis.Function, Function.prototype.toString and the helpers above
// (a getter there, or a Proxy for one of them, sees reads main never made, once).

const LONG = 64;
// White space as /\s/ has it, less '\n' (it ends a line), and what a quote or list marker takes off a line.
const MAYBE_BLANK = '\t\v\f\r                  　﻿>-*+.)0123456789';
const maybeBlank = (c) => { for (let i = 0; i < MAYBE_BLANK.length; i++) if (MAYBE_BLANK[i] === c) return true; return false; };

// Whether text has LONG lines in a row that could be blank at some depth: string indexing only, no call into a built-in.
export function longBlankRun(text) {
  let run = 0, line = true;
  for (let i = 0; i <= text.length; i++) {
    const c = i < text.length ? text[i] : '\n';
    if (c === '\n') { run = line ? run + 1 : 0; if (run >= LONG) return true; line = true; } else if (line && !maybeBlank(c)) line = false;
  }
  return false;
}

const bare = (s) => {
  if (typeof s !== 'string') return '';
  let out = '';
  for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
  return out;
};

// The kit: same() is true while every built-in the call runs is the one found when the kit was made. null when one is
// not the engine's own, or on a throw.
export function blankRunKit() {
  try {
    const G = globalThis;
    const OBJ = G.Object, FN = G.Function;
    const source = FN.prototype.toString;
    const viaMethod = (f, name) => typeof f === 'function' && f.toString === source && bare(f.toString()) === `function${name}(){[nativecode]}`;
    if (!viaMethod(source, 'toString')) return null;
    const gopd = OBJ.getOwnPropertyDescriptor, has = OBJ.hasOwn;
    if (!viaMethod(gopd, 'getOwnPropertyDescriptor') || !viaMethod(has, 'hasOwn')) return null;
    const own = (o, k) => { const d = o == null ? undefined : gopd(o, k); return d && has(d, 'value') && !has(d, 'get') ? d.value : undefined; };
    if (own(G, 'Object') !== OBJ || own(G, 'Function') !== FN || own(OBJ, 'getOwnPropertyDescriptor') !== gopd || own(OBJ, 'hasOwn') !== has) return null;
    const FP = own(FN, 'prototype');
    if (own(FP, 'toString') !== source) return null;
    const protoOf = own(OBJ, 'getPrototypeOf'), names = own(OBJ, 'getOwnPropertyNames'), apply = own(own(G, 'Reflect'), 'apply');
    if (!viaMethod(protoOf, 'getPrototypeOf') || !viaMethod(apply, 'apply') || !viaMethod(names, 'getOwnPropertyNames')) return null;
    const native = (f, name) => typeof f === 'function' && bare(apply(source, f, [])) === `function${name}(){[nativecode]}` && protoOf(f) === FP;
    // No for...of, destructuring or push here: each would run Array.prototype's iterator or push before it is checked.
    const helpers = [source, 'toString', gopd, 'getOwnPropertyDescriptor', has, 'hasOwn', protoOf, 'getPrototypeOf', apply, 'apply',
      names, 'getOwnPropertyNames', OBJ, 'Object', FN, 'Function'];
    for (let i = 0; i < helpers.length; i += 2) if (!native(helpers[i], helpers[i + 1])) return null;
    // Each function the call runs, where it sits, as a list of object literals (made with no call or setter).
    let pins = null;
    const keep = (o, k, kind, f) => { pins = { o, k, kind, f, next: pins }; };
    const pin = (o, k, name, kind = 'value') => {
      const d = o == null ? undefined : gopd(o, k);
      if (!d || !has(d, kind) || has(d, kind === 'value' ? 'get' : 'value')) return undefined;
      const f = d[kind];
      if (!native(f, name)) return undefined;
      keep(o, k, kind, f);
      return f;
    };
    const OP = own(OBJ, 'prototype');
    const SYM = pin(G, 'Symbol', 'Symbol'), ARRAY = pin(G, 'Array', 'Array'), STRING = pin(G, 'String', 'String');
    const REGEXP = pin(G, 'RegExp', 'RegExp'), MAP = pin(G, 'Map', 'Map');
    if (!SYM || !ARRAY || !STRING || !REGEXP || !MAP || !OP) return null;
    const REFLECT = own(G, 'Reflect');
    keep(G, 'Object', 'value', OBJ); keep(G, 'Function', 'value', FN); keep(G, 'Reflect', 'value', REFLECT); keep(FN, 'prototype', 'value', FP);
    keep(OBJ, 'getOwnPropertyDescriptor', 'value', gopd); keep(OBJ, 'hasOwn', 'value', has); keep(OBJ, 'getPrototypeOf', 'value', protoOf);
    keep(OBJ, 'getOwnPropertyNames', 'value', names); keep(REFLECT, 'apply', 'value', apply); keep(FP, 'toString', 'value', source);
    const SPLIT = own(SYM, 'split'), ITER = own(SYM, 'iterator'), SPECIES = own(SYM, 'species');
    if (typeof SPLIT !== 'symbol' || typeof ITER !== 'symbol' || typeof SPECIES !== 'symbol') return null;
    const AP = own(ARRAY, 'prototype'), SP = own(STRING, 'prototype'), RP = own(REGEXP, 'prototype'), MP = own(MAP, 'prototype');
    if (protoOf(OP) !== null || protoOf([]) !== AP || protoOf('') !== SP || protoOf(/a/) !== RP || protoOf(AP) !== OP || protoOf(SP) !== OP
      || protoOf(RP) !== OP || protoOf(MP) !== OP || protoOf(FP) !== OP) return null;
    const split = pin(SP, 'split', 'split'), slice = pin(SP, 'slice', 'slice'), includes = pin(SP, 'includes', 'includes'), indexOf = pin(SP, 'indexOf', 'indexOf');
    const map = pin(AP, 'map', 'map'), push = pin(AP, 'push', 'push'), at = pin(AP, 'at', 'at'), some = pin(AP, 'some', 'some'), find = pin(AP, 'find', 'find');
    const forEach = pin(AP, 'forEach', 'forEach'), test = pin(RP, 'test', 'test'), exec = pin(RP, 'exec', 'exec'), get = pin(MP, 'get', 'get'), set = pin(MP, 'set', 'set');
    if (!split || !slice || !includes || !indexOf || !map || !push || !at || !some || !find || !forEach || !test || !exec || !get || !set) return null;
    const species = pin(ARRAY, SPECIES, 'get[Symbol.species]', 'get');
    if (pin(AP, 'constructor', 'Array') !== ARRAY || !species) return null;
    const values = pin(AP, ITER, 'values');
    if (!values) return null;
    const AIP = protoOf(apply(values, [], [])), IP = AIP && protoOf(AIP), next = IP && protoOf(IP) === OP ? pin(AIP, 'next', 'next') : undefined;
    if (!next) return null;
    // What each one does, once: a native of the same name from another prototype (Array.prototype.slice put in as
    // String.prototype.slice, String.prototype.at as Array.prototype.at, Iterator.prototype.some as Array.prototype.some,
    // WeakMap's get as Map's) reads as native, but answers otherwise here, or throws. The Array methods are asked on
    // array-likes with no prototype, so a String method or an iterator helper throws there without running any code;
    // the String methods on strings, where an Array method makes an array or answers otherwise. Asked after the reads
    // below (same()) find no Symbol.split, numbered key or 'return' a probe could reach.
    const like = (a, b) => ({ __proto__: null, length: 2, 0: a, 1: b });
    let sum = 0, step;
    const ok = () => {
      const parts = apply(split, 'a\nb', ['\n']), more = apply(map, like(1, 2), [(x) => x + 1]), into = like(0, 0), m = new MAP(), found = apply(exec, /b(c)/, ['abc']);
      step = apply(next, apply(values, ['v'], []), []);
      return parts && parts.length === 2 && parts[0] === 'a' && parts[1] === 'b' && apply(slice, 'abc', [1]) === 'bc' && apply(includes, 'abc', ['bc']) === true
        && apply(indexOf, 'abc', ['bc']) === 1 && more && more.length === 2 && more[0] === 2 && more[1] === 3 && apply(push, into, [7]) === 3 && into[2] === 7
        && apply(at, like(1, 2), [-1]) === 2 && apply(some, like(1, 2), [(x) => x === 2]) === true && apply(find, like(1, 2), [(x) => x > 1]) === 2
        && apply(forEach, like(1, 2), [(x) => { sum += x; }]) === undefined && sum === 3 && apply(test, /b/, ['abc']) === true && apply(test, /^b/, ['abc']) === false
        && found && found[0] === 'bc' && found[1] === 'c' && found.index === 1 && apply(set, m, ['k', 5]) === m && apply(get, m, ['k']) === 5
        && step && step.value === 'v' && step.done === false && apply(species, ARRAY, []) === ARRAY;
    };
    const digits = (k) => { if (!k.length) return false; for (let i = 0; i < k.length; i++) if (!(k[i] >= '0' && k[i] <= '9')) return false; return true; };
    const numbered = (o) => { const ks = names(o); for (let i = 0; i < ks.length; i++) if (digits(ks[i])) return true; return false; };
    const chain = [[OP, null], [AP, OP], [SP, OP], [RP, OP], [MP, OP], [FP, OP], [AIP, IP], [IP, OP]];
    const same = () => {
      for (let p = pins; p; p = p.next) {
        const d = gopd(p.o, p.k);
        if (!d || !has(d, p.kind) || d[p.kind] !== p.f) return false;
      }
      for (let i = 0; i < chain.length; i++) if (protoOf(chain[i][0]) !== chain[i][1]) return false;
      return !has(SP, SPLIT) && !has(OP, SPLIT) && !has(AIP, 'return') && !has(IP, 'return') && !has(OP, 'return') && !numbered(AP) && !numbered(OP);
    };
    return same() && ok() === true && same() ? { same } : null;
  } catch {
    return null;
  }
}

let kit; // undefined until first needed; null when it failed, and then never asked again
// Whether this foldRanges call may let a blank run's later lines take its first look-ahead's answer.
export function blankRunsQuick(text) {
  if (typeof text !== 'string' || !longBlankRun(text)) return false;
  if (kit === undefined) kit = blankRunKit();
  if (!kit) return false;
  try { return kit.same() === true; } catch { return false; }
}
