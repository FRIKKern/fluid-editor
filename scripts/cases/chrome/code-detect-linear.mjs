// scripts/cases/chrome/code-detect-linear.mjs: the Mode a paste into a new Code block takes (code-detect.js) is read in
// linear time. Comments were cut with /\/\*[\s\S]*?\*\//g, which scanned to the end of the paste from every /* with no
// */ after it; a function was found with function\s*\*?\s*[\w$]*\s*\(, whose three runs of \s* split a long run of
// spaces every way before giving up; and a list mark with /^\s*([-*+]|\d+\.)\s+\S/m, which read a run of blank lines
// again from each of its line starts. 'function' and 3,000 spaces took about 4 s, 100,000 '/* ' about 3 s, 100,000
// blank lines about 4 s. Every paste reads as before: the old detectMode is kept below and a seeded fuzz compares them,
// results and thrown errors.
import { detectMode } from '../../../app/src/code-detect.js';

// detectMode as it was, for the comparison (short pastes only: it is slow on long ones).
const OLD = {
  TAG: /<\/?[a-z][\w-]*(\s[^<>]*)?\/?>|<!doctype\s/i,
  JS: /(^|[\s;{}(])(function\s*\*?\s*[\w$]*\s*\(|(const|let|var)\s+[\w$[{]|import\s+[\w${*'"]|export\s+|return\b|class\s+[\w$]+|(if|for|while|switch)\s*\()|=>|\b(console|document|window)\.\w/m,
  CSS: /(^|\})\s*[^{}\s][^{}]*\{\s*-?[a-z][\w-]*\s*:\s*[^;{}]+/i,
  MD_HEAD: /^#{1,6}\s+\S/m,
  MD_LIST: /^\s*([-*+]|\d+\.)\s+\S/m,
};
function oldDetectMode(text) {
  const t = String(text ?? '').replace(/\/\*[\s\S]*?\*\//g, '').trim();
  if (!t) return null;
  const js = OLD.JS.test(t);
  if (OLD.TAG.test(t)) return t.startsWith('<') || !js ? 'html' : null;
  if (OLD.MD_HEAD.test(t)) return 'markdown';
  if (js) return 'javascript';
  if (OLD.CSS.test(t)) return 'css';
  if (OLD.MD_LIST.test(t)) return 'markdown';
  return null;
}

export default ({ errors }) => {
  const say = (what) => errors.push(`code detect linear: ${what}`);
  const j = (v) => (typeof v === 'string' ? JSON.stringify(v.length > 60 ? `${v.slice(0, 24)}… (${v.length})` : v) : String(typeof v));
  const run = (f, v) => { try { return `= ${f(v)}`; } catch (e) { return `throws ${e?.constructor?.name}: ${e?.message}`; } };

  for (const [text, want] of [
    ['', null], ['/* a */', null], ['/* a */ - b', 'markdown'], ['/*/ - b', null], ['/* a */*/ x', null],
    ['/* a */ /* b', null], ['/* a */ /* b */ const x = 1', 'javascript'], ['/* /* */ - b */ <p>', 'html'],
    ['function f() {}', 'javascript'], ['function  *  gen  (', 'javascript'], ['function*(', 'javascript'],
    ['function**(', null], ['function x y(', null], ['functionx(', 'javascript'], ['function-(', null], ['a\nfunction \n x \n (', 'javascript'],
    ['- a', 'markdown'], ['x\n\n  - a', 'markdown'], ['x - a', null], ['x  * a', 'markdown'], ['x\r12. a', 'markdown'],
    ['x\n12 a', null], ['x\n1.a', null], ['x\n-', null], ['x\n- \n', null], ['x  \n\t+ b', 'markdown'],
    ['# a', 'markdown'], ['<p>a</p>', 'html'], ['a { color: red }', 'css'],
  ]) {
    const got = detectMode(text);
    if (got !== want) say(`detectMode(${j(text)}) is ${got}, want ${want}`);
    const old = oldDetectMode(text);
    if (old !== want) say(`the old detectMode(${j(text)}) is ${old}, want ${want}`);
  }

  // Not a string: read with String() as before, so a Symbol reads as 'Symbol()' and a toString() that throws still throws.
  for (const v of [null, undefined, 0, NaN, false, 12n, Symbol('s'), new String('const x = 1'), { toString: () => '# a' },
    { toString() { throw new RangeError('no'); } }, Object.create(null), ['- a'], () => 1]) {
    const got = run(detectMode, v), want = run(oldDetectMode, v);
    if (got !== want) say(`detectMode of a ${j(v)} ${got}, want ${want}`);
  }

  // Seeded fuzz of short pastes against the old detectMode.
  let seed = 0x2b0dec;
  const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const BITS = [' ', '\t', '\n', '\r', ' ', ' ', ' ', '﻿', '-', '*', '+', '1', '23', '.', '#', '##', 'a', 'x', '/', '/*', '*/',
    '<', '>', '</', '<a', '<!doctype ', '{', '}', ':', ';', '(', ')', 'function', 'function ', 'function*', 'var ', 'class ', 'import ',
    'export ', 'return', 'if', '=>', 'console.log', '$', '_', 'color', '-x'];
  const LIST = [' ', '\t', '\n', '\r', ' ', ' ', '-', '*', '+', '1', '9', '.', 'a', '/*', '*/'];
  let diffs = 0;
  for (let i = 0; i < 40000; i++) {
    const from = i % 2 ? BITS : LIST;
    let text = '';
    for (let k = 1 + Math.floor(rand() * 14); k > 0; k--) text += from[Math.floor(rand() * from.length)];
    const got = run(detectMode, text), want = run(oldDetectMode, text);
    if (got !== want && diffs++ < 5) say(`fuzz: detectMode(${j(text)}) ${got}, the old one ${want}`);
  }
  if (diffs) say(`fuzz: ${diffs} of 40,000 pastes read differently`);

  // Long pastes. Each took seconds before; the budget leaves room for a slow runner.
  const N = 100000, SP = ' '.repeat(3000);
  for (const [what, text, want] of [
    ["'function' and 3,000 spaces", `function${SP}x`, null],
    ["'function x' and 3,000 spaces", `function x${SP}`, null],
    ["'function*' and 3,000 spaces before (", `function*${SP}(`, 'javascript'],
    ["100,000 '/* '", '/* '.repeat(N), null],
    ["100,000 '/* ' and a closed comment", `${'/* '.repeat(N)}*/ - a`, 'markdown'],
    ["100,000 comments then a list", `${'/* a */'.repeat(N)}\n- a`, 'markdown'],
    ['100,000 blank lines', `a${'\n'.repeat(N)}a`, null],
    ["100,000 ' \\n' and a list mark", `a${' \n'.repeat(N)}- a`, 'markdown'],
    ['100,000 lines of one mark', `a${'\n-'.repeat(N)}`, 'markdown'], ['100,000 lines of one mark and no space', `a${'\n-x'.repeat(N)}`, null],
    ['a list mark of 100,000 digits', `a\n${'1'.repeat(N)}`, null],
  ]) {
    const t = performance.now();
    const got = detectMode(text);
    const ms = performance.now() - t;
    if (got !== want) say(`detectMode of ${what} is ${got}, want ${want}`);
    if (ms > 800) say(`detectMode of ${what} took ${Math.round(ms)} ms`);
  }
};
