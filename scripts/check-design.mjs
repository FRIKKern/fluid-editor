// Block design round trip (T15): read each captured block design rule (fixtures/design.json)
// into our model as the importer does (designOf: only values off their default), render it back
// with designCss, and require the same CSS after collapsing white space. An empty corpus fails. Writes parity/design-check.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { designCss } from '../app/src/render.js';
import { designOf } from './lib/design-read.mjs';
import { hslToRgb, contrast, rgbToHsl } from '../app/src/color-math.js';
import { lockedShuffle } from '../app/src/palette-locks.js';
import { wrapCss } from '../app/src/type-wrap.js';
import { headerFixedCss, scrollBackState } from '../app/src/header-fixed.js';
import { shadowCss } from '../app/src/button-shadow.js';
import { cssProblems } from '../app/src/css-lint.js';
import { checkoutOf, checkoutHref, buyRowHtml } from '../app/src/product-buy.js';
import { listMarkerCss, setListMarker } from '../app/src/list-markers.js';
import { simulate, hardPairs } from '../app/src/palette-cvd.js';
import { fixedOn, fixedStyle } from '../app/src/section-bg-fixed.js';
import { bgFocalStyle } from '../app/src/section-bg-look.js';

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

// Custom CSS's problem list (css-lint.js): an open brace names its line, a missing colon is named, braces in strings and
// comments do not count, and @media holds rules as CSS does.
{
  const want = [['a { color: red;\n', [{ line: 1, text: '{ is never closed' }]], ['a { content: "}" } /* { */', []], ['@media (max-width: 600px) { a { b: c } }', []]];
  for (const [css, list] of want) if (JSON.stringify(cssProblems(css)) !== JSON.stringify(list)) throw new Error(`cssProblems(${JSON.stringify(css)}) gives ${JSON.stringify(cssProblems(css))}`);
  const colon = cssProblems('a { color red }');
  if (colon.length !== 1 || colon[0].line !== 1 || !colon[0].text.includes('needs a colon')) throw new Error(`cssProblems misses a colon: ${JSON.stringify(colon)}`);
  const semi = cssProblems('a {\n  color: red\n  margin: 0;\n}');
  if (JSON.stringify(semi) !== JSON.stringify([{ line: 3, text: 'a declaration before this one needs a semicolon' }])) throw new Error(`cssProblems misses a semicolon: ${JSON.stringify(semi)}`);
}

// A Product's Checkout Link (product-buy.js): the quantity joins the address's own query, a non-https address is refused,
// and the published row is a Buy now link with live quantity buttons.
{
  const link = { pdCheckout: 'https://buy.example.com/abc' };
  if (checkoutHref(link, 3) !== 'https://buy.example.com/abc?quantity=3') throw new Error(`checkoutHref gives ${checkoutHref(link, 3)}`);
  if (checkoutHref({ pdCheckout: 'https://buy.example.com/abc?x=1' }, 1) !== 'https://buy.example.com/abc?x=1&quantity=1') throw new Error('checkoutHref loses the address\'s own query');
  if (JSON.stringify(checkoutOf({ pdCheckout: 'http://x' })) !== JSON.stringify({ error: 'Use an address starting with https://' })) throw new Error('checkoutOf takes an http address');
  const row = buyRowHtml({ id: 'p' }, { ...link, pdCart: true });
  if (!row.includes('<a class="product-buy" href="https://buy.example.com/abc?quantity=1">Buy now</a>') || row.includes('tabindex="-1"') || !row.includes('increase-button')) throw new Error(`buyRowHtml gives ${row}`);
}

// A Text list's marker (list-markers.js): drawn in CSS, circled numbers from the list's own count; the pick is a class on
// that list, Bullet takes it off, and a numbered marker on a bulleted list is refused.
{
  const css = listMarkerCss();
  if (!css.includes('.fe-list-check > li::before') || !/\.fe-list-circled > li::before[^{]*\{[^}]*counter\(list-item\)/.test(css)) throw new Error(`listMarkerCss gives ${css}`);
  const ul = { className: '' };
  if (!setListMarker(ul, 'check') || ul.className !== 'fe-list-check') throw new Error(`setListMarker check gives ${ul.className}`);
  if (!setListMarker(ul, 'bullet') || ul.className !== '') throw new Error(`setListMarker bullet gives ${ul.className}`);
  if (setListMarker(ul, 'circled') !== false || ul.className !== '') throw new Error('setListMarker puts circled numbers on a bulleted list');
}

// Edit Palette's Contrast tab, See as (palette-cvd.js): white stays white; Greyscale gives three equal channels; red reads
// dark to a red-blind eye; a red accent and a green dark accent of like lightness are hard to tell apart green-blind, never typical.
{
  const w = simulate([255, 255, 255], 'deuteranopia'), g = simulate([255, 0, 0], 'greyscale'), p = simulate([255, 0, 0], 'protanopia');
  if (w.join() !== '255,255,255') throw new Error(`simulate white deuteranopia gives ${w}`);
  if (g[0] !== g[1] || g[1] !== g[2]) throw new Error(`simulate red greyscale gives ${g}`);
  if (!(p[0] < 200)) throw new Error(`simulate red protanopia gives ${p}`);
  const v = { white: '0,0%,100%', lightAccent: '200,40%,94%', accent: rgbToHsl([220, 40, 40]), darkAccent: rgbToHsl([40, 140, 40]), black: '0,0%,5%' };
  const d = hardPairs(v, 'deuteranopia');
  if (!d.some(([a, b]) => a === 'accent' && b === 'darkAccent')) throw new Error(`hardPairs deuteranopia gives ${JSON.stringify(d)}`);
  if (hardPairs(v, 'typical').length) throw new Error(`hardPairs typical gives ${JSON.stringify(hardPairs(v, 'typical'))}`);
}

// Background > Image > Fixed (section-bg-fixed.js): on for a picture with the switch; Slow Zoom turns it off; a Video
// background never. The fixed picture keeps its focal point, and only it is marked data-fixed.
{
  if (!fixedOn({ bgImage: 'a.jpg', bgFixed: true })) throw new Error('fixedOn of a fixed picture is false');
  if (fixedOn({ bgImage: 'a.jpg', bgFixed: true, bgZoom: true })) throw new Error('fixedOn with Slow Zoom is true');
  if (fixedOn({ bgKind: 'Video', bgFixed: true })) throw new Error('fixedOn of a Video background is true');
  const s = { bgImage: 'a.jpg', bgFixed: true, bgFocal: [0.2, 0.8] }, st = fixedStyle(s);
  if (!st.includes('position: fixed') || !st.includes('object-position: 20% 80%')) throw new Error(`fixedStyle gives ${st}`);
  if (!bgFocalStyle(s).includes('data-fixed')) throw new Error(`bgFocalStyle of a fixed picture gives ${bgFocalStyle(s)}`);
  if (bgFocalStyle({ bgImage: 'a.jpg', bgFocal: [0.2, 0.8] }).includes('data-fixed')) throw new Error('bgFocalStyle without Fixed marks data-fixed');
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
