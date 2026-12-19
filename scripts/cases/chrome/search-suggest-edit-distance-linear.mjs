// scripts/cases/chrome/search-suggest-edit-distance-linear.mjs: a published Search's 'Did you mean' (search-suggest.js
// editDistance) reads a long typed word against a long page word in linear memory. The full (a + 1) by (b + 1) grid was
// held in memory, so a word of 6,000 letters against another of 6,000 held about 36 million numbers in 6,001 inner arrays
// (past a 160 MiB V8 heap, as a child Node run below shows); the three rolling rows the Damerau transposition needs now
// hold 3 * (min + 1) numbers, and the row width is min(a, b) + 1 whichever side is longer (the two sides swap first). The
// answer is what the grid read for the same inputs, so missing-search.js's farness and the published 'Did you mean' pick
// the same word as before. A toString that throws on either side still throws the same error (the grid's String(...) call
// does too), a Symbol in either side reads as 'Symbol(desc)' through String (no throw), and null, undefined, numbers
// (NaN, -0, Infinity), boxed strings and hole-arrays coerce the way String did.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { editDistance } from '../../../app/src/search-suggest.js';

// The grid as the function once held it, for the oracle: a 2D array the inner loop read as d[i][j], d[i - 1][j],
// d[i][j - 1], d[i - 1][j - 1] and, for the transposition, d[i - 2][j - 2].
const before = (a, b) => {
  a = [...String(a ?? '').normalize()]; b = [...String(b ?? '').normalize()];
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
};

const mulberry32 = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const call = (f, ...xs) => { try { return { ok: f(...xs) }; } catch (e) { return { err: `${e?.constructor?.name}: ${e?.message}` }; } };
const label = (v) => { if (typeof v === 'symbol') return 'Symbol()'; try { return JSON.stringify(v) ?? String(v); } catch { return typeof v; } };
const show = (v) => (typeof v === 'string' && v.length > 60 ? `${label(`${v.slice(0, 24)}… (${v.length})`)}` : label(v));

export default ({ errors }) => {
  const say = (what) => errors.push(`search suggest edit distance linear: ${what}`);

  // Known pairs: insertions, deletions, substitutions, transpositions, Unicode decomposition and astral halves.
  for (const [a, b, want] of [
    ['', '', 0], ['', 'a', 1], ['a', '', 1], ['a', 'a', 0], ['a', 'b', 1],
    ['ab', 'ba', 1], ['abc', 'acb', 1], ['servces', 'services', 1], ['abuot', 'about', 1],
    ['kitten', 'sitting', 3], ['sunday', 'saturday', 3],
    ['Café', 'Café', 0], ['𝐀𝐁a', '𝐁𝐀a', 1],
    ['abcdef', 'fabcde', 2], ['ab', 'ab', 0], ['aaaaaa', 'bbbbbb', 6], ['abc', 'abd', 1],
  ]) {
    const got = editDistance(a, b);
    if (!Object.is(got, want)) say(`editDistance(${show(a)}, ${show(b)}) is ${label(got)}, want ${label(want)}`);
  }

  // Edge values the old loop coerced through String(...).normalize() the same way: null, undefined, numbers (NaN, -0,
  // Infinity, -Infinity, 42), plain objects and arrays (toString via Array.prototype.join), hole-arrays (undefined at
  // the hole), boxed strings, a BigInt and a Symbol (String(Symbol('x')) reads as 'Symbol(x)' and never throws).
  // Compared with Object.is so -0 and NaN match the old grid exactly.
  for (const [a, b] of [
    [null, 'abc'], [undefined, 'abc'], [NaN, 'NaN'], [-0, '0'], [Infinity, 'Infinity'],
    [-Infinity, '-Infinity'], [42, '42'], [{}, '[object Object]'], [true, 'true'], [false, 'false'],
    [[1, 2, 3], '1,2,3'], [new String('ab'), 'ab'], ['ab', new String('ab')],
    ['ab', ['a', 'b']], [[], ''], [['a', , 'c'], 'a,,c'], ['hello', 'hello'],
    [Symbol('x'), 'abc'], ['abc', Symbol('x')], [0n, '0'],
  ]) {
    const got = call(editDistance, a, b), want = call(before, a, b);
    if (got.err !== want.err) say(`editDistance(${show(a)}, ${show(b)}) threw ${label(got.err)}, want ${label(want.err)}`);
    else if (!Object.is(got.ok, want.ok)) say(`editDistance(${show(a)}, ${show(b)}) is ${label(got.ok)}, want ${label(want.ok)}`);
  }

  // Objects whose toString or valueOf throws, or that have neither (Object.create(null)): the old grid's String(...)
  // call threw a TypeError, and the new function throws the same way; a throw on the other side is reached only once
  // the first side's String call has already passed. Compared with Object.is on the error class and message.
  const boomToString = { toString() { throw new TypeError('toString boom'); } };
  const boomValueOf = { valueOf() { throw new RangeError('valueOf boom'); }, toString: null };
  const noProto = Object.create(null);
  for (const [a, b] of [
    [boomToString, 'abc'], ['abc', boomToString],
    [boomValueOf, 'abc'], ['abc', boomValueOf],
    [noProto, 'abc'], ['abc', noProto],
  ]) {
    const got = call(editDistance, a, b), want = call(before, a, b);
    if (got.err !== want.err) say(`editDistance(throwing input, ${show(b)}) threw ${label(got.err)}, want ${label(want.err)}`);
    else if (!Object.is(got.ok, want.ok)) say(`editDistance(throwing input, ${show(b)}) is ${label(got.ok)}, want ${label(want.ok)}`);
  }

  // Random short pairs from a few letters, overlaps and astral halves included: the new code reads what the grid read
  // for the same inputs, and swapping the sides never changes the answer (the rolling rows swap internally too).
  const rnd = mulberry32(31337);
  const atoms = ['a', 'a', 'b', 'c', '', 'é', '𝐀', '-'];
  const pick = (n) => { let s = ''; for (let k = 0; k < n; k++) s += atoms[Math.floor(rnd() * atoms.length)]; return s; };
  for (let i = 0; i < 3000; i++) {
    const a = pick(Math.floor(rnd() * 8)), b = pick(Math.floor(rnd() * 8));
    const got = editDistance(a, b), want = before(a, b), flipped = editDistance(b, a);
    if (!Object.is(got, want)) { say(`editDistance(${show(a)}, ${show(b)}) is ${label(got)}, want ${label(want)} (grid)`); break; }
    if (!Object.is(got, flipped)) { say(`editDistance(${show(a)}, ${show(b)}) is ${label(got)} but editDistance(${show(b)}, ${show(a)}) is ${label(flipped)}`); break; }
  }

  // Row width stays at min(a, b) + 1 whichever side is the longer one: 2,000 by 50 and 50 by 2,000 both finish in a
  // blink without allocating the 2,001 inner arrays the grid once needed, and the answer is 1,950 (insertions only).
  const longA = 'a'.repeat(2000), longB = 'a'.repeat(50);
  if (!Object.is(editDistance(longA, longB), 1950)) say(`editDistance of 2000 and 50 letters is ${label(editDistance(longA, longB))}, want 1950`);
  if (!Object.is(editDistance(longB, longA), 1950)) say(`editDistance of 50 and 2000 letters is ${label(editDistance(longB, longA))}, want 1950`);

  // SEARCH_SUGGEST_SCRIPT serializes editDistance through `${editDistance}`: the new function text goes into the page
  // as before and parses as a function on its own.
  const text = editDistance.toString();
  if (!/^function\s+editDistance\s*\(/.test(text)) say(`editDistance.toString() does not start with "function editDistance" (${label(text.slice(0, 40))}…)`);
  let parses = false;
  try { new Function(`return (${text});`); parses = true; } catch { /* told by the flag below */ }
  if (!parses) say(`editDistance.toString() does not parse on its own`);

  // A long run in linear memory: 6,000 by 6,000 is where the 2D grid ran past the 160 MB heap cap of a child Node
  // process (the grid's 6,001 inner arrays of 6,002 numbers alone pass 288 MB of V8's packed integer storage). The new
  // rolling rows hold three small arrays and return the known answer (the two sides differ in one letter, so the
  // distance is 1). The child imports search-suggest.js on its own, reads nothing from this process, and the main
  // process's globals and Node builtins stay as they were here.
  const url = new URL('../../../app/src/search-suggest.js', import.meta.url).href;
  const script = [
    `import { editDistance } from ${JSON.stringify(url)};`,
    'const n = 6000;',
    'const a = "a".repeat(n), b = "b" + "a".repeat(n - 1);',
    'process.stdout.write(String(editDistance(a, b)));',
  ].join('\n');
  const child = spawnSync(process.execPath, ['--max-old-space-size=160', '--input-type=module', '-e', script], {
    cwd: fileURLToPath(new URL('../../../', import.meta.url)),
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60000,
    encoding: 'utf8',
  });
  if (child.status !== 0) say(`child Node run of editDistance(6000, 6000) exited ${child.status}: ${String(child.stderr || '').slice(0, 200)}`);
  else if (child.stdout !== '1') say(`child Node run of editDistance(6000, 6000) printed ${label(child.stdout)}, want "1"`);
};
