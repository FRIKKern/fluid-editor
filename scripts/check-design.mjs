// Block design round trip (T15): read each captured block design rule (fixtures/design.json)
// into our model as the importer does (designOf: only values off their default), render it back
// with designCss, and require the same CSS after collapsing white space. An empty corpus fails. Writes parity/design-check.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { designCss } from '../app/src/render.js';
import { designOf } from './lib/design-read.mjs';
import { hslToRgb, contrast, hexToRgb } from '../app/src/color-math.js';
import { lockedShuffle } from '../app/src/palette-locks.js';
import { wrapCss } from '../app/src/type-wrap.js';
import { headerFixedCss, scrollBackState } from '../app/src/header-fixed.js';
import { shadowCss } from '../app/src/button-shadow.js';
import { CSS_COLOR_NAMES, colorFromText } from '../app/src/color-names.js';
import { paletteFromText } from '../app/src/site-palette.js';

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

// Line Breaks (type-wrap.js): Balanced headings write text-wrap: balance for h1 to h4, No lone last word writes pretty for p, Normal writes nothing.
{
  const h = wrapCss({ type: { h: { wrap: 'Balanced' } } }), p = wrapCss({ type: { p: { wrap: 'No lone last word' } } });
  if (!['h1', 'h2', 'h3', 'h4'].every((t) => new RegExp(`(^|[\\s,])${t}[\\s,{][^}]*text-wrap: balance`).test(h)) || h.includes('pretty')) throw new Error(`wrapCss Balanced: ${JSON.stringify(h)}`);
  if (!/(^|\s)p\s*\{[^}]*text-wrap: pretty/.test(p) || p.includes('balance')) throw new Error(`wrapCss No lone last word: ${JSON.stringify(p)}`);
  if (wrapCss({}) !== '' || wrapCss({ type: { h: { wrap: 'Normal' }, p: { wrap: 'Normal' } } }) !== '') throw new Error('wrapCss writes rules for Normal');
}

// Fixed header (header-fixed.js): Basic sticks the header to the top, Off writes nothing; Scroll Back hides it on a
// scroll down, shows it on a scroll up, and always within the header's height of the top.
{
  const basic = headerFixedCss('basic');
  if (!basic.includes('position: sticky') || !basic.includes('top: 0')) throw new Error(`headerFixedCss('basic'): ${JSON.stringify(basic)}`);
  if (headerFixedCss('off') !== '') throw new Error(`headerFixedCss('off') writes rules: ${JSON.stringify(headerFixedCss('off'))}`);
  const cases = [[{ y: 400, shown: true }, 520, 80, false], [{ y: 520, shown: false }, 500, 80, true], [{ y: 60, shown: false }, 70, 80, true]];
  for (const [was, y, h, shown] of cases) {
    const got = scrollBackState(was, y, h);
    if (got?.shown !== shown) throw new Error(`scrollBackState(${JSON.stringify(was)}, ${y}, ${h}) gives ${JSON.stringify(got)}, want shown: ${shown}`);
  }
}

// Button Shadow (button-shadow.js): Soft writes a blurred box-shadow on the type's selectors, None writes nothing,
// Hard is a solid offset (0px blur) in the fill darkened, and with Lift the shadow grows while hovered.
{
  const soft = shadowCss(['.b'], 'Soft', '0,0%,0%'), hard = shadowCss(['.b'], 'Hard', '210,50%,40%');
  if (!soft.includes('.b') || !/box-shadow: \S+ \S+ [1-9]\d*px/.test(soft)) throw new Error(`shadowCss Soft: ${JSON.stringify(soft)}`);
  if (shadowCss(['.b'], 'None', '0,0%,0%') !== '') throw new Error('shadowCss None writes rules');
  if (!/box-shadow: \S+ \S+ 0px color-mix\(in srgb, hsl\(210,50%,40%\)/.test(hard)) throw new Error(`shadowCss Hard: ${JSON.stringify(hard)}`);
  if (hard.includes(':hover') || !shadowCss(['.b'], 'Hard', '210,50%,40%', true).includes('.b:is(:hover, :focus-visible) { box-shadow: 6px 6px 0px')) throw new Error('shadowCss does not grow only with Lift');
}

// CSS colour names in the Hex boxes (color-names.js): all 148 names, case and spaces ignored, grey and gray alike;
// transparent is no swatch colour; hexToRgb still reads only hex, as the oracle does; a pasted list of names is a palette.
{
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  if (Object.keys(CSS_COLOR_NAMES).length !== 148) throw new Error(`CSS_COLOR_NAMES holds ${Object.keys(CSS_COLOR_NAMES).length} names, want 148`);
  if (!same(colorFromText('navy'), [0, 0, 128])) throw new Error(`colorFromText('navy') gives ${JSON.stringify(colorFromText('navy'))}`);
  if (!same(colorFromText('tomato'), [255, 99, 71])) throw new Error(`colorFromText('tomato') gives ${JSON.stringify(colorFromText('tomato'))}`);
  if (!same(colorFromText('Dark Slate Grey'), [47, 79, 79]) || !same(colorFromText('darkslategray'), [47, 79, 79])) throw new Error('colorFromText does not read Dark Slate Grey and darkslategray alike');
  if (!same(colorFromText('#0a0'), [0, 170, 0])) throw new Error('colorFromText no longer reads hex');
  for (const t of ['transparent', 'currentcolor', 'notacolour', '']) if (colorFromText(t) !== null) throw new Error(`colorFromText(${JSON.stringify(t)}) is not null`);
  if (hexToRgb('navy') !== null) throw new Error('hexToRgb reads a colour name');
  const p = paletteFromText('white, tomato, navy');
  if (!p || ['white', 'accent', 'black'].some((k) => !p[k]) || Object.keys(p).length !== 3) throw new Error(`paletteFromText('white, tomato, navy') gives ${JSON.stringify(p)}`);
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
