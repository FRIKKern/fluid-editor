// scripts/cases/chrome/md-blank-runs-linear.mjs: a Markdown Code block's folds (code-fold.js foldRanges) read a list
// item's run of blank lines in linear time. At each blank line inside a list item, scanMd looked ahead through every
// blank line after it to see whether the item went on, so n blank lines read the square of n lines: '- a', 20,000 blank
// lines and '  b' took about 5.4 s in Node, and the editor folds again on every key. A blank line inside a run now takes
// the answer its run's first blank line found, only while blankRunsQuick (md-blank-runs.js) holds the whole call to
// the engine's own built-ins. Every fold, throw and logged call comes out as main's (copied in below). Built-ins are
// swapped, logged, wrapped in Proxies and taken from another realm only in child Node processes, on synthetic text.
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { foldRanges } from '../../../app/src/code-fold.js';
import { blankRunsQuick, blankRunKit, longBlankRun } from '../../../app/src/md-blank-runs.js';

const FOLD = new URL('../../../app/src/code-fold.js', import.meta.url).href;
const RUNS = new URL('../../../app/src/md-blank-runs.js', import.meta.url).href;

// main's Markdown folds, copied from code-fold.js as it was before this change (its constants, breaksPara, indentOf,
// scanMd, lineStarts and foldRanges' Markdown branch with its memo), in one function so a child Node gets its source.
function mainFoldKit() {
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

// Rows are { n: line number, t: the line with whatever holds it taken off }. mark(a, b) says line a can fold through line b.
function scanMd(rows, mark) {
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
      scanMd(inner, mark);
    } else if ((m = ITEM.exec(t))) {
      const pad = m[1].length + m[2].length + (m[3] && m[3].length <= 4 ? m[3].length : 1);
      const inner = [{ n: rows[i].n, t: t.slice(pad) }];
      let j = i + 1;
      end = i;
      for (; j < rows.length; j++) {
        const u = rows[j].t;
        if (BLANK.test(u)) {
          let k = j;
          while (k < rows.length && BLANK.test(rows[k].t)) k++;
          if (k === rows.length || indentOf(rows[k].t) < pad) break;
          inner.push({ n: rows[j].n, t: '' });
          continue;
        }
        if (indentOf(u) >= pad) { inner.push({ n: rows[j].n, t: u.slice(pad) }); end = j; continue; }
        if (BLANK.test(rows[j - 1].t) || ITEM.test(u) || breaksPara(u)) break;
        inner.push({ n: rows[j].n, t: u });
        end = j;
      }
      scanMd(inner, mark);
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
    else if (t.includes('|') && rows[i + 1]?.t.includes('|') && DELIM.test(rows[i + 1].t)) {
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
const lineStarts = (s) => { const out = [0]; for (let i = s.indexOf('\n'); i >= 0; i = s.indexOf('\n', i + 1)) out.push(i + 1); return out; };
let memo = { text: null, lang: null, ranges: null };
return function foldRanges(text, lang) {
  if (memo.text === text && memo.lang === lang) return memo.ranges;
  const ranges = new Map(), starts = lineStarts(text), endOf = (n) => (n + 1 < starts.length ? starts[n + 1] - 1 : text.length);
  if (lang === 'markdown') {
    scanMd(text.split('\n').map((t, n) => ({ n, t })), (a, b) => { const was = ranges.get(a); if (!was || was[1] < endOf(b)) ranges.set(a, [endOf(a), endOf(b)]); });
  }
  memo = { text, lang, ranges };
  return ranges;
};
}

const MAIN = mainFoldKit();
const blank = (n, s = '') => `${s}\n`.repeat(n);
// Fixed rows: short runs (main's loop) and runs of 64 or more lines (the quick path), ended by the item going on or not.
const FIXED = [
  '', '-', '- a', '- a\n\n  b', '- a\n\n\nb', `- a\n${blank(5)}  b`, `- a\n${blank(5)}b`, `- a\n${blank(70)}  b`, `- a\n${blank(70)}b`,
  `- a\n${blank(70)}`, `- a\n${blank(70, ' \t')}   b\n# h\ntext`, `1. x\n${blank(66, ' ')}   y\n2. z`, `* a\n${blank(64, '　')}  b`,
  `> - a\n${blank(70, '>')}>   b\n> c`, `- a\n  - b\n${blank(65)}    c\n${blank(65)}  d\n${blank(65)}e`, `-\n${blank(70)}  b`,
  `- a\n${blank(64, '- ')}  b`, `- a\n${blank(70)}    code\n\n\n\`\`\`\nx\n${blank(70)}\`\`\``, `# h\n- a\n${blank(70)}  b\n## g\n${blank(70)}- c\n${blank(70)}   d`,
  `- a\n${blank(63)}  b`, `- a\n${blank(64)}  b`, `+ a\n${blank(70, '\r')}  b\r`, `- a\n${blank(70)}  <!--\n${blank(70)}  -->`,
];
// Drawn rows: lines from pieces, with long blank runs dropped in so most take the quick path.
const PIECES = ['', '', ' ', '  ', '\t', '- a', '* b', '+ c', '1. d', '2) e', '  f', '   g', '    h', '> ', '>', '> - i', '>   j', '# k', '## l',
  '```', '~~~', '---', '===', 'p', '| a | b |', '|---|---|', '<div>', '<!--', '-->', '<script>', '</script>', '[x]: /y', ' ', '- ', '  - m', '    - n'];
let seed = 168;
const rand = (n) => { seed = (seed * 1103515245 + 12345) >>> 0; return seed % n; };
const draw = () => {
  const out = [];
  for (let i = 0, n = 1 + rand(60); i < n; i++) {
    if (rand(8) === 0) { const r = 60 + rand(12), p = PIECES[rand(5)]; for (let k = 0; k < r; k++) out.push(p); } else out.push(PIECES[rand(PIECES.length)]);
  }
  return out.join('\n');
};
const DRAWN = Array.from({ length: 3000 }, draw);
const list = (m) => [...m];

export default ({ errors }) => {
  const fail = (what) => errors.push(`md blank runs linear: ${what}`);
  const same = (what, got, want) => { if (!isDeepStrictEqual(got, want)) fail(`${what}: got ${JSON.stringify(got).slice(0, 300)}, want ${JSON.stringify(want).slice(0, 300)}`); };

  // The gate: long runs only, and the kit holds in a plain Node.
  same('a plain Node has the kit', !!blankRunKit(), true);
  same('63 blank lines are not long', longBlankRun(`a\n${blank(63)}b`), false);
  same('64 blank lines are long', longBlankRun(`a\n${blank(64)}b`), true);
  same('64 lines of markers and white space are long', longBlankRun(blank(64, '> - 1. ')), true);
  same('a letter breaks the run', longBlankRun(`${blank(40)}x\n${blank(40)}`), false);
  same('a long run takes the quick path', blankRunsQuick(`- a\n${blank(70)}  b`), true);
  same('a short text does not', blankRunsQuick('- a\n\n  b'), false);
  same('a String object does not', blankRunsQuick(new String(blank(70))), false);

  // Folds as main's, fixed and drawn.
  FIXED.forEach((t, i) => same(`fixed row ${i}`, list(foldRanges(t, 'markdown')), list(MAIN(t, 'markdown'))));
  let quick = 0, bad = 0;
  for (const t of DRAWN) {
    if (blankRunsQuick(t)) quick++;
    if (!isDeepStrictEqual(list(foldRanges(t, 'markdown')), list(MAIN(t, 'markdown'))) && bad++ < 3) fail(`drawn row ${JSON.stringify(t).slice(0, 200)} differs from main`);
  }
  if (bad) fail(`${bad} of ${DRAWN.length} drawn rows differ from main`);
  if (quick < 500) fail(`only ${quick} of ${DRAWN.length} drawn rows took the quick path`);

  // Linear: main took about 5.4 s on 20,000 blank lines.
  const fast = (what, text, folds) => {
    const t0 = performance.now(), got = foldRanges(text, 'markdown'), ms = performance.now() - t0;
    if (ms > 1500) fail(`${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    if (got.size !== folds) fail(`${what}: ${got.size} folds, want ${folds}`);
  };
  fast("'- a', 30,000 blank lines and '  b'", `- a\n${blank(30000)}  b`, 1);
  fast('30,000 white-space lines inside a quoted list item', `> - a\n${blank(30000, '> ')}>   b`, 1);
  fast('a nested item with 15,000 blank lines twice', `- a\n  - b\n${blank(15000)}    c\n${blank(15000)}  d`, 2);

  // A text that is not a string goes through main's loop: every read and throw as main's.
  const traced = (make) => (fold) => {
    const log = [], text = make(log);
    let r;
    try { r = { m: list(fold(text, 'markdown')) }; } catch (e) { r = { e: e?.constructor?.name, m: String(e?.message) }; }
    return { r, log };
  };
  const doc = `- a\n${blank(70)}  b`;
  const TEXTS = {
    'a String object': () => new String(doc),
    'a Proxy of a String object': (log) => { const s = new String(doc); return new Proxy(s, { get(t, k) { log.push(String(k)); const v = Reflect.get(t, k); return typeof v === 'function' ? v.bind(t) : v; } }); },
    'an object with split and indexOf': (log) => ({ length: doc.length, split(sep) { log.push('split'); return doc.split(sep); }, indexOf(c, at) { log.push('indexOf'); return doc.indexOf(c, at); } }),
    'an object with no split': () => ({ indexOf: () => -1, length: 0 }),
    'null': () => null,
  };
  for (const [name, make] of Object.entries(TEXTS)) same(name, traced(make)(foldRanges), traced(make)(MAIN));

  // Child Nodes: each swaps or logs one built-in, before the modules load, after, or after a quick call made the kit.
  // Every fold, throw and logged call of main's copy and of foldRanges must match; md-blank-runs.js loads with no call.
  for (const [name, setup, whens = ['before', 'after', 'warm']] of TAMPERS) for (const when of whens) {
    let got;
    try { got = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', child(setup, when)], { encoding: 'utf8', timeout: 30000 }).trim().split('\n').at(-1)); } catch (e) { fail(`${name} (${when}): the child failed: ${String(e.message).slice(0, 300)}`); continue; }
    if (got.load !== '') fail(`${name} (${when}): md-blank-runs.js made calls at load: ${got.load}`);
    if (name === 'Function.prototype.toString logged' && when !== 'warm') {
      // The one helper the first quick call must run before it can check it: its extra calls are toString's only.
      for (let i = 0; i < got.main.length; i++) {
        same(`${name} (${when}) row ${i} folds`, got.fresh[i][0], got.main[i][0]);
        same(`${name} (${when}) row ${i} calls but toString`, got.fresh[i][1].split(';').filter((k) => k !== 'Function.prototype.toString').join(';'), got.main[i][1]);
      }
    } else same(`${name} (${when})`, got.fresh, got.main);
  }
};

// The rows each child runs: quick ones (long runs) and short ones; the warm row is only for making the kit.
const CHILD_DOCS = [`>-\n${blank(70, '>')}>   b`, `- a\n${blank(70)}  b`, `- a\n${blank(70)}b\n- c`, '- a\n\n\n  b', `> - a\n${blank(66, '>')}>   b`, `- a\n  - b\n${blank(65)}    c\n${blank(65)}  d`, `- x\n${blank(64)}  <!--\n  -->`];
const WARM = `- w\n${blank(80)}  w`;
// [name, setup source (returns an undo function), whens]. The setup runs in the child; note(k) logs a call.
const swap = (obj, key, label = key) => [`${label} logged`, `const o = ${obj}, d = GOPD(o, ${key.startsWith('[') ? key.slice(1, -1) : JSON.stringify(key)}), f = d.value;
  DP(o, ${key.startsWith('[') ? key.slice(1, -1) : JSON.stringify(key)}, { value: function () { note(${JSON.stringify(label)}); return RA(f, this, arguments); }, writable: true, configurable: true, enumerable: d.enumerable });
  return () => DP(o, ${key.startsWith('[') ? key.slice(1, -1) : JSON.stringify(key)}, d);`];
const proxied = (obj, key) => [`${key} as a Proxy`, `const o = ${obj}, d = GOPD(o, ${JSON.stringify(key)}), f = d.value;
  DP(o, ${JSON.stringify(key)}, { ...d, value: new Proxy(f, { apply(t, th, a) { note(${JSON.stringify(key)}); return RA(t, th, a); }, construct(t, a, n) { note('new ' + ${JSON.stringify(key)}); return RC(t, a, n); } }) });
  return () => DP(o, ${JSON.stringify(key)}, d);`];
const realm = (obj, key) => [`${key} from another realm`, `const o = ${obj}, d = GOPD(o, ${JSON.stringify(key)}), other = vm.runInNewContext(${JSON.stringify(obj)}).${key};
  DP(o, ${JSON.stringify(key)}, { ...d, value: other }); return () => DP(o, ${JSON.stringify(key)}, d);`, ['before', 'warm']];
const spoofed = (obj, key) => [`${key} spoofed as native`, `const o = ${obj}, d = GOPD(o, ${JSON.stringify(key)}), f = d.value;
  const fake = { [${JSON.stringify(key)}]: function () { note('fake ' + ${JSON.stringify(key)}); return RA(f, this, arguments); } }[${JSON.stringify(key)}];
  DP(fake, 'toString', { value: () => 'function ' + ${JSON.stringify(key)} + '() { [native code] }' }); Object.setPrototypeOf(fake, Function.prototype);
  DP(o, ${JSON.stringify(key)}, { ...d, value: fake }); return () => DP(o, ${JSON.stringify(key)}, d);`, ['before', 'warm']];
const getters = (obj, keys, label) => [label, `const o = ${obj}, ks = ${keys}, ds = ks.map((k) => [k, GOPD(o, k)]);
  // A write lands as the object's own data, so Node's own arrays still work; only a read that reaches here is logged.
  for (const k of ks) DP(o, k, { get() { note(${JSON.stringify(label)} + ' ' + String(k)); return undefined; }, set(v) { DP(this, k, { value: v, writable: true, enumerable: true, configurable: true }); }, configurable: true });
  return () => { for (const [k, d] of ds) if (d) DP(o, k, d); else delete o[k]; };`];
// A hook that runs code in mid call, the first time it fires: it swaps RegExp.prototype.test for a logged one, so a
// quick path taken past the hook would skip calls main makes. hook(fire) sets the hook up and returns its undo.
const midSwap = (label, hook) => [label, `const t = GOPD(RegExp.prototype, 'test'), f = t.value; let done = false;
  const fire = () => { if (done) return; done = true; DP(RegExp.prototype, 'test', { ...t, value: function () { note('test'); return RA(f, this, arguments); } }); };
  const off = (${hook})(fire);
  return () => { off(); DP(RegExp.prototype, 'test', t); };`];
// A native of the same name from another prototype, put in before the first quick call: it reads as native, so only
// what it does gives it away. Array.prototype.slice on a string gives an array, so a quoted '>-' row reads as a list
// item whose rows are arrays; their toString (Array.prototype's, logged) gives an indented line once, at its 30th and
// 31st calls, so a run's look-ahead stops there and the item goes on, and a skipped look-ahead shows in the log (each
// call names the array it was called on, by the order they were first seen).
const borrowed = (label, obj, key, from) => [label, `const d = GOPD(${obj}, ${JSON.stringify(key)}), t = GOPD(Array.prototype, 'toString'), g = t.value, ids = new WeakMap(); let n = 0, seen = 0;
  DP(Array.prototype, 'toString', { ...t, value: function () { n++; if (!ids.has(this)) ids.set(this, ++seen); note('Array toString ' + n + ' of row ' + ids.get(this)); return n === 30 || n === 31 ? '    x' : RA(g, this, arguments); } });
  DP(${obj}, ${JSON.stringify(key)}, { ...d, value: ${from} });
  return () => { DP(${obj}, ${JSON.stringify(key)}, d); DP(Array.prototype, 'toString', t); };`, ['before', 'after']];
const TAMPERS = [
  borrowed('String.prototype.slice is Array.prototype.slice', 'String.prototype', 'slice', 'Array.prototype.slice'),
  borrowed('String.prototype.includes is Array.prototype.includes', 'String.prototype', 'includes', 'Array.prototype.includes'),
  borrowed('String.prototype.indexOf is Array.prototype.indexOf', 'String.prototype', 'indexOf', 'Array.prototype.indexOf'),
  borrowed('Array.prototype.at is String.prototype.at', 'Array.prototype', 'at', 'String.prototype.at'),
  borrowed('Array.prototype.some is Iterator.prototype.some', 'Array.prototype', 'some', 'Object.getPrototypeOf(Object.getPrototypeOf([][Symbol.iterator]())).some'),
  borrowed('Map.prototype.get is WeakMap.prototype.get', 'Map.prototype', 'get', 'WeakMap.prototype.get'),
  midSwap('a Symbol.split getter on String.prototype swaps test', `(fire) => { DP(String.prototype, Symbol.split, { get() { fire(); return undefined; }, configurable: true }); return () => delete String.prototype[Symbol.split]; }`),
  midSwap('a Symbol.split getter on Object.prototype swaps test', `(fire) => { DP(Object.prototype, Symbol.split, { get() { fire(); return undefined; }, configurable: true }); return () => delete Object.prototype[Symbol.split]; }`),
  midSwap("a 'return' getter on Object.prototype swaps test", `(fire) => { DP(Object.prototype, 'return', { get() { fire(); return undefined; }, configurable: true }); return () => delete Object.prototype.return; }`),
  midSwap('numbered getters on Array.prototype swap test', `(fire) => { const ks = Array.from({ length: 300 }, (_, i) => String(i)); for (const k of ks) DP(Array.prototype, k, { get() { fire(); return undefined; }, set(v) { fire(); DP(this, k, { value: v, writable: true, enumerable: true, configurable: true }); }, configurable: true }); return () => { for (const k of ks) delete Array.prototype[k]; }; }`),
  midSwap('a species getter swaps test', `(fire) => { const d = GOPD(Array, Symbol.species); DP(Array, Symbol.species, { get() { fire(); return this; }, configurable: true }); return () => DP(Array, Symbol.species, d); }`),
  midSwap('Map.prototype.set swaps test', `(fire) => { const d = GOPD(Map.prototype, 'set'), f = d.value; DP(Map.prototype, 'set', { ...d, value: function () { fire(); return RA(f, this, arguments); } }); return () => DP(Map.prototype, 'set', d); }`),
  midSwap('String.prototype.slice swaps test', `(fire) => { const d = GOPD(String.prototype, 'slice'), f = d.value; DP(String.prototype, 'slice', { ...d, value: function () { fire(); return RA(f, this, arguments); } }); return () => DP(String.prototype, 'slice', d); }`),
  midSwap('the array iterator swaps test', `(fire) => { const p = Object.getPrototypeOf([][Symbol.iterator]()), d = GOPD(p, 'next'), f = d.value; DP(p, 'next', { ...d, value: function () { fire(); return RA(f, this, arguments); } }); return () => DP(p, 'next', d); }`),
  midSwap('a RegExp global that swaps test', `(fire) => { const d = GOPD(globalThis, 'RegExp'); DP(globalThis, 'RegExp', { ...d, value: new Proxy(RegExp, { construct(t, a, n) { fire(); return RC(t, a, n); } }) }); return () => DP(globalThis, 'RegExp', d); }`),
  ...['split', 'slice', 'includes', 'indexOf'].map((k) => swap('String.prototype', k)),
  ...['map', 'push', 'at', 'some', 'find', 'forEach'].map((k) => swap('Array.prototype', k)),
  swap('Array.prototype', '[Symbol.iterator]', 'Array.prototype[Symbol.iterator]'),
  swap('Object.getPrototypeOf([][Symbol.iterator]())', 'next', 'array iterator next'),
  ...['test', 'exec'].map((k) => swap('RegExp.prototype', k)),
  ...['get', 'set'].map((k) => swap('Map.prototype', k)),
  ...['getOwnPropertyDescriptor', 'hasOwn', 'getPrototypeOf', 'getOwnPropertyNames'].map((k) => swap('Object', k)),
  swap('Reflect', 'apply'),
  swap('Function.prototype', 'toString', 'Function.prototype.toString'),
  ...['RegExp', 'Map', 'Array', 'String', 'Symbol'].map((k) => proxied('globalThis', k)),
  proxied('String.prototype', 'split'), proxied('RegExp.prototype', 'test'), proxied('Array.prototype', 'push'),
  realm('String.prototype', 'split'), realm('Array.prototype', 'map'), realm('Object', 'getPrototypeOf'), realm('Reflect', 'apply'),
  spoofed('String.prototype', 'split'), spoofed('RegExp.prototype', 'test'), spoofed('Object', 'getOwnPropertyDescriptor'), spoofed('Reflect', 'apply'),
  ['Array[Symbol.species] logged', `const d = GOPD(Array, Symbol.species); DP(Array, Symbol.species, { get() { note('species'); return this; }, configurable: true }); return () => DP(Array, Symbol.species, d);`],
  ['Array.prototype.constructor a Proxy', `const d = GOPD(Array.prototype, 'constructor'); DP(Array.prototype, 'constructor', { ...d, value: new Proxy(Array, { get(t, k, r) { note('ctor ' + String(k)); return Reflect.get(t, k, r); } }) }); return () => DP(Array.prototype, 'constructor', d);`],
  getters('String.prototype', '[Symbol.split]', 'String.prototype Symbol.split'),
  getters('Object.prototype', '[Symbol.split]', 'Object.prototype Symbol.split'),
  getters('Object.prototype', "['return']", 'Object.prototype return'),
  getters('Object.prototype', "['get', 'value']", 'descriptor value and get on Object.prototype'),
  getters('Array.prototype', 'Array.from({ length: 300 }, (_, i) => String(i))', 'numbered getters on Array.prototype'),
  getters('Object.prototype', 'Array.from({ length: 300 }, (_, i) => String(i))', 'numbered getters on Object.prototype'),
  ['Map.prototype.set swaps slice in mid call', `const d = GOPD(Map.prototype, 'set'), s = GOPD(String.prototype, 'slice'), f = d.value, g = s.value; let done = false;
  DP(Map.prototype, 'set', { ...d, value: function () { if (!done) { done = true; DP(String.prototype, 'slice', { ...s, value: function () { note('slice'); return RA(g, this, arguments); } }); } return RA(f, this, arguments); } });
  return () => { DP(Map.prototype, 'set', d); DP(String.prototype, 'slice', s); };`],
  ['RegExp.prototype.test swaps BLANK-like reads in mid call', `const d = GOPD(RegExp.prototype, 'test'), f = d.value; let n = 0;
  DP(RegExp.prototype, 'test', { ...d, value: function (s) { n++; if (n % 50 === 0) note('test ' + n); return RA(f, this, arguments); } });
  return () => DP(RegExp.prototype, 'test', d);`],
];

// One child: the setup at its time, main's copy and foldRanges on each row with a fresh log, then the setup undone and
// the answers written out.
const child = (setup, when) => `
import vm from 'node:vm';
const RA = Reflect.apply, RC = Reflect.construct, DP = Object.defineProperty, GOPD = Object.getOwnPropertyDescriptor, STR = JSON.stringify;
let trace = '';
const note = (k) => { trace += k + ';'; };
const MAIN = (${mainFoldKit})();
const DOCS = ${JSON.stringify(CHILD_DOCS)}, WARM = ${JSON.stringify(WARM)};
const install = () => { ${setup} };
let load = '';
// 'before': set up while the modules load (then undone); each run below sets it up afresh and undoes it, so a setup that
// changes itself in mid call starts the same for main's copy and for foldRanges.
const undo0 = ${JSON.stringify(when)} === 'before' ? install() : null;
trace = '';
await import(${JSON.stringify(RUNS)});
load = trace;
const { foldRanges } = await import(${JSON.stringify(FOLD)});
if (undo0) undo0();
if (${JSON.stringify(when)} === 'warm') foldRanges(WARM, 'markdown');
const run = (fold) => { const undo = install(), out = []; for (let i = 0; i < DOCS.length; i++) { trace = ''; let r; try { r = { m: fold(DOCS[i], 'markdown') }; } catch (e) { r = { e: String(e && e.constructor && e.constructor.name), m: String(e && e.message) }; } out[i] = [r, trace]; } undo(); return out; };
const main = run(MAIN), fresh = run(foldRanges);
const flat = (out) => out.map(([r, t]) => [r.m instanceof Map ? { m: [...r.m] } : r, t]);
process.stdout.write('\\n' + STR({ load, main: flat(main), fresh: flat(fresh) }) + '\\n');
`;
