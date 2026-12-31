// Folding in the Code and Markdown editors (CAP-T10FOLD to CAP-T10FOLD8). Two parts: what can fold in a text, by Mode, and
// a field's folds. A textarea can't hide lines, so while a field has folds it holds only what shows, with one wide clear
// character where each fold's placeholder sits. Caret stops on either side of that character are the fold's two ends.
// fullOf gives the real text, and everything that reads or writes a field goes through it.
import { blankRunsQuick } from './md-blank-runs.js';

// ---- What can fold. A line's fold, as [from, to] offsets; an outer one wins a line it shares with an inner one.
const FENCE = /^ {0,3}(`{3,}|~{3,})/, ATX = /^ {0,3}(#{1,6})(?:[ \t]|$)/, RULE = /^ {0,3}([-*_])[ \t]*(?:\1[ \t]*){2,}$/;
const QUOTE = /^ {0,3}> ?/, ITEM = /^( {0,3})([-*+]|\d{1,9}[.)])( +|$)/, SETEXT = /^ {0,3}(=+|-+)[ \t]*$/, BLANK = /^\s*$/;
const DELIM = /^ *\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/, LINKDEF = /^ {0,3}\[[^\]]+\]:[ \t]*\S/;
const RAW = /^ {0,3}<(script|pre|style|textarea)(\s|>|$)/i;
const NAMED = /^ {0,3}<\/?(address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|section|source|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul)(\s|\/?>|$)/i;
const ALONE = /^ {0,3}<\/?[a-z][^<>]*>[ \t]*$/i;
const OTHER = [[/^ {0,3}<!--/, '-->'], [/^ {0,3}<\?/, '?>'], [/^ {0,3}<![A-Z]/, '>'], [/^ {0,3}<!\[CDATA\[/, ']]>']];

const breaksPara = (t) => ATX.test(t) || FENCE.test(t) || QUOTE.test(t) || RULE.test(t) || RAW.test(t) || NAMED.test(t) || OTHER.some(([o]) => o.test(t))
  || (() => { const m = ITEM.exec(t); return !!m && !!m[3] && (/[-*+]/.test(m[2]) || /^1[.)]$/.test(m[2])); })();
const indentOf = (t) => /^ */.exec(t)[0].length;

// A table's delimiter row, as DELIM reads it, in linear time. DELIM's ' *' and '[ \t]*' both take spaces, and so do its
// ':?[ \t]*' and '\|?[ \t]*$' at the end, so a line that fails after a long run of spaces was read once for each way to
// share the run between the two: the square of the run. A '|' line under a '|' line ('a | b', then 10,000 spaces and
// '|x') took about 41 ms in Node, 40,000 spaces about 0.8 s, 80,000 about 3.9 s, and the Code editor folds again on
// every key (now 0.5 ms at 40,000 and 11 ms at 1,000,000). delimShape reads the line once, by index, and says whether DELIM would match it: the same strings, checked
// against DELIM on every string of up to 9 of ' ', '\t', '|', ':', '-' and 'x' (scripts/cases/chrome/md-delim-linear.mjs
// checks up to 7). A line it turns down is not given to DELIM; a line it takes is, so DELIM still runs on every line that
// matches. On those it is linear: its first, greedy way through matches, and the only way back it takes on them is over the spaces
// before a last '|' ends the line.
//
// Turning a line down without DELIM.test only reads the same while that call could show nothing: RegExp.prototype's
// test and exec are the engine's own, as data, and DELIM has neither of its own and RegExp.prototype as its prototype.
// DELIM.lastIndex must also be a number: test reads it and makes it a number (ToLength) even when it fails, so an
// object put there (by a wrapper of test that then puts the real one back) has its valueOf run on main, and such a line
// goes to DELIM. Then a test that fails runs no code of the page's, writes no lastIndex (DELIM is not global or
// sticky) and leaves RegExp.$1-$9, lastMatch, lastParen, leftContext, rightContext and input as they were. A test that matches does set
// them, and those lines still go to DELIM, so they read as on main. The line must be a string (rows hold the lines of
// text.split; anything else goes to DELIM as before). Out-of-range indexes are never read, so a numbered getter on
// String.prototype or Object.prototype is never met.
//
// The kit is made at the first line it is needed for, never at load. At load the module only reads globalThis.Object,
// .Reflect, .Function, Function.prototype and getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf, apply and
// toString, as plain reads inside a try, calling nothing. At the first call it first tries the helpers by what they do, every argument
// an object or function of its own with no prototype: getPrototypeOf, then setPrototypeOf; Reflect.apply on a function
// with no prototype and an argument list { __proto__: null, length: 0 }; then hasOwn and getOwnPropertyDescriptor. Then
// toString on an arrow of its own with its prototype taken away (only Function.prototype.toString gives back
// '() => {}'), which must also throw for ' a ', then 1, then an object with no prototype. Only then is toString called
// on another function, and only on one found as data where it lives, the same by a plain read, whose prototype is
// Function.prototype and that has no toString of its own. Each helper must still sit, as data, where it was read, and
// read as native; so must RegExp.prototype's test and exec, which must throw on an object with no prototype and say no
// on /b/ against 'a' (no try of the kit matches, so it never sets RegExp.$1); and RegExp.prototype's source getter and
// its eight flag getters (hasIndices, global, ignoreCase, multiline, dotAll, unicode, unicodeSets, sticky), each an
// accessor, native by its source and right on literals of the kit's own. At every line, test and exec must still be the
// ones found, DELIM.lastIndex a number, and DELIM's source and flags, read by the getters kept, the ones it was written
// with: RegExp.prototype.compile, called on DELIM by a wrapper of test that then puts the real one back, changes both
// in place, and such a line goes to DELIM. (The flags getter is not used: it reads each flag by a property lookup.)
// Anything odd, or a throw, and the line goes to DELIM as on main.
//
// Known limits (each measured in Node in md-delim-linear.mjs):
// - A built-in swapped before the first call for one that lies, or whose source is made to read as native (a
//   Function.prototype.toString put in before load that answers for a logging test): the kit takes it as the engine's,
//   and lines turned down never reach that test.
// - A Proxy put before load in place of globalThis.Object, Reflect or Function: at load its get traps run (Object's for
//   the four helpers read from it, Reflect's for apply, Function's for prototype), reads main never made; at the first
//   call its getOwnPropertyDescriptor and get traps run again for the same keys. A pass-through Proxy passes those
//   checks, so the kit runs as it would with the real holder. A Proxy whose traps keep state, or answer otherwise on a
//   later read, can make the call read otherwise than main (one that wraps test from its getOwnPropertyDescriptor trap,
//   which main never meets, has test logged where main logs nothing). A Proxy put there after load is a different
//   holder and is turned down before any of its traps runs, so the call goes main's way. Symbol is never read.
// - A Proxy put in test's or exec's place has its getPrototypeOf and getOwnPropertyDescriptor ('toString') traps run
//   once, at the first call; it never reads as native, so every line then goes to DELIM as on main. A getter in test's
//   place is never called by the kit (only its descriptor is read). A Proxy as a line is no string, and typeof runs none
//   of its traps.
// - A Proxy put in a helper's place (Object.getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf,
//   Reflect.apply or Function.prototype.toString), after load and before the first call, has its getPrototypeOf and
//   getOwnPropertyDescriptor ('toString') traps run once each at the first call. One put there before load has those
//   two run once each too, and its apply trap run by the kit's tries: 3 times for setPrototypeOf, 5 for toString, 9 for
//   getPrototypeOf, 10 for getOwnPropertyDescriptor, 12 for Reflect.apply and 15 for hasOwn. It never reads as native,
//   so every line then goes to DELIM as on main.
// - A Proxy put as the get of RegExp.prototype's source or one of its eight flag accessors (hasIndices, global,
//   ignoreCase, multiline, dotAll, unicode, unicodeSets, sticky), before load or after it and before the first call,
//   has its getPrototypeOf and getOwnPropertyDescriptor ('toString') traps run once each at the first call and none
//   after; main runs none. It never reads as native, so every line then goes to DELIM as on main, with main's folds.
// - A getter put in a helper's place before load runs once, at load (the plain read), and never at the call; the kit
//   finds no data there and goes main's way. One that throws stops the reads at load, inside a try, so the module still
//   loads as on main, and the kit goes main's way.
// - The helpers are each called at the first call to try them, before any is trusted, so a helper swapped before load,
//   even an honest logging wrapper, sees those calls (the kit then finds it odd and goes main's way).
// - Array.fromAsync put before load in place of getOwnPropertyDescriptor, hasOwn, setPrototypeOf, Reflect.apply or
//   Function.prototype.toString leaves a promise that is rejected after the call with nothing to catch it (in
//   getPrototypeOf's place its promise settles with no rejection). The folds are main's.
// - When the kit is odd, every '|' line under a '|' line goes to DELIM and takes the time it took on main.
const GLOBAL = globalThis;
let OBJECT, REFLECT, FUNCTION, FN_PROTO, GOPD, HAS_OWN, PROTO_OF, SET_PROTO, APPLY, SOURCE;
// A getter that throws at one of these reads leaves it and the reads after it undefined, so the kit is odd (main's way);
// the module still loads, as on main.
try {
  OBJECT = GLOBAL.Object; REFLECT = GLOBAL.Reflect; FUNCTION = GLOBAL.Function; FN_PROTO = FUNCTION?.prototype;
  GOPD = OBJECT?.getOwnPropertyDescriptor; HAS_OWN = OBJECT?.hasOwn; PROTO_OF = OBJECT?.getPrototypeOf; SET_PROTO = OBJECT?.setPrototypeOf;
  APPLY = REFLECT?.apply; SOURCE = FN_PROTO?.toString;
} catch { /* main's way */ }
// DELIM's source as written, and the flag getters RegExp.prototype has (each reads the regex's own flags, running no code).
const DELIM_SOURCE = '^ *\\|?[ \\t]*:?-+:?[ \\t]*(\\|[ \\t]*:?-+:?[ \\t]*)*\\|?[ \\t]*$';
const FLAG_KEYS = ['hasIndices', 'global', 'ignoreCase', 'multiline', 'dotAll', 'unicode', 'unicodeSets', 'sticky'];
const bareSource = (s) => {
  if (typeof s !== 'string') return '';
  let out = '';
  for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
  return out;
};
function makeDelimKit() {
  try {
    if (typeof GOPD !== 'function' || typeof HAS_OWN !== 'function' || typeof PROTO_OF !== 'function' || typeof SET_PROTO !== 'function'
      || typeof APPLY !== 'function' || typeof SOURCE !== 'function') return null;
    const none = { __proto__: null }, under = { __proto__: { __proto__: null, a: 1 } }, mine = { __proto__: null };
    if (PROTO_OF({ __proto__: none }) !== none || PROTO_OF(mine) !== null) return null;
    SET_PROTO(mine, none);
    if (PROTO_OF(mine) !== none) return null;
    const self = function self() { return this; };
    SET_PROTO(self, null);
    if (PROTO_OF(self) !== null || APPLY(self, 5, { __proto__: null, length: 0 }) !== 5) return null;
    if (HAS_OWN({ __proto__: null, a: 1 }, 'a') !== true || HAS_OWN(under, 'a') !== false || HAS_OWN(none, 'a') !== false) return null;
    const seven = GOPD({ __proto__: null, a: 7 }, 'a');
    if (seven === null || typeof seven !== 'object' || !HAS_OWN(seven, 'value') || seven.value !== 7 || GOPD(under, 'a') !== undefined
      || APPLY(GOPD, undefined, [1, 'x']) !== undefined) return null; // Reflect's throws for a primitive
    const probe = () => {};
    SET_PROTO(probe, null);
    if (PROTO_OF(probe) !== null || APPLY(SOURCE, probe, []) !== '() => {}') return null;
    const throws = (x) => { try { APPLY(SOURCE, x, []); } catch { return true; } return false; };
    if (!throws(' a ') || !throws(1) || !throws({ __proto__: null })) return null;
    const data = (o, k) => { const d = GOPD(o, k); return d !== undefined && HAS_OWN(d, 'value') ? d.value : undefined; };
    // o[k] as data, the same by a plain read, of Function.prototype with no toString of its own, and only then its source.
    const native = (o, k, name) => {
      const f = data(o, k);
      if (typeof f !== 'function' || o[k] !== f || PROTO_OF(f) !== FN_PROTO || HAS_OWN(f, 'toString')) return null;
      return bareSource(APPLY(SOURCE, f, [])) === `function${name}(){[nativecode]}` ? f : null;
    };
    const same = (o, k, v) => data(o, k) === v && o[k] === v;
    if (!same(GLOBAL, 'globalThis', GLOBAL) || !same(GLOBAL, 'Object', OBJECT) || !same(GLOBAL, 'Reflect', REFLECT)
      || !same(GLOBAL, 'Function', FUNCTION) || !same(FUNCTION, 'prototype', FN_PROTO)) return null;
    if (native(FN_PROTO, 'toString', 'toString') !== SOURCE || native(OBJECT, 'getOwnPropertyDescriptor', 'getOwnPropertyDescriptor') !== GOPD
      || native(OBJECT, 'hasOwn', 'hasOwn') !== HAS_OWN || native(OBJECT, 'getPrototypeOf', 'getPrototypeOf') !== PROTO_OF
      || native(OBJECT, 'setPrototypeOf', 'setPrototypeOf') !== SET_PROTO || native(REFLECT, 'apply', 'apply') !== APPLY) return null;
    const RXP = PROTO_OF(/a/);
    if (PROTO_OF(DELIM) !== RXP || GOPD(DELIM, 'test') !== undefined || GOPD(DELIM, 'exec') !== undefined) return null;
    const test = native(RXP, 'test', 'test'), exec = native(RXP, 'exec', 'exec');
    if (!test || !exec) return null;
    const refuses = (f) => { try { APPLY(f, { __proto__: null }, ['a']); } catch { return true; } return false; };
    if (!refuses(test) || !refuses(exec) || APPLY(test, /b/, ['a']) !== false || APPLY(exec, /b/, ['a']) !== null) return null;
    // RegExp.prototype's source and flag getters, as accessors, native by their source, each giving the right answer
    // on literals of the kit's own; kept in an object with no prototype and read by index, so no array code runs.
    const getter = (o, k) => {
      const d = GOPD(o, k);
      if (d === undefined || HAS_OWN(d, 'value') || !HAS_OWN(d, 'get')) return null;
      const f = d.get;
      if (typeof f !== 'function' || PROTO_OF(f) !== FN_PROTO || HAS_OWN(f, 'toString')) return null;
      const t = bareSource(APPLY(SOURCE, f, []));
      return t === `functionget${k}(){[nativecode]}` || t === `function${k}(){[nativecode]}` ? f : null;
    };
    const sourceOf = getter(RXP, 'source');
    if (!sourceOf || APPLY(sourceOf, /b/, []) !== 'b' || APPLY(sourceOf, DELIM, []) !== DELIM_SOURCE) return null;
    const on = { __proto__: null, hasIndices: /b/d, global: /b/g, ignoreCase: /b/i, multiline: /b/m, dotAll: /b/s, unicode: /b/u, unicodeSets: null, sticky: /b/y };
    const flags = { __proto__: null };
    for (let i = 0; i < 8; i++) {
      const k = FLAG_KEYS[i], g = getter(RXP, k);
      if (!g || APPLY(g, /b/, []) !== false || (on[k] ? APPLY(g, on[k], []) !== true : APPLY(g, /b/u, []) !== false)) return null;
      flags[i] = g;
    }
    // At each line: lastIndex is DELIM's own data and can never be a getter, so the read runs no code; test makes it a
    // number (ToLength) even when it fails, so anything but a number (an object with a valueOf) goes to DELIM as on main.
    // DELIM's source and flags as written (RegExp.prototype.compile can change both in place), read by the getters kept.
    return () => {
      if (typeof DELIM.lastIndex !== 'number' || APPLY(sourceOf, DELIM, []) !== DELIM_SOURCE) return false;
      for (let i = 0; i < 8; i++) if (APPLY(flags[i], DELIM, []) !== false) return false;
      return data(RXP, 'test') === test && data(RXP, 'exec') === exec && GOPD(DELIM, 'test') === undefined
        && GOPD(DELIM, 'exec') === undefined && PROTO_OF(DELIM) === RXP;
    };
  } catch { return null; }
}
let delimKit; // undefined until first needed, null when anything was odd
// ':?-+:?' from i: the index after it, or -1.
const delimCell = (t, i) => {
  const n = t.length;
  if (i < n && t[i] === ':') i++;
  if (!(i < n && t[i] === '-')) return -1;
  while (i < n && t[i] === '-') i++;
  return i < n && t[i] === ':' ? i + 1 : i;
};
const delimGap = (t, i) => { while (i < t.length && (t[i] === ' ' || t[i] === '\t')) i++; return i; };
// Whether DELIM matches t, a string, read once from its start.
export function delimShape(t) {
  let i = 0;
  while (i < t.length && t[i] === ' ') i++;
  if (i < t.length && t[i] === '|') i++;
  i = delimCell(t, delimGap(t, i));
  while (i >= 0) {
    i = delimGap(t, i);
    if (i === t.length) return true;
    if (t[i] !== '|') return false;
    i = delimGap(t, i + 1);
    if (i === t.length) return true;
    i = delimCell(t, i);
  }
  return false;
}
const delimTest = (t) => {
  if (typeof t === 'string' && !delimShape(t)) {
    if (delimKit === undefined) delimKit = makeDelimKit();
    try { if (delimKit && delimKit() === true) return false; } catch { /* main's way */ }
  }
  return DELIM.test(t);
};

// Rows are { n: line number, t: the line with whatever holds it taken off }. mark(a, b) says line a can fold through line b.
// quick (md-blank-runs.js blankRunsQuick): no code but the engine's and this file's runs in this call, so a list item's
// blank line inside a run takes the look-ahead its run's first blank line made, which would read the same lines again.
function scanMd(rows, mark, quick) {
  const nodes = [];
  let i = 0;
  const lazyFrom = (j, stop) => { while (j < rows.length && !BLANK.test(rows[j].t) && !stop(rows[j].t)) j++; return j; };
  while (i < rows.length) {
    const t = rows[i].t;
    if (BLANK.test(t)) { i++; continue; }
    let end = i, level = 0, m;
    if ((m = FENCE.exec(t))) {
      const close = new RegExp(`^ {0,3}${m[1][0]}{${m[1].length},}[ \\t]*$`);
      end = rows.length - 1;
      for (let j = i + 1; j < rows.length; j++) if (close.test(rows[j].t)) { end = j; break; }
    } else if ((m = ATX.exec(t))) level = m[1].length;
    else if (RULE.test(t)) end = i;
    else if (QUOTE.test(t)) {
      const inner = [];
      let j = i;
      for (; j < rows.length; j++) {
        const q = QUOTE.exec(rows[j].t);
        if (q) { inner.push({ n: rows[j].n, t: rows[j].t.slice(q[0].length) }); continue; }
        if (BLANK.test(rows[j].t) || BLANK.test(inner.at(-1).t) || breaksPara(rows[j].t)) break;
        inner.push({ n: rows[j].n, t: rows[j].t });
      }
      end = j - 1;
      scanMd(inner, mark, quick);
    } else if ((m = ITEM.exec(t))) {
      const pad = m[1].length + m[2].length + (m[3] && m[3].length <= 4 ? m[3].length : 1);
      const inner = [{ n: rows[i].n, t: t.slice(pad) }];
      let j = i + 1, runTo = -1; // rows j to runTo - 1 are blank and the item goes on after them, as the last look-ahead read
      end = i;
      for (; j < rows.length; j++) {
        const u = rows[j].t;
        if (BLANK.test(u)) {
          if (!quick || j >= runTo) {
            // The run's rows and the row after it must hold strings (typeof runs no code), or no later blank line skips.
            let k = j, v, strings = true;
            while (k < rows.length && BLANK.test(v = rows[k].t)) { if (typeof v !== 'string') strings = false; k++; }
            if (k === rows.length || indentOf(rows[k].t) < pad) break;
            runTo = strings && typeof v === 'string' ? k : -1;
          }
          inner.push({ n: rows[j].n, t: '' });
          continue;
        }
        if (indentOf(u) >= pad) { inner.push({ n: rows[j].n, t: u.slice(pad) }); end = j; continue; }
        if (BLANK.test(rows[j - 1].t) || ITEM.test(u) || breaksPara(u)) break;
        inner.push({ n: rows[j].n, t: u });
        end = j;
      }
      scanMd(inner, mark, quick);
    } else if (/^( {4}|\t)/.test(t)) {
      for (let j = i + 1; j < rows.length; j++) { if (BLANK.test(rows[j].t)) continue; if (!/^( {4}|\t)/.test(rows[j].t)) break; end = j; }
    } else if ((m = RAW.exec(t))) {
      const close = new RegExp(`</${m[1]}>`, 'i');
      end = rows.length - 1;
      for (let j = i; j < rows.length; j++) if (close.test(rows[j].t)) { end = j; break; }
    } else if (OTHER.some(([o]) => o.test(t))) {
      const shut = OTHER.find(([o]) => o.test(t))[1];
      end = rows.length - 1;
      for (let j = i; j < rows.length; j++) if (rows[j].t.includes(shut)) { end = j; break; }
    } else if (NAMED.test(t) || ALONE.test(t)) {
      end = lazyFrom(i + 1, () => false) - 1;
    } else if (LINKDEF.test(t)) end = i;
    else if (t.includes('|') && rows[i + 1]?.t.includes('|') && delimTest(rows[i + 1].t)) {
      end = lazyFrom(i + 2, breaksPara) - 1;
    } else {
      // A paragraph, unless a line of = or - closes it: then it's a heading.
      let j = i + 1;
      for (; j < rows.length; j++) {
        const u = rows[j].t;
        if (BLANK.test(u)) break;
        const s = SETEXT.exec(u);
        if (s) { level = s[1][0] === '=' ? 1 : 2; j++; break; }
        if (breaksPara(u)) break;
      }
      end = j - 1;
    }
    nodes.push({ first: i, last: end, level });
    i = end + 1;
  }
  nodes.forEach((node, at) => {
    let last = node.last;
    if (node.level) for (let k = at + 1; k < nodes.length && !(nodes[k].level && nodes[k].level <= node.level); k++) last = nodes[k].last;
    if (last > node.first) mark(rows[node.first].n, rows[last].n);
  });
}

// find(what, p) is s.indexOf(what, p), kept until p passes what it found: every script and style of an HTML text asks
// from further on, so a comment that runs past its end is not looked for again from each of them.
const finder = (s) => {
  const kept = new Map();
  return (what, p) => {
    const k = kept.get(what);
    if (k && p >= k.p && (k.at < 0 || p <= k.at)) return k.at;
    const at = s.indexOf(what, p);
    kept.set(what, { p, at });
    return at;
  };
};
// Braces and brackets, skipping strings and comments. Only JavaScript reads [ and folds a comment of several lines, and
// only CSS folds a brace with no partner, to the end (CAP-T10FOLD7.json, CAP-T10FOLD8.json).
// A regex that finds no end on its line is read once: seen marks each place it read and whether it was inside [ ], and a
// later / that reaches a marked place in the same state ends the same way, so it stops there.
function scanBrackets(s, from, to, js, add, find = finder(s)) {
  const stack = [];
  let i = from, last = '', seen = null;
  while (i < to) {
    const c = s[i];
    if (c === '/' && s[i + 1] === '*') {
      const e = find('*/', i + 2), stop = e < 0 || e + 2 > to ? to : e + 2;
      if (js && e >= 0 && stop <= to) add(i + 2, e);
      i = stop;
      continue;
    }
    if (js && c === '/' && s[i + 1] === '/') { const e = find('\n', i); i = e < 0 ? to : e; continue; }
    if (c === '"' || c === "'" || (js && c === '`')) {
      let j = i + 1;
      while (j < to && s[j] !== c && (c === '`' || s[j] !== '\n')) j += s[j] === '\\' ? 2 : 1;
      i = j + 1;
      last = c;
      continue;
    }
    if (js && c === '/' && /[=(,:[!&|?{};]|^$/.test(last)) {
      let j = i + 1, inSet = false, ended = false;
      seen ??= new Uint8Array(to - from);
      while (j < to && s[j] !== '\n' && (inSet || s[j] !== '/')) {
        const bit = inSet ? 2 : 1;
        if (seen[j - from] & bit) { ended = true; break; }
        seen[j - from] |= bit;
        if (s[j] === '[') inSet = true; if (s[j] === ']') inSet = false; j += s[j] === '\\' ? 2 : 1;
      }
      if (!ended && s[j] === '/') { i = j + 1; last = '/'; continue; }
    }
    if (c === '{' || (js && c === '[')) stack.push({ c, at: i });
    else if ((c === '}' || (js && c === ']')) && stack.at(-1)?.c === (c === '}' ? '{' : '[')) add(stack.pop().at + 1, i);
    if (!/\s/.test(c)) last = c;
    i++;
  }
  if (!js) for (const o of stack) add(o.at + 1, to);
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const IMPLIED = { li: ['li'], dt: ['dt', 'dd'], dd: ['dt', 'dd'], tr: ['tr', 'td', 'th'], td: ['td', 'th'], th: ['td', 'th'], option: ['option'], p: ['p'] };
// An element folds from the end of its opening tag to the start of whatever closes it, its own closing tag, the close of
// what holds it, or the end. Script and style fold as their own language inside (CAP-T10FOLD7.json).
// A close tag finds its open one by name (where each name sits in the stack), not by reading the whole stack, so many
// opens and then many closes that match none stay linear.
function scanHtml(s, add) {
  const stack = [], where = new Map(), find = finder(s), tag = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)(>?)/g;
  const pop = () => { const open = stack.pop(); where.get(open.name).pop(); return open; };
  for (let m = tag.exec(s); m; m = tag.exec(s)) {
    if (!m[2]) continue;
    const name = m[2].toLowerCase();
    if (m[1]) {
      const at = where.get(name)?.at(-1) ?? -1;
      if (at >= 0) while (stack.length > at) add(pop().end, m.index);
      continue;
    }
    if (!m[4]) continue;
    const end = m.index + m[0].length;
    while (IMPLIED[name]?.includes(stack.at(-1)?.name)) add(pop().end, m.index);
    if (VOID.has(name) || m[3].endsWith('/')) continue;
    if (name === 'script' || name === 'style') {
      const close = new RegExp(`</${name}`, 'i').exec(s.slice(end)), stop = close ? end + close.index : s.length;
      scanBrackets(s, end, stop, name === 'script', add, find);
      add(end, stop);
      tag.lastIndex = stop;
      continue;
    }
    (where.get(name) ?? where.set(name, []).get(name)).push(stack.length);
    stack.push({ name, end });
  }
  for (const open of stack) add(open.end, s.length);
}

const lineStarts = (s) => { const out = [0]; for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) out.push(i + 1); return out; };
const lineAt = (starts, x) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (starts[m] <= x) lo = m; else hi = m - 1; } return lo; };

let memo = { text: null, lang: null, ranges: null };
// Map from a line's index to its fold, [from, to].
export function foldRanges(text, lang) {
  if (memo.text === text && memo.lang === lang) return memo.ranges;
  // Asked before anything else runs, so the whole call is held to it (md-blank-runs.js).
  const quick = lang === 'markdown' && blankRunsQuick(text);
  const ranges = new Map(), starts = lineStarts(text), endOf = (n) => (n + 1 < starts.length ? starts[n + 1] - 1 : text.length);
  if (lang === 'markdown') {
    scanMd(text.split('\n').map((t, n) => ({ n, t })), (a, b) => { const was = ranges.get(a); if (!was || was[1] < endOf(b)) ranges.set(a, [endOf(a), endOf(b)]); }, quick);
  } else if (lang === 'css' || lang === 'javascript' || lang === 'html') {
    const add = (from, to) => {
      const n = lineAt(starts, from);
      if (to <= endOf(n)) return;
      const was = ranges.get(n);
      if (!was || from < was[0]) ranges.set(n, [from, to]);
    };
    if (lang === 'html') scanHtml(text, add); else scanBrackets(text, 0, text.length, lang === 'javascript', add);
  }
  memo = { text, lang, ranges };
  return ranges;
}

// ---- A field's folds.
export const FOLD_MARK = '　';
const states = new WeakMap();
export const foldsOf = (f) => states.get(f);
export const fullOf = (f) => states.get(f)?.full ?? f.value;
const topsOf = (folds) => {
  const out = [];
  for (const q of [...folds].sort((a, b) => a.from - b.from || b.to - a.to)) if (!out.length || q.from >= out.at(-1).to) out.push(q);
  return out;
};
function reveal(st) {
  st.tops = topsOf(st.folds);
  let vis = '', at = 0;
  for (const q of st.tops) { vis += st.full.slice(at, q.from) + FOLD_MARK; at = q.to; }
  st.vis = vis + st.full.slice(at);
}
// An offset in the real text as one in the field, and back. A place under a fold is the mark's near side.
function toVis(st, x, past = false) {
  let gone = 0;
  for (const q of st.tops) {
    if (x <= q.from) break;
    if (x < q.to) return q.from - gone + (past ? 1 : 0);
    gone += q.to - q.from - 1;
  }
  return x - gone;
}
function toReal(st, v) {
  let gone = 0;
  for (const q of st.tops) {
    if (v <= q.from - gone) break;
    gone += q.to - q.from - 1;
  }
  return v + gone;
}
export const realOf = (f, v) => { const st = states.get(f); return st ? toReal(st, v) : v; };
function show(f, st, s, e = s, dir) {
  reveal(st);
  f.value = st.vis;
  const top = f.scrollTop;
  f.setSelectionRange(toVis(st, s, true), toVis(st, e, true), dir);
  f.scrollTop = top;
}
const realSel = (f) => [realOf(f, f.selectionStart), realOf(f, f.selectionEnd), f.selectionDirection];
function shift(st, a, b, text) {
  const delta = text.length - (b - a), full = st.full.slice(0, a) + text + st.full.slice(b);
  st.folds = st.folds.filter((q) => !(a < b && a < q.to && b > q.from)).map((q) => ({ from: q.from >= b ? q.from + delta : q.from, to: q.to > a && q.to >= b ? q.to + delta : q.to }))
    .filter((q) => full.slice(q.from, q.to).includes('\n'));
  st.full = full;
}
// One edit of the real text, which keys can take back. Letters typed in a run are one step, and join only a step that was
// typed: a paste, a drop or a press of a button is a step of its own, and the letter after it starts the next. way is the
// input event's inputType. Typed is one letter as the eye counts them, a composition however many it hands over, or Enter
// with the mark or indent it carries on; more at once is not.
const TYPED = /^insert(Text|LineBreak)$/, COMPOSED = /^insert(CompositionText|FromComposition)$/, ENTER = /^\n[ \t>]*(([-*+]|\d{1,9}[.)])[ \t]+(\[ \][ \t]+)?)?$/;
const letters = Intl.Segmenter && new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const oneLetter = (text) => (letters ? [...letters.segment(text)] : [...text]).length === 1;
function edit(st, a, b, text, way = 'insertText') {
  const removed = st.full.slice(a, b), was = st.undo.at(-1), now = Date.now(), before = { text: st.full, folds: [...st.folds] };
  const typed = COMPOSED.test(way) || (TYPED.test(way) && (oneLetter(text) || ENTER.test(text)));
  shift(st, a, b, text);
  st.redo = [];
  // Text dragged to another place in the field comes as two events, out and in: one step, taken back whole.
  if (way === 'insertFromDrop' && was?.drag && now - was.time < 800) { Object.assign(was, { text, whole: was.drag, after: { text: st.full, folds: [...st.folds] }, drag: null }); return; }
  if (was?.typed && typed && !removed && !was.removed && text.length === 1 && text !== '\n' && a === was.at + was.text.length && now - was.time < 800) { was.text += text; was.time = now; return; }
  st.undo.push({ at: a, removed, text, time: now, typed, drag: way === 'deleteByDrag' ? before : null });
}
// A fold rewrites the field's value, which ends the field's own undo, so what was typed before the first fold is kept here.
// Meta+Z in the field still takes it back, and a fold stays (CAP-T10UNDO.json).
const early = new WeakMap();
function noteEarly(f, way) {
  const h = early.get(f) ?? { full: f.defaultValue, folds: [], undo: [], redo: [] }, old = h.full, now = f.value;
  early.set(f, h);
  if (old === now) return h;
  let a = 0, b = old.length, c = now.length;
  while (a < b && a < c && old[a] === now[a]) a++;
  while (b > a && c > a && old[b - 1] === now[c - 1]) { b--; c--; }
  edit(h, a, b, now.slice(a, c), way);
  return h;
}
export function toggleFold(f, from, to) {
  const [s, e, dir] = realSel(f), st = states.get(f) ?? { full: f.value, folds: [], undo: noteEarly(f).undo, redo: [] };
  states.set(f, st);
  st.folds.push({ from, to });
  show(f, st, s, e, dir);
}
// Opens the fold beginning on a line of the real text, the outermost there.
export function openFold(f, from, caretTo = false) {
  const st = states.get(f), [s, e, dir] = realSel(f), was = st.folds.find((q) => q.from === from && st.tops.includes(q));
  st.folds = st.folds.filter((q) => q !== was);
  if (caretTo) show(f, st, was.to); else show(f, st, s, e, dir);
}
// Selects real offsets a to b, opening every fold over them (code-find.js).
export function showRange(f, a, b) {
  const st = states.get(f);
  if (!st) { f.setSelectionRange(a, b); return; }
  st.folds = st.folds.filter((q) => !(q.from < b && q.to > a));
  show(f, st, a, b);
}
export function dropFolds(f, restored) {
  states.delete(f);
  // Revert Block writes the saved text into the field. The steps kept here are places in the text it had, so they go too.
  if (restored !== undefined) early.set(f, { full: restored, folds: [], undo: [], redo: [] });
}
// Another field shows the same text now: the panel drawn anew, or the view's Mode changed.
export function adoptFolds(f, st) { if (st) { states.set(f, st); reveal(st); f.value = st.vis; } }
// A row for each line showing, for paintCode: its first real line and its coloured HTML, with each fold's placeholder.
export function foldRows(f, colour) {
  const st = states.get(f);
  if (!st?.tops.length) return colour.map((html, line) => ({ html, line }));
  const starts = lineStarts(st.full), rows = [];
  let line = 0, col = 0, html = '', first = 0;
  const until = (stop) => { while (line < stop) { rows.push({ html: html + cutHtml(colour[line], col), line: first }); line++; col = 0; html = ''; first = line; } };
  for (const q of st.tops) {
    const n = lineAt(starts, q.from), m = lineAt(starts, q.to);
    until(n);
    html += `${cutHtml(colour[n], col, q.from - starts[n])}<span class="bp-code-ph" title="folded code" data-fold-open="${q.from}">…</span>`;
    line = m;
    col = q.to - starts[m];
  }
  until(colour.length);
  return rows;
}
// Part of a coloured line, keeping its spans.
function cutHtml(html, from, to = Infinity) {
  if (!from && to === Infinity) return html;
  let out = '', at = 0, open = null, shown = false;
  for (const part of html.match(/<[^>]+>|&[^;]+;|[^<&]/g) || []) {
    if (part[0] === '<') {
      if (part[1] !== '/') { open = part; shown = false; } else { if (shown) out += part; open = null; shown = false; }
      continue;
    }
    if (at >= from && at < to) { if (open && !shown) { out += open; shown = true; } out += part; }
    at++;
    if (at === to && shown) { out += '</span>'; shown = false; }
  }
  return out;
}
export const foldedLine = (f, line) => { const st = states.get(f); if (!st) return null; const starts = lineStarts(st.full); return st.tops.find((q) => lineAt(starts, q.from) === line) ?? null; };
export const lineOf = (text, x) => lineAt(lineStarts(text), x);

// ---- Keys. Each returns true when it took the event. The caller fires input so the block hears.
const markLeft = (st, v) => st.tops.find((q) => toVis(st, q.from) === v);
const markRight = (st, v) => st.tops.find((q) => toVis(st, q.from) + 1 === v);
// A key that opens a fold: Right from its near side, Left from its far side (CAP-T10FOLD5.json, CAP-T10FOLD7.json).
export function foldArrow(f, right, extend) {
  const st = states.get(f);
  if (!st) return false;
  const head = f.selectionDirection === 'backward' ? f.selectionStart : f.selectionEnd, anchor = head === f.selectionStart ? f.selectionEnd : f.selectionStart;
  if (!extend && anchor !== head) return false;
  const q = right ? markLeft(st, head) : markRight(st, head);
  if (!q) return false;
  const near = toReal(st, anchor);
  st.folds = st.folds.filter((x) => x !== q);
  const to = right ? q.from + 1 : q.to - 1;
  reveal(st);
  f.value = st.vis;
  const a = toVis(st, extend ? near : to), b = toVis(st, to);
  f.setSelectionRange(Math.min(a, b), Math.max(a, b), a > b ? 'backward' : 'forward');
  return true;
}
// A press of Delete or Backspace beside a mark takes the hidden letter next to it, and opens the fold.
export function foldDelete(f, forward) {
  const st = states.get(f);
  if (!st || f.selectionStart !== f.selectionEnd) return false;
  const q = forward ? markLeft(st, f.selectionStart) : markRight(st, f.selectionStart);
  if (!q) return false;
  const [a, b] = forward ? [q.from, q.from + 1] : [q.to - 1, q.to];
  edit(st, a, b, '');
  show(f, st, a);
  return true;
}
export function noteSelection(f) { const st = states.get(f); if (st) st.before = [f.selectionStart, f.selectionEnd]; }
// The field changed by itself: carry that change over to the real text. way: its input event's inputType.
export function syncFolds(f, way) {
  const st = states.get(f);
  if (!st) { noteEarly(f, way); return; }
  if (f.value === st.vis) return;
  const old = st.vis, now = f.value, [s, e] = st.before ?? [0, 0];
  st.before = null;
  let a, b;
  if (s < e) { a = s; b = e; } else {
    const limit = Math.min(old.length, now.length, f.selectionEnd);
    a = 0;
    while (a < limit && old[a] === now[a]) a++;
    b = old.length;
    let c = now.length;
    while (b > a && c > a && old[b - 1] === now[c - 1]) { b--; c--; }
  }
  const text = now.slice(a, now.length - (old.length - b)), from = toReal(st, a);
  edit(st, from, toReal(st, b), text, way);
  reveal(st);
  // A fold the edit touched has opened, so the field shows more now.
  if (st.vis !== now) { f.value = st.vis; const at = toVis(st, from + text.length); f.setSelectionRange(at, at); }
}
export function foldUndo(f, redo) {
  const st = states.get(f);
  if (!st) return false;
  const step = (redo ? st.redo : st.undo).pop();
  if (!step) return true;
  if (step.whole) { st.full = step.whole.text; st.folds = step.whole.folds; } else shift(st, step.at, step.at + step.text.length, step.removed);
  (redo ? st.undo : st.redo).push({ at: step.at, removed: step.text, text: step.removed, time: 0, whole: step.after, after: step.whole });
  show(f, st, step.at + step.removed.length);
  return true;
}
// A toolbar press, worked out on the real text. Folds stay on their lines when the lines stay (CAP-T10FOLD5.json).
export function foldReplace(f, r) {
  const st = states.get(f), was = st.full, now = r.value;
  let a = 0;
  while (a < was.length && a < now.length && was[a] === now[a]) a++;
  let b = was.length, c = now.length;
  while (b > a && c > a && was[b - 1] === now[c - 1]) { b--; c--; }
  const before = lineStarts(was), after = lineStarts(now);
  if (before.length === after.length) {
    const end = (starts, s, n) => (n + 1 < starts.length ? starts[n + 1] - 1 : s.length);
    const move = (x) => { const n = lineAt(before, x); return end(after, now, n) - (end(before, was, n) - x); };
    const held = st.folds;
    st.folds = st.folds.map((q) => ({ from: move(q.from), to: move(q.to) }));
    // Taken back whole, so the fold it went over stays shut (CAP-T10FOLD5.json, CAP-T10FIX3.json).
    st.undo.push({ at: a, removed: was.slice(a, b), text: now.slice(a, c), time: 0, whole: { text: was, folds: held }, after: { text: now, folds: st.folds } });
    st.redo = [];
    st.full = now;
  } else edit(st, a, b, now.slice(a, c));
  show(f, st, r.start, r.end);
}
export function foldCopy(f) {
  const st = states.get(f);
  return st && f.selectionStart !== f.selectionEnd ? st.full.slice(toReal(st, f.selectionStart), toReal(st, f.selectionEnd)) : null; // null: the field's own copy will do
}
export function foldCut(f) {
  const st = states.get(f), a = toReal(st, f.selectionStart), b = toReal(st, f.selectionEnd);
  edit(st, a, b, '');
  show(f, st, a);
}
// Cmd+Alt+[ and Cmd+Alt+] (Ctrl elsewhere): shut the innermost fold over the caret's line, the one its column's arrow
// shuts, or open the shut one the caret's line shows. Ours, not read on the oracle. False when there is none.
export function foldKey(f, lang, open) {
  const st = states.get(f), full = fullOf(f), starts = lineStarts(full);
  const line = lineAt(starts, realOf(f, f.selectionDirection === 'backward' ? f.selectionStart : f.selectionEnd));
  if (open) {
    const q = st?.tops.find((x) => lineAt(starts, x.from) <= line && line <= lineAt(starts, x.to));
    if (!q) return false;
    openFold(f, q.from);
    return true;
  }
  let best = null;
  for (const [n, [from, to]] of foldRanges(full, lang)) {
    if (n > line || line > lineAt(starts, to) || (best && n < best.n) || st?.folds.some((q) => q.from === from && q.to === to)) continue;
    best = { n, from, to };
  }
  if (!best) return false;
  toggleFold(f, best.from, best.to);
  return true;
}
// Each range's depth: how many other ranges hold it (from at or before its from, to at or after its to). Sorted by from,
// then the longer first, the ranges before one are those that may hold it, and a Fenwick tree over the ends counts the
// ones among them that end at or after it; a range written twice holds its twin, but the same array listed twice does not
// hold itself (the old o !== r), and a range with a NaN end holds nothing and is held by nothing (<= on NaN is false).
// Comparing every range with every other took about 1.2 s for 8,000 CSS rules, and Fold all ran it on each press.
function foldDepths(ranges) {
  const out = new Array(ranges.length).fill(0), seen = new Map();
  const order = [];
  ranges.forEach((r, i) => { if (r[0] === r[0] && r[1] === r[1]) { order.push(i); seen.set(r, (seen.get(r) ?? 0) + 1); } });
  const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
  order.sort((i, j) => cmp(ranges[i][0], ranges[j][0]) || cmp(ranges[j][1], ranges[i][1]));
  const ends = [...new Set(order.map((i) => ranges[i][1]))].sort(cmp), rank = new Map(ends.map((v, i) => [v, i + 1]));
  const tree = new Array(ends.length + 1).fill(0), n = order.length;
  let added = 0;
  const below = (k) => { let c = 0; for (; k > 0; k -= k & -k) c += tree[k]; return c; };
  for (let a = 0; a < n; ) {
    const [from, to] = ranges[order[a]];
    let b = a + 1;
    while (b < n && ranges[order[b]][0] === from && ranges[order[b]][1] === to) b++;
    const holders = added - below(rank.get(to) - 1) + (b - a);
    for (let k = a; k < b; k++) out[order[k]] = holders - seen.get(ranges[order[k]]);
    for (let k = rank.get(to); k < tree.length; k += k & -k) tree[k] += b - a;
    added += b - a;
    a = b;
  }
  return out;
}
// The folds Fold all leaves: the shut ones it does not open, in their order, then each range at depth or deeper not
// already shut. A shut fold matches a range by its from and to (===: a NaN end matches nothing, so none is filed).
export function foldAllPick(ranges, was, depth) {
  const deeps = foldDepths(ranges), filed = () => new Map(), has = (m, a, b) => m.get(a)?.has(b) === true;
  const file = (m, a, b) => { if (a === a && b === b) (m.get(a) ?? m.set(a, new Set()).get(a)).add(b); };
  const skip = filed();
  ranges.forEach((r, i) => { if (deeps[i] < depth) file(skip, r[0], r[1]); });
  const kept = was.filter((q) => !has(skip, q.from, q.to)), shut = filed();
  for (const q of kept) file(shut, q.from, q.to);
  return [...kept, ...ranges.filter((r, i) => deeps[i] >= depth && !has(shut, r[0], r[1])).map(([from, to]) => ({ from, to }))];
}
// Cmd+Alt+Shift+[ and ] (Ctrl elsewhere): shut every fold the text has, or open them all. Cmd+Alt+Shift+0 to 9 shut the folds
// at that depth or deeper, 0 the top level, and open the shallower ones. The caret keeps its real letter, or goes to the near
// side of a fold that hides it. Ours, not read on the oracle. False when nothing changed.
export function foldAll(f, lang, depth = 0) {
  const full = fullOf(f), ranges = [...foldRanges(full, lang).values()];
  const st = states.get(f) ?? { full, folds: [], undo: noteEarly(f).undo, redo: [] }, was = st.folds;
  const [s, e, dir] = realSel(f);
  st.folds = foldAllPick(ranges, was, depth);
  if (st.folds.length === was.length && st.folds.every((q, i) => q === was[i])) return false;
  states.set(f, st);
  reveal(st);
  const near = (x) => st.tops.find((q) => q.from < x && x < q.to)?.from ?? x;
  show(f, st, near(s), near(e), dir);
  return true;
}
export function unfoldAll(f) {
  const st = states.get(f);
  if (!st?.folds.length) return false;
  const [s, e, dir] = realSel(f);
  st.folds = [];
  show(f, st, s, e, dir);
  return true;
}
