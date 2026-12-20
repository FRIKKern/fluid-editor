// Block design round trip (T15): read each captured block design rule (fixtures/design.json)
// into our model as the importer does (designOf: only values off their default), render it back
// with designCss, and require the same CSS after collapsing white space. An empty corpus fails. Writes parity/design-check.json.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { designCss } from '../app/src/render.js';
import { keepShape, lockStart } from '../app/src/position-shape.js';
import { designOf } from './lib/design-read.mjs';
import { hslToRgb, contrast, rgbToHsl, hexToRgb } from '../app/src/color-math.js';
import { colorFromText } from '../app/src/color-names.js';
import { paletteFromText } from '../app/src/site-palette.js';
import { lockedShuffle } from '../app/src/palette-locks.js';
import { paletteCss, paletteHexList, paletteJson } from '../app/src/palette-copy.js';
import { VARS, BASE_VARS } from '../app/src/site-style-packs.js';
import { wrapCss } from '../app/src/type-wrap.js';
import { headerFixedCss, scrollBackState } from '../app/src/header-fixed.js';
import { shadowCss } from '../app/src/button-shadow.js';
import { HOVERS, hoverCss } from '../app/src/button-hover.js';
import { iconHtml, iconRowsHtml } from '../app/src/button-icon.js';
import { MORE_ICONS } from '../app/src/button-icons-more.js';
import { styleChanges, changesHtml } from '../app/src/ss-changes.js';
import { cssProblems } from '../app/src/css-lint.js';
import { checkoutOf, checkoutHref, buyRowHtml } from '../app/src/product-buy.js';
import { listMarkerCss, setListMarker } from '../app/src/list-markers.js';
import { simulate, hardPairs } from '../app/src/palette-cvd.js';
import { pixelateInto } from '../app/src/image-redact.js';
import { socialBox, socialNote } from '../app/src/crop-social.js';
import { formatFor, fileEnding } from '../app/src/image-format.js';
import { warmPixel } from '../app/src/image-warmth.js';
import { vignetteFactor, grainAt, edgePixel } from '../app/src/image-vignette.js';
import { presetOf, savePreset, applyPreset, readPresets } from '../app/src/image-presets.js';
import { ADJUST, applyColor, startState, filterPixel } from '../app/src/image-edit.js';
import { FILTER_ORDER } from '../app/src/image-filters.js';
import { MORE_FILTERS } from '../app/src/image-filters-more.js';
import { layoutOf, modal, layoutCss } from '../app/src/promo-layouts.js';
import { promoPopupHtml } from '../app/src/promo-popup.js';
import { labelLineHtml } from '../app/src/line-label.js';
import { lineHtml } from '../app/src/line-style.js';
import { markSize, markSvg } from '../app/src/line-arrows.js';
import { upright, uprightHtml } from '../app/src/line-vertical.js';
import { addBlockMenuHtml } from '../app/src/menus.js';
import { peaksOf, wavePath, waveHtml } from '../app/src/audio-wave.js';
import { audioHtml } from '../app/src/audio-block.js';
import { bgVideoLink, linkedBgHtml } from '../app/src/section-bg-video-link.js';
import { fixedOn, fixedStyle, fixedRowHtml, FIXED_CSS } from '../app/src/section-bg-fixed.js';
import { bgFocalStyle } from '../app/src/section-bg-look.js';
import { viewTransitionCss, sameSiteLink } from '../app/src/view-transitions.js';
import { fadeWanted, swapWithFade } from '../app/src/onefile-fade.js';
import { printOn, printButtonHtml, printCss } from '../app/src/menu-print.js';
import { qrMatrix, qrSvg, printAddress } from '../app/src/print-qr.js';
import { siteStylesHead } from '../app/src/site-style-packs.js';
import { CALLOUTS, calloutOf, calloutCss, calloutHtml } from '../app/src/text-callout.js';
import { MORE_CALLOUTS } from '../app/src/callout-more.js';
import { contrastOf } from '../app/src/theme-rows.js';
import { canWebp, smaller, webpNote } from '../app/src/export-webp.js';
import { shrinkNote } from '../app/src/export-shrink.js';
import { usedStyles, keepRule, keptRules, stylesNote } from '../app/src/export-font-weights.js';
import { stopsOf, addStop, moveStop, removeStop, stopsCss } from '../app/src/shape-gradient-stops.js';
import { gradientCss, gradientSvg } from '../app/src/shape-gradient.js';
import { colsAt, fillCss } from '../app/src/text-columns-more.js';
import { columnsCss, columnsRows } from '../app/src/text-columns.js';
import { dropStyleCss, dropPalette } from '../app/src/drop-cap-style.js';
import { dropCapCss, dropCapRows } from '../app/src/drop-cap.js';
import { stripTimes, nearestIndex, frameStep } from '../app/src/frame-strip.js';
import { stepFromHash, stepHash } from '../app/src/form-step-history.js';
import { FORM_STEPS_SCRIPT } from '../app/src/form-steps.js';
import { needsWrap, wrapPref } from '../app/src/code-wrap.js';
import { CODE_COPY_SCRIPT } from '../app/src/code-copy.js';

// Export tries pictures as WebP (export-webp.js): the smaller data: address wins either way round; a canvas that hands back
// PNG for 'image/webp' cannot write it; the note names the count and the bytes, and shrinkNote carries it.
{
  const w = 'data:image/webp;base64,AAAA', j = 'data:image/jpeg;base64,AAAAAAAA';
  if (smaller(w, j) !== w || smaller('data:image/webp;base64,AAAAAAAA', 'data:image/jpeg;base64,AAAA') !== 'data:image/jpeg;base64,AAAA' || smaller(null, j) !== j) throw new Error('smaller does not keep the smaller picture');
  if (canWebp({ toDataURL: () => 'data:image/png;base64,x' }) !== false || canWebp({ toDataURL: () => 'data:image/webp;base64,x' }) !== true) throw new Error('canWebp does not read the type the canvas gives back');
  const note = webpNote({ webp: 2, before: 4e6, after: 1.5e6 });
  if (note !== ', 2 pictures as WebP: 4.0 MB to 1.5 MB' || webpNote({ webp: 0, before: 1, after: 1 }) !== '') throw new Error(`webpNote gives ${note}`);
  if (!shrinkNote({ count: 0, before: 0, after: 0, webp: 2, webpBefore: 4e6, webpAfter: 1.5e6 }).includes(note)) throw new Error('shrinkNote leaves out the WebP note');
}

// Export puts in only the font styles the page uses (export-font-weights.js): usedStyles reads each family's weights and
// italics from the page's CSS, its regular 400 always kept; keepRule drops a service rule of a weight the page never asks
// for; a family left with no rule keeps them all; the note counts the styles kept and the bytes spared.
{
  const used = usedStyles('<style>h1{font-family:Poppins;font-weight:500}p{font-family:Poppins}em{font-style:italic}</style>');
  if (JSON.stringify(used) !== JSON.stringify({ Poppins: ['400', '400i', '500'] })) throw new Error(`usedStyles gives ${JSON.stringify(used)}`);
  const face = (w) => `@font-face{font-family:'Poppins';font-style:normal;font-weight:${w};src:url(a)}`;
  if (keepRule(face(700), { Poppins: ['400', '500'] }) !== false || keepRule(face(500), { Poppins: ['400', '500'] }) !== true) throw new Error('keepRule does not keep only the weights used');
  if (keepRule(face('100 900'), { Poppins: ['500'] }) !== true || keepRule(face(700), { Lato: ['400'] }) !== true) throw new Error('keepRule drops a weight range in use or a family the page does not name');
  const inline = usedStyles('<p style="font-family:&quot;Open Sans&quot;;font-weight:600">a <strong>b</strong></p>');
  if (JSON.stringify(inline) !== JSON.stringify({ 'Open Sans': ['400', '600', '700'] })) throw new Error(`usedStyles of an inline style gives ${JSON.stringify(inline)}`);
  if (keptRules([face(700), face(800)], { Poppins: ['400'] }).length !== 2) throw new Error('keptRules leaves a family with no rule');
  const note = stylesNote(3, 8, 412000);
  if (note !== ', fonts: 3 of 8 styles kept (412 KB less)' || stylesNote(4, 4, 0) !== '') throw new Error(`stylesNote gives ${note}`);
}

// A section's Fixed background (section-bg-fixed.js): on for an Image picture, off under Slow Zoom and for a Video; the
// section's rule fills the window from the focal point; the picture is marked data-fixed only with the switch; site.css clips it.
{
  const sec = { id: 's1', bgImage: 'a.jpg', bgFixed: true, bgFocal: [0.2, 0.8] }, css = fixedStyle(sec);
  if (fixedOn({ bgImage: 'a.jpg', bgFixed: true }) !== true || fixedOn({ bgImage: 'a.jpg', bgFixed: true, bgZoom: true }) !== false || fixedOn({ bgKind: 'Video', bgFixed: true }) !== false) throw new Error('fixedOn is not on for an Image picture alone, or stays on under Slow Zoom');
  if (!css.includes('position: fixed') || !css.includes('object-position: 20% 80%') || !css.includes('(hover: hover)')) throw new Error(`fixedStyle gives ${css}`);
  if (!bgFocalStyle(sec).includes('data-fixed') || bgFocalStyle({ bgImage: 'a.jpg', bgFocal: [0.2, 0.8] }).includes('data-fixed')) throw new Error(`bgFocalStyle gives ${bgFocalStyle(sec)}`);
  if (!fixedRowHtml({ ...sec, bgZoom: {} }).includes('disabled') || !fixedRowHtml(sec).includes('checked')) throw new Error('fixedRowHtml does not turn Fixed off under Slow Zoom');
  if (!readFileSync(new URL('../app/src/site.css', import.meta.url), 'utf8').includes(FIXED_CSS)) throw new Error("site.css does not hold FIXED_CSS");
}

// The Text callouts after Success (callout-more.js): Question, Important, Example and Quote follow Success, no key twice;
// Important draws its icon and name; each kind's title and words read at 4.5 or more on its tint; Quote has no title by default.
{
  const keys = CALLOUTS.map(([k]) => k), at = keys.indexOf('success');
  if (keys.slice(at + 1, at + 5).join() !== 'question,important,example,quote' || new Set(keys).size !== keys.length) throw new Error(`CALLOUTS keys: ${keys.join()}`);
  const imp = calloutHtml({ id: 't1', type: 'text', design: { callout: 'important' } }, '<div class="sqs-html-content"><p>x</p></div>');
  if (!imp.includes(MORE_CALLOUTS.find(([k]) => k === 'important')[3]) || !imp.includes('<span>Important</span>') || !imp.includes('role="note"') || !imp.includes('aria-roledescription="Important"')) throw new Error(`calloutHtml Important gives ${imp.slice(0, 400)}`);
  const rgbOf = (c) => ({ rgb: c.match(/[\d.]+/g).map(Number) });
  for (const k of ['question', 'important', 'example', 'quote']) {
    const css = calloutCss(undefined, k), title = contrastOf(rgbOf(css.title), rgbOf(css.bg), {}), ink = contrastOf(rgbOf(css.ink), rgbOf(css.bg), {});
    if (!(title >= 4.5 && ink >= 4.5)) throw new Error(`calloutCss ${k}: title ${title.toFixed(2)}, words ${ink.toFixed(2)} on its tint`);
  }
  if (calloutOf({ callout: 'quote' }).title !== '' || calloutOf({ callout: 'quote', calloutTitle: 'Said' }).title !== 'Said') throw new Error('Quote has a title by default, or drops a typed one');
  const q = calloutHtml({ id: 't2', type: 'text', design: { callout: 'quote' } }, '');
  if (q.includes('<span>') || !q.includes('aria-label="Quote"') || q.includes('aria-labelledby')) throw new Error(`calloutHtml Quote gives ${q.slice(0, 400)}`);
}

// A Line with words in it (line-label.js): a separator named by them, a line piece each side, one after Left words; words escaped; no words, the plain rule.
{
  const or = labelLineHtml({ id: 'l1', lineLabel: 'OR', thickness: 2 }), left = labelLineHtml({ id: 'l1', lineLabel: 'OR', lineLabelAt: 'left' });
  const parts = (h) => h.split('fe-line-part').length - 1, label = '<span class="fe-line-label">OR</span>';
  if (!or.includes('role="separator" aria-label="OR"') || parts(or) !== 2 || !or.includes(label)) throw new Error(`labelLineHtml OR: ${or}`);
  if (parts(left) !== 1 || left.indexOf(label) > left.indexOf('fe-line-part')) throw new Error(`labelLineHtml Left: ${left}`);
  if (!labelLineHtml({ lineLabel: '<b>' }).includes('&lt;b&gt;') || labelLineHtml({ lineLabel: '<b>' }).includes('<b>')) throw new Error('labelLineHtml does not escape its words');
  if (lineHtml({ thickness: 1 }) !== '<hr>' || lineHtml({ thickness: 1, lineLabel: 'OR' }) !== labelLineHtml({ thickness: 1, lineLabel: 'OR' })) throw new Error('lineHtml with no words is not the plain rule, or with words not the labelled line');
}

// A Line's end marks (line-arrows.js): an arrow three thicknesses, never under 8px; an End Arrow draws a mark path in the
// svg line, short by its length, even at 1px; no marks, the plain rule; a Dot's radius follows the thickness; None draws nothing.
{
  if (markSize(1) !== 8 || markSize(4) !== 12) throw new Error(`markSize gives ${markSize(1)} and ${markSize(4)}`);
  const arrow = lineHtml({ thickness: 2, lineEnd: 'arrow' });
  if (arrow === '<hr>' || !arrow.includes('fe-line-mark') || !/<path /.test(arrow) || !arrow.includes('width:calc(100% - 8px)')) throw new Error(`lineHtml with an End Arrow: ${arrow}`);
  if (lineHtml({ thickness: 1 }) !== '<hr>' || lineHtml({ thickness: 1, lineEnd: 'arrow' }) === '<hr>') throw new Error('a 1px line with no marks is not the plain rule, or with an arrow is');
  const dot = markSvg('dot', 'end', { thickness: 3 });
  if (!/<circle [^>]*r="3"/.test(dot) || markSvg('none', 'start', { thickness: 3 }) !== '') throw new Error(`markSvg Dot gives ${dot}, None ${markSvg('none', 'start', { thickness: 3 })}`);
}

// An Audio block's waveform (audio-wave.js): the loudest sample of each stretch, scaled to 1, silence zeros; a bar per peak,
// centred; no peaks no waveform, one peak an svg with one path; the player draws it round its seek input only with a file.
{
  const two = peaksOf(Float32Array.from([0, 0.5, -1, 0.25]), 2), quiet = peaksOf(new Float32Array(10), 5);
  if (String(two) !== '0.5,1' || quiet.length !== 5 || quiet.some((p) => p !== 0)) throw new Error(`peaksOf gives ${two} and ${quiet}`);
  if (wavePath([1, 0.5], 4, 10) !== 'M0 0h1v10h-1zM2 2.5h1v5h-1z') throw new Error(`wavePath gives ${wavePath([1, 0.5], 4, 10)}`);
  const one = waveHtml({ auPeaks: [0.5] });
  if (waveHtml({ auPeaks: [] }) !== '' || waveHtml({}) !== '' || !one.includes('<svg') || (one.match(/<path /g) || []).length !== 1) throw new Error(`waveHtml gives ${one}`);
  const sp = { auSrc: 'data:audio/mpeg;base64,AA', auLength: 3, auPeaks: [0.5, 1] };
  if (!/class="audio-wave-box"><input type="range" class="audio-seek"/.test(audioHtml({ sp })) || audioHtml({ sp: { ...sp, auSrc: '' } }).includes('audio-wave') || audioHtml({ sp: { ...sp, auPeaks: undefined } }).includes('audio-wave')) throw new Error('audioHtml does not draw the waveform round the seek input only for a file with peaks');
}

// An upright Line (line-vertical.js): an svg line from the top to the bottom, dashed as asked; lineHtml hands it over, a plain
// line stays the 1px rule; a line one column wide that the phone stack lays full width is drawn Across on phones;
// Add Block finds it by search, with no tile of its own.
{
  if (upright({ lineDir: 'upright' }, 'desktop') !== true || upright({}, 'desktop') !== false) throw new Error('upright does not follow lineDir');
  const up = { id: 'l1', lineDir: 'upright', lineStyle: 'dashed' }, h = uprightHtml(up);
  if (!/<line [^>]*y1="0"[^>]*y2="100%"[^>]*stroke-dasharray="/.test(h)) throw new Error(`uprightHtml: ${h}`);
  if (!lineHtml(up).includes('fe-line-upright') || lineHtml({ id: 'l2' }) !== '<hr>' || lineHtml({ id: 'l2' }, 'desktop') !== '<hr>') throw new Error('lineHtml does not hand an upright line over, or a plain line is not the 1px rule');
  const stacked = { ...up, layout: { desktop: { area: [1, 5, 5, 6] }, mobile: { area: [1, 2, 5, 10] } } };
  if (upright(stacked, 'mobile') || !upright({ ...stacked, layout: { ...stacked.layout, mobile: { area: [1, 2, 5, 3] } } }, 'mobile')) throw new Error('upright on phones does not follow the phone size');
  if (lineHtml(stacked, 'mobile').includes('fe-line-upright') || !lineHtml(stacked).includes('fe-line-phone')) throw new Error('a stacked upright line is not drawn Across on phones');
  const types = [['Line'], ['Upright Line']], tiles = (q) => [...addBlockMenuHtml(types, q).matchAll(/data-add="([^"]+)"/g)].map((m) => m[1]).join();
  if (tiles('') !== 'Line' || tiles('vert') !== 'Upright Line' || tiles('line') !== 'Line') throw new Error(`Add Block's Upright Line: ${tiles('')} / ${tiles('vert')} / ${tiles('line')}`);
}

// A negative hue is the same color as its turn past 0: -90 is 270.
if (String(hslToRgb('-90,100%,50%')) !== '128,0,255' || String(hslToRgb('270,100%,50%')) !== '128,0,255') throw new Error('hslToRgb does not wrap a negative hue');

// CSS colour names in the Hex boxes (color-names.js): case and spaces do not count, transparent is no colour, hexToRgb stays hex only;
// a pasted list of names fills the palette as a hex list does.
{
  const got = (t) => JSON.stringify(colorFromText(t));
  if (got('navy') !== '[0,0,128]' || got('Dark Slate Grey') !== '[47,79,79]' || got('darkslategray') !== '[47,79,79]') throw new Error(`colorFromText names: navy ${got('navy')}, Dark Slate Grey ${got('Dark Slate Grey')}`);
  if (colorFromText('transparent') !== null || colorFromText('currentcolor') !== null || hexToRgb('navy') !== null) throw new Error('colorFromText takes transparent, or hexToRgb takes a name');
  if (got('#abc') !== '[170,187,204]') throw new Error(`colorFromText #abc gives ${got('#abc')}`);
  const p = paletteFromText('white, tomato, navy');
  if (!p || Object.keys(p).length !== 3 || p.white !== '0,0%,100%' || p.black !== rgbToHsl([0, 0, 128]) || p.accent !== rgbToHsl([255, 99, 71])) throw new Error(`paletteFromText names: ${JSON.stringify(p)}`);
}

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

// Edit Palette's Copy (palette-copy.js): the demo palette as CSS variables, a hex list light to dark and JSON; the hex list
// pasted back into the Hex box gives the same five colours.
{
  const v = Object.fromEntries(VARS.map((k, i) => [k, BASE_VARS[i]]));
  const css = paletteCss(v), list = paletteHexList(v), lines = list.split('\n'), json = JSON.parse(paletteJson(v));
  if (!css.startsWith(':root {') || !css.includes('--accent: #') || (css.match(/--[a-z-]+: #[0-9a-f]{6};/g) || []).length !== 5) throw new Error(`paletteCss: ${css}`);
  if (lines.length !== 5 || !lines.every((l) => /^#[0-9A-F]{6} /.test(l)) || !lines[0].endsWith(' Light') || !lines[4].endsWith(' Dark')) throw new Error(`paletteHexList: ${list}`);
  if (Object.keys(json).join() !== 'light,lightAccent,accent,darkAccent,dark' || !Object.values(json).every((h) => /^#[0-9a-f]{6}$/.test(h))) throw new Error(`paletteJson: ${JSON.stringify(json)}`);
  const hexes = (p) => Object.values(p).map((c) => String(hslToRgb(c))).sort().join(' ');
  const back = paletteFromText(list);
  if (!back || Object.keys(back).length !== 5 || hexes(back) !== hexes(Object.fromEntries(Object.keys(json).map((k, i) => [k, v[['white', 'lightAccent', 'accent', 'darkAccent', 'black'][i]]])))) throw new Error(`paletteFromText(paletteHexList) does not give the five colours back: ${JSON.stringify(back)}`);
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

// Button Hover, five more (button-hover-more.js): listed after Fill from left with no name twice; Glow grows a shadow
// while hovered or focused, Underline slide scales its line in, each new one has a reduced-motion rule; Wobble writes nothing.
{
  const c = { bg: '#123456', sweep: '#000', over: '#fff' }, at = HOVERS.indexOf('Fill from left');
  if (at < 0 || HOVERS.indexOf('Shine') <= at || HOVERS.indexOf('Glow') <= at || new Set(HOVERS).size !== HOVERS.length) throw new Error(`HOVERS: ${JSON.stringify(HOVERS)}`);
  const glow = hoverCss(['.btn'], 'Glow', c);
  if (!glow.includes(':focus-visible') || !glow.includes('box-shadow')) throw new Error(`hoverCss Glow: ${JSON.stringify(glow)}`);
  if (!hoverCss(['.btn'], 'Underline slide', c).includes('scaleX')) throw new Error('hoverCss Underline slide has no scaleX');
  for (const n of ['Underline slide', 'Shine', 'Outline fill', 'Glow', 'Nudge']) if (!hoverCss(['.btn'], n, c).includes('prefers-reduced-motion')) throw new Error(`hoverCss ${n} has no prefers-reduced-motion rule`);
  if (hoverCss(['.btn'], 'Wobble', c) !== '') throw new Error('hoverCss Wobble writes rules');
}

// Button icons (button-icon.js, button-icons-more.js): Cart draws an svg before the words, a name this build does not know
// draws nothing, the nine more keys are unique and none of the first five, and the picker marks the one picked.
{
  const cart = iconHtml({ btnIcon: 'cart', btnIconAt: 'before' }, 'before');
  if (!cart.includes('fe-btn-icon') || !cart.includes('<path') || !cart.includes('aria-hidden="true"')) throw new Error(`iconHtml cart: ${cart}`);
  if (iconHtml({ btnIcon: 'nope', btnIconAt: 'before' }, 'before') !== '') throw new Error('iconHtml draws an unknown icon');
  const keys = MORE_ICONS.map(([k]) => k), first = ['arrow', 'download', 'email', 'phone', 'link'];
  if (keys.length !== 9 || new Set(keys).size !== keys.length || keys.some((k) => first.includes(k))) throw new Error(`MORE_ICONS keys: ${keys}`);
  const rows = iconRowsHtml({ icon: 'heart' }), on = rows.match(/<button[^>]*aria-checked="true"[^>]*>/g) || [];
  if (on.length !== 2 || !on.some((b) => b.includes('aria-label="Heart"')) || !on.some((b) => b.includes('data-btn-icon-at="after"'))) throw new Error(`iconRowsHtml heart: ${on}`);
  if (!iconRowsHtml({ icon: 'nope' }).includes('aria-checked="true" tabindex="0" aria-label="None"') || iconRowsHtml({ icon: 'nope' }).includes('data-btn-icon-at')) throw new Error('iconRowsHtml with an unknown icon');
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
  // Scout 9's slice 7: a rule the browser drops is named, asked of supports (CSS.supports in a browser; a stand-in here that
  // knows color and margin). Custom and vendor names, var() and @font-face's descriptors are not asked; an empty value is named.
  const known = { color: ['red', '#c00', 'inherit'], margin: ['0', 'inherit'] }, supports = (p, v) => !!known[p]?.includes(v);
  const dropped = [
    ['h1 { colr: #c00; }', [{ line: 1, text: 'colr is not a CSS property' }]],
    ['h1 {\n  color: notacolor;\n}', [{ line: 2, text: 'notacolor is not a value color takes' }]],
    ['h1 { color: red !important; margin: 0 }', []],
    ['h1 { color: var(--x); --y: 1; -webkit-foo: 2 }', []],
    ['@font-face { font-family: X; src: url(a.woff) }', []],
    ['@media (max-width: 1px) {\n  h1 { colr: red }\n}', [{ line: 2, text: 'colr is not a CSS property' }]],
    ['a { color: }', [{ line: 1, text: 'color needs a value' }]],
  ];
  for (const [css, list] of dropped) if (JSON.stringify(cssProblems(css, supports)) !== JSON.stringify(list)) throw new Error(`cssProblems(${JSON.stringify(css)}, supports) gives ${JSON.stringify(cssProblems(css, supports))}`);
  if (cssProblems('h1 { colr: #c00; }').length) throw new Error('cssProblems asks for property names with no CSS.supports to ask');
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

// Markup's Blur box (image-redact.js): a 4 by 4 picture, left half black and right half white. One 4 px square over it all
// is the rounded average grey; a box from (2, 2) running off the picture leaves (0, 0) as it was; a zero width box changes nothing.
{
  const pic = () => { const px = new Uint8ClampedArray(64); for (let i = 0; i < 16; i++) px.set((i % 4) < 2 ? [0, 0, 0, 255] : [255, 255, 255, 255], i * 4); return px; };
  const all = pixelateInto(pic(), 4, 4, [0, 0, 4, 4], 4);
  for (let i = 0; i < 16; i++) if (String([...all.slice(i * 4, i * 4 + 3)]) !== '128,128,128') throw new Error(`pixelateInto whole picture gives pixel ${i} ${[...all.slice(i * 4, i * 4 + 4)]}`);
  const part = pixelateInto(pic(), 4, 4, [2, 2, 10, 10], 2);
  if (String([...part.slice(0, 4)]) !== '0,0,0,255') throw new Error(`pixelateInto [2, 2, 10, 10] changes pixel (0, 0): ${[...part.slice(0, 4)]}`);
  if (String(pixelateInto(pic(), 4, 4, [1, 1, 0, 3], 2)) !== String(pic())) throw new Error('pixelateInto a zero width box changes the picture');
}

// Edit image's Social sizes (crop-social.js): Instagram post on a 4000 by 3000 picture is a 4:5 box in pixels, X header on
// a square one a 3:1 box; a crop smaller than the size says what it will be saved at, a large enough one says nothing.
{
  const [, , w, h] = socialBox('Instagram post', 4000, 3000), [, , xw, xh] = socialBox('X header', 1500, 1500);
  if (Math.abs((w * 4000) / (h * 3000) - 0.8) > 0.01) throw new Error(`socialBox Instagram post on 4000 x 3000 gives ${(w * 4000) / (h * 3000)}`);
  if (Math.abs((xw * 1500) / (xh * 1500) - 3) > 0.01) throw new Error(`socialBox X header on 1500 x 1500 gives ${(xw * 1500) / (xh * 1500)}`);
  if (!socialNote('Instagram post', [820, 1025]).includes('will be saved at 820 x 1025')) throw new Error(`socialNote Instagram post [820, 1025] gives '${socialNote('Instagram post', [820, 1025])}'`);
  if (socialNote('Instagram post', [2000, 2500]) !== '') throw new Error(`socialNote Instagram post [2000, 2500] gives '${socialNote('Instagram post', [2000, 2500])}'`);
}

// Edit image's Warmth and Tint (image-warmth.js): 0 and 0 change nothing; Warmth 100 makes grey warmer, red up and blue
// down; black stays black and white keeps its blue when cooled; Tint -100 lifts green. applyColor with Warmth 100 warms grey.
{
  const same = (a, b) => String(a.map(Math.round)) === String(b);
  const grey = warmPixel(128, 128, 128, 100, 0);
  if (!same(warmPixel(128, 128, 128, 0, 0), [128, 128, 128])) throw new Error(`warmPixel 0, 0: ${warmPixel(128, 128, 128, 0, 0)}`);
  if (!(grey[0] > 128 && grey[1] === 128 && grey[2] < 128)) throw new Error(`warmPixel grey, Warmth 100: ${grey}`);
  if (!same(warmPixel(0, 0, 0, 100, 0), [0, 0, 0])) throw new Error(`warmPixel black, Warmth 100: ${warmPixel(0, 0, 0, 100, 0)}`);
  if (warmPixel(255, 255, 255, -100, 0)[2] !== 255) throw new Error(`warmPixel white, Warmth -100: ${warmPixel(255, 255, 255, -100, 0)}`);
  if (!(warmPixel(100, 100, 100, 0, -100)[1] > 100)) throw new Error(`warmPixel Tint -100: ${warmPixel(100, 100, 100, 0, -100)}`);
  const st = startState(), px = new Uint8ClampedArray([128, 128, 128, 255]);
  st.adjust.Warmth = 100;
  applyColor(px, 1, 1, st, 1);
  if (!(px[0] > 128 && px[1] === 128 && px[2] < 128)) throw new Error(`applyColor Warmth 100 on grey: ${[...px]}`);
}

// Edit image's Vignette and Grain (image-vignette.js): at -100 the middle is untouched and a corner more than halfway to
// black; half toward black halves grey; the grain is the same on every call and none at 0; the rows follow Tint;
// applyColor at Vignette -100 draws a 9 by 9 grey's corner darker than its middle.
{
  if (vignetteFactor(50, 50, 100, 100, -100) !== 1) throw new Error(`vignetteFactor middle: ${vignetteFactor(50, 50, 100, 100, -100)}`);
  if (!(vignetteFactor(0, 0, 100, 100, -100) < 0.5)) throw new Error(`vignetteFactor corner: ${vignetteFactor(0, 0, 100, 100, -100)}`);
  if (!(vignetteFactor(0, 0, 100, 100, 100) > 1)) throw new Error(`vignetteFactor corner at 100: ${vignetteFactor(0, 0, 100, 100, 100)}`);
  if (String(edgePixel(200, 200, 200, 0.5)) !== '100,100,100') throw new Error(`edgePixel 0.5: ${edgePixel(200, 200, 200, 0.5)}`);
  if (grainAt(10, 7, 50) !== grainAt(10, 7, 50) || grainAt(10, 7, 0) !== 0) throw new Error(`grainAt: ${grainAt(10, 7, 50)} ${grainAt(10, 7, 0)}`);
  const names = ADJUST.map(([n]) => n), at = names.indexOf('Tint');
  if (names[at + 1] !== 'Vignette' || names[at + 2] !== 'Grain') throw new Error(`ADJUST after Tint: ${names.slice(at)}`);
  const st = startState(), px = new Uint8ClampedArray(9 * 9 * 4).fill(128);
  st.adjust.Vignette = -100;
  applyColor(px, 9, 9, st, 9);
  if (!(px[0] < px[(4 * 9 + 4) * 4] && px[(4 * 9 + 4) * 4] === 128)) throw new Error(`applyColor Vignette -100: corner ${px[0]}, middle ${px[(4 * 9 + 4) * 4]}`);
}

// Edit image's six more filters (image-filters-more.js): three curves of 33 points each, never falling, within 0 to 255;
// Noir is black and white, Faded lifts black, Golden Hour warms grey; the tiles follow Frieze with no name twice.
{
  for (const [n, f] of Object.entries(MORE_FILTERS)) {
    if (f.curves?.length !== 3 || f.curves.some((t) => t.length !== 33 || t.some((v, i) => !Number.isInteger(v) || v < 0 || v > 255 || (i && v < t[i - 1])))) throw new Error(`MORE_FILTERS ${n} curves are not three rising 33-point curves within 0 to 255`);
  }
  const noir = filterPixel('Noir', 200, 40, 40), faded = filterPixel('Faded', 0, 0, 0), gold = filterPixel('Golden Hour', 128, 128, 128);
  if (!(noir[0] === noir[1] && noir[1] === noir[2])) throw new Error(`filterPixel Noir on red gives ${noir}`);
  if (!faded.every((v) => v > 20)) throw new Error(`filterPixel Faded on black gives ${faded}`);
  if (!(gold[0] > gold[2])) throw new Error(`filterPixel Golden Hour on grey gives ${gold}`);
  if (!(FILTER_ORDER.indexOf('Matte') > FILTER_ORDER.indexOf('Frieze') && FILTER_ORDER.indexOf('Frieze') > 0) || new Set(FILTER_ORDER).size !== FILTER_ORDER.length) throw new Error(`FILTER_ORDER gives ${FILTER_ORDER}`);
}

// Edit image's Format (image-format.js): Automatic is a JPEG at 0.88, or a PNG when a pixel is see-through; WebP where the
// browser cannot write it falls back to Automatic and says so; the Alternate Filename takes the type's ending.
{
  const got = (...a) => JSON.stringify(formatFor(...a));
  if (got({ format: 'Automatic' }, false, true) !== '{"type":"image/jpeg","quality":0.88}') throw new Error(`formatFor Automatic gives ${got({ format: 'Automatic' }, false, true)}`);
  if (formatFor({ format: 'Automatic' }, true, true).type !== 'image/png') throw new Error(`formatFor Automatic see-through gives ${got({ format: 'Automatic' }, true, true)}`);
  const fb = formatFor({ format: 'WebP', quality: 'Low' }, true, false);
  if (fb.type !== formatFor({ format: 'Automatic' }, true, false).type || fb.fallback !== true) throw new Error(`formatFor WebP without WebP gives ${JSON.stringify(fb)}`);
  if (got({ format: 'WebP', quality: 'Low' }, false, true) !== '{"type":"image/webp","quality":0.65}' || formatFor({ format: 'JPEG' }, true, true).flattened !== true) throw new Error(`formatFor WebP Low gives ${got({ format: 'WebP', quality: 'Low' }, false, true)}`);
  if (fileEnding('photo.png', 'image/webp') !== 'photo.webp' || fileEnding('a.b', 'image/jpeg') !== 'a.jpg') throw new Error(`fileEnding gives ${fileEnding('photo.png', 'image/webp')}, ${fileEnding('a.b', 'image/jpeg')}`);
}

// Edit image's Presets (image-presets.js): a preset keeps Adjust, Filter and Strength, never the crop; saving a name in use
// replaces it, newest first; applying sets only the sliders there are now, the crop stays; a broken or refusing store is none.
{
  const p = presetOf({ adjust: { Brightness: 20, Contrast: 0 }, filter: 'Mono', strength: 80, box: [0, 0, 1, 1] }, 'Warm');
  if (JSON.stringify(p) !== '{"name":"Warm","adjust":{"Brightness":20,"Contrast":0},"filter":"Mono","strength":80}') throw new Error(`presetOf gives ${JSON.stringify(p)}`);
  const list = savePreset([{ name: 'Cool', adjust: {} }, { name: 'Warm', adjust: { Brightness: 5 } }], { ...p, adjust: { Brightness: 30 } });
  if (list.length !== 2 || list[0].name !== 'Warm' || list[0].adjust.Brightness !== 30 || list[1].name !== 'Cool') throw new Error(`savePreset of a second Warm gives ${JSON.stringify(list)}`);
  if (savePreset(Array.from({ length: 20 }, (_, i) => ({ name: `P${i}` })), { name: 'New' }).length !== 20) throw new Error('savePreset keeps more than 20');
  const st = startState();
  st.box = [0.1, 0.2, 0.5, 0.5]; st.adjust.Contrast = 40;
  applyPreset(st, { adjust: { Brightness: 20, Gone: 5 } });
  if (st.adjust.Brightness !== 20 || st.adjust.Contrast !== 0 || 'Gone' in st.adjust || JSON.stringify(st.box) !== '[0.1,0.2,0.5,0.5]') throw new Error(`applyPreset gives ${JSON.stringify(st)}`);
  const store = (v) => ({ getItem: () => v, setItem() {} });
  if (readPresets(store('{oops')).length || readPresets(store('{"name":"x"}')).length || readPresets({ getItem() { throw new Error('refused'); } }).length) throw new Error('a broken or refusing preset store is not none');
}

// The Promotional Pop-up's Layout (promo-layouts.js): a known layout is kept, an odd one is the Card; Card and Full screen are
// modal, Side panel and Bar are not; a Side panel turns into a bottom sheet on phones; a Bar is a region without aria-modal.
{
  if (layoutOf({ layout: 'side' }) !== 'side' || layoutOf({ layout: 'odd' }) !== 'card' || layoutOf({}) !== 'card') throw new Error(`layoutOf side gives ${layoutOf({ layout: 'side' })}, odd gives ${layoutOf({ layout: 'odd' })}`);
  if (modal('full') !== true || modal('card') !== true || modal('bar') !== false || modal('side') !== false) throw new Error('modal: Card and Full screen hold the page, Side panel and Bar do not');
  const css = layoutCss();
  if (!css.includes('.fe-promo-side') || !/@media \(max-width:767px\)\{\.fe-promo-side\{inset:auto 0 0 0/.test(css)) throw new Error('layoutCss has no Side panel, or no 767px rule making it a bottom sheet');
  const bar = promoPopupHtml({ promoPopup: { on: true, title: 'Sale', layout: 'bar' } });
  if (!bar.includes('role="region"') || bar.includes('aria-modal') || bar.includes('class="fe-promo-shade"') || !bar.includes('class="fe-promo fe-promo-bar"')) throw new Error('a Bar pop-up is not a region without aria-modal and shade');
  const card = promoPopupHtml({ promoPopup: { on: true, title: 'Sale' } });
  if (!card.includes('role="dialog" aria-modal="true"') || !card.includes('class="fe-promo-shade"') || !card.includes('class="fe-promo fe-promo-card"')) throw new Error('a Card pop-up is no longer a modal dialog');
}

// Compare's changes list in Site Styles (ss-changes.js): one row per style changed since the panel opened, none when nothing
// changed, at most twelve shown then 'and n more', and a colour change names both colours with a swatch each.
{
  const one = styleChanges({ h1: { size: 64 } }, { h1: { size: 72 } });
  if (one.length !== 1 || !['Heading 1', '64', '72'].every((w) => one[0].words.includes(w))) throw new Error(`styleChanges of Heading 1's size gives ${JSON.stringify(one)}`);
  const x = { type: { h: { s1: 4 } }, colors: { accent: '#3b5bdb' } };
  if (styleChanges(x, x).length !== 0 || changesHtml([]) !== '') throw new Error('styleChanges of the same styles is not empty');
  const before = {}, after = {};
  for (let i = 0; i < 15; i++) { before[`k${i}`] = i; after[`k${i}`] = i + 1; }
  const many = styleChanges(before, after), html = changesHtml(many);
  if (many.length !== 15 || (html.match(/class="ss-chg-row"/g) || []).length !== 12 || !html.includes('and 3 more') || !html.includes('Changes (15)')) throw new Error(`15 changes give ${many.length} rows, and the list shows ${(html.match(/class="ss-chg-row"/g) || []).length}`);
  const c = styleChanges({ colors: { accent: '#3b5bdb' } }, { colors: { accent: '#e8590c' } });
  if (c.length !== 1 || !c[0].words.includes('#3b5bdb') || !c[0].words.includes('#e8590c') || (changesHtml(c).match(/class="ss-chg-sw"/g) || []).length !== 2) throw new Error(`a colour change gives ${JSON.stringify(c)}`);
  if (styleChanges({ type: { h: { s1: 4 } } }, { type: { h: { s1: 4.5 } } })[0]?.words !== 'Heading 1 Size: 4 rem → 4.5 rem') throw new Error('Heading 1 Size is not named with its unit');
}

// A section's background video as a YouTube or Vimeo link (section-bg-video-link.js): muted, looped, from its t= time.
{
  const yt = bgVideoLink('https://youtu.be/abc123?t=30');
  if (!yt || !['youtube-nocookie.com/embed/abc123', 'mute=1', 'loop=1', 'playlist=abc123', 'start=30'].every((w) => yt.includes(w))) throw new Error(`bgVideoLink of a youtu.be link with t=30 gives ${yt}`);
  const vm = bgVideoLink('https://vimeo.com/76979871');
  if (!vm || !vm.includes('background=1')) throw new Error(`bgVideoLink of a Vimeo link gives ${vm}`);
  if (bgVideoLink('https://example.com/a.mp4') !== null) throw new Error('bgVideoLink takes a link that is not YouTube or Vimeo');
  const html = linkedBgHtml({ bgKind: 'Video', bgVideoLink: 'https://youtu.be/abc123', bgFallback: 'still.jpg' });
  if (!/<img[^>]*src="still\.jpg"/.test(html) || !/<iframe[^>]*title="Background video"/.test(html)) throw new Error(`linkedBgHtml with a fallback picture gives ${html}`);
}

// Moving between pages of the published site cross-fades with the header held still (view-transitions.js), and the
// rules reach the head even with no style picked.
{
  const vt = viewTransitionCss();
  for (const w of ['@view-transition', 'navigation: auto', 'view-transition-name: fe-header']) if (!vt.includes(w)) throw new Error(`viewTransitionCss() has no ${w}`);
  if (!/@media \(prefers-reduced-motion: reduce\) \{[^@]*animation: none/.test(vt)) throw new Error('viewTransitionCss() has no prefers-reduced-motion block setting animation: none');
  if (sameSiteLink('/about', 'https://a.test/') !== true) throw new Error("sameSiteLink('/about') from https://a.test/ is not a fade");
  if (sameSiteLink('https://b.test/', 'https://a.test/') !== false) throw new Error('sameSiteLink fades a link to another site');
  if (sameSiteLink('#team', 'https://a.test/') !== false) throw new Error('sameSiteLink fades a #section on the same page');
  if (!siteStylesHead(undefined).includes('@view-transition')) throw new Error('siteStylesHead(undefined) has no @view-transition');
}

// Export Site's one .html file fades between its pages too (onefile-fade.js): only another page, only with view
// transitions and no ask for less motion; a browser without them swaps at once; the file's script holds the fade.
{
  const vtWin = (reduce, vt = true) => ({ document: vt ? { startViewTransition: (f) => f() } : {}, matchMedia: () => ({ matches: reduce }) });
  if (fadeWanted(vtWin(false), 'about', 'contact') !== true) throw new Error("fadeWanted from 'about' to 'contact' is not a fade");
  if (fadeWanted(vtWin(false), 'about', 'about') !== false) throw new Error("fadeWanted fades 'about' to 'about'");
  if (fadeWanted(vtWin(true), 'about', 'contact') !== false) throw new Error('fadeWanted fades for a visitor asking for less motion');
  if (fadeWanted(vtWin(false, false), 'about', 'contact') !== false) throw new Error('fadeWanted fades with no startViewTransition');
  let swapped = 0;
  swapWithFade(vtWin(false, false), () => { swapped++; });
  if (swapped !== 1) throw new Error(`swapWithFade with no startViewTransition ran the swap ${swapped} times, not once at once`);
  const { oneFileHtml } = await import('../app/src/export-onefile.js'), { demoModel } = await import('../app/src/demo.js');
  if (!oneFileHtml([demoModel()], '', 'home').includes('startViewTransition')) throw new Error('the one-file Export Site has no startViewTransition');
}

// A printed published page ends with a QR code of its address (print-qr.js): the code is version 3, level M, with its
// three finders; the SVG is one path with a 4-module light edge; the address drops ?saved and a file: page gets none.
{
  const m = qrMatrix('https://example.com/menu');
  if (!m || m.length !== 29 || m.some((row) => row.length !== 29)) throw new Error(`qrMatrix('https://example.com/menu') is ${m && m.length} rows, not 29 by 29`);
  for (const [r0, c0] of [[0, 0], [0, 22], [22, 0]]) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      if (m[r0 + r][c0 + c] !== (ring !== 2)) throw new Error(`qrMatrix finder at ${r0},${c0} is not a 7 by 7 ring (row ${r}, column ${c})`);
    }
  }
  const svg = qrSvg(m, '2.5cm');
  if ((svg.match(/<path/g) || []).length !== 1 || !svg.includes('viewBox="0 0 37 37"')) throw new Error(`qrSvg gives ${svg.slice(0, 200)}`);
  const a = printAddress('https://a.test/page.html?page=menu&saved', null);
  if (a !== 'https://a.test/page.html?page=menu') throw new Error(`printAddress drops ?saved to ${a}`);
  if (printAddress('file:///x/index.html', null) !== null) throw new Error('printAddress gives a file: page a code');
}

// Print Site QR codes (print-site-qr.js): each page's sheets end with a code of its own address, the site address joined
// with its file; none with no site address or for Page Not Found; printSiteHtml writes one block per page.
{
  const { pageQrHtml } = await import('../app/src/print-site-qr.js'), { printSiteHtml: printSiteQr } = await import('../app/src/print-site.js');
  const qrAbout = pageQrHtml('https://example.com/', 'about.html');
  if (!qrAbout.includes('<svg') || (qrAbout.match(/<path/g) || []).length !== 1 || !qrAbout.includes('Scan to open this page: https://example.com/about.html')) throw new Error(`pageQrHtml('https://example.com/', 'about.html') gives ${qrAbout.slice(0, 200)}`);
  if (pageQrHtml('', 'about.html') !== '') throw new Error('pageQrHtml with no site address is not empty');
  if (pageQrHtml('https://example.com/', '404.html') !== '') throw new Error('pageQrHtml for 404.html is not empty');
  const qrSite = printSiteQr([{ title: 'Home', sections: [] }, { title: 'About', sections: [] }], '', undefined, { address: 'https://example.com' });
  const qrBlocks = qrSite.split('<div class="fe-print-qr">').slice(1);
  if (qrBlocks.length !== 2 || !qrBlocks[1].includes('Scan to open this page: https://example.com/about.html')) throw new Error(`printSiteHtml of two pages with a site address gives ${qrBlocks.length} QR blocks`);
  if (printSiteQr([{ title: 'Home', sections: [] }, { title: 'About', sections: [] }], '').includes('class="fe-print-qr"')) throw new Error('printSiteHtml with no site address prints a QR code');
}

// Print Site QR codes with Folders (print-site.js): with Export Site's Folders choice on, each page's code and contents row
// name its folder (https://example.com/about/, the home page https://example.com/), as the canonical links do; off, about.html.
{
  const { printSiteHtml: printFolders } = await import('../app/src/print-site.js');
  const two = [{ title: 'Home', sections: [] }, { title: 'About', sections: [] }];
  const on = printFolders(two, '', undefined, { address: 'https://example.com', folders: true });
  const onQr = on.split('<div class="fe-print-qr">').slice(1);
  if (onQr.length !== 2 || !onQr[0].includes('Scan to open this page: https://example.com/<') || !onQr[1].includes('Scan to open this page: https://example.com/about/<')) throw new Error(`Print Site with Folders on gives QR blocks ${onQr.map((b) => b.match(/Scan to open this page: [^<]*/)?.[0]).join(' | ')}`);
  const onRows = [...on.matchAll(/class="fe-print-contents-address">([^<]*)</g)].map((m) => m[1]);
  if (onRows.join(' ') !== 'https://example.com/ https://example.com/about/') throw new Error(`Print Site's contents with Folders on gives ${onRows.join(' ')}`);
  const off = printFolders(two, '', undefined, { address: 'https://example.com' });
  const offRows = [...off.matchAll(/class="fe-print-contents-address">([^<]*)</g)].map((m) => m[1]);
  if (!off.includes('Scan to open this page: https://example.com/about.html<') || !off.includes('Scan to open this page: https://example.com/home.html<') || offRows.join(' ') !== 'https://example.com/home.html https://example.com/about.html') throw new Error(`Print Site with Folders off gives contents ${offRows.join(' ')}`);
}

// A Shape gradient's third stop and places (shape-gradient-stops.js): two stops sit at 0 and 100; Add stop puts one at 50;
// a stop moved past the last goes after it; a three-stop CSS gradient names each place; a saved two-stop one draws as before.
{
  const two = { stops: ['red', 'blue'], angle: 90, type: 'linear' };
  if (JSON.stringify(stopsOf(two).map((x) => x.at)) !== '[0,100]') throw new Error(`stopsOf two stops gives places ${JSON.stringify(stopsOf(two))}`);
  const three = addStop(two);
  if (three.stops.length !== 3 || three.stops[0] !== 'red' || three.stops[2] !== 'blue' || JSON.stringify(three.at) !== '[0,50,100]') throw new Error(`addStop gives ${JSON.stringify(three)}`);
  const moved = moveStop(three, 1, 120);
  if (JSON.stringify(moved.at) !== '[0,100,100]' || moved.stops[1] !== 'blue' || moved.stops[2] !== three.stops[1]) throw new Error(`moveStop(three, 1, 120) gives ${JSON.stringify(moved)}`);
  const left = moveStop(three, 2, 20);
  if (JSON.stringify(left.at) !== '[0,20,50]' || left.stops[1] !== 'blue') throw new Error(`moveStop(three, 2, 20) does not swap: ${JSON.stringify(left)}`);
  if (removeStop(two, 0) !== two || removeStop(three, 1).stops.join() !== 'red,blue') throw new Error('removeStop does not keep two stops');
  const css = gradientCss({ ...three, at: [0, 30, 100] });
  if (!css.includes('red 0%') || !css.includes(`${three.stops[1]} 30%`) || !css.includes('blue 100%')) throw new Error(`gradientCss of three stops gives ${css}`);
  if (gradientCss(two) !== 'linear-gradient(90deg, red, blue)' || gradientCss({ ...two, type: 'radial' }) !== 'radial-gradient(red, blue)' || stopsCss(two) !== 'red, blue') throw new Error(`gradientCss of two stops gives ${gradientCss(two)}`);
  if (!gradientSvg(two, 'g').includes('<stop offset="0" stop-color="red"/><stop offset="1" stop-color="blue"/>') || !gradientSvg({ ...three, at: [0, 30, 100] }, 'g').includes('offset="0.3"')) throw new Error('gradientSvg stop offsets');
}

// A Text's fourth column and Balance (text-columns-more.js): four drop to two below 900 px and to one under 640 px.
{
  const at = [colsAt(4, 1200), colsAt(4, 800), colsAt(4, 600), colsAt(3, 800)];
  if (at.join() !== '4,2,1,3') throw new Error(`colsAt gives ${at}`);
  if (!fillCss(false).includes('column-fill: auto') || !fillCss(true).includes('balance')) throw new Error(`fillCss gives ${fillCss(false)} / ${fillCss(true)}`);
  const css = columnsCss({ type: 'text', id: 't4', design: { cols: '4' } }, null);
  if (!css.includes('column-count: 4') || !css.includes('column-fill: balance') || !/max-width: 899px\) \{[^}]*\{ column-count: 2; \}/.test(css)) throw new Error(`columnsCss of 4 columns gives ${css}`);
  if (!columnsCss({ type: 'text', id: 't4', design: { cols: '4', colBalance: false } }, 'desktop').includes('column-fill: auto')) throw new Error('Balance off does not fill auto');
  if (!columnsRows({ cols: '4' }).includes('data-v="4"') || !columnsRows({ cols: '4' }).includes('data-design="colBalance" aria-label="Balance" checked')) throw new Error('the Design rows lack 4 or Balance');
}

// A Drop Cap's Style (drop-cap-style.js): Plain adds nothing, Accent the accent colour, Boxed a box of it with a padding,
// Outlined a stroke; a Boxed letter that reads under 4.5:1 on its box takes Light or Dark, whichever reads better.
{
  const p = dropPalette(null);
  if (dropStyleCss('plain', p) !== '') throw new Error('a Plain drop cap adds a rule');
  if (!dropStyleCss('accent', p).includes(`hsl(${p.accent})`)) throw new Error(`Accent gives ${dropStyleCss('accent', p)}`);
  const boxed = dropStyleCss('boxed', p);
  if (!boxed.includes(`background: hsl(${p.accent})`) || !boxed.includes('padding')) throw new Error(`Boxed gives ${boxed}`);
  const ink = boxed.match(/ color: hsl\(([^)]+)\)/)?.[1];
  if (!ink || (contrast(ink, p.accent) < 4.5 && contrast(ink, p.accent) < contrast(ink === p.white ? p.black : p.white, p.accent))) throw new Error(`the Boxed letter ${ink} does not read on ${p.accent}`);
  if (!dropStyleCss('outlined', p).includes('-webkit-text-stroke')) throw new Error('Outlined lacks a stroke');
  const css = dropCapCss({ type: 'text', id: 'dc', design: { dropCap: true, dropStyle: 'boxed' } }, null);
  if (!css.includes(boxed) || !css.includes('initial-letter: 3')) throw new Error(`dropCapCss of a Boxed drop cap gives ${css}`);
  if (dropCapCss({ type: 'text', id: 'dc', design: { dropCap: true } }, null).includes('background')) throw new Error('a Plain drop cap draws a box');
  if (!dropCapRows({ dropCap: true, dropStyle: 'outlined' }).includes('data-dset="dropStyle" data-v="outlined" aria-label="Outlined style"')) throw new Error('the Design rows lack Style');
}

// A stepped form's steps in the history (form-step-history.js): the address #form-<id>&step=n names a step of that form
// only, a bad step is 1; the page's script parses and carries bindStepHistory.
{
  const got = [stepFromHash('#form-f1&step=2', 'f1'), stepFromHash('#form-f1', 'f1'), stepFromHash('#form-f2&step=3', 'f1'), stepFromHash('#form-f1&step=x', 'f1')];
  if (JSON.stringify(got) !== '[2,1,null,1]') throw new Error(`stepFromHash gives ${JSON.stringify(got)}`);
  if (stepHash('f1', 3) !== '#form-f1&step=3') throw new Error(`stepHash gives ${stepHash('f1', 3)}`);
  new Function(FORM_STEPS_SCRIPT); // throws on a syntax error
  if (!FORM_STEPS_SCRIPT.includes('bindStepHistory')) throw new Error('FORM_STEPS_SCRIPT lacks bindStepHistory');
}

// Pick a frame's strip and frame keys (frame-strip.js): eight times in the middle of even steps, none for no length; the
// strip frame nearest a time; one frame at the clip's rate, a 30th of a second when none is reported.
{
  if (JSON.stringify(stripTimes(80, 8)) !== '[5,15,25,35,45,55,65,75]' || stripTimes(0, 8).length !== 0) throw new Error(`stripTimes gives ${JSON.stringify(stripTimes(80, 8))} / ${JSON.stringify(stripTimes(0, 8))}`);
  if (nearestIndex([5, 15, 25], 18) !== 1 || nearestIndex([], 3) !== -1) throw new Error(`nearestIndex gives ${nearestIndex([5, 15, 25], 18)}`);
  if (frameStep(25) !== 0.04 || frameStep(undefined) !== 1 / 30) throw new Error(`frameStep gives ${frameStep(25)} / ${frameStep(undefined)}`);
}

// A Menu block's Print Button (menu-print.js): off by default; the button named after the first menu, its press marking the page
// for that block; its rules print that block alone, no break inside an item.
{
  if (printOn({ mnPrint: true }) !== true || printOn({}) !== false) throw new Error('printOn reads the switch wrong');
  const btn = printButtonHtml({ id: 'm1' }, [{ title: 'Dinner' }]);
  if (!btn.includes('Print the Dinner menu') || !/onclick="[^"]*setAttribute\('data-print-menu','m1'\)/.test(btn)) throw new Error(`printButtonHtml gives ${btn}`);
  const css = printCss('m1');
  for (const want of ['@media print', 'body[data-print-menu="m1"]', 'break-inside: avoid']) if (!css.includes(want)) throw new Error(`printCss lacks ${want}`);
}

// Published source code's Wrap button (code-wrap.js): shown only when a line is wider than the box; the kept choice is
// '1' alone; the page script carries it with Copy.
{
  if (needsWrap(900, 600) !== true || needsWrap(600, 600) !== false) throw new Error(`needsWrap gives ${needsWrap(900, 600)} / ${needsWrap(600, 600)}`);
  if (wrapPref('1') !== true || wrapPref(null) !== false || wrapPref('x') !== false) throw new Error('wrapPref reads the kept choice wrong');
  new Function(CODE_COPY_SCRIPT);
  if (!CODE_COPY_SCRIPT.includes('bindCodeWrap')) throw new Error('CODE_COPY_SCRIPT lacks bindCodeWrap');
}

// position keep shape (position-shape.js): with Keep shape on, a typed Width gives the Height that keeps the block's width to
// height (here 2 across to 1 down, square cells), rounded to whole rows, and a typed Height the Width; never under a Text's rows.
{
  const at = { row: 1, column: 2, width: 8, height: 4 };
  const wide = keepShape({ ...at, width: 12 }, 'width', 2, { view: 'desktop' });
  if (wide?.height !== 6 || wide.width !== 12) throw new Error(`keepShape width 12 gives ${JSON.stringify(wide)}`);
  const low = keepShape({ ...at, height: 2 }, 'height', 2, { view: 'desktop' });
  if (low?.width !== 4 || low.height !== 2) throw new Error(`keepShape height 2 gives ${JSON.stringify(low)}`);
  const text = keepShape({ ...at, width: 4 }, 'width', 2, { minHeight: 5, view: 'desktop' });
  if (text?.height !== 5) throw new Error(`keepShape with minHeight 5 gives ${JSON.stringify(text)}`);
  if (keepShape({ ...at, width: 'x' }, 'width', 2, { view: 'desktop' }) !== null) throw new Error('keepShape works from a Width that is not a number');
  if (lockStart('image') !== true || lockStart('video') !== true || lockStart('shape') !== true || lockStart('text') !== false) throw new Error('lockStart starts the lock on the wrong blocks');
}

const F = JSON.parse(readFileSync(new URL('../fixtures/design.json', import.meta.url), 'utf8'));
if (!F.rules.length) throw new Error('fixtures/design.json is empty');
const collapse = (s) => s.replace(/\s+/g, ' ').trim();
const matchesDesign = (r, ours) => collapse(ours) === collapse(r.css);
// QUALITY.md permits collapsed whitespace. A selector's case and an extra rule still matter.
const sampleRule = { css: '.Title { color: red }' };
assert.ok(matchesDesign(sampleRule, '.Title {  color: red }'));
assert.ok(!matchesDesign(sampleRule, '.title { color: red }'));
assert.ok(!matchesDesign(sampleRule, '.Title { color: red } .Other {}'));
let pass = 0, own = 0;
const fails = [];
for (const r of F.rules) {
  const design = designOf(r.css);
  if (design) own++;
  const ours = designCss({ id: r.id, ...(design && { design }) });
  if (matchesDesign(r, ours)) pass++;
  else fails.push({ page: r.page, id: r.id, want: collapse(r.css).slice(0, 200), got: collapse(ours).slice(0, 200) });
}
writeFileSync(new URL('../parity/design-check.json', import.meta.url), JSON.stringify({ check: 'block design round trip', pass, total: F.rules.length, withValues: own, fails: fails.slice(0, 10) }, null, 2) + '\n');
console.log(`Block design round trip: ${pass} of ${F.rules.length} rules match, ${own} with values off their default`);
for (const f of fails.slice(0, 3)) console.log(`  ${f.page} ${f.id}\n    want ${f.want}\n    got  ${f.got}`);
if (pass !== F.rules.length) process.exit(1);
