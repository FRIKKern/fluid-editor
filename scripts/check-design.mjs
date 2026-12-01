// Block design round trip (T15): read each captured block design rule (fixtures/design.json)
// into our model as the importer does (designOf: only values off their default), render it back
// with designCss, and require the same CSS after collapsing white space. An empty corpus fails. Writes parity/design-check.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { designCss } from '../app/src/render.js';
import { designOf } from './lib/design-read.mjs';
import { hslToRgb, contrast } from '../app/src/color-math.js';
import { lockedShuffle } from '../app/src/palette-locks.js';
import { cssProblems } from '../app/src/css-lint.js';

// Custom CSS problems (css-lint.js): an unclosed {, a missing colon, braces in strings and comments, @media nesting.
{
  const same = (text, want) => { const got = JSON.stringify(cssProblems(text)); if (got !== JSON.stringify(want)) throw new Error(`cssProblems(${JSON.stringify(text)}) is ${got}, not ${JSON.stringify(want)}`); };
  same('a { color: red;\n', [{ line: 1, text: '{ is never closed' }]);
  same('a { color red }', [{ line: 1, text: 'color red needs a colon' }]);
  same('a { content: "}" } /* { */', []);
  same('@media (max-width: 600px) { a { b: c } }', []);
  same('a { b: c }\n}', [{ line: 2, text: '} without an opening {' }]);
  same('a {\n  color: red\n  margin: 0;\n}', [{ line: 3, text: 'a declaration before this one needs a semicolon' }]);
  same('a { background: url(x{.png) }\n/* open', [{ line: 2, text: 'unclosed comment' }]);
  same('a { content: "x }\n', [{ line: 1, text: 'unclosed string' }, { line: 1, text: '{ is never closed' }]);
}

// A negative hue is the same color as its turn past 0: -90 is 270.
if (String(hslToRgb('-90,100%,50%')) !== '128,0,255' || String(hslToRgb('270,100%,50%')) !== '128,0,255') throw new Error('hslToRgb does not wrap a negative hue');

// Locked Shuffle (Edit Palette's padlocks): locked colours stay as they are, the rolled ones still read; all five locked gives null.
{
  const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const v = { white: '40,30%,97%', lightAccent: '0,0%,90%', accent: '210,60%,40%', darkAccent: '0,0%,20%', black: '220,30%,8%' };
  const ends = lockedShuffle(v, seeded(5), ['white', 'black']);
  if (!ends || ends.white !== v.white || ends.black !== v.black || contrast(ends.black, ends.white) < 7) throw new Error(`lockedShuffle does not keep locked Light and Dark: ${JSON.stringify(ends)}`);
  if (ends.accent === v.accent || contrast(ends.accent, ends.white) < 3) throw new Error(`lockedShuffle does not roll a readable Accent: ${JSON.stringify(ends)}`);
  const acc = lockedShuffle(v, seeded(9), ['accent']);
  if (!acc || acc.accent !== v.accent || acc.white === v.white) throw new Error(`lockedShuffle with Accent locked is not keepAccent: ${JSON.stringify(acc)}`);
  if (lockedShuffle(v, Math.random, ['white', 'lightAccent', 'accent', 'darkAccent', 'black']) !== null) throw new Error('lockedShuffle with all five locked does not give null');
}

const F = JSON.parse(readFileSync(new URL('../fixtures/design.json', import.meta.url), 'utf8'));
if (!F.rules.length) throw new Error('fixtures/design.json is empty');
const collapse = (s) => s.replace(/\s+/g, ' ').trim();
let pass = 0, own = 0;
const fails = [];
for (const r of F.rules) {
  const design = designOf(r.css);
  if (design) own++;
  const ours = designCss({ id: r.id, ...(design && { design }) });
  if (collapse(ours) === collapse(r.css)) pass++;
  else fails.push({ page: r.page, id: r.id, want: collapse(r.css).slice(0, 200), got: collapse(ours).slice(0, 200) });
}
writeFileSync(new URL('../parity/design-check.json', import.meta.url), JSON.stringify({ check: 'block design round trip', pass, total: F.rules.length, withValues: own, fails: fails.slice(0, 10) }, null, 2) + '\n');
console.log(`Block design round trip: ${pass} of ${F.rules.length} rules match, ${own} with values off their default`);
for (const f of fails.slice(0, 3)) console.log(`  ${f.page} ${f.id}\n    want ${f.want}\n    got  ${f.got}`);
if (pass !== F.rules.length) process.exit(1);
