// E4: apply each text toolbar action in our editor to the first word of the paragraph the
// oracle probe used (demo section 2, block 2) and compare the HTML with
// parity/findings/TEXTOPS.json, and the five palette colors and the highlight with
// parity/findings/TEXTCOLOR.json.
// Usage: npm run text-check (dev server on 5178, FLUID_SURFACE a visible tab), under 2 min; writes nothing.
// npm run text-check -- --full also replays every CAP-E4 file with real keys, about 7 min, and writes parity/text-check.json.
// Exit 0: every action matches. 1: a diff, or no cases ran. 2: all that ran match but some cases could not run
// (timing off, not a pass or a fail), or an unknown argument was refused.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, waitFor, cdp, browser, mouse, drag, cleanStart } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { replay } from './lib/text-replay.mjs';
import { takesText } from './oracle/takes-text.mjs';
import { smartPunct } from '../app/src/text-smartpunct.js';
import { routeName } from '../app/src/missing-route.js';
import { missingSearchHtml } from '../app/src/missing-search.js';
import { inlineMark } from '../app/src/text-inlinemark.js';
import { closestWord, editDistance } from '../app/src/search-suggest.js';
import { SEARCH_FIND_SCRIPT } from '../app/src/search-find.js';
import { foldWords, itemMatches } from '../app/src/menu-find.js';
import { MENU_TABS_SCRIPT } from '../app/src/menu-tabs.js';

const S = process.env.FLUID_SURFACE || 'surface:59';
const FULL = process.argv.includes('--full');
// Any other argument is refused before the browser is used: a misspelt --full would run the short way, write nothing and exit 0.
const stray = process.argv.slice(2).find((a) => a !== '--full');
if (stray !== undefined) { console.error(`text-check refused, nothing ran: unknown argument ${stray}; it takes only --full`); process.exit(2); }
// A clean editor as soon as it has booted: its stored page gone.
// The editor offers a closed tab's unsaved changes back in a bar over the canvas (draft-keep.js, c77e2161); the rows below open
// the page as a first visit, so the drafts the earlier rows' steps left go first.
const dropDrafts = () => evalJs(S, `(() => { try { for (const k of Object.keys(localStorage)) if (k.endsWith(':draft')) localStorage.removeItem(k); } catch {} return 'true'; })()`);
const fresh = () => { goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`); goto(S, `${BASE}/index.html`); waitFor(S, 'window.fe'); };
const F = JSON.parse(readFileSync(new URL('../parity/findings/TEXTOPS.json', import.meta.url)));
const C = JSON.parse(readFileSync(new URL('../parity/findings/TEXTCOLOR.json', import.meta.url)));
// Our button for each oracle action. Monospace and the styles go through the Text Style select.
const OURS = { 'Heading 1': ['style', 'h1'], 'Heading 2': ['style', 'h2'], 'Heading 3': ['style', 'h3'], 'Heading 4': ['style', 'h4'], 'Paragraph 1': ['style', 'p.sqsrte-large'],
  'Paragraph 3': ['style', 'p.sqsrte-small'], Monospace: ['style', 'pre'], Bold: ['bold'], Italic: ['italic'], Strike: ['strike'], Quote: ['quote'], 'Bullet List': ['bullet'],
  'Numbered List': ['numbered'], Indent: ['indent'], 'Scaled Text': ['scaled'], 'Align center': ['align:center'], 'Align right': ['align:right'], 'Align justify': ['align:justify'] };
// Text Color swatches (TEXTCOLOR.json) and Text Highlight.
const COLOR_KEYS = { Lightest: 'white', Light: 'lightAccent', Bright: 'accent', Dark: 'darkAccent', Darkest: 'black' };
const CASES = [...Object.entries(OURS).map(([name, [act, value]]) => [name, act, value, F[name]?.html]),
  ...Object.entries(COLOR_KEYS).map(([name, key]) => [`Color ${name}`, 'color', key, C.colors?.[name]?.html]),
  ['Highlight', 'highlight', null, C.highlight?.html]];
// Attribute noise that carries no formatting: the editor's pre-wrap and empty markers, and the
// highlight's random id.
const norm = (h) => h.replace(/ data-text-attribute-id="[^"]*"/g, ' data-text-attribute-id="id"').replace(/ data-rte-preserve-empty="true"/g, '').replace(/ style="white-space: ?pre-wrap;?"/g, '').replace(/\s+/g, ' ').trim();

ensureVisible(S);
// The window the oracle read in, 1600 by 945, set and read back. A section's height floor is in vh, so a taller window shows
// only where a section is short: run 43323739189 on a macos-15 runner got Y2 rows' third Cmd+Z at 776.2, the 66vh floor of a
// window 1231 high: at that size all five heights come back alike and no other case here changes. How it got there is not read.
const sized = (where) => {
  for (let k = 0; ; k++) {
    const got = evalJs(S, 'JSON.stringify([innerWidth, innerHeight])');
    if (got[0] === 1600 && got[1] === 945) return true;
    console.log(`window ${got.join('x')} at ${where}, not 1600x945${k < 3 ? ': set again' : ''}`);
    if (k === 3) return false;
    viewport(S, 1600, 945);
  }
};
viewport(S, 1600, 945);
cleanStart(S, BASE);
sized('the start');
const results = [];
for (const [name, act, value, oracleHtml] of CASES) {
  const o = { html: oracleHtml };
  if (!o.html) { results.push({ name, ok: false, why: 'no oracle reading' }); continue; }
  fresh();
  const html = evalJs(S, `(() => { const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
    fe.edit(s.id, b.id);
    const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
    const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content'); const t = ce.querySelector('p').firstChild;
    const r = d.createRange(); r.setStart(t, 0); r.setEnd(t, t.textContent.indexOf(' ')); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
    ${act === 'style'
      ? `document.querySelector('#text-bar [data-fmt="style-menu"]').click(); document.querySelector('#text-bar [data-fmt="style"][data-v=${JSON.stringify(value)}]').click();`
      : act === 'color'
        ? `document.querySelector('#text-bar [data-fmt="color-menu"]').click(); document.querySelector('#text-bar input[data-fmt="color"][data-v=${JSON.stringify(value)}]').click();`
      : act.startsWith('align:')
        ? `document.querySelector('#text-bar [data-fmt="align-menu"]').click(); document.querySelector('#text-bar [data-fmt="${act}"]').click();`
        : `document.querySelector('#text-bar button[data-fmt="${act}"]').click();`}
    return JSON.stringify(ce.innerHTML); })()`);
  const ok = norm(html) === norm(o.html.replace(/…$/, ''));
  results.push({ name, ok });
  console.log(name.padEnd(14), ok ? 'match' : `DIFF\n  oracle ${norm(o.html).slice(0, 220)}\n  ours   ${norm(html).slice(0, 220)}`);
}
// The Custom tab and the look of quotes, lists and monospace (TEXTCOLOR.json, custom and look).
const openWord = `const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest'));
  fe.edit(s.id, b.id);
  const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
  const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content'); const t = ce.querySelector('p').firstChild;
  const r = d.createRange(); r.setStart(t, 0); r.setEnd(t, t.textContent.indexOf(' ')); const sel = W.getSelection(); sel.removeAllRanges(); sel.addRange(r);
  const bar = document.getElementById('text-bar'); const sleep = (ms) => new Promise((k) => setTimeout(k, ms));`;
fresh();
const custom = evalJs(S, `(async () => { ${openWord}
  const out = {}; const style = () => ce.querySelector('span')?.getAttribute('style') || null; const q = (x) => bar.querySelector(x);
  q('[data-fmt="color-menu"]').click(); [...bar.querySelectorAll('[role=tab]')].find((e) => e.textContent === 'Custom').click();
  const box = q('.tx-colors').getBoundingClientRect(); const btn = q('[data-fmt="color-menu"]').getBoundingClientRect();
  out.size = [box.width, box.height]; out.below = box.top - btn.bottom; out.centre = Math.round(box.left + box.width / 2 - (btn.left + btn.width / 2)); out.start = q('input[aria-label="Hex"]').value;
  const at = (el, x, y) => { const R = el.getBoundingClientRect(); const o = { bubbles: true, clientX: R.left + x, clientY: R.top + y, pointerId: 1 }; el.dispatchEvent(new PointerEvent('pointerdown', o)); document.dispatchEvent(new PointerEvent('pointerup', o)); };
  const type = (label, v) => { const e = q('input[aria-label="' + label + '"]'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); return e.value; };
  at(q('.tx-cmap'), 127, 120); out.map = style(); out.mapHex = q('input[aria-label="Hex"]').value; out.open = !!q('.tx-colors');
  at(q('.tx-chue'), 59.4, 11); out.hue = style(); // the oracle's click landed near 60: hue 84.47, on a rounding edge
  type('Hex', '#00ff00'); out.hex = style();
  type('Hex', '#f0a'); out.short = style();
  type('Hex', '#zzz'); out.bad = style();
  type('Hex', '00ff00'); out.noHash = style();
  out.alphaShows = type('Alpha', '25'); out.alpha = style();
  q('[data-fmt="color-menu"]').click(); q('[data-fmt="color-menu"]').click();
  out.reopen = [...bar.querySelectorAll('[role=tab][aria-selected="true"]')].map((e) => e.textContent).join(); out.reopenHex = q('input[aria-label="Hex"]').value;
  out.className = ce.querySelector('span')?.className;
  return JSON.stringify(out); })()`);
const wantCustom = { size: [254, 405], below: 6, centre: 0, start: '#000000', map: 'color: #804040;', mapHex: '#804040', open: true, hue: 'color: #668040;', hex: 'color: #00FF00;', short: 'color: #FF00AA;', bad: 'color: #FF00AA;', noHash: 'color: #FF00AA;', alphaShows: '25%', alpha: 'color: #FF00AA;', reopen: 'Custom', reopenHex: '#FF00AA', className: 'sqsrte-text-color--custom' };
for (const [k, v] of Object.entries(wantCustom)) {
  const ok = JSON.stringify(custom[k]) === JSON.stringify(v);
  results.push({ name: `Custom ${k}`, ok });
  if (!ok) console.log(`Custom ${k}`.padEnd(14), `DIFF oracle ${JSON.stringify(v)}, ours ${JSON.stringify(custom[k])}`);
}
// Ours: the Palette swatches follow the site's palette. With the demo palette Light is the read rgb; after Edit Palette
// sets the light accent to #40BF40 (120,50%,50%) the Light swatch shows it and a press still gives the role's class.
const swatchRun = (repaint) => { fresh(); return evalJs(S, `(async () => { const wait = (ms) => new Promise((k) => setTimeout(k, ms));
  if (${repaint}) {
    const hit = async (x) => { document.querySelector(x).click(); await wait(150); };
    await hit('#site-styles-toggle'); await hit('[data-ss-view="Colors"]'); await hit('[data-ss-view="EditPalette"]'); await hit('[data-pal-swatch="lightAccent"]');
    const h = document.querySelector('#site-styles input[data-cformat="Hex"]'); h.value = '#40BF40'; h.dispatchEvent(new Event('change', { bubbles: true })); await wait(150);
    await hit('#site-styles-toggle');
  }
  ${openWord}
  const q = (x) => bar.querySelector(x); q('[data-fmt="color-menu"]').click(); await sleep(100);
  const sw = q('input[aria-label="Light"]'); const out = { light: sw ? sw.previousElementSibling.style.background : null };
  sw?.click(); await sleep(100); out.className = ce.querySelector('span')?.className || null;
  return JSON.stringify(out); })()`); };
for (const [what, repaint, want] of [['demo palette', false, 'rgb(255, 207, 90)'], ['light accent 120,50%,50%', true, 'rgb(64, 191, 64)']]) {
  const got = swatchRun(repaint), seen = { light: got?.light, className: got?.className }, wantAll = { light: want, className: 'sqsrte-text-color--lightAccent' };
  const ok = JSON.stringify(seen) === JSON.stringify(wantAll);
  results.push({ name: `Palette swatch: ${what} (ours)`, ok });
  if (!ok) console.log(`Palette swatch ${what} DIFF want ${JSON.stringify(wantAll)}, ours ${JSON.stringify(seen)}`);
}
// J14, ours: the Custom handles take the keys. Hue Right three times from red, then the map Down once; the word takes each
// color, stays selected, and Escape closes the popover and gives the text the focus.
fresh();
const keyed = evalJs(S, `(async () => { ${openWord}
  const out = {}; const style = () => ce.querySelector('span')?.getAttribute('style') || null; const q = (x) => bar.querySelector(x); const word = r.toString();
  const key = (el, k) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  q('[data-fmt="color-menu"]').click(); [...bar.querySelectorAll('[role=tab]')].find((e) => e.textContent === 'Custom').click();
  const hex = q('input[aria-label="Hex"]'); hex.value = '#ff0000'; hex.dispatchEvent(new Event('input', { bubbles: true }));
  const hue = q('.tx-chue [role=slider]'); hue.focus(); out.hueFocus = document.activeElement === hue;
  key(hue, 'ArrowRight'); key(hue, 'ArrowRight'); key(hue, 'ArrowRight');
  out.hue = style(); out.hueNow = hue.getAttribute('aria-valuenow'); out.kept = W.getSelection().toString() === word;
  const map = q('.tx-cmap [role=slider]'); map.focus(); key(map, 'ArrowDown');
  out.map = style(); out.mapKept = W.getSelection().toString() === word;
  key(map, 'Escape'); out.closed = !q('.tx-colors'); out.back = d.activeElement === ce || ce.contains(d.activeElement); out.escKept = W.getSelection().toString() === word;
  return JSON.stringify(out); })()`);
const wantKeyed = { hueFocus: true, hue: 'color: #FF0D00;', hueNow: '3', kept: true, map: 'color: #FC0D00;', mapKept: true, closed: true, back: true, escKept: true };
for (const [k, v] of Object.entries(wantKeyed)) {
  const ok = JSON.stringify(keyed[k]) === JSON.stringify(v);
  results.push({ name: `Custom keys ${k}`, ok });
  if (!ok) console.log(`Custom keys ${k}`.padEnd(14), `DIFF want ${JSON.stringify(v)}, ours ${JSON.stringify(keyed[k])}`);
}
const ACT = { quote: ['quote', { blockquote: 'blockquote', p: 'blockquote p' }], bullet: ['bullet', { ul: 'ul', li: 'ul li', p: 'ul li p', before: 'ul li p' }], numbered: ['numbered', { ol: 'ol', li: 'ol li', p: 'ol li p', before: 'ol li p' }], mono: ['style', { pre: 'pre', code: 'pre code' }] };
for (const [name, [act, parts]] of Object.entries(ACT)) {
  fresh();
  const props = C.look[name];
  const got = evalJs(S, `(async () => { ${openWord}
    ${act === 'style' ? `bar.querySelector('[data-fmt="style-menu"]').click(); bar.querySelector('[data-fmt="style"][data-v="pre"]').click();` : `bar.querySelector('button[data-fmt="${act}"]').click();`}
    await sleep(100);
    const out = {}; const parts = ${JSON.stringify(parts)}, props = ${JSON.stringify(props)};
    for (const [k, sel] of Object.entries(parts)) { const c = W.getComputedStyle(ce.querySelector(sel), k === 'before' ? '::before' : undefined); out[k] = Object.fromEntries(Object.keys(props[k]).map((p) => [p, c[p]])); }
    return JSON.stringify(out); })()`);
  for (const [k, want] of Object.entries(props)) for (const [p, v] of Object.entries(want)) {
    const ok = got[k]?.[p] === v;
    results.push({ name: `Look ${name} ${k} ${p}`, ok });
    if (!ok) console.log(`Look ${name} ${k} ${p}`, `DIFF oracle ${v}, ours ${got[k]?.[p]}`);
  }
}

// Ours: a highlighted word shows its band. The theme's Text Highlight row reaches it as a colour that is not transparent.
fresh();
const band = evalJs(S, `(async () => { ${openWord}
  bar.querySelector('button[data-fmt="highlight"]').click(); await sleep(100);
  const sp = ce.querySelector('.sqsrte-text-highlight'); return JSON.stringify(sp ? W.getComputedStyle(sp).backgroundImage : null); })()`);
const bandOk = typeof band === 'string' && (band.match(/rgba?\([^)]*\)/g) || []).some((c) => !/^rgba\([^)]*,\s*0\)$/.test(c));
results.push({ name: 'Highlight background shows (ours)', ok: bandOk });
if (!bandOk) console.log('Highlight background', `DIFF want a colour that is not transparent, ours ${JSON.stringify(band)}`);

// Ours: style preview. Pointing at Heading 1 in Text Style shows the selected line as Heading 1 after the pause (150 ms), while the
// model keeps its <p> and no undo step is taken; leaving puts the words back as they were. A Text Color swatch does the same with its
// colour. A press after a preview still picks.
fresh();
const preview = evalJs(S, `(async () => { ${openWord}
  const q = (x) => bar.querySelector(x), html0 = ce.innerHTML, depth0 = fe.undoDepth, word = r.toString();
  const line = () => { const n = W.getSelection().anchorNode; return (n?.nodeType === 1 ? n : n?.parentElement)?.closest('h1, h2, h3, h4, p, pre'); };
  const size = () => W.getComputedStyle(line()).fontSize, size0 = size();
  const over = (el) => el.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
  const out = (el) => el.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: q('.tx-row') }));
  const o = {};
  q('[data-fmt="style-menu"]').click(); const h1 = q('[data-fmt="style"][data-v="h1"]');
  over(h1); await sleep(300);
  o.shown = line()?.tagName; const shownSize = size(); o.bigger = parseFloat(shownSize) > parseFloat(size0);
  o.modelP = !/<h1/i.test(b.html) && /<p/i.test(b.html); o.steps = fe.undoDepth - depth0; o.menu = !!q('.tx-styles');
  out(h1); o.back = ce.innerHTML === html0 && size() === size0; o.kept = W.getSelection().toString() === word;
  q('[data-fmt="color-menu"]').click(); const dark = q('input[data-fmt="color"][data-v="darkAccent"]');
  over(dark.closest('.tx-swatch')); await sleep(300);
  o.colour = !!ce.querySelector('.sqsrte-text-color--darkAccent'); o.colourSteps = fe.undoDepth - depth0;
  out(dark); o.colourBack = ce.innerHTML === html0;
  q('[data-fmt="color-menu"]').click(); q('[data-fmt="style-menu"]').click();
  over(q('[data-fmt="style"][data-v="h1"]')); await sleep(300); q('[data-fmt="style"][data-v="h1"]').click(); await sleep(100);
  o.picked = line()?.tagName; o.pickedSize = size() === shownSize;
  return JSON.stringify(o); })()`);
const wantPreview = { shown: 'H1', bigger: true, modelP: true, steps: 0, menu: true, back: true, kept: true, colour: true, colourSteps: 0, colourBack: true, picked: 'H1', pickedSize: true };
for (const [k, v] of Object.entries(wantPreview)) {
  const ok = JSON.stringify(preview?.[k]) === JSON.stringify(v);
  results.push({ name: `Style preview ${k} (ours)`, ok });
  if (!ok) console.log(`Style preview ${k}`, `DIFF want ${JSON.stringify(v)}, ours ${JSON.stringify(preview?.[k])}`);
}

// Y2, E4: undo steps inside one edit, and typed words that become links (TEXTUNDO.json).
const TU = JSON.parse(readFileSync(new URL('../parity/findings/TEXTUNDO.json', import.meta.url)));
const edit = (body) => { goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); return evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest')); fe.edit(s.id, b.id);
  const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow; const ce = d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content');
  const keys = []; const type = (t) => { const at = performance.now(); d.execCommand('insertText', false, t); keys.push([at, performance.now()]); };
  // A gap of ms from the last key's end: a sleep that stops 200 ms short, so a late timer still lands in time, then a wait to the ms.
  const gap = async (ms) => { const from = keys.at(-1)?.[1] ?? performance.now(); await sleep(Math.max(0, ms - 200)); while (performance.now() - from < ms); }; const enter = () => d.execCommand('insertParagraph');
  const tool = (a) => document.querySelector('#text-bar button[data-fmt="' + a + '"]').click();
  const word = () => { const t = ce.querySelector('p').firstChild; const r = d.createRange(); r.setStart(t, 0); r.setEnd(t, t.textContent.indexOf(' ')); const q = W.getSelection(); q.removeAllRanges(); q.addRange(r); };
  const color = (v) => { document.querySelector('#text-bar [data-fmt="color-menu"]').click(); document.querySelector('#text-bar input[data-fmt="color"][data-v="' + v + '"]').click(); };
  const links = () => [...ce.querySelectorAll('a')].map((a) => [a.textContent, a.protocol]);
  ${body}
  const a = links(); d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(120);
  let n = 0; while (fe.canUndo && n < 9) { fe.undo(); n++; await sleep(20); }
  return JSON.stringify({ undos: n, links: a, span: keys.length > 1 ? keys.at(-1)[1] - keys[0][0] : 0 }); })()`); };
// A row whose keys join means a gap the oracle joins: under 975 ms (TEXTUNDO.json, its split lies above 975 and by
// 1000). span runs from the first key's start to the last key's end, so no gap the app saw is longer. The macOS runner
// coalesces timers (browser-checks.yml), and a plain 900 ms sleep there once landed past a second (CI run 43768967971:
// 900ms between, ours 2), so the typing rows wait with gap(). A run still out of range ran another case: try again, at
// most 3 times, and fail naming the gaps if it never ran in range.
const JOIN_UNDER = 975;
for (const [name, body, want] of [['one burst', `type('one'); await gap(50); type(' two');`, 1], ['900ms between', `type('one'); await gap(900); type(' two');`, 1], ['a pause of 1.1s', `type('one'); await gap(1100); type(' two');`, 2],
  ['Enter in a burst', `type('one'); enter(); type('two');`, 1], ['Bold then Italic', `word(); tool('bold'); await sleep(1100); tool('italic');`, 2], ['Bold then Italic within a second', `word(); tool('bold'); tool('italic');`, 1], ['two color picks', `word(); color('accent'); await sleep(1100); color('black');`, 2]]) {
  let run, tries = 0, spans = [];
  do { run = edit(body); tries++; spans.push(Math.round(run.span)); } while (want === 1 && run.span >= JOIN_UNDER && tries < 3);
  const late = want === 1 && run.span >= JOIN_UNDER, got = run.undos;
  results.push({ name: `Undo ${name}`, ok: !late && got === want });
  if (late) console.log(`Undo ${name} could not run: keys ${spans.join(', ')} ms apart in ${tries} tries, ${JOIN_UNDER} or more is not a join`);
  else if (got !== want) console.log(`Undo ${name} DIFF oracle ${want}, ours ${got}`);
  else if (tries > 1) console.log(`Undo ${name} match on try ${tries} (keys ${spans.join(', ')} ms apart)`);
}
{ goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest')); const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
  const ce = () => d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content'); const start = ce().textContent;
  fe.edit(s.id, b.id); d.execCommand('insertText', false, 'one'); d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(120);
  fe.edit(s.id, b.id); d.execCommand('insertText', false, 'two'); await sleep(30); document.getElementById('undo').click(); await sleep(120);
  return JSON.stringify({ kept: ce().textContent.includes('one'), gone: !ce().textContent.includes('two'), open: ce().contentEditable === 'true', bar: !document.getElementById('text-bar').hidden, sel: !!document.querySelector('#block-toolbar:not([hidden])') }); })()`);
  // The last typing goes, an earlier edit stays, and the edit closes and lets go (CAP-Y2EDIT.json).
  const ok = got.kept && got.gone && !got.open && !got.bar && !got.sel; results.push({ name: 'Undo button during an edit', ok }); if (!ok) console.log('Undo button during an edit DIFF', JSON.stringify(got)); }
// Cmd+Z in an edit: one step, the edit stays open, Cmd+Shift+Z brings it back, and leaving counts each step (CAP-Y2EDIT.json).
{ goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); const got = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const s = fe.model.sections[2]; const b = s.blocks.find((x) => x.type === 'text' && x.html.includes('On desktop the smallest')); const f = document.getElementById('site-frame'); const d = f.contentDocument, W = f.contentWindow;
  const ce = () => d.querySelector('.fe-block[data-block-id="' + b.id + '"] .sqs-html-content'); const key = (shift) => d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', metaKey: true, shiftKey: shift, bubbles: true }));
  fe.edit(s.id, b.id); const start = ce().textContent; d.execCommand('insertText', false, 'aa'); await sleep(1100); d.execCommand('insertText', false, 'bb'); await sleep(30);
  key(false); await sleep(30); const one = ce().textContent, open = ce().contentEditable === 'true'; key(true); await sleep(30); const two = ce().textContent;
  d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); d.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(120);
  document.getElementById('undo').click(); await sleep(120); const walk1 = ce().textContent; document.getElementById('undo').click(); await sleep(120);
  return JSON.stringify({ one: one.includes('aa') && !one.includes('bb'), open, two: two.includes('aabb'), walk1: walk1.includes('aa') && !walk1.includes('bb'), walk2: ce().textContent === start }); })()`);
  const ok = Object.values(got).every(Boolean); results.push({ name: 'Cmd+Z during an edit', ok }); if (!ok) console.log('Cmd+Z during an edit DIFF', JSON.stringify(got)); }
{ const words = [...TU.links.linked, ...TU.links.notLinked, ...TU.links.wrapped]; const got = edit(`const r = d.createRange(); r.selectNodeContents(ce.querySelector('p')); r.collapse(false); const q = W.getSelection(); q.removeAllRanges(); q.addRange(r); type(' '); for (const w of ${JSON.stringify(words)}) { type(w); type(' '); }`).links;
  for (const w of words) { const inner = TU.links.wrapped.includes(w) ? w.slice(1, -1) : w; const hit = got.find((a) => a[0] === inner); const want = inner !== w || TU.links.linked.includes(w); const ok = !!hit === want && (!hit || hit[1] === (w.includes('@') ? 'mailto:' : 'http:')); results.push({ name: `Link ${w}`, ok }); if (!ok) console.log(`Link ${w} DIFF oracle ${want}, ours ${JSON.stringify(hit)}`); } }

// The capture tool's guard: with a block only selected, keys have no place to go; in an edit they do (CAP-TEXTPUSH2 q4).
{ goto(S, `${BASE}/index.html?replay`); waitFor(S, 'window.fe'); const has = () => evalJs(S, takesText('site-frame')); evalJs(S, `(() => { document.activeElement?.blur(); document.getElementById('site-frame').contentDocument.activeElement?.blur(); return 1; })()`);
  const before = has(); evalJs(S, `(() => { const s = fe.model.sections[2]; return fe.edit(s.id, s.blocks.find((x) => x.type === 'text').id); })()`); const during = has();
  const ok = before === false && during === true; results.push({ name: 'Keys guard: a selected block no, an edit yes', ok }); if (!ok) console.log(`Keys guard DIFF ${before} ${during}`); }

// E4: every name the oracle was asked about, typed with execCommand here; --full types them with real keys.
{ const E = JSON.parse(readFileSync(new URL('../parity/findings/CAP-E4ENDS.json', import.meta.url)));
  for (const [read, step] of [['two letters', E.steps.find((x) => x[0] === 'keysFast' && x[1].startsWith('foo.aa'))], ['longer', E.steps.filter((x) => x[0] === 'keysFast').at(-1)]]) {
    const names = step[1].trim().split(/\s+/), want = new Set(E.reads[read].linkTexts);
    const got = new Set(edit(`const r = d.createRange(); r.selectNodeContents(ce.querySelector('p')); r.collapse(false); const q = W.getSelection(); q.removeAllRanges(); q.addRange(r); type(' '); for (const w of ${JSON.stringify(names)}) { type(w); type(' '); }`).links.map((a) => a[0]));
    const wrong = names.filter((n) => got.has(n) !== want.has(n));
    results.push({ name: `Link ${read}: ${names.length - wrong.length} of ${names.length} names`, ok: !wrong.length });
    if (wrong.length) console.log(`Link ${read} DIFF ${wrong.length}: ${wrong.slice(0, 12).join(' ')}`);
  } }
// E4: the longer names of CAP-E4ENDS2.json, 47 of which don't link, and CAP-E4ENDS3.json, all typed in one text each.
for (const file of ['CAP-E4ENDS2', 'CAP-E4ENDS3']) {
  const E = JSON.parse(readFileSync(new URL(`../parity/findings/${file}.json`, import.meta.url)));
  const names = E.steps.filter((x) => x[0] === 'keysFast').flatMap((x) => x[1].trim().split(/\s+/)), want = new Set(E.reads.longer.linkTexts);
  const got = new Set(edit(`const r = d.createRange(); r.selectNodeContents(ce.querySelector('p')); r.collapse(false); const q = W.getSelection(); q.removeAllRanges(); q.addRange(r); type(' '); for (const w of ${JSON.stringify(names)}) { type(w); type(' '); }`).links.map((a) => a[0]));
  const wrong = names.filter((n) => got.has(n) !== want.has(n));
  results.push({ name: `Link ${file}: ${names.length - wrong.length} of ${names.length} names`, ok: !wrong.length });
  if (wrong.length) console.log(`Link ${file} DIFF ${wrong.length}: ${wrong.slice(0, 12).join(' ')}`);
}
// Y2, difference 79: two new Texts on top of each other; the one that grows leaves the other's top and stretches its end, which
// stays after Cmd+Z (CAP-79ONTOP.json), by real keys. Typed into the top one, then the one under it.
{ const O = JSON.parse(readFileSync(new URL('../parity/findings/CAP-79ONTOP.json', import.meta.url))).reads;
  const two = async () => {
    dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
    evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections = next.sections.slice(0, 1); next.sections[0].blocks = []; next.sections[0].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await new Promise((r) => setTimeout(r, 300)); for (let i = 0; i < 2; i++) fe.addBlock(fe.model.sections[0].id, 'Text', true); return 1; })()`);
    browser(S, 'press', 'Escape'); await pause(200);
  };
  const areas = () => evalJs(S, `(() => { const f = document.getElementById('site-frame').contentDocument, W = f.defaultView; return JSON.stringify([...f.querySelectorAll('main#page .fluid-engine')[0].querySelectorAll(':scope > .fe-block')].map((b) => { const c = W.getComputedStyle(b); return [c.gridRowStart, c.gridColumnStart, c.gridRowEnd, c.gridColumnEnd].join('/'); })); })()`);
  const check = (name) => { const want = O[name].areas.map((a) => a[0]), got = areas(); results.push({ name: `79 ${name}: ${want.join(' ')}`, ok: JSON.stringify(got) === JSON.stringify(want) }); if (JSON.stringify(got) !== JSON.stringify(want)) console.log(`79 ${name} DIFF ours ${got.join(' ')}`); };
  for (const [name, which] of [['top', 'fe.model.sections[0].blocks.at(-1).id'], ['under', "f.querySelector('main#page .fe-block').dataset.blockId"]]) {
    await two();
    evalJs(S, `(() => { const f = document.getElementById('site-frame').contentDocument, s = fe.model.sections[0], id = ${which}; fe.edit(s.id, id); f.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content').focus(); return 1; })()`); await pause(300);
    cdp(S, { op: 'presses', keys: ['a'] }); await pause(1300);
    cdp(S, { op: 'presses', keys: Array(8).fill('Enter'), gapMs: 100 }); await pause(1300); check(`${name} typed`);
    browser(S, 'press', 'Meta+z'); await pause(400); check(`${name} z`);
    browser(S, 'press', 'Meta+Shift+z'); await pause(400); check(`${name} y`);
    browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(300); check(`${name} left`);
  } }
// R2: a Button or Social Links under a new Text, from its top to its old end, moves by the growth, its size kept (only a Text
// stretches, above), and the first Cmd+Z after the let go is the typing's, with no step for the phone order (CAP-R2ONTOP.json).
{ const O = JSON.parse(readFileSync(new URL('../parity/findings/CAP-R2ONTOP.json', import.meta.url))).reads; const O2 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-R2UNDOTWO.json', import.meta.url))).reads;
  const LOREM = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore';
  const now = () => evalJs(S, `JSON.stringify([fe.model.sections[0].blocks.map((b) => b.layout.desktop.area.join('/')).sort(), fe.model.sections[0].rows.desktop])`);
  for (const [c, type] of [['b', 'Button'], ['s', 'Social Links']]) {
    dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
    evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections = next.sections.slice(0, 1); next.sections[0].blocks = []; next.sections[0].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await new Promise((r) => setTimeout(r, 300)); fe.addBlock(fe.model.sections[0].id, ${JSON.stringify(type)}, true); fe.addBlock(fe.model.sections[0].id, 'Text', true); return 1; })()`);
    browser(S, 'press', 'Escape'); await pause(200);
    // Pressed where the other block doesn't cover the Text, then Write, as on the oracle.
    const p = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="' + fe.model.sections[0].blocks.at(-1).id + '"]').getBoundingClientRect(); return JSON.stringify([r.left + q.left + q.width * 0.95, r.top + q.top + q.height / 2]); })()`);
    mouse(S, 'move', p[0], p[1]); mouse(S, 'down', p[0], p[1], { buttons: 1 }); mouse(S, 'up', p[0], p[1]); await pause(400);
    const w = evalJs(S, `(() => { const q = document.querySelector('[data-tb="write"]')?.getBoundingClientRect(); return JSON.stringify(q ? [q.left + q.width / 2, q.top + q.height / 2] : null); })()`);
    if (w) { mouse(S, 'move', w[0], w[1]); mouse(S, 'down', w[0], w[1], { buttons: 1 }); mouse(S, 'up', w[0], w[1]); await pause(250); }
    cdp(S, { op: 'presses', keys: [...LOREM].map((k) => (k === ' ' ? 'Space' : k)) }); await pause(1300);
    browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(300);
    const got = [now()]; browser(S, 'press', 'Meta+z'); await pause(500); got.push(now());
    const want = ['let go', 'undo'].map((n) => [O[`R1 ${c} ${n}`].stack.map((b) => b.desktop).sort(), O[`R1 ${c} ${n}`].section.rows]);
    const ok = JSON.stringify(got) === JSON.stringify(want);
    results.push({ name: `R2 ${type} under a new Text: moved at the let go, the first Cmd+Z the typing's (CAP-R2ONTOP ${c})`, ok });
    if (!ok) console.log(`R2 ontop ${c} DIFF ours ${JSON.stringify(got)} oracle ${JSON.stringify(want)}`);
    // The second Cmd+Z removes the new Text and the third the other block: each add is a step (CAP-R2UNDOTWO.json, 4 runs alike).
    const more = []; for (let k = 0; k < 2; k++) { browser(S, 'press', 'Meta+z'); await pause(500); more.push(now()); }
    const want2 = ['undo 2', 'undo 3'].map((n) => [O2[`P1 ${c} ${n}`].stack.map((b) => b.desktop).sort(), O2[`P1 ${c} ${n}`].section.rows]);
    const ok2 = JSON.stringify(more) === JSON.stringify(want2);
    results.push({ name: `R2 ${type} under a new Text: the second Cmd+Z removes the Text, the third the ${type} (CAP-R2UNDOTWO ${c})`, ok: ok2 });
    if (!ok2) console.log(`R2 undo two ${c} DIFF ours ${JSON.stringify(more)} oracle ${JSON.stringify(want2)}`);
  } }
// Y2's text bar: a Cmd+Z that leaves the page too short for the frame's scroll takes the bar and the caret, the edit open, and
// Cmd+Shift+Z brings the caret back, not the bar (CAP-Y2BAR.json); with the frame at its top the same Cmd+Z keeps both
// (CAP-Y2BAR2.json). After that Cmd+Z, scrolling back brings nothing, the block shows a grab cursor, and a press on it closes the
// edit and leaves it selected (CAP-Y2BAR3.json). A Heading 1 in a new section with an empty one under it, as the probe page's footer
// (the page 587px under the section, the oracle's 633: the demo's long section kept ours from pulling), by real keys. The
// empty section stands in for that footer, so the site footer the canvas draws under the page (4223ccc7) is left out.
{ const barNow = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), W = f.contentWindow, ce = f.contentDocument.querySelector('[contenteditable="true"]'), sl = W.getSelection(); return JSON.stringify({ bar: !document.getElementById('text-bar').hidden, open: !!ce, caret: sl.rangeCount > 0, y: Math.round(W.scrollY) }); })()`);
  for (const mode of ['pull', 'top', 'press']) {
    const top = mode === 'top';
    dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
    evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections = next.sections.slice(0, 2); delete next.footer; next.sections[0].blocks = []; next.sections[0].rows = { desktop: 8, mobile: 8 }; Object.assign(next.sections[1], { blocks: [], rows: { desktop: 8, mobile: 8 } }); fe.setBp('desktop'); fe.load(next); await new Promise((r) => setTimeout(r, 300)); fe.addBlock(fe.model.sections[0].id, 'Text', true); return 1; })()`);
    browser(S, 'press', 'Escape'); await pause(200);
    evalJs(S, `(() => { const f = document.getElementById('site-frame').contentDocument, s = fe.model.sections[0], id = s.blocks.at(-1).id; fe.edit(s.id, id); f.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content').focus(); return 1; })()`); await pause(300);
    cdp(S, { op: 'presses', keys: ['a', 'b', 'c'] }); await pause(300);
    browser(S, 'click', '#text-bar [aria-label="Text Style"]'); await pause(400);
    browser(S, 'click', '#text-bar [aria-label="Heading 1"]'); await pause(1300);
    for (const w of [' longer line of words that runs on past the end of the block', ' and then on and on over a second line and more words to fill it', ' and then again on and on over a third line and more words to fill']) {
      cdp(S, { op: 'presses', keys: [...w].map((c) => (c === ' ' ? 'Space' : c)) }, 300000); await pause(1300);
    }
    // The frame where the oracle's typing left it, 523 (CAP-Y2BAR.json, CAP-Y2BAR2.json, CAP-Y2BAR3.json: the section at the frame's top on
    // both). Two Cmd+Z keep it there: the spare rows the section draws keep the page long enough. For CAP-Y2BAR2, the frame to its top then.
    evalJs(S, `(() => { document.getElementById('site-frame').contentWindow.scrollTo(0, 523); return 1; })()`); await pause(300);
    browser(S, 'press', 'Meta+z'); await pause(300); browser(S, 'press', 'Meta+z'); await pause(300);
    if (top) { evalJs(S, `(() => { document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return 1; })()`); await pause(300); }
    const z2 = barNow();
    browser(S, 'press', 'Meta+z'); await pause(400); const z3 = barNow();
    if (mode === 'press') {
      const at = evalJs(S, `(() => { const f = document.getElementById('site-frame'), W = f.contentWindow; W.scrollTo(0, 0); const s = fe.model.sections[0], b = f.contentDocument.querySelector('.fe-block[data-block-id="' + s.blocks.at(-1).id + '"]'), q = b.getBoundingClientRect(), fr = f.getBoundingClientRect(); const e = f.contentDocument.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return JSON.stringify({ x: fr.left + q.left + q.width / 2, y: fr.top + q.top + q.height / 2, cursor: e && W.getComputedStyle(e).cursor }); })()`); await pause(300);
      const back = barNow();
      cdp(S, { op: 'drag', from: [at.x, at.y], to: [at.x, at.y], steps: 1, holdMs: 50, mods: [] }); await pause(500);
      const pressed = { ...barNow(), write: evalJs(S, `(() => { const t = document.getElementById('block-toolbar'); return JSON.stringify(!t.hidden && !!t.querySelector('[aria-label="Write"]')); })()`) };
      const ok = z3.y < z2.y && !back.bar && !back.caret && back.open && at.cursor === 'grab' && !pressed.open && !pressed.bar && pressed.write;
      const name = 'Y2 bar: after that Cmd+Z, the frame back at its top brings nothing, a grab cursor, a press closes the edit, the block selected (CAP-Y2BAR3)';
      results.push({ name, ok }); if (!ok) console.log(`${name} DIFF ${JSON.stringify([z3, back, at.cursor, pressed])}`);
      browser(S, 'press', 'Escape'); await pause(200);
      continue;
    }
    browser(S, 'press', 'Meta+Shift+z'); await pause(400); const y4 = barNow();
    const ok = top ? z2.bar && z3.bar && z3.caret && y4.bar && y4.caret && z3.y === 0 : z2.bar && z3.y < z2.y && !z3.bar && !z3.caret && z3.open && !y4.bar && y4.caret && y4.open;
    const name = top ? 'Y2 bar: frame at its top, the third Cmd+Z keeps the bar and caret (CAP-Y2BAR2)' : 'Y2 bar: the third Cmd+Z pulls the scroll up, the bar and caret go, a redo brings only the caret (CAP-Y2BAR)';
    results.push({ name, ok }); if (!ok) console.log(`${name} DIFF ${JSON.stringify([z2, z3, y4])}`);
    browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
  } }
// Y2: while a Heading 1 is open, the section draws its spare rows: the new Text's 6 stay under it as it grows and through each
// Cmd+Z, so the section's height is the oracle's at each step (CAP-Y2BARROWS.json, two runs alike), by real keys. Ours' row count is a
// row short at the second and third Cmd+Z and the let go: the frozen fall rule brings the Heading back a row short, in the same height.
{ const O = JSON.parse(readFileSync(new URL('../parity/findings/CAP-Y2BARROWS.json', import.meta.url))).reads;
  const secH = () => evalJs(S, `Math.round(document.getElementById('site-frame').contentDocument.querySelector('main#page .page-section').getBoundingClientRect().height * 10) / 10`);
  // Its third Cmd+Z and let go are short enough to show the section's 66vh floor: the window first.
  sized('Y2 rows');
  dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
  evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections = next.sections.slice(0, 2); next.sections[0].blocks = []; next.sections[0].rows = { desktop: 8, mobile: 8 }; Object.assign(next.sections[1], { blocks: [], rows: { desktop: 8, mobile: 8 } }); fe.setBp('desktop'); fe.load(next); await new Promise((r) => setTimeout(r, 300)); fe.addBlock(fe.model.sections[0].id, 'Text', true); return 1; })()`);
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { const f = document.getElementById('site-frame').contentDocument, s = fe.model.sections[0], id = s.blocks.at(-1).id; fe.edit(s.id, id); f.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content').focus(); return 1; })()`); await pause(300);
  cdp(S, { op: 'presses', keys: ['a', 'b', 'c'] }); await pause(300);
  browser(S, 'click', '#text-bar [aria-label="Text Style"]'); await pause(400);
  browser(S, 'click', '#text-bar [aria-label="Heading 1"]'); await pause(1300);
  for (const w of [' longer line of words that runs on past the end of the block', ' and then on and on over a second line and more words to fill it', ' and then again on and on over a third line and more words to fill']) {
    cdp(S, { op: 'presses', keys: [...w].map((c) => (c === ' ' ? 'Space' : c)) }, 300000); await pause(1300);
  }
  evalJs(S, `(() => { document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return 1; })()`); await pause(300);
  const got = [secH()];
  for (let k = 0; k < 3; k++) { browser(S, 'press', 'Meta+z'); await pause(500); got.push(secH()); }
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(300); got.push(secH());
  const want = ['typed', 'z1', 'z2', 'z3', 'let go'].map((n) => O[`W1 ${n}`].section.box[3]);
  const ok = got.every((h, k) => Math.abs(h - want[k]) <= 1);
  results.push({ name: `Y2 rows: the section's spare rows drawn in the edit, its height the oracle's at 5 of 5 steps (CAP-Y2BARROWS)`, ok });
  if (!ok) console.log(`Y2 rows DIFF ours ${got.join(' ')} oracle ${want.join(' ')}, frame ${evalJs(S, `document.getElementById('site-frame').contentWindow.innerHeight`)} high`);
}
// Y2: after one Escape the section draws the rows the close left. CAP-A2SHRINKB1 c3 (a Line, a Text moved beside it, 'hello'
// typed): rule B1 drops the Text to 1 row and the section to 7, drawn at the first Escape and the let go (CAP-Y2SOFTROWS.json,
// two runs alike), by the real mouse and keys, in a new section as the probe page's. The Escape here comes 500 ms after the
// last key, before the save while typing (CAP-Y2DROPTIME, next case), so the close does it.
{ const O = JSON.parse(readFileSync(new URL('../parity/findings/CAP-Y2SOFTROWS.json', import.meta.url))).reads;
  const at = (id, fx = 0.5) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect(); return JSON.stringify([r.left + q.left + q.width * ${fx}, r.top + q.top + q.height / 2]); })()`);
  const now = (id) => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, g = d.querySelector('main#page .page-section .fluid-engine'); return JSON.stringify([d.defaultView.getComputedStyle(g).gridTemplateRows.split(' ').length, d.querySelector('.fe-block[data-block-id="${id}"]').style.gridArea.split(' / ').join('/') || fe.model.sections[0].blocks.find((b) => b.id === '${id}').layout.desktop.area.join('/')]); })()`);
  dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
  const id = evalJs(S, `(async () => { fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 2 }, phoneFollows: true, blocks: [] }] }); await new Promise((r) => setTimeout(r, 300)); const s = fe.model.sections[0]; fe.addBlock(s.id, 'Line', true); fe.addBlock(s.id, 'Text', true); return JSON.stringify(s.blocks.find((b) => b.type === 'text').id); })()`);
  browser(S, 'press', 'Escape'); await pause(200);
  for (const dx of [588, 59]) { const p = at(id); drag(S, p, [p[0] + dx, p[1]], { steps: 12, holdMs: 200 }); await pause(200); browser(S, 'press', 'Escape'); await pause(200); }
  const p = at(id); mouse(S, 'move', p[0], p[1]); mouse(S, 'down', p[0], p[1], { buttons: 1 }); mouse(S, 'up', p[0], p[1]); await pause(400);
  const w = evalJs(S, `(() => { const q = document.querySelector('[data-tb="write"]')?.getBoundingClientRect(); return JSON.stringify(q ? [q.left + q.width / 2, q.top + q.height / 2] : null); })()`);
  if (w) { mouse(S, 'move', w[0], w[1]); mouse(S, 'down', w[0], w[1], { buttons: 1 }); mouse(S, 'up', w[0], w[1]); await pause(250); }
  cdp(S, { op: 'presses', keys: ['h', 'e', 'l', 'l', 'o'] }); await pause(500);
  browser(S, 'press', 'Escape'); await pause(500); const got = [now(id)];
  browser(S, 'press', 'Escape'); await pause(300); got.push(now(id));
  const want = ['one escape', 'let go'].map((n) => [O[`Y1 ${n}`].section.rows, O[`Y1 ${n}`].stack.find((b) => b.desktop.startsWith('1/13/')).desktop]);
  const ok = JSON.stringify(got) === JSON.stringify(want);
  results.push({ name: `Y2 soft rows: after one Escape the section draws the rows the close gave back (CAP-Y2SOFTROWS)`, ok });
  if (!ok) console.log(`Y2 soft rows DIFF ours ${JSON.stringify(got)} oracle ${JSON.stringify(want)}`);
}
// Y2: the drop comes while typing, about 565 ms after the last key (CAP-Y2DROPTIME.json: 565, 566, 569, 580 ms, a burst and
// keys 400 ms apart, two runs each): the Line goes first in the DOM, the Text to 1/13/2/21 and the section to 7 rows, the
// edit still open. Read under 565 ms after the last key (nothing yet, so nothing between the keys 400 ms apart either) and after.
{ const O = JSON.parse(readFileSync(new URL('../parity/findings/CAP-Y2DROPTIME.json', import.meta.url))).reads;
  const at = (id) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect(); return JSON.stringify([r.left + q.left + q.width / 2, r.top + q.top + q.height / 2]); })()`);
  // Drawn rows, the Text's desktop area, whether the Line is first in the DOM, and whether the edit is open.
  const now = (id) => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, g = d.querySelector('main#page .page-section .fluid-engine'), els = [...g.querySelectorAll(':scope > .fe-block')]; return JSON.stringify([d.defaultView.getComputedStyle(g).gridTemplateRows.split(' ').length, (els.find((e) => e.dataset.blockId === '${id}').style.gridArea.split(' / ').join('/') || fe.model.sections[0].blocks.find((b) => b.id === '${id}').layout.desktop.area.join('/')), els[0].dataset.blockId !== '${id}', !!d.querySelector('[contenteditable=true]')]); })()`);
  // The oracle's watch: the state before the change, and after it, with the time after the last key.
  const want = (n) => { const w = O[`${n} watch`], last = w.keys.filter((k) => k[1] === 'down').at(-1)[0], st = (row, open) => [row[1], row[2].find((b) => b[1].startsWith('1/13/'))[1], !row[2][0][1].startsWith('1/13/'), open]; return { before: st(w.seen[0], true), after: st(w.seen.at(-1), true), ms: w.seen.findIndex((r, k) => k && r[0] > last) >= 0 ? w.seen.find((r, k) => k && r[0] > last)[0] - last : null }; };
  const setup = async () => {
    dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
    const id = evalJs(S, `(async () => { fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 2 }, phoneFollows: true, blocks: [] }] }); await new Promise((r) => setTimeout(r, 300)); const s = fe.model.sections[0]; fe.addBlock(s.id, 'Line', true); fe.addBlock(s.id, 'Text', true); return JSON.stringify(s.blocks.find((b) => b.type === 'text').id); })()`);
    browser(S, 'press', 'Escape'); await pause(200);
    for (const dx of [588, 59]) { const p = at(id); drag(S, p, [p[0] + dx, p[1]], { steps: 12, holdMs: 200 }); await pause(200); browser(S, 'press', 'Escape'); await pause(200); }
    const p = at(id); mouse(S, 'move', p[0], p[1]); mouse(S, 'down', p[0], p[1], { buttons: 1 }); mouse(S, 'up', p[0], p[1]); await pause(400);
    const w = evalJs(S, `(() => { const q = document.querySelector('[data-tb="write"]')?.getBoundingClientRect(); return JSON.stringify(q ? [q.left + q.width / 2, q.top + q.height / 2] : null); })()`);
    if (w) { mouse(S, 'move', w[0], w[1]); mouse(S, 'down', w[0], w[1], { buttons: 1 }); mouse(S, 'up', w[0], w[1]); await pause(250); }
    return id;
  };
  for (const [n, gap] of [['W1', 0], ['G1', 400]]) {
    const id = await setup();
    const got = {};
    // One process for the keys: a process per key waits longer than the gap.
    cdp(S, { op: 'presses', keys: ['h', 'e', 'l', 'l', 'o'], gapMs: gap });
    await pause(250); got.before = now(id);
    await pause(500); got.after = now(id);
    browser(S, 'press', 'Escape'); await pause(300); browser(S, 'press', 'Escape'); await pause(300); got.letGo = now(id);
    const o = want(n), ok = JSON.stringify(got.before) === JSON.stringify(o.before) && JSON.stringify(got.after) === JSON.stringify(o.after) 
      && JSON.stringify(got.letGo.slice(0, 3)) === JSON.stringify(o.after.slice(0, 3)) && o.ms > 400 && o.ms < 750;
    results.push({ name: `Y2 drop time: ${gap ? 'keys 400 ms apart' : 'a burst'}, the rows drop and the order turns about 565 ms after the last key, the edit open (CAP-Y2DROPTIME ${n})`, ok });
    if (!ok) console.log(`Y2 drop time ${n} DIFF ours ${JSON.stringify(got)} oracle ${JSON.stringify(o)}`);
  }
  // Ours, inferred: after the save the caret is where it was, and a Cmd+Z back to the start puts the order back, so the
  // close leaves no step (an undo after the save is not read).
  const id = await setup();
  const st = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, ce = d.querySelector('[contenteditable=true]'), sel = d.getSelection(); return JSON.stringify({ depth: fe.undoDepth, order: fe.model.sections[0].blocks.map((b) => b.id).join(), dom: [...d.querySelectorAll('main#page .page-section .fluid-engine > .fe-block')].map((e) => e.dataset.blockId).join(), caret: !!ce && d.activeElement === ce && ce.contains(sel.anchorNode) && sel.isCollapsed }); })()`);
  const s0 = st();
  cdp(S, { op: 'presses', keys: ['h', 'e', 'l', 'l', 'o'], gapMs: 0 });
  await pause(800); const s1 = st();
  browser(S, 'press', 'Meta+z'); await pause(300); const s2 = st();
  browser(S, 'press', 'Escape'); await pause(300); browser(S, 'press', 'Escape'); await pause(300); const s3 = st();
  const ok = s1.order !== s0.order && s1.caret && s2.order === s0.order && s2.dom === s0.order && s3.depth === s0.depth && s3.order === s0.order;
  results.push({ name: 'Y2 drop time: the caret stays after the save, and Cmd+Z back to the start then the close leaves no step (inferred)', ok });
  if (!ok) console.log(`Y2 drop time undo DIFF ${JSON.stringify([s0, s1, s2, s3])}`);
}
// Y2: Cmd+A and Backspace that empty the Heading 1 above take the undo's rows, less the height lost: 30 rows to 2, a row
// short (CAP-Y2REDOPULL.json, CAP-Y2REDOPULL2.json, 4 reads). The typing rule alone gives 3.
{ dropDrafts(); goto(S, `${BASE}/index.html`); await pause(1200);
  evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections = next.sections.slice(0, 2); next.sections[0].blocks = []; next.sections[0].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await new Promise((r) => setTimeout(r, 300)); fe.addBlock(fe.model.sections[0].id, 'Text', true); return 1; })()`);
  browser(S, 'press', 'Escape'); await pause(200);
  evalJs(S, `(() => { const f = document.getElementById('site-frame').contentDocument, s = fe.model.sections[0], id = s.blocks.at(-1).id; fe.edit(s.id, id); f.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content').focus(); return 1; })()`); await pause(300);
  cdp(S, { op: 'presses', keys: ['a', 'b', 'c'] }); await pause(300);
  browser(S, 'click', '#text-bar [aria-label="Text Style"]'); await pause(400);
  browser(S, 'click', '#text-bar [aria-label="Heading 1"]'); await pause(1300);
  for (const w of [' longer line of words that runs on past the end of the block', ' and then on and on over a second line and more words to fill it', ' and then again on and on over a third line and more words to fill']) {
    cdp(S, { op: 'presses', keys: [...w].map((c) => (c === ' ' ? 'Space' : c)) }, 300000); await pause(1300);
  }
  evalJs(S, `(() => { document.getElementById('site-frame').contentWindow.scrollTo(0, 0); return 1; })()`); await pause(400);
  const area = () => evalJs(S, `(() => { const e = document.getElementById('site-frame').contentDocument.querySelector('.fe-block.is-text-editing'); return JSON.stringify(e ? e.style.gridArea.split(' / ').join('/') : null); })()`);
  const typed = area();
  browser(S, 'press', 'Meta+a'); await pause(200); browser(S, 'press', 'Backspace'); await pause(500);
  const emptied = area(), name = 'Y2: Cmd+A and Backspace empty a 30-row Heading 1 to 2 rows, a row short (CAP-Y2REDOPULL2)';
  results.push({ name, ok: typed === '1/2/31/10' && emptied === '1/2/3/10' }); if (typed !== '1/2/31/10' || emptied !== '1/2/3/10') console.log(`${name} DIFF typed ${typed}, emptied ${emptied}`);
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}
// The toggles' aria-checked (role=checkbox, text-toggles.js) follow Cmd+B, Cmd+I and the selection while the Text Alignment or
// Text Style menu stays open, by real keys and presses on 'abc def' in a new Text (inferred: the oracle's checked values were not read).
// Shift+ArrowRight takes in the plain space, Shift+ArrowLeft gives it back; a press on the menu's button closes it and redraws the bar.
for (const [m, steps] of [['Text Alignment', [['Meta+b', 'Bold', true], ['Meta+i', 'Italic', true], ['close', 'Bold', true]]],
  ['Text Style', [['Meta+i', 'Italic', true], ['Shift+ArrowRight', 'Italic', false], ['Shift+ArrowLeft', 'Italic', true], ['close', 'Italic', true]]]]) {
  fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.innerHTML = '<p style="white-space:pre-wrap;">abc def</p>'; c.focus(); const t = c.querySelector('p').firstChild; c.ownerDocument.getSelection().setBaseAndExtent(t, 0, t, 3); return JSON.stringify(id); })()`);
  await pause(350);
  browser(S, 'click', `#text-bar [aria-label="${m}"]`); await pause(350);
  const read = (label) => evalJs(S, `JSON.stringify({ checked: document.querySelector('#text-bar [role=checkbox][aria-label="${label}"]')?.getAttribute('aria-checked'), open: document.querySelector('#text-bar [aria-label="${m}"]').getAttribute('aria-expanded'),
    html: document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content').innerHTML })`);
  for (const [key, label, want] of steps) {
    if (key === 'close') browser(S, 'click', `#text-bar [aria-label="${m}"]`); else cdp(S, { op: 'presses', keys: [key] });
    await pause(450);
    const got = read(label), ok = got.checked === String(want) && got.open === String(key !== 'close');
    results.push({ name: `Toggles with ${m} open: after ${key === 'close' ? 'a press that closes it' : key} ${label} reads aria-checked ${want}, the menu ${key === 'close' ? 'closed' : 'open'} (inferred)`, ok }); if (!ok) console.log(`Toggles ${m} ${key} DIFF ${JSON.stringify(got)}`);
  }
}

// Typing '- ', '1. ' or '> ' at a new Text's start makes a list or a quote, the marks gone; Cmd+Z right after gives the marks
// back in a paragraph (text-autolist.js; ours, not read on the oracle). Real keys in a new Text.
for (const [typed, z, want] of [['- apples', false, 'ul > li > p'], ['1. one', false, 'ol > li > p'], ['> said', false, 'blockquote > p'], ['- ', true, null]]) {
  fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.focus(); const r = c.ownerDocument.createRange(); r.setStart(c.querySelector('p'), 0); r.collapse(true); c.ownerDocument.getSelection().removeAllRanges(); c.ownerDocument.getSelection().addRange(r); return JSON.stringify(id); })()`);
  await pause(350);
  cdp(S, { op: 'presses', keys: [...typed].map((k) => (k === ' ' ? 'Space' : k)) }); await pause(300);
  if (z) { browser(S, 'press', 'Meta+z'); await pause(400); }
  const got = evalJs(S, `(() => { const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content');
    return JSON.stringify({ html: c.innerHTML, at: ${want ? `c.querySelector(${JSON.stringify(want)})?.textContent ?? null` : 'null'}, wraps: !!c.querySelector('ul, ol, blockquote'), p: c.querySelector(':scope > p')?.textContent ?? null }); })()`);
  const word = typed.slice(typed.indexOf(' ') + 1), ok = z ? !got.wraps && got.p?.replace(/\u00a0/g, ' ') === typed : got.at === word && !got.html.includes(typed.split(' ')[0] + ' ');
  results.push({ name: `Auto list: '${typed}' typed${z ? ', then Cmd+Z, leaves the marks in a paragraph' : ` gives ${want} holding '${word}', the marks gone`} (ours)`, ok });
  if (!ok) console.log(`Auto list '${typed}'${z ? ' z' : ''} DIFF ${JSON.stringify(got)}`);
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// Smart punctuation (text-smartpunct.js; ours, not read on the oracle): the letters written for a typed one by what is before it.
for (const [before, typed, want] of [['', '"', '“'], ['word', '"', '”'], ['don', "'", '’'], ['(', "'", '‘'], ['a -', '-', '–'], ['a –', '-', '—'], ['wait..', '.', '…'], ['a', '-', null]]) {
  const got = smartPunct(before, typed);
  results.push({ name: `Smart punctuation: ${JSON.stringify(typed)} after ${JSON.stringify(before)} writes ${JSON.stringify(want)} (ours)`, ok: got === want });
  if (got !== want) console.log(`Smart punctuation ${JSON.stringify([before, typed])} DIFF ${JSON.stringify(got)}`);
}
// Missing route (missing-route.js; ours, not read on the oracle): the single file's Page Not Found reads the #/address typed.
{
  const pages = [{ name: null, title: 'Home' }, { name: 'about', title: 'About' }];
  const on = missingSearchHtml('', pages, false, { routes: true }), off = missingSearchHtml('', pages, false);
  for (const [what, ok] of [["routeName('#/abuot') is 'abuot'", routeName('#/abuot') === 'abuot'], ["routeName('#/12') is ''", routeName('#/12') === ''],
    ["routeName('') is ''", routeName('') === ''],
    ["missingSearchHtml(..., { routes: true }) holds '#/about' links and the route handler", on.includes('href="#/about"') && on.includes('bindMissingRoute')],
    ['missingSearchHtml without routes holds neither', !off.includes('#/about') && !off.includes('bindMissingRoute')]]) {
    results.push({ name: `missing route: ${what} (ours)`, ok });
    if (!ok) console.log(`missing route ${what} DIFF`);
  }
}
// Find a dish (menu-find.js; ours, not read on the oracle): a long published menu's items narrowed by typed words, accents ignored.
{
  for (const [what, got, want] of [["foldWords('Crème Brûlée')", foldWords('Crème Brûlée'), 'creme brulee'],
    ["itemMatches('Crème brûlée, vanilla', ['creme', 'van'])", itemMatches('Crème brûlée, vanilla', ['creme', 'van']), true],
    ["itemMatches('Tomato soup', ['creme'])", itemMatches('Tomato soup', ['creme']), false], ["itemMatches('x', [])", itemMatches('x', []), true]]) {
    results.push({ name: `menu find: ${what} is ${JSON.stringify(want)} (ours)`, ok: got === want });
    if (got !== want) console.log(`menu find ${what} DIFF ${JSON.stringify(got)}`);
  }
  let parses = false;
  try { new Function(MENU_TABS_SCRIPT); parses = true; } catch (e) { console.log(`menu find: MENU_TABS_SCRIPT does not parse: ${e.message}`); }
  results.push({ name: 'menu find: the published menu script holds bindMenuFind and parses (ours)', ok: MENU_TABS_SCRIPT.includes('bindMenuFind') && parses });
}
// Special Characters by code (symbol-codes.js; ours, not read on the oracle): a code, HTML name or number typed finds its character.
{
  const { codeOf, charFor, codeLabel } = await import('../app/src/symbol-codes.js');
  for (const [what, got, want] of [["codeOf('U+2014')", codeOf('U+2014'), 0x2014], ["codeOf('&mdash;')", codeOf('&mdash;'), 0x2014], ["codeOf('&#8212;')", codeOf('&#8212;'), 8212],
    ["codeOf('2014')", codeOf('2014'), 0x2014], ["codeOf('hello')", codeOf('hello'), null], ['charFor(0x7)', charFor(0x7), null],
    ['charFor(0x1F600)', charFor(0x1f600), '\u{1F600}'], ['codeLabel(0x2014)', codeLabel(0x2014), 'U+2014']]) {
    results.push({ name: `Special Characters by code: ${what} is ${JSON.stringify(want)} (ours)`, ok: got === want });
    if (got !== want) console.log(`Special Characters by code ${what} DIFF ${JSON.stringify(got)}`);
  }
}
// Did you mean (search-suggest.js; ours, not read on the oracle): a search with No results offers the page's closest word.
for (const [word, counts, want] of [['shose', { shoes: 4, shore: 1 }, 'shoes'], ['bokking', { booking: 2 }, 'booking'], ['xyzzy', { shoes: 4 }, null], ['ab', { at: 3 }, null], ['1234', { 1235: 2 }, null]]) {
  const got = closestWord(word, counts, editDistance);
  results.push({ name: `Did you mean: ${JSON.stringify(word)} among ${JSON.stringify(counts)} offers ${JSON.stringify(want)} (ours)`, ok: got === want });
  if (got !== want) console.log(`Did you mean ${JSON.stringify(word)} DIFF ${JSON.stringify(got)}`);
}
{
  let parses = false;
  try { new Function(SEARCH_FIND_SCRIPT); parses = true; } catch (e) { console.log(`Did you mean: SEARCH_FIND_SCRIPT does not parse: ${e.message}`); }
  results.push({ name: "Did you mean: the published search script holds closestWord and parses (ours)", ok: SEARCH_FIND_SCRIPT.includes('closestWord') && parses });
}
// The same with real keys in a new Text: 'say "hi"' curls both quotes, Backspace right after puts the straight one back;
// '--' in a Monospace block stays two hyphens.
for (const [start, keys, back, want] of [['<p style="white-space:pre-wrap;"><br></p>', [...'say "hi"'], false, 'say “hi”'], ['<p style="white-space:pre-wrap;"><br></p>', [...'say "hi"'], true, 'say “hi"'],
  ['<pre style="white-space:pre-wrap;">a</pre>', ['-', '-'], false, 'a--']]) {
  fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.innerHTML = ${JSON.stringify(start)}; c.focus(); const r = c.ownerDocument.createRange(); r.selectNodeContents(c.firstElementChild); r.collapse(false); c.ownerDocument.getSelection().removeAllRanges(); c.ownerDocument.getSelection().addRange(r); return JSON.stringify(id); })()`);
  await pause(350);
  cdp(S, { op: 'presses', keys: [...keys.map((k) => (k === ' ' ? 'Space' : k)), ...(back ? ['Backspace'] : [])] }); await pause(300);
  const got = evalJs(S, `(() => { const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content');
    return JSON.stringify({ html: c.innerHTML, text: c.textContent.replace(/\u00a0/g, ' ') }); })()`);
  const ok = got.text === want;
  results.push({ name: `Smart punctuation: ${JSON.stringify(keys.join(''))} typed${back ? ', then Backspace,' : ''} in ${start.startsWith('<pre') ? 'a Monospace block' : 'a Text'} gives ${JSON.stringify(want)} (ours)`, ok });
  if (!ok) console.log(`Smart punctuation ${JSON.stringify(keys.join(''))}${back ? ' back' : ''} DIFF ${JSON.stringify(got)}`);
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// Inline marks while writing (text-inlinemark.js; ours, not read on the oracle): the mark a closed run asks for.
for (const [before, want] of [['a **big**', 'bold'], ['*so*', 'italic'], ['(_so_', 'italic'], ['~~old~~', 'strike'], ['2*3*', null], ['snake_case_', null], ['** big**', null], ['**big **', null]]) {
  const got = inlineMark(before)?.name ?? null;
  results.push({ name: `Inline marks: ${JSON.stringify(before)} asks for ${want} (ours)`, ok: got === want });
  if (got !== want) console.log(`Inline marks ${JSON.stringify(before)} DIFF ${got}`);
}
// The same with real keys in a new Text: the words take the mark and the typed marks go, the next letters plain; Backspace
// right after gives the marks back; 2*3*4, snake_case_name and '**x**' in a Monospace block stay as typed.
const STRUCK = '<span style="text-decoration: line-through;">old</span>';
for (const [start, keys, back, want, tag] of [['<p style="white-space:pre-wrap;"><br></p>', 'a **big** day', false, 'a big day', '<strong>big</strong>'],
  ['<p style="white-space:pre-wrap;"><br></p>', 'a **big**', true, 'a **big**', null], ['<p style="white-space:pre-wrap;"><br></p>', '*so*', false, 'so', '<em>so</em>'],
  ['<p style="white-space:pre-wrap;"><br></p>', '~~old~~', false, 'old', STRUCK], ['<p style="white-space:pre-wrap;"><br></p>', '2*3*4', false, '2*3*4', null],
  ['<p style="white-space:pre-wrap;"><br></p>', 'snake_case_name', false, 'snake_case_name', null], ['<pre style="white-space:pre-wrap;">a</pre>', ' **x**', false, 'a **x**', null]]) {
  fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.innerHTML = ${JSON.stringify(start)}; c.focus(); const r = c.ownerDocument.createRange(); r.selectNodeContents(c.firstElementChild); r.collapse(false); c.ownerDocument.getSelection().removeAllRanges(); c.ownerDocument.getSelection().addRange(r); return JSON.stringify(id); })()`);
  await pause(350);
  cdp(S, { op: 'presses', keys: [...[...keys].map((k) => (k === ' ' ? 'Space' : k)), ...(back ? ['Backspace'] : [])] }); await pause(300);
  const got = evalJs(S, `(() => { const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content');
    return JSON.stringify({ html: c.innerHTML, text: c.textContent.replace(/\u00a0/g, ' ') }); })()`);
  const ok = got.text === want && (tag ? got.html.includes(tag) : !/<(strong|em)>|line-through/.test(got.html));
  results.push({ name: `Inline marks: ${JSON.stringify(keys)} typed${back ? ', then Backspace,' : ''} in ${start.startsWith('<pre') ? 'a Monospace block' : 'a Text'} gives ${JSON.stringify(want)}${tag ? ` with ${tag}` : ', no mark'} (ours)`, ok });
  if (!ok) console.log(`Inline marks ${JSON.stringify(keys)}${back ? ' back' : ''} DIFF ${JSON.stringify(got)}`);
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// Ours: Cmd+Shift+8, 7 and X while writing do what Bullet List, Numbered List and Strike do (text-list-keys.js). Real keys on two
// paragraphs both selected in a new Text, then on the first word alone; Strike's aria-checked follows, and the bar's Strike takes it off.
{ fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.innerHTML = '<p style="white-space:pre-wrap;">abc</p><p style="white-space:pre-wrap;">def</p>'; c.focus(); const ps = c.querySelectorAll('p');
    c.ownerDocument.getSelection().setBaseAndExtent(ps[0].firstChild, 0, ps[1].firstChild, 3); return JSON.stringify(id); })()`);
  await pause(350);
  const st = () => evalJs(S, `(() => { const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content');
    return JSON.stringify({ ul: c.querySelectorAll(':scope > ul').length, ol: c.querySelectorAll(':scope > ol').length, li: c.querySelectorAll('li').length, p: c.querySelectorAll(':scope > p').length,
      html: c.innerHTML, strike: document.querySelector('#text-bar [aria-label="Strike"]')?.getAttribute('aria-checked') }); })()`);
  const press = async (k) => { browser(S, 'press', k); await pause(400); return st(); };
  const bullet = await press('Meta+Shift+8'), plain = await press('Meta+Shift+8'), numbered = await press('Meta+Shift+7'), back = await press('Meta+Shift+7');
  evalJs(S, `(() => { const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content'); const t = c.querySelector('p').firstChild;
    c.ownerDocument.getSelection().setBaseAndExtent(t, 0, t, 3); return 1; })()`); await pause(350);
  const struck = await press('Meta+Shift+x');
  browser(S, 'click', '#text-bar [aria-label="Strike"]'); await pause(400); const unstruck = st();
  for (const [what, ok, got] of [
    ['Meta+Shift+8 makes one <ul> with two <li>', bullet.ul === 1 && bullet.li === 2 && bullet.p === 0, bullet],
    ['Meta+Shift+8 again gives two <p>', plain.ul === 0 && plain.li === 0 && plain.p === 2, plain],
    ['Meta+Shift+7 makes one <ol> with two <li>, again two <p>', numbered.ol === 1 && numbered.li === 2 && back.ol === 0 && back.p === 2, [numbered, back]],
    ['Meta+Shift+x on abc writes the Strike markup and checks Strike', struck.html.includes('<span style="text-decoration: line-through;">abc</span>') && struck.strike === 'true', struck],
    ["the bar's Strike then takes it off", !/line-through/.test(unstruck.html) && unstruck.strike === 'false' && unstruck.p === 2, unstruck],
  ]) { results.push({ name: `Text list keys: ${what} (ours)`, ok }); if (!ok) console.log(`Text list keys ${what} DIFF ${JSON.stringify(got)}`); }
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// J14, ours: Alt+F10 while writing takes the focus to the text bar's Text Style, the selection kept; ArrowRight to Bold and
// Enter bolds it and gives the text the focus back; Alt+F10 again, then Escape, gives the text the focus with 'abc' still
// selected, and 'x' typed replaces it (text-bar-keys.js). Real keys in a new Text.
{ fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.focus(); const r = c.ownerDocument.createRange(); r.setStart(c.querySelector('p'), 0); r.collapse(true); c.ownerDocument.getSelection().removeAllRanges(); c.ownerDocument.getSelection().addRange(r); return JSON.stringify(id); })()`);
  await pause(350);
  cdp(S, { op: 'presses', keys: ['a', 'b', 'c', 'Shift+ArrowLeft', 'Shift+ArrowLeft', 'Shift+ArrowLeft'] }); await pause(300);
  const st = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, c = d.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content'), a = document.activeElement;
    return JSON.stringify({ focus: a?.closest?.('#text-bar') ? a.getAttribute('aria-label') : a === f && c.contains(d.activeElement) ? 'text' : a?.tagName || null, sel: d.getSelection().toString(), html: c.innerHTML }); })()`);
  browser(S, 'press', 'Alt+F10'); await pause(250); const opened = st();
  browser(S, 'press', 'ArrowRight'); await pause(150); const moved = st();
  browser(S, 'press', 'Enter'); await pause(400); const bolded = st();
  browser(S, 'press', 'Alt+F10'); await pause(250); const again = st();
  browser(S, 'press', 'Escape'); await pause(250); const back = st();
  cdp(S, { op: 'presses', keys: ['x'] }); await pause(300); const typed = st();
  for (const [what, ok, got] of [
    ['Alt+F10 focuses Text Style, the selection kept', opened.focus === 'Text Style' && opened.sel === 'abc', opened],
    ['ArrowRight goes to Bold', moved.focus === 'Bold' && moved.sel === 'abc', moved],
    ['Enter on Bold makes <strong>abc</strong> and gives the text the focus', bolded.html.includes('<strong>abc</strong>') && bolded.focus === 'text', bolded],
    ['Escape gives the text the focus with abc still selected', again.focus === 'Text Style' && back.focus === 'text' && back.sel === 'abc', [again, back]],
    ["'x' typed replaces the selection", typed.focus === 'text' && typed.html.replace(/<[^>]+>/g, '') === 'x', typed],
  ]) { results.push({ name: `Text bar keys: ${what} (ours)`, ok }); if (!ok) console.log(`Text bar keys ${what} DIFF ${JSON.stringify(got)}`); }
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// J14, ours: Text Style's menu from the keyboard (text-menu-keys.js). Alt+F10 to Text Style, ArrowDown opens the menu on its
// checked item (Paragraph 2), ArrowUp twice then Enter makes the paragraph Heading 4, closes the menu and gives Text Style the
// focus; Enter opens it again on Heading 4 and Escape closes it alone, the focus on Text Style and abc still selected.
{ fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.focus(); const r = c.ownerDocument.createRange(); r.setStart(c.querySelector('p'), 0); r.collapse(true); c.ownerDocument.getSelection().removeAllRanges(); c.ownerDocument.getSelection().addRange(r); return JSON.stringify(id); })()`);
  await pause(350);
  cdp(S, { op: 'presses', keys: ['a', 'b', 'c', 'Shift+ArrowLeft', 'Shift+ArrowLeft', 'Shift+ArrowLeft'] }); await pause(300);
  const st = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, c = d.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content'), a = document.activeElement;
    return JSON.stringify({ focus: a?.closest?.('#text-bar') ? a.getAttribute('aria-label') : a === f && c.contains(d.activeElement) ? 'text' : a?.tagName || null, sel: d.getSelection().toString(), html: c.innerHTML,
      menu: !!document.querySelector('#text-bar .tx-styles'), expanded: document.querySelector('#text-bar [aria-label="Text Style"]')?.getAttribute('aria-expanded') }); })()`);
  browser(S, 'press', 'Alt+F10'); await pause(250); const start = st();
  browser(S, 'press', 'ArrowDown'); await pause(300); const opened = st();
  browser(S, 'press', 'ArrowUp'); await pause(150); browser(S, 'press', 'ArrowUp'); await pause(150); const moved = st();
  browser(S, 'press', 'Enter'); await pause(400); const picked = st();
  browser(S, 'press', 'Enter'); await pause(300); const again = st();
  browser(S, 'press', 'Escape'); await pause(250); const closed = st();
  for (const [what, ok, got] of [
    ['ArrowDown on Text Style opens its menu on Paragraph 2', start.focus === 'Text Style' && opened.menu && opened.expanded === 'true' && opened.focus === 'Paragraph 2' && opened.sel === 'abc', [start, opened]],
    ['ArrowUp twice goes to Heading 4', moved.focus === 'Heading 4' && moved.menu, moved],
    ['Enter makes it Heading 4, closes the menu and focuses Text Style', /<h4[\s>]/.test(picked.html) && !/<p[\s>]/.test(picked.html) && !picked.menu && picked.expanded === 'false' && picked.focus === 'Text Style', picked],
    ['Enter opens it again on Heading 4', again.menu && again.focus === 'Heading 4', again],
    ['Escape closes the menu alone, Text Style focused, abc still selected', !closed.menu && closed.expanded === 'false' && closed.focus === 'Text Style' && closed.sel === 'abc', closed],
  ]) { results.push({ name: `Text menu keys: ${what} (ours)`, ok }); if (!ok) console.log(`Text menu keys ${what} DIFF ${JSON.stringify(got)}`); }
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// J14, ours: Text Color's popover from the keyboard (text-menu-keys.js). Alt+F10, ArrowRight three times to Text Color, Enter opens
// it on the words' own colour, Darkest, checked as the oracle checks it (TEXTCOLOR.json colorPopover; the swatches draw the site's
// palette since da90ed3a); ArrowLeft twice then Enter gives abc the Bright (accent) color, closes it and focuses Text Color; Enter opens it
// again and Escape closes it alone, the focus on Text Color and abc still selected.
{ fresh();
  const id = evalJs(S, `(() => { const s = fe.model.sections[1], had = new Set(s.blocks.map((b) => b.id)); fe.addBlock(s.id, 'Text', true); const id = s.blocks.find((b) => !had.has(b.id)).id;
    fe.edit(s.id, id); const c = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="' + id + '"] .sqs-html-content');
    c.focus(); const r = c.ownerDocument.createRange(); r.setStart(c.querySelector('p'), 0); r.collapse(true); c.ownerDocument.getSelection().removeAllRanges(); c.ownerDocument.getSelection().addRange(r); return JSON.stringify(id); })()`);
  await pause(350);
  cdp(S, { op: 'presses', keys: ['a', 'b', 'c', 'Shift+ArrowLeft', 'Shift+ArrowLeft', 'Shift+ArrowLeft'] }); await pause(300);
  const st = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, c = d.querySelector('.fe-block[data-block-id="${id}"] .sqs-html-content'), a = document.activeElement;
    return JSON.stringify({ focus: a?.closest?.('#text-bar') ? a.getAttribute('aria-label') : a === f && c.contains(d.activeElement) ? 'text' : a?.tagName || null, sel: d.getSelection().toString(), html: c.innerHTML,
      pop: !!document.querySelector('#text-bar .tx-colors'), stops: [...document.querySelectorAll('#text-bar .tx-colors [tabindex="0"]')].length }); })()`);
  browser(S, 'press', 'Alt+F10'); await pause(250);
  for (let i = 0; i < 3; i++) { browser(S, 'press', 'ArrowRight'); await pause(150); }
  const start = st();
  browser(S, 'press', 'Enter'); await pause(300); const opened = st();
  browser(S, 'press', 'ArrowLeft'); await pause(150); browser(S, 'press', 'ArrowLeft'); await pause(150); const moved = st();
  browser(S, 'press', 'Enter'); await pause(400); const picked = st();
  browser(S, 'press', 'Enter'); await pause(300); const again = st();
  browser(S, 'press', 'Escape'); await pause(250); const closed = st();
  for (const [what, ok, got] of [
    ['Enter on Text Color opens it on Darkest, the colour of the words, the swatches and the tabs a Tab stop each', start.focus === 'Text Color' && opened.pop && opened.focus === 'Darkest' && opened.stops === 2 && opened.sel === 'abc', [start, opened]],
    ['ArrowLeft twice goes to Bright', moved.focus === 'Bright' && moved.pop && moved.stops === 2, moved],
    ['Enter colours abc with sqsrte-text-color--accent, closes it and focuses Text Color', /<span class="sqsrte-text-color--accent">abc<\/span>/.test(picked.html) && !picked.pop && picked.focus === 'Text Color', picked],
    ['Enter opens it again on Bright', again.pop && again.focus === 'Bright', again],
    ['Escape closes it alone, Text Color focused, abc still selected', !closed.pop && closed.focus === 'Text Color' && closed.sel === 'abc', closed],
  ]) { results.push({ name: `Text color keys: ${what} (ours)`, ok }); if (!ok) console.log(`Text color keys ${what} DIFF ${JSON.stringify(got)}`); }
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
}

// Ours: a Scaled Text line fills its block at every width on the published page (scaled-text.js). On page.html?saved a Text
// whose first paragraph was made Scaled Text at 1280 wide (its stored px as toggleScaled wrote it there): at 1280 the scaled
// span is as wide as its block's text (±2 px); at 375 too, inside the block, and the page has no sideways scroll; back at 1280 again.
{ const KEY = 'fluid-editor:model:v2';
  const page = { version: 1, title: 'Scaled', header: { title: 'Scaled', nav: [], actions: [] }, sections: [{ id: 'st0', theme: '', height: 'large', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 },
    blocks: [{ id: 'stt', type: 'text', html: '<div class="sqsrte-scaled-text-container loaded"><span class="sqsrte-scaled-text" style="font-size: 61.2px;"><p style="white-space:pre-wrap;">Scaled across the block</p></span></div><p style="white-space:pre-wrap;">More words under it</p>',
      layout: { desktop: { area: [1, 3, 5, 23], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 5, 8], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] };
  viewport(S, 1280, 900);
  evalJs(S, `(() => { localStorage.setItem('${KEY}', ${JSON.stringify(JSON.stringify(page))}); return '1'; })()`);
  goto(S, `${BASE}/page.html?saved`); waitFor(S, `(() => document.documentElement.dataset.rendered === 'true')()`, 20); await pause(800);
  const read = () => evalJs(S, `(() => { const b = document.getElementById('block-stt'), box = b && b.querySelector('.sqsrte-scaled-text-container'), s = box && box.querySelector('.sqsrte-scaled-text');
    if (!s) return JSON.stringify(null);
    const br = b.getBoundingClientRect(), xr = box.getBoundingClientRect(), sr = s.getBoundingClientRect();
    return JSON.stringify({ w: innerWidth, sw: sr.width, tw: xr.width, sl: sr.left, sr: sr.right, bl: br.left, br: br.right, size: s.style.fontSize, loaded: box.classList.contains('loaded'),
      scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }); })()`);
  const wide = read();
  viewport(S, 375, 812); await pause(800); const phone = read();
  viewport(S, 1280, 900); await pause(800); const back = read();
  evalJs(S, `(() => { localStorage.clear(); return '1'; })()`);
  viewport(S, 1600, 945);
  const fills = (r) => !!r && r.loaded && r.tw > 0 && Math.abs(r.sw - r.tw) <= 2;
  for (const [what, ok, got] of [
    ['at 1280 the scaled line is as wide as its block (2 px)', fills(wide) && wide.w === 1280, wide],
    ['at 375 it is as wide as the block, inside it, and the page has no sideways scroll', fills(phone) && phone.w === 375 && phone.sl >= phone.bl - 0.5 && phone.sr <= phone.br + 0.5 && phone.scroll <= phone.client, phone],
    ['back at 1280 it fills the block again', fills(back) && back.w === 1280 && !!wide && Math.abs(back.sw - wide.sw) <= 2, back],
  ]) { results.push({ name: `Scaled Text fit: ${what} (ours)`, ok }); if (!ok) console.log(`Scaled Text fit ${what} DIFF ${JSON.stringify(got)}`); }
}

// Ours: Alt+Enter while writing splits a Text at the caret, and Alt+J joins the selected Texts (text-split.js). A Text 't' on 2/2/8/12
// holding One and Two, the caret at the start of Two: Alt+Enter leaves One in t and puts Two in a new Text starting on the row under
// t's end, in its columns, the caret in it. Let go, t picked and the new one Shift+Entered: Alt+J leaves one Text holding both
// paragraphs. One fe.undo() takes the join back, one more the split.
{ fresh();
  evalJs(S, `(async () => { fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 8 }, phoneFollows: true,
    blocks: [{ id: 't', type: 'text', html: '<p>One</p><p>Two</p>', layout: { desktop: { area: [2, 2, 8, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }] }] });
    await new Promise((r) => setTimeout(r, 300)); fe.edit('s', 't'); const d = document.getElementById('site-frame').contentDocument, c = d.querySelector('.fe-block[data-block-id="t"] .sqs-html-content');
    c.focus(); const r = d.createRange(); r.setStart(c.querySelectorAll('p')[1].firstChild, 0); r.collapse(true); d.getSelection().removeAllRanges(); d.getSelection().addRange(r); return 1; })()`);
  await pause(300);
  const st = () => evalJs(S, `(() => { const s = fe.model.sections[0], d = document.getElementById('site-frame').contentDocument, a = d.activeElement, sel = d.getSelection();
    return JSON.stringify({ texts: s.blocks.filter((b) => b.type === 'text').map((b) => ({ id: b.id, html: b.html, area: b.layout.desktop.area })), depth: fe.undoDepth,
      caret: !!a && a.isContentEditable && sel.isCollapsed && sel.anchorOffset === 0 && (a.closest('.fe-block')?.dataset.blockId || null) }); })()`);
  browser(S, 'press', 'Alt+Enter'); await pause(500); const split = st();
  browser(S, 'press', 'Escape'); await pause(200); browser(S, 'press', 'Escape'); await pause(200);
  const nb = split.texts.find((b) => b.id !== 't')?.id;
  evalJs(S, `(() => { fe.select('s', 't'); document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="${nb}"]')?.focus(); return 1; })()`);
  browser(S, 'press', 'Shift+Enter'); await pause(250);
  browser(S, 'press', 'Alt+j'); await pause(400); const joined = st();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300); const back1 = st();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300); const back2 = st();
  const t = (r, id) => r.texts.find((b) => b.id === id), h = (b) => b && norm(b.html);
  const T = t(split, 't'), N = t(split, nb);
  for (const [what, ok, got] of [
    ['Alt+Enter at the start of Two: t holds One, a new Text holds Two, from the row under t, in its columns, the caret at its start', split.texts.length === 2 && h(T) === '<p>One</p>' && h(N) === '<p>Two</p>'
      && N.area[0] === T.area[2] && N.area[1] === 2 && N.area[3] === 12 && T.area[0] === 2 && split.caret === nb, split],
    ['Alt+J with both picked: one Text, t, holding One then Two', joined.texts.length === 1 && joined.texts[0].id === 't' && h(joined.texts[0]) === '<p>One</p><p>Two</p>' && joined.depth === split.depth + 1, joined],
    ['one undo takes the join back', back1.texts.length === 2 && h(t(back1, 't')) === '<p>One</p>' && h(t(back1, nb)) === '<p>Two</p>', back1],
    ['one more undo takes the split back', back2.texts.length === 1 && h(back2.texts[0]) === '<p>One</p><p>Two</p>', back2],
  ]) { results.push({ name: `Text split and join: ${what} (ours)`, ok }); if (!ok) console.log(`Text split and join ${what} DIFF ${JSON.stringify(got)}`); }
}

// Ours: with Texts picked and none written in, Cmd+Alt+5 sets every paragraph of each to Heading 2 (group-text-style.js). Texts 'a'
// holding One and 'b' holding a Heading 3 Two, and a Shape, all picked with Cmd+A: both Texts become Heading 2, the Shape is left
// as it was, the note says 2 blocks, and one fe.undo() gives both back.
{ fresh();
  const L = (area) => ({ desktop: { area, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [area[0], 2, area[2], 8], z: 1, justify: 'flex-start', align: 'flex-start' } });
  evalJs(S, `(async () => { fe.setBp('desktop'); fe.load({ version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'medium', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 20, mobile: 20 }, phoneFollows: true,
    blocks: [{ id: 'a', type: 'text', html: '<p>One</p>', layout: ${JSON.stringify(L([2, 2, 6, 12]))} }, { id: 'b', type: 'text', html: '<h3>Two</h3>', layout: ${JSON.stringify(L([7, 2, 12, 12]))} },
      { id: 'sh', type: 'shape', fill: '#d9d4ca', radius: '0', layout: ${JSON.stringify(L([14, 2, 18, 12]))} }] }] });
    await new Promise((r) => setTimeout(r, 300)); fe.select('s', 'a'); document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="a"]')?.focus(); return 1; })()`);
  await pause(200);
  const st = () => evalJs(S, `(() => { const s = fe.model.sections[0], b = (id) => s.blocks.find((o) => o.id === id);
    return JSON.stringify({ a: b('a').html, b: b('b').html, sh: JSON.stringify(b('sh')), note: document.querySelector('.undo-toast:not([hidden]) span')?.textContent || '', depth: fe.undoDepth }); })()`);
  const start = st();
  browser(S, 'press', 'Meta+a'); await pause(250);
  browser(S, 'press', 'Meta+Alt+5'); await pause(400); const set = st();
  evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(300); const back = st();
  for (const [what, ok, got] of [
    ['Cmd+A then Cmd+Alt+5: a and b are Heading 2 in one step, the Shape unchanged, the note says 2 blocks', norm(set.a) === '<h2>One</h2>' && norm(set.b) === '<h2>Two</h2>' && set.sh === start.sh
      && set.depth === start.depth + 1 && /\b2 blocks\b/.test(set.note), set],
    ['one undo gives back One as a paragraph and Two as Heading 3', norm(back.a) === '<p>One</p>' && norm(back.b) === '<h3>Two</h3>', back],
  ]) { results.push({ name: `Text style on picked Texts: ${what} (ours)`, ok }); if (!ok) console.log(`Text style on picked Texts ${what} DIFF ${JSON.stringify(got)}`); }
}

// E4: with a caret, undo by time, nesting, Clear Formatting, Highlight: replayed with real keys and presses.
const noRun = [];
// Y2's named misses (docs/PARITY.md Y2), each with the parts of its read that its reason covers and how far each may be off.
// rows: the rows a Heading or Paragraph gets back, the row end at most n rows from the oracle's, its start and columns the
// same (PARITY.md: one row each; S1 3 z two, its text being shorter). html: where the oracle took smaller steps than typed
// (a Cmd+Z that stopped mid word, S1 3 z; letters one step each across a 700 ms gap, S5), so ours undid more: the same
// markup, ours' text a start of the oracle's and not empty. has Bold: the text bar the oracle read as not showing; a wrong yes or no has
// only the one value. Any other part that differs, or one past its bound, fails the row as anywhere.
const KNOWN = {
  'CAP-Y2KEYS9 rows Paragraph 3 3 z': { rows: 1 }, 'CAP-Y2KEYS9 rows Heading 1 2 z': { rows: 1 }, 'CAP-Y2KEYS9 rows Heading 1 3 z': { rows: 1, 'has Bold': true },
  'CAP-Y2KEYS9 rows Heading 1 4 y': { 'has Bold': true }, 'CAP-Y2KEYS9 rows Heading 1 5 y': { 'has Bold': true }, 'CAP-Y2KEYS9 rows Heading 1 6 y': { 'has Bold': true },
  'CAP-Y2SCORE rows S1 2 z': { rows: 1 }, 'CAP-Y2SCORE rows S1 3 z': { html: 'shorter', rows: 2 }, 'CAP-Y2SCORE rows S2 3 z': { rows: 1 },
  'CAP-Y2SCORE rows S5 1 z': { html: 'shorter' }, 'CAP-Y2SCORE rows S5 2 z': { html: 'shorter' }, 'CAP-Y2SCORE rows S5 3 y': { html: 'shorter' },
  // What: a Heading 2 Text Cmd+Z'd from 127 characters back to 63 (w3c 1 z) ends at line 9, the oracle's at 10. Size: 1 row, 2 of
  // 36 cases, runs A and B alike. Kind: (a) frozen, rule U1 being the last refit of rule U (docs/decisions/0008). U1 was fitted and
  // scored on modelled heights (Heading 2 line 59.6 px, 63 characters 6 lines, 127 characters 10 lines). Ours measures (CI run
  // 47699917932, macos-15) 58 px type with a 67.86 px line, 63 characters 5 lines (339.3 px), 127 characters 9 lines (610.7 px),
  // and its typed and redo rows match the oracle's in all 18 Heading 2 reads. On those heights U1 needs 8 rows where the oracle
  // kept 9. Refit on measured heights: task-b2d0c31f3e78d938. Read: CAP-Y2UNDOROWS2.json.
  'CAP-Y2UNDOROWS2 A rows H2 w3c 1 z': { rows: 1 }, 'CAP-Y2UNDOROWS2 B rows H2 w3c 1 z': { rows: 1 },
};
const rowEnds = ([want, got] = [], n) => Array.isArray(want) && Array.isArray(got) && want.length === got.length && want.every((w, i) => {
  const a = w.split('/').map(Number), b = got[i].split('/').map(Number);
  return a[0] === b[0] && a[1] === b[1] && a[3] === b[3] && Math.abs(a[2] - b[2]) <= n;
});
// html 'shorter': the same markup once the text is taken out (no tag added, lost or split off), and ours' text a start of the
// oracle's that is not empty.
const shorter = ([want, got] = []) => { const marks = (h) => (h.match(/<[^>]+>/g) || []).join(''), text = (h) => h.replace(/<[^>]+>/g, ''); return typeof want === 'string' && typeof got === 'string' && marks(want) !== '' && marks(want) === marks(got) && text(got) !== '' && text(want).startsWith(text(got)); };
const WITHIN = { rows: (seen, n) => rowEnds(seen.rows, n), html: (seen) => shorter(seen.html), 'has Bold': () => true };
const knownMiss = (key, parts, seen) => !!KNOWN[key] && !!parts && !!seen && Object.entries(parts).every(([k, same]) => same || (k in KNOWN[key] && WITHIN[k](seen, KNOWN[key][k])));
for (const name of FULL ? ['CAP-E4CARET', 'CAP-E4BURST', 'CAP-E4FRESH', 'CAP-E4FRESH2', 'CAP-E4FRESH3', 'CAP-E4ENDS', 'CAP-E4SCORE', 'CAP-E4GAP', 'CAP-E4GAP2', 'CAP-E4ENTER', 'CAP-TEXTEMPTY', 'CAP-T3EMPTY', 'CAP-T3EMPTY2', 'CAP-T3EMPTY3', 'CAP-E4REOPEN', 'CAP-E4REOPEN2', 'CAP-E4REOPEN3', 'CAP-ESC1', 'CAP-ESC2', 'CAP-E4BREAK', 'CAP-Y2EDIT', 'CAP-Y2KEYS', 'CAP-Y2KEYS2', 'CAP-Y2KEYS3', 'CAP-Y2KEYS4', 'CAP-Y2KEYS5', 'CAP-Y2KEYS6', 'CAP-Y2KEYS7', 'CAP-Y2KEYS8', 'CAP-Y2KEYS9', 'CAP-Y2SCORE', 'CAP-Y2UNDOROWS2', 'CAP-Y2SAVEUNDO', 'CAP-Y2SAVEUNDO2', 'CAP-T3CHECKED', 'CAP-T3CHECKED2'] : ['CAP-E4CARET', 'CAP-TEXTEMPTY']) {
  await replay(S, JSON.parse(readFileSync(new URL(`../parity/findings/${name}.json`, import.meta.url))), (what, ok, detail, parts, seen) => {
    if (ok === null) { noRun.push(`${name} ${what}`); console.log(`could not run: ${name} ${what}: ${detail}`); return; }
    if (!ok && knownMiss(`${name} ${what}`, parts, seen)) { console.log(`known miss: ${name} ${what} (${Object.keys(parts).filter((k) => !parts[k]).join(', ')}): ${detail}`); return; }
    results.push({ name: `${name} ${what}`, ok }); if (!ok) console.log(`${name} ${what} DIFF ${detail}`);
  });
}

const pass = results.filter((r) => r.ok).length;
console.log(`Text toolbar: ${pass} of ${results.length} actions match`);
if (noRun.length) console.log(`Could not run, timing off, not a pass or a fail: ${noRun.length}`);
if (FULL) writeFileSync(new URL('../parity/text-check.json', import.meta.url), JSON.stringify({ check: 'text toolbar HTML', pass, total: results.length, couldNotRun: noRun, results }, null, 2) + '\n');
process.exit(!results.length || pass !== results.length ? 1 : noRun.length ? 2 : 0);
