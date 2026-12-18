// scripts/cases/chrome/site-palette-linear.mjs: Paste a palette (site-palette.js's paletteFromText) reads long pasted
// text in linear time. It found the colours with one regex whose rgb(...) and hsl(...) branch read [^)]* to the end of the
// text at each 'rgb(' or 'hsl(' with no ')' after it, so 200,000 characters of 'rgb(' took seconds. It now walks the
// text once and finds the same colours, in the same order, as the regex did: checked here against that regex on seeded
// random text, and on values that are not strings. And paletteRgb split an rgb(...) on /\s*\/\s*/, which retried at
// each space of a long run: 'rgb(1' and 100,000 spaces before '2 3)' took seconds. Each run of white space now reaches it
// as one space, which reads the same.
import { paletteFromText } from '../../../app/src/site-palette.js';
import { hexToRgb, rgbToHsl, rgbToHslParts } from '../../../app/src/color-math.js';
import { namedColor } from '../../../app/src/color-names.js';
import { paletteRgb } from '../../../app/src/palette-colors.js';

// paletteFromText as it was, with its regex: the reference for short text.
const COLOR_IN_TEXT = /(?<![0-9a-z#])(?:rgb|hsl)a?\([^)]*\)|#[\da-f]{3,8}(?![0-9a-z])|(?<![0-9a-z#])([\da-f]{6}|[a-z]{3,20})(?![0-9a-z])/gi;
function before(text) {
  const found = [];
  for (const [token, bare] of String(text).matchAll(COLOR_IN_TEXT)) {
    const rgb = bare ? hexToRgb(`#${bare}`) || namedColor(bare) : paletteRgb(token);
    if (rgb) found.push(rgb);
  }
  if (found.length < 2 || found.length > 5) return null;
  const c = found.map((rgb) => { const [, s, l] = rgbToHslParts(rgb); return { hsl: rgbToHsl(rgb), s, l }; }).sort((a, b) => b.l - a.l);
  const out = { white: c[0].hsl, black: c[c.length - 1].hsl }, mid = c.slice(1, -1);
  if (mid.length === 3) {
    const a = [1, 0, 2].reduce((best, i) => (mid[i].s > mid[best].s + 0.01 ? i : best), 1), rest = mid.filter((_, i) => i !== a);
    return { ...out, accent: mid[a].hsl, lightAccent: rest[0].hsl, darkAccent: rest[1].hsl };
  }
  const bySat = [...mid].sort((a, b) => b.s - a.s);
  if (bySat[0]) out.accent = bySat[0].hsl;
  if (bySat[1]) out.lightAccent = bySat[1].hsl;
  return out;
}

function mulberry32(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default ({ errors }) => {
  const say = (what) => errors.push(`site palette linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const run = (f, x) => { try { return j(f(x)) ?? 'undefined'; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

  for (const [text, want] of [
    ['white, tomato, navy', { white: '0,0%,100%', black: rgbToHsl([0, 0, 128]), accent: rgbToHsl([255, 99, 71]) }],
    ['#123456', null],
    ['rgb(1, 2, 3) hsl(0, 0%, 100%)', before('rgb(1, 2, 3) hsl(0, 0%, 100%)')],
  ]) {
    const got = paletteFromText(text);
    if (j(got) !== j(want)) say(`${j(text)} reads ${j(got)}, want ${j(want)}`);
  }

  // Not a string: read as String() reads it (a Symbol reads as 'Symbol(red)'); an object with no toString, or one that
  // throws, throws as before.
  for (const x of [null, undefined, 0, 1, true, {}, [], ['#fff', '#000'], new String('#264653 #2a9d8f #e9c46a'),
    { toString: () => 'white navy tomato' }, { [Symbol.toPrimitive]: () => 'red blue' }, Symbol('red'), Object.create(null),
    { toString() { throw new RangeError('no text'); } }]) {
    const got = run(paletteFromText, x), want = run(before, x);
    if (got !== want) say(`a ${typeof x} input reads ${got}, want ${want}`);
  }

  // Seeded random text of colour pieces and the characters around them: the same palette (or null) as the regex.
  const pieces = ['rgb(', 'RGB(', 'hsl(', 'HsLa(', 'rgba', 'rgbaa(', ')', '(', '#', '#abc', '#ABCDEF', '#1234567', '#12345678',
    '#123456789', 'abcdef', '2a9d8f', '2a9d8fg', 'tomato', 'navy', 'red', 'white', 'Black', 'xx', 'abcdefghijklmnopqrst',
    'abcdefghijklmnopqrstu', ' ', ',', '-', '1', '9', 'a', 'Z', '_', 'é', 'İ', 'K', 'ſ', '\uD83D', '\uDE00', '\n',
    '0,0%,100%', '255, 99, 71', '50%', 'coolors.co/264653-2a9d8f-e9c46a', '/', '.'];
  const rand = mulberry32(0x5A1E77E);
  let differ = 0, read = 0;
  for (let i = 0; i < 20000; i++) {
    let text = '';
    for (let k = 1 + Math.floor(rand() * 12); k > 0; k--) text += pieces[Math.floor(rand() * pieces.length)];
    const got = run(paletteFromText, text), want = run(before, text);
    if (want !== 'null') read++;
    if (got !== want && differ++ < 5) say(`${j(text)} reads ${got}, want ${want}`);
  }
  if (differ > 5) say(`${differ} random texts read otherwise than before`);
  if (read < 2000) say(`only ${read} of 20,000 random texts read as a palette`);

  const N = 200000;
  for (const [what, text, want] of [
    ['200,000 characters of rgb(', 'rgb('.repeat(N / 4), null],
    ['200,000 characters of " hsla(" with three colours at the end', `${' hsla('.repeat(N / 6)} white navy tomato`, paletteFromText('white navy tomato')],
    ['an rgb( and 200,000 letters a, with no )', `#fff rgb(${'a'.repeat(N)} #000`, before('#fff #000')],
    ['200,000 characters of #', '#'.repeat(N), null],
    ['rgb(1, 100,000 spaces, then 2 3)', `#fff rgb(1${' '.repeat(N / 2)}2 3)`, before('#fff rgb(1 2 3)')],
    ['hsl(1, 100,000 tabs and line breaks, then 2 3)', `#fff hsl(1${'\t\n'.repeat(N / 4)}2 3)`, before('#fff hsl(1 2 3)')],
    ['rgb(1 2 3, 100,000 spaces, then / 1)', `#fff rgb(1 2 3${' '.repeat(N / 2)}/ 1)`, before('#fff rgb(1 2 3 / 1)')],
    ['50,000 colour names', 'red '.repeat(N / 4), null],
  ]) {
    const t = performance.now();
    const got = paletteFromText(text);
    const ms = performance.now() - t;
    if (j(got) !== j(want)) say(`${what} reads ${j(got)}, want ${j(want)}`);
    if (ms > 800) say(`${what} took ${Math.round(ms)} ms`);
  }
};
