// scripts/cases/chrome/code-find-linear.mjs: Replace All in the Code Editor's Find bar (code-find.js) swaps many
// matches in linear time. Each match was swapped by slicing the whole text again, last match first, so 100,000 matches
// took about 4 s and time grew with the square of the matches. swapMatches now builds the text once from the matches
// in order; what it writes is as before, for matchesOf's places and for any other list.
import { matchesOf, swapMatches } from '../../../app/src/code-find.js';

// code-find.js as main has it: the text the new swap must give.
const oldSwap = (value, list, n, put) => {
  for (const h of [...list].reverse()) value = value.slice(0, h) + put + value.slice(h + n);
  return value;
};
const outcome = (fn) => { try { return `ok ${JSON.stringify(fn())}`; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

export default ({ errors }) => {
  const say = (what) => errors.push(`code find linear: ${what}`);
  const fast = (what, text, q, put) => {
    const hits = matchesOf(text, q);
    const t = performance.now();
    const got = swapMatches(text, hits, q.length, put);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    const want = text.split(q).join(put);
    if (got !== want) say(`${what}: ${got.length} characters, want ${want.length}`);
    return hits.length;
  };
  const N = 200000;
  if (fast('200,000 one-letter matches made longer', 'ab\n'.repeat(N), 'a', 'xyz') !== N) say('200,000 matches were not all found');
  if (fast('200,000 two-letter matches made empty', 'abc'.repeat(N), 'ab', '') !== N) say('200,000 two-letter matches were not all found');
  if (fast('200,000 back-to-back matches', '='.repeat(N), '=', '==') !== N) say('200,000 back-to-back matches were not all found');

  // Drawn texts and queries: matchesOf's places, with Match Case and Whole Word, swap as main swaps them.
  let seed = 11;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const CH = ['a', 'A', 'b', ' ', '_', '\n', 'İ', 'ß', 'é', '😀', '1', 'ab', 'aa'];
  const word = (k) => Array.from({ length: k }, () => CH[rnd(CH.length)]).join('');
  for (let k = 0; k < 20000; k++) {
    const text = word(rnd(30)), q = rnd(4) ? word(1 + rnd(3)) : text.slice(rnd(8), rnd(12)), put = word(rnd(4));
    const hits = matchesOf(text, q, { matchCase: !!rnd(2), wholeWord: !!rnd(2) });
    for (const list of [hits, hits.slice(0, 1), hits.slice(-1)]) {
      const got = outcome(() => swapMatches(text, list, q.length, put)), want = outcome(() => oldSwap(text, list, q.length, put));
      if (got !== want) { say(`swap ${JSON.stringify(q)} in ${JSON.stringify(text)} at ${JSON.stringify(list)} with ${JSON.stringify(put)}: got ${got}, want ${want}`); return; }
    }
  }

  // Lists matchesOf never gives (out of order, overlapping, past the end, holes, odd numbers) and odd puts still
  // end as on main.
  const NUM = [0, -0, 1, 2, 3, 4, 5, 6, 7, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER, undefined, '2'];
  const PUT = ['', 'X', 'XYZ', 7, null];
  for (let k = 0; k < 20000; k++) {
    const text = word(rnd(6)), list = Array.from({ length: rnd(5) }, () => NUM[rnd(NUM.length)]);
    if (rnd(5) === 0) delete list[rnd(list.length + 1)];
    const n = NUM[rnd(NUM.length)], put = PUT[rnd(PUT.length)];
    const got = outcome(() => swapMatches(text, list, n, put)), want = outcome(() => oldSwap(text, list, n, put));
    if (got !== want) { say(`swap in ${JSON.stringify(text)} at [${list.map(String)}] (${String(n)} long) with ${String(put)}: got ${got}, want ${want}`); return; }
  }
  // A put that counts how often it is read, and lists that are not lists, end as on main.
  const counted = () => { let reads = 0; return { put: { toString: () => `<${++reads}>` }, reads: () => reads }; };
  const a = counted(), b = counted();
  const got = outcome(() => swapMatches('abab', [0, 2], 1, a.put)), want = outcome(() => oldSwap('abab', [0, 2], 1, b.put));
  if (got !== want || a.reads() !== b.reads()) say(`a counted put: got ${got} (${a.reads()} reads), want ${want} (${b.reads()} reads)`);
  // The places are read once, as main's [...list] read them: a getter at a place answers once, the same answer.
  const ticking = () => { let i = 0; return Object.defineProperty([0], 0, { get: () => i++ }); };
  for (const [value, n] of [['ab', 1], ['abc', 1], ['ab', 0]]) {
    const g = outcome(() => swapMatches(value, ticking(), n, 'X')), w = outcome(() => oldSwap(value, ticking(), n, 'X'));
    if (g !== w) say(`a place read by a getter in ${JSON.stringify(value)}: got ${g}, want ${w}`);
  }
  // A place that is not a plain number is turned into one only as main turns it: the same valueOf calls, in order.
  const watched = (log, v) => ({ valueOf: () => { log.push(v); return v; }, toString: () => { log.push(`s${v}`); return String(v); } });
  for (const make of [(log) => [0, watched(log, 2)], (log) => [watched(log, 0)], (log) => [watched(log, 1), 0], (log) => [0, 2, watched(log, 3)]]) {
    const gl = [], wl = [], list = make(gl);
    const g = outcome(() => swapMatches('abcd', list, 1, 'X')), w = outcome(() => oldSwap('abcd', make(wl), 1, 'X'));
    if (g !== w || JSON.stringify(gl) !== JSON.stringify(wl)) say(`a place with valueOf: got ${g} after ${JSON.stringify(gl)}, want ${w} after ${JSON.stringify(wl)}`);
  }
  for (const [what, value, list] of [['no list', 'ab', undefined], ['a Set', 'abab', new Set([0, 2])], ['a string list', 'abab', '02'], ['a number value', 1234, [0]]]) {
    const g = outcome(() => swapMatches(value, list, 1, 'X')), w = outcome(() => oldSwap(value, list, 1, 'X'));
    if (g !== w) say(`${what}: got ${g}, want ${w}`);
  }
};
