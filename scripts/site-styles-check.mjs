// U12: press every style pack in our Site Styles popovers and compare what the page computes with
// what the same pack gave on the oracle (parity/findings/SITESTYLES2.json). Sections are compared by
// theme with the readings after one palette pick. Writes parity/site-styles-check.json.
// Usage: npm run site-styles-check (FLUID_SURFACE=cdp:<port> FLUID_PORT=<port>).
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, waitFor, viewport, pause, ensureVisible, browser, mouse, cdp, cleanStart } from './lib/cmux.mjs';
import { runCaseFiles } from './lib/case-files.mjs';
import { BASE } from './lib/base.mjs';
import ssPanelContrast from './lib/ss-panel-contrast.mjs';
const CASES = 385; // the rows site-styles-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/SITESTYLES2.json', import.meta.url)));
let pass = 0, total = 0;
const fails = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; else { fails.push(what); console.log(`${what.padEnd(60)} DIFF ${detail}`); } };
const num = (s) => String(s).split(',').map((x) => Math.round(parseFloat(x) * 10) / 10).join();
const fam = (s) => String(s).split(',')[0].replace(/"/g, '').trim();

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(800);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(2000);

const READ = `(() => { const f = document.querySelector('iframe'); const d = f.contentDocument, W = f.contentWindow; const cs = W.getComputedStyle(d.documentElement);
  const vars = {}; for (const k of ['white', 'black', 'accent', 'lightAccent', 'darkAccent', 'safeLightAccent', 'safeDarkAccent', 'safeInverseAccent', 'safeInverseLightAccent', 'safeInverseDarkAccent']) vars[k] = cs.getPropertyValue('--' + k + '-hsl').trim();
  const pick = (q) => { const e = d.querySelector(q); if (!e) return null; const c = W.getComputedStyle(e); return { ff: c.fontFamily, fw: c.fontWeight, fs: c.fontSize, lh: c.lineHeight, ls: c.letterSpacing, tt: c.textTransform, radius: c.borderRadius, border: c.borderTopWidth, pad: c.padding, bg: c.backgroundColor, color: c.color }; };
  return JSON.stringify({ vars, h1: pick('h1'), p: pick('.sqs-html-content p'), title: pick('.header-title'), btn: pick('.sqs-block-button-element') }); })()`;
const fontValues = (x) => [fam(x.h1.ff), x.h1.fw, x.h1.fs, x.h1.lh, x.h1.ls, x.h1.tt, fam(x.p.ff), x.p.fw, x.p.fs, x.p.lh, fam(x.title.ff), x.title.fs, x.title.lh, x.title.ls, fam(x.btn.ff), x.btn.fw, x.btn.fs, x.btn.ls, x.btn.tt].join(' | ');
const buttonValues = (x) => [x.btn.radius, parseFloat(x.btn.border), x.btn.pad].join(' | ');
const varValues = (x) => Object.entries(x.vars).map(([k, v]) => `${k} ${num(v)}`).join(' / ');

const KINDS = { Colors: ['Colors', (l) => l, varValues], Fonts: ['Fonts', (l) => l, fontValues], Buttons: ['Buttons', (l) => l, buttonValues], Themes: ['Themes', (l) => l, (x) => `${varValues(x)} # ${fontValues(x)} # ${buttonValues(x)} # ${x.btn.bg} ${x.btn.color}`] };
for (const [kind, [card, , values]] of Object.entries(KINDS)) {
  goto(S, `${BASE}/index.html`); await pause(1500);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(1500);
  browser(S, 'click', '#site-styles-toggle'); await pause(300);
  browser(S, 'click', `[data-ss-pop="${card}"]`); await pause(300);
  for (const [label, want] of Object.entries(F.picked[kind])) {
    // A real click needs the tile in view: the Themes list scrolls.
    evalJs(S, `(() => { document.querySelector('#ss-popover [aria-label="${label}"]').scrollIntoView({ block: 'center' }); return 'true'; })()`);
    await pause(60);
    browser(S, 'click', `#ss-popover [aria-label="${label}"]`); await pause(250);
    const got = evalJs(S, READ);
    add(`${kind}: ${label}`, values(got) === values(want), `\n  ours   ${values(got)}\n  oracle ${values(want)}`);
  }
}

// The section themes after a palette pick, as the Colors disclosure read them.
goto(S, `${BASE}/index.html`); await pause(800);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1500);
browser(S, 'click', '#site-styles-toggle'); await pause(300);
browser(S, 'click', '[data-ss-pop="Colors"]'); await pause(300);
// Read with the panel open, as the reads after the pick and the undo are.
const preStyles = JSON.stringify(evalJs(S, READ));
browser(S, 'click', '#ss-popover [aria-label="Palette with accent #209D50"]'); await pause(300);
const pickStyles = JSON.stringify(evalJs(S, READ));
const THEME = { 'Light 1': 'light', 'Light 2': 'light-bold', 'Bright 2': 'bright', 'Dark 2': 'dark-bold', 'Darkest 1': 'black', 'Lightest 1': 'white', 'Lightest 2': 'white-bold', 'Bright 1': 'bright-inverse', 'Dark 1': 'dark', 'Darkest 2': 'black-bold' };
for (const [name, bg, ink] of F.afterPalette.rows) {
  const theme = THEME[name.replace('Aa ', '')];
  const got = evalJs(S, `(() => { const f = document.querySelector('iframe'); const d = f.contentDocument, W = f.contentWindow; const s = d.createElement('section'); s.className = 'page-section'; s.dataset.sectionTheme = '${theme}'; s.style.cssText = 'position:absolute;left:-9999px'; s.innerHTML = '<div class="section-background"></div><h2>x</h2>'; d.querySelector('#page').append(s); const r = [W.getComputedStyle(s.firstChild).backgroundColor, W.getComputedStyle(s.lastChild).color]; s.remove(); return JSON.stringify(r); })()`);
  add(`theme ${name} after a palette pick`, got[0] === bg && got[1] === ink, `ours ${got}, oracle ${bg} ${ink}`);
}

// One undo step per pick, and undo takes the site back.
const undoOff = () => evalJs(S, `(() => JSON.stringify(document.querySelector('#undo').disabled))()`);
const before = undoOff();
browser(S, 'click', '#undo'); await pause(300);
// The page reads as before the pick: its style vars, headings, text, title and button.
const undone = JSON.stringify(evalJs(S, READ));
const changed = (a, b) => Object.keys(a).flatMap((k) => Object.keys(a[k]).filter((j) => a[k][j] !== b[k][j]).map((j) => `${k}.${j} ${a[k][j]} -> ${b[k][j]}`)).join(', ');
add('one undo step for a pick', before === false && undoOff() === true && pickStyles !== preStyles && undone === preStyles, `undo off ${before} then ${undoOff()}; the pick ${pickStyles !== preStyles ? 'changed' : 'left'} the page, the undo ${undone === preStyles ? 'took it back' : `left ${changed(JSON.parse(preStyles), JSON.parse(undone))}`}`);

// The popovers: 342 wide, 22px from the editor's right edge, the measured heights.
for (const [kind, rows] of Object.entries(F.popovers)) {
  browser(S, 'click', `[data-ss-pop="${kind}"]`); await pause(250);
  const box = evalJs(S, `(() => { const r = document.querySelector('#ss-popover').getBoundingClientRect(); return JSON.stringify([r.left, r.top, r.width, r.height]); })()`);
  const want = rows[0].box;
  add(`${kind} popover box`, box[0] === want[0] && box[2] === want[2] && box[3] === want[3], `ours ${box}, oracle ${want}`);
  browser(S, 'click', `[data-ss-pop="${kind}"]`); await pause(150);
}

// The disclosures: every label the oracle showed at the same height (within 3px) and lined up on its
// left, right or center (within 2px; the editor's own font differs, so widths do not match). Colors
// rows by name, as the rows on a page differ.
const openView = async (view) => {
  goto(S, `${BASE}/index.html`); await pause(800);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(1500);
  browser(S, 'click', '#site-styles-toggle'); await pause(300);
  browser(S, 'click', view === 'Misc' ? '.ss-misc' : `[aria-label="Open ${view} style disclosure"]`); await pause(300);
};
const LEAVES = `(() => { const out = []; const w = document.createTreeWalker(document.querySelector('#site-styles'), NodeFilter.SHOW_TEXT); const g = document.createRange(); while (w.nextNode()) { const t = w.currentNode.textContent.trim(); if (!t) continue; g.selectNodeContents(w.currentNode); const r = g.getBoundingClientRect(); if (r.width) out.push([t, r.left, r.top + r.height / 2, r.right]); } return JSON.stringify(out); })()`;
for (const [view, rows] of Object.entries(F.disclosures)) {
  await openView(view);
  const ours = evalJs(S, LEAVES);
  for (const r of rows) {
    if (!r.t || r.role || r.t === 'Aa' || !r.font) continue;
    if (view === 'Colors' && (/^(Light|Bright|Dark|Lightest|Darkest) \d$/.test(r.t) || r.t === 'Other color themes')) continue; // Rows differ by page.
    if (view === 'Buttons' && r.box[1] === 201 && r.t !== 'Button') continue; // The oracle stacks three samples in one place.
    const [l, t, w, h] = r.box;
    const hit = ours.find((o) => o[0] === r.t && Math.abs(o[2] - (t + h / 2)) <= 3
      && (Math.abs(o[1] - l) <= 2 || Math.abs(o[3] - (l + w)) <= 2 || Math.abs((o[1] + o[3]) / 2 - (l + w / 2)) <= 2));
    add(`${view} view: ${r.t} at ${l}, ${t}`, !!hit, `ours ${JSON.stringify(ours.filter((o) => o[0] === r.t).map((o) => o.slice(1, 4)))}`);
  }
}
await openView('Colors');
const themeRows = evalJs(S, `(() => JSON.stringify(Object.fromEntries([...document.querySelectorAll('.ss-tr')].map((r) => { const c = getComputedStyle(r); return [r.querySelector('.ss-tr-n').textContent, [c.backgroundColor, c.color]]; }))))()`);
const colorRows = F.disclosures.Colors;
colorRows.forEach((r, i) => {
  if (!/^(Light|Bright|Dark|Lightest|Darkest) \d$/.test(r.t || '')) return;
  const bg = colorRows.slice(0, i).reverse().find((x) => x.role === 'button' && x.bg)?.bg;
  add(`Colors row ${r.t} before a pick`, String(themeRows[r.t]) === String([bg, r.color]), `ours ${themeRows[r.t]}, oracle ${bg} ${r.color}`);
});

// Base Size: the oracle's readings, one press at a time.
await openView('Fonts');
const baseRead = `(() => { const f = document.querySelector('iframe'); const d = f.contentDocument, W = f.contentWindow; const c = (q) => W.getComputedStyle(d.querySelector(q)); const h = c('h1'), p = c('.sqs-html-content p'); return JSON.stringify({ value: document.querySelector('.ss-base-in').value, h1: { fs: h.fontSize, lh: h.lineHeight, ls: h.letterSpacing }, p: { fs: p.fontSize, lh: p.lineHeight } }); })()`;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const keep = (x) => ({ value: x.value, h1: x.h1, p: x.p });
add('Base Size at the start', same(evalJs(S, baseRead), keep(F.baseSize.start)), JSON.stringify(evalJs(S, baseRead)));
for (const st of F.baseSize.steps) {
  browser(S, 'click', `[aria-label="${st.press}"]`); await pause(250);
  const got = evalJs(S, baseRead);
  add(`Base Size ${st.press} to ${st.value}`, same(got, keep(st)), `ours ${JSON.stringify(got)}, oracle ${JSON.stringify(keep(st))}`);
}
// One undo takes the field and the page's text back to the read before the last press, the oracle's 16.
const beforeLast = keep(F.baseSize.steps.at(-2));
browser(S, 'click', '#undo'); await pause(300);
const undoneBase = evalJs(S, baseRead);
add('one undo step for a Base Size press', undoneBase.value === '16' && same(undoneBase, beforeLast), `ours ${JSON.stringify(undoneBase)}, oracle ${JSON.stringify(beforeLast)}`);

// Reset asks first, Cancel changes nothing, Reset clears the pick. Cancel is tried at 17, one press off the reset's 16, so a
// Cancel that resets shows.
browser(S, 'click', '[aria-label="Increment"]'); await pause(250);
const picked = evalJs(S, baseRead).value;
browser(S, 'click', '[data-ss-reset="font"]'); await pause(200);
const dlg = evalJs(S, `(() => { const r = document.querySelector('.ss-confirm-box').getBoundingClientRect(); return JSON.stringify([r.left, r.top, r.width, r.height, document.querySelector('#ss-confirm-title').textContent, document.querySelector('#ss-confirm-body').textContent]); })()`);
add('Reset dialog box and words', same(dlg, [...F.resetDialog.box, F.resetDialog.font.title, F.resetDialog.font.body]), JSON.stringify(dlg));
browser(S, 'click', '.ss-confirm-row button:first-child'); await pause(200);
const kept = evalJs(S, baseRead).value;
add('Cancel keeps the base size', picked === '17' && kept === '17' && evalJs(S, `(() => JSON.stringify(document.querySelector('#ss-confirm').hidden))()`) === true, `17 before Cancel: ${picked}, after: ${kept}`);
browser(S, 'click', '[data-ss-reset="font"]'); await pause(200);
browser(S, 'click', '#ss-confirm-reset'); await pause(300);
add('Reset clears the base size', same(evalJs(S, baseRead), keep(F.baseSize.start)));
browser(S, 'click', '[data-ss-back]'); await pause(200);
add('back returns to the cards', evalJs(S, `(() => JSON.stringify(!!document.querySelector('[data-ss-pop="Themes"]')))()`) === true);

// The keys on Edit Palette's Hue slider (J14, ours): it takes the Tab focus, Shift+ArrowRight turns the hue 10 and the
// swatch and page follow, and one Cmd+Z puts all of it back.
await openView('Colors');
browser(S, 'click', '[data-ss-view="EditPalette"]'); await pause(300);
const hueRead = `(() => { const h = document.querySelector('.ss-hue .ss-handle'); return JSON.stringify({ tab: h.tabIndex, now: Number(h.getAttribute('aria-valuenow')), focused: document.activeElement === h, swatch: getComputedStyle(document.querySelector('.ss-swatch.is-on')).backgroundColor, accent: getComputedStyle(document.querySelector('iframe').contentDocument.documentElement).getPropertyValue('--accent-hsl').trim() }); })()`;
evalJs(S, `(() => { document.querySelector('.ss-hue .ss-handle').focus(); return 'true'; })()`);
const hue0 = evalJs(S, hueRead);
browser(S, 'press', 'Shift+ArrowRight'); await pause(300);
const hue1 = evalJs(S, hueRead);
add('Hue slider: Shift+ArrowRight turns the hue 10', hue0.tab === 0 && hue1.now === hue0.now + 10 && hue1.focused && hue1.swatch !== hue0.swatch && hue1.accent !== hue0.accent, `before ${JSON.stringify(hue0)}, after ${JSON.stringify(hue1)}`);
browser(S, 'press', 'Meta+z'); await pause(300);
const hue2 = evalJs(S, hueRead);
add('Hue slider: one Cmd+Z puts the color back', hue2.now === hue0.now && hue2.swatch === hue0.swatch && hue2.accent === hue0.accent, `before ${JSON.stringify(hue0)}, after the undo ${JSON.stringify(hue2)}`);

// Edit Palette's From Image (ours): a made 4-color PNG given to the file box shows palette rows, a row's press changes the
// five swatches and the page's accent, and one Cmd+Z puts the old palette back.
browser(S, 'click', '[data-pal-tab="From Image"]'); await pause(300);
const swatchRead = `(() => JSON.stringify({ five: [...document.querySelectorAll('.ss-swatch')].map((b) => getComputedStyle(b).backgroundColor).join(' '), accent: getComputedStyle(document.querySelector('iframe').contentDocument.documentElement).getPropertyValue('--accent-hsl').trim() }))()`;
const img0 = evalJs(S, swatchRead);
evalJs(S, `(() => { const c = document.createElement('canvas'); c.width = 40; c.height = 40; const g = c.getContext('2d');
  [['#f4efe6', 0, 0], ['#d9822b', 20, 0], ['#2b6cb0', 0, 20], ['#1a1a2e', 20, 20]].forEach(([f, x, y]) => { g.fillStyle = f; g.fillRect(x, y, 20, 20); });
  const bin = atob(c.toDataURL('image/png').split(',')[1]), bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  const dt = new DataTransfer(); dt.items.add(new File([bytes], 'four.png', { type: 'image/png' }));
  const input = document.querySelector('[data-pal-image]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`);
await pause(800);
const imgRows = evalJs(S, `(() => JSON.stringify(document.querySelectorAll('[data-pal-img]').length))()`);
add('From Image: a 4-color picture gives palette rows', imgRows >= 1 && imgRows <= 3, `${imgRows} rows`);
evalJs(S, `(() => { document.querySelector('[data-pal-img]').click(); return 'true'; })()`); await pause(300);
const img1 = evalJs(S, swatchRead);
add('From Image: a row sets the five swatches and the page', img1.five !== img0.five && img1.accent !== img0.accent, `before ${JSON.stringify(img0)}, after ${JSON.stringify(img1)}`);
browser(S, 'press', 'Meta+z'); await pause(300);
const img2 = evalJs(S, swatchRead);
add('From Image: one Cmd+Z puts the old palette back', img2.five === img0.five && img2.accent === img0.accent, `before ${JSON.stringify(img0)}, after the undo ${JSON.stringify(img2)}`);

// Edit Palette's number boxes: an emptied Red changes nothing and the box shows the old number again; a typed Hue of -90
// reads as 0. Every step taken here is undone after.
const typed = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)), P = document.getElementById('site-styles'), d0 = fe.undoDepth;
  const format = async (f) => { P.querySelector('[data-cformat-open]').click(); await sleep(150); P.querySelector('[data-cformat-pick="' + f + '"]').click(); await sleep(200); };
  const box = (n) => P.querySelector('input[data-cformat][aria-label="' + n + '"]'), swatch = () => getComputedStyle(P.querySelector('.ss-swatch.is-on')).backgroundColor;
  const type = async (pairs, at) => { for (const [n, v] of pairs) box(n).value = v; box(at).dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); };
  await format('RGB'); await type([['Red', '77']], 'Red'); const r1 = box('Red').value, s1 = swatch();
  await type([['Red', '']], 'Red'); const r2 = box('Red').value, s2 = swatch();
  await format('HSL'); await type([['Hue', '-90'], ['Saturation', '50'], ['Lightness', '50']], 'Hue'); const h = box('Hue').value;
  while (fe.undoDepth > d0) { fe.undo(); await sleep(100); }
  await format('Hex'); return JSON.stringify({ r1, r2, same: s1 === s2, h }); })()`);
add('Edit Palette: an emptied Red keeps the color and shows the old number', typed.r2 === typed.r1 && typed.r1 !== '' && typed.same, JSON.stringify(typed));
add('Edit Palette: a typed Hue of -90 reads as 0', Number(typed.h) === 0, JSON.stringify(typed));

// Edit Palette's eyedropper (ours): with a stub EyeDropper that answers #336699, the button sets the Accent swatch, one Cmd+Z
// puts it back; a cancelled pick changes nothing; without the API the button is not drawn.
const eyeRead = `(() => { const P = document.getElementById('site-styles'); return JSON.stringify({ eye: !!P.querySelector('[data-ceye]'), accent: P.querySelector('[data-pal-swatch="accent"]').getAttribute('aria-label'), depth: fe.undoDepth }); })()`;
const eyeSet = (body) => evalJs(S, `(async () => { ${body}; document.querySelector('#site-styles [data-pal-swatch="accent"]').click(); await new Promise((res) => setTimeout(res, 300)); return 'true'; })()`);
const eyePress = async () => { evalJs(S, `(() => { document.querySelector('#site-styles [data-ceye]').click(); return 'true'; })()`); await pause(300); };
eyeSet(`window.EyeDropper = class { open() { return Promise.resolve({ sRGBHex: '#336699' }); } }`);
const eye0 = evalJs(S, eyeRead);
await eyePress();
const eye1 = evalJs(S, eyeRead);
add('Eyedropper: the pick sets the Accent swatch', eye0.eye && eye1.accent === 'Accent #336699' && eye0.accent !== eye1.accent && eye1.depth === eye0.depth + 1, `before ${JSON.stringify(eye0)}, after ${JSON.stringify(eye1)}`);
browser(S, 'press', 'Meta+z'); await pause(300);
const eye2 = evalJs(S, eyeRead);
add('Eyedropper: one Cmd+Z puts the Accent back', eye2.accent === eye0.accent && eye2.depth === eye0.depth, `before ${JSON.stringify(eye0)}, after the undo ${JSON.stringify(eye2)}`);
eyeSet(`window.EyeDropper = class { open() { return Promise.reject(new DOMException('The user canceled the selection.', 'AbortError')); } }`);
await eyePress();
const eye3 = evalJs(S, eyeRead);
add('Eyedropper: a cancelled pick changes nothing', eye3.accent === eye0.accent && eye3.depth === eye0.depth, JSON.stringify(eye3));
eyeSet(`delete window.EyeDropper`);
const eye4 = evalJs(S, eyeRead);
add('Eyedropper: without the API there is no button', eye4.eye === false, JSON.stringify(eye4));

// Edit Palette's Swap Light and Dark (ours): Light trades with Dark and Light accent with Dark accent, Accent stays,
// a section's background moves to its colour's partner, and one Cmd+Z puts all five back.
const swapRead = `(() => { const P = document.getElementById('site-styles'), fd = document.querySelector('iframe').contentDocument;
  const sec = fd.querySelector('.page-section[data-section-theme="light"], .page-section[data-section-theme=""]') || fd.querySelector('.page-section');
  const bg = sec ? getComputedStyle(sec.querySelector('.section-background') || sec).backgroundColor : '';
  return JSON.stringify({ five: Object.fromEntries([...P.querySelectorAll('[data-pal-swatch]')].map((b) => [b.dataset.palSwatch, getComputedStyle(b).backgroundColor])), bg, depth: fe.undoDepth, button: !!P.querySelector('[data-pal-swap]') }); })()`;
const swap0 = evalJs(S, swapRead);
evalJs(S, `(() => { document.querySelector('#site-styles [data-pal-swap]').click(); return 'true'; })()`); await pause(300);
const swap1 = evalJs(S, swapRead);
const partner = { white: 'black', black: 'white', lightAccent: 'darkAccent', darkAccent: 'lightAccent' };
const rgbOf = (c) => (String(c).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const near = (a, b) => { const x = rgbOf(a), y = rgbOf(b); return x.length === 3 && y.length === 3 && x.every((n, i) => Math.abs(n - y[i]) <= 1); };
const traded = swap0.button && Object.entries(partner).every(([k, o]) => swap1.five[k] === swap0.five[o]) && swap1.five.accent === swap0.five.accent;
add('Swap Light and Dark: the light and dark swatches trade, Accent stays, one undo step', traded && swap0.five.white !== swap0.five.black && swap1.depth === swap0.depth + 1, `before ${JSON.stringify(swap0)}, after ${JSON.stringify(swap1)}`);
const bgRole = Object.keys(partner).find((k) => near(swap0.bg, swap0.five[k]));
add('Swap Light and Dark: a section turns to its colour\'s partner', !!bgRole && near(swap1.bg, swap0.five[partner[bgRole]]), `section ${swap0.bg} (${bgRole}) then ${swap1.bg}`);
browser(S, 'press', 'Meta+z'); await pause(300);
const swap2 = evalJs(S, swapRead);
add('Swap Light and Dark: one Cmd+Z puts all five back', JSON.stringify(swap2.five) === JSON.stringify(swap0.five) && swap2.bg === swap0.bg && swap2.depth === swap0.depth, `before ${JSON.stringify(swap0)}, after the undo ${JSON.stringify(swap2)}`);

// Code expand (ours, code-expand.js): Custom CSS's and Code Injection's boxes have an Expand that opens their text in the Code
// Editor view; the view is the block's view markup in the box's language, its text escaped in the field.
{
  const { expandButtonHtml, modalFor } = await import('../app/src/code-expand.js');
  const { customCssHtml } = await import('../app/src/custom-css.js');
  const btn = expandButtonHtml('Custom CSS');
  add('code expand: the button reads Open Custom CSS in the Code Editor', btn.includes('aria-label="Open Custom CSS in the Code Editor"') && btn.includes('data-code-expand-box'), btn);
  add('code expand: the Custom CSS view has the button', customCssHtml({ css: 'a {}' }).includes('aria-label="Open Custom CSS in the Code Editor"'), customCssHtml({ css: 'a {}' }));
  const css = modalFor('css', 'a { color: red }');
  add('code expand: the CSS view is the Code Editor view with the text', css.includes('id="code-modal"') && css.includes('data-lang="css"') && css.includes('a { color: red }') && css.includes('code-status'), css);
  const html = modalFor('html', '<b>x</b>');
  add('code expand: the HTML view escapes its text', html.includes('&lt;b&gt;x&lt;/b&gt;</textarea>') && !html.includes('<b>x</b>'), html);
}

// Palette shuffle (ours): shufflePalette with a seeded rand gives the same five twice, Dark on Light at 7:1 or more and Accent
// on Light at 3:1 or more. In the page, Shuffle changes all five swatches in one undo step, Shift+press keeps the Accent,
// and one Cmd+Z after the plain press puts the five back.
{
  const { shufflePalette } = await import('../app/src/site-palette.js');
  const { contrast } = await import('../app/src/color-math.js');
  const seeded = (seed) => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const base = { white: '0,0%,100%', lightAccent: '0,0%,90%', accent: '210,60%,40%', darkAccent: '0,0%,20%', black: '0,0%,0%' };
  const a = shufflePalette(base, seeded(7)), b = shufflePalette(base, seeded(7));
  add('palette shuffle: a seeded rand gives the same five twice', !!a && JSON.stringify(a) === JSON.stringify(b) && Object.keys(a).length === 5, JSON.stringify({ a, b }));
  add('palette shuffle: Dark on Light 7:1, Accent on Light 3:1', !!a && contrast(a.black, a.white) >= 7 && contrast(a.accent, a.white) >= 3, JSON.stringify(a));
  const k = shufflePalette(base, seeded(11), true);
  add('palette shuffle: keepAccent keeps the Accent', k?.accent === base.accent, JSON.stringify(k));
  const shufRead = `(() => JSON.stringify({ five: [...document.querySelectorAll('#site-styles [data-pal-swatch]')].map((b) => b.getAttribute('aria-label')), depth: fe.undoDepth }))()`;
  const press = async (shift) => { evalJs(S, `(() => { document.querySelector('#site-styles [data-pal-shuffle]').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, shiftKey: ${shift} })); return 'true'; })()`); await pause(300); };
  const sh0 = evalJs(S, shufRead);
  await press(false);
  const sh1 = evalJs(S, shufRead);
  add('palette shuffle: Shuffle changes all five swatches in one undo step', sh1.five.length === 5 && sh1.five.every((l, i) => l !== sh0.five[i]) && sh1.depth === sh0.depth + 1, `before ${JSON.stringify(sh0)}, after ${JSON.stringify(sh1)}`);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const sh2 = evalJs(S, shufRead);
  add('palette shuffle: one Cmd+Z puts the five back', JSON.stringify(sh2.five) === JSON.stringify(sh0.five) && sh2.depth === sh0.depth, `before ${JSON.stringify(sh0)}, after the undo ${JSON.stringify(sh2)}`);
  await press(true);
  const sh3 = evalJs(S, shufRead);
  add('palette shuffle: Shift+press keeps the Accent swatch', sh3.five[2] === sh0.five[2] && sh3.depth === sh0.depth + 1, `before ${JSON.stringify(sh0)}, after ${JSON.stringify(sh3)}`);
  browser(S, 'press', 'Meta+z'); await pause(300);
}

// Style search values (ours, ss-search-values.js): Search styles also finds a row by its shown value, any case; a value hit's
// line marks the typed part; nothing found gives none.
{
  const { valueHits, valueHitHtml } = await import('../app/src/ss-search-values.js');
  const rows = [{ name: 'Paragraph 2 Font', path: 'p2.font' }, { name: 'Heading 1 Size', path: 'h1.size' }];
  const styles = { p2: { font: 'Poppins' }, h1: { size: '4rem' } };
  const font = valueHits(rows, styles, 'poppins'), size = valueHits(rows, styles, '4rem');
  add('style search values: poppins is one hit, Paragraph 2 Font', font.length === 1 && font[0].row.name === 'Paragraph 2 Font', JSON.stringify(font));
  add('style search values: 4rem is one hit, Heading 1 Size', size.length === 1 && size[0].row.name === 'Heading 1 Size', JSON.stringify(size));
  add('style search values: zzz is no hit', JSON.stringify(valueHits(rows, styles, 'zzz')) === '[]', JSON.stringify(valueHits(rows, styles, 'zzz')));
  add('style search values: the hit line marks Poppins', !!font[0] && valueHitHtml(font[0]).includes('<mark>Poppins</mark>'), font[0] ? valueHitHtml(font[0]) : 'no hit');
}

// Changes put back (ours, ss-put-back.js): Put back on a row of Compare's changes list sets that one style to its value from
// when Site Styles opened and leaves the others; Put back all sets every listed one; the button is named for its style.
{
  const { putBackStyle, putBackAll, putBackLabel } = await import('../app/src/ss-put-back.js');
  const now = { h1: { size: 4.5 }, p: { size: 1.1 } }, was = { h1: { size: 4 }, p: { size: 1 } };
  const keep = JSON.stringify([now, was]), one = putBackStyle(now, was, 'h1.size');
  add('changes put back: one style goes back, the other stays', JSON.stringify(one) === JSON.stringify({ h1: { size: 4 }, p: { size: 1.1 } }) && JSON.stringify([now, was]) === keep, JSON.stringify({ one, now, was }));
  const all = putBackAll(now, was, ['h1.size', 'p.size']);
  add('changes put back: Put back all gives the styles from the start', JSON.stringify(all) === JSON.stringify(was) && JSON.stringify([now, was]) === keep, JSON.stringify(all));
  add('changes put back: the button reads Put back Heading 1 Size', putBackLabel({ name: 'Heading 1 Size' }) === 'Put back Heading 1 Size', putBackLabel({ name: 'Heading 1 Size' }));
}

// Palette harmony (ours, palette-harmony.js): Triad keeps the Accent and puts its hue turned 120 and 240 degrees on the two
// accents; Light and Dark stay at 7:1 or more; the wheel has a dot for each of the five, the Accent's larger; an unknown
// harmony is null.
{
  const { harmonyPalette, wheelDots } = await import('../app/src/palette-harmony.js');
  const { contrast } = await import('../app/src/color-math.js');
  const base = { white: '0,0%,100%', lightAccent: '0,0%,90%', accent: '210,60%,40%', darkAccent: '0,0%,20%', black: '0,0%,0%' };
  const t = harmonyPalette(base, 'Triad'), hue = (c) => parseFloat(c);
  add('palette harmony: Triad keeps the Accent and puts hues 330 and 90 on the accents', t?.accent === '210,60%,40%' && hue(t.lightAccent) === 330 && hue(t.darkAccent) === 90, JSON.stringify(t));
  add('palette harmony: Dark on Light reads 7:1 or more', !!t && contrast(t.black, t.white) >= 7, JSON.stringify(t));
  const dots = wheelDots(base), acc = dots.find((d) => d.key === 'accent');
  add('palette harmony: the wheel has five dots, the Accent\'s larger', dots.length === 5 && !!acc && dots.every((d) => d === acc || acc.r > d.r), JSON.stringify(dots));
  add('palette harmony: an unknown harmony is null', harmonyPalette(base, 'Nope') === null, JSON.stringify(harmonyPalette(base, 'Nope')));
}

// CSS complete (ours, css-complete.js): letters after { read as a property, the shortest match first; after display's
// colon the values hold flex; nothing in a comment; a property pick gets ': ' with the caret after it.
{
  const { cssContext, cssSuggest, completeAt } = await import('../app/src/css-complete.js');
  const p = cssContext('a { back', 8);
  add('css complete: letters after { are a property', JSON.stringify(p) === JSON.stringify({ kind: 'property', typed: 'back' }), JSON.stringify(p));
  add('css complete: back offers background first', cssSuggest(p)[0] === 'background', JSON.stringify(cssSuggest(p)));
  const v = cssContext('a { display: fl', 15);
  add('css complete: after display: the values hold flex', v?.kind === 'value' && v.property === 'display' && cssSuggest(v).includes('flex'), JSON.stringify({ v, s: cssSuggest(v) }));
  add('css complete: nothing inside a comment', cssContext('/* back', 7) === null, JSON.stringify(cssContext('/* back', 7)));
  const c = completeAt('a { back', 8, 'background-color');
  add('css complete: a property pick gets a colon, the caret at its end', c.text === 'a { background-color: ' && c.caret === c.text.length, JSON.stringify(c));
}

// Paste a palette (ours): five colours make the palette by lightness and saturation; one colour is no palette. Pasted into
// Edit Palette's Hex box, the five swatches take them as one undo step.
{
  const { paletteFromText } = await import('../app/src/site-palette.js');
  const { hexOf } = await import('../app/src/color-math.js');
  const FIVE = '#FFFFFF, #000000, #FF0000, #FFE0E0, #400000';
  const p = paletteFromText(FIVE);
  add('Paste a palette: five colours sort into Light, Dark, Accent and the two accents', p?.white === '0,0%,100%' && p.black === '0,0%,0%' && p.accent === '0,100%,50%' && hexOf(p.lightAccent) === '#FFE0E0' && hexOf(p.darkAccent) === '#400000', JSON.stringify(p));
  add('Paste a palette: a single colour is not a palette', paletteFromText('#123456') === null, JSON.stringify(paletteFromText('#123456')));
  const pasteRead = `(() => JSON.stringify({ five: [...document.querySelectorAll('#site-styles [data-pal-swatch]')].map((b) => b.getAttribute('aria-label')), depth: fe.undoDepth }))()`;
  const paste0 = evalJs(S, pasteRead);
  evalJs(S, `(() => { const box = document.querySelector('#site-styles input[data-cformat="Hex"]'), dt = new DataTransfer(); dt.setData('text/plain', '${FIVE}');
    box.focus(); box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); return 'true'; })()`); await pause(300);
  const paste1 = evalJs(S, pasteRead);
  const want = ['Light #FFFFFF', 'Light accent #FFE0E0', 'Accent #FF0000', 'Dark accent #400000', 'Dark #000000'];
  add('Paste a palette: the Hex box sets all five swatches as one undo step', JSON.stringify(paste1.five) === JSON.stringify(want) && paste1.depth === paste0.depth + 1, `before ${JSON.stringify(paste0)}, after ${JSON.stringify(paste1)}`);
  evalJs(S, `(() => { fe.undo(); return 'true'; })()`); await pause(300);
  const paste2 = evalJs(S, pasteRead);
  add('Paste a palette: one undo gives the old palette', JSON.stringify(paste2.five) === JSON.stringify(paste0.five) && paste2.depth === paste0.depth, `before ${JSON.stringify(paste0)}, after the undo ${JSON.stringify(paste2)}`);
}

// Palette contrast (ours, palette-contrast.js): pairGrid of the default palette reads Dark on Light at 7 or more, AAA;
// fixFor moves a 60% grey on white to 4.5 or more with its hue kept. In the page, Edit Palette > Contrast shows 25 cells and
// Fix on a failing pair makes it pass as one undo step.
{
  const { pairGrid, fixFor } = await import('../app/src/palette-contrast.js');
  const { VARS, BASE_VARS } = await import('../app/src/site-style-packs.js');
  const { contrast } = await import('../app/src/color-math.js');
  const v = Object.fromEntries(VARS.map((k, i) => [k, BASE_VARS[i]]));
  const dl = pairGrid(v).flat().find((c) => c.text === 'black' && c.back === 'white');
  add('palette contrast: the default Dark on Light reads 7 or more, AAA', !!dl && dl.ratio >= 7 && dl.mark === 'AAA', JSON.stringify(dl));
  const fixed = fixFor('0,0%,60%', '0,0%,100%');
  add('palette contrast: Fix gives 4.5 or more with the same hue', !!fixed && contrast(fixed, '0,0%,100%') >= 4.5 && parseFloat(fixed) === 0 && parseFloat(fixed.split(',')[2]) < 60, String(fixed));
  evalJs(S, `(() => { document.querySelector('#site-styles [data-pal-tab="Contrast"]').click(); return 'true'; })()`); await pause(300);
  const pcRead = `(() => { const fail = [...document.querySelectorAll('#site-styles [data-pal-pair].is-fail')].map((b) => b.dataset.palPair).filter((id) => { const [t, b] = id.split('|'); return t !== b; });
    return JSON.stringify({ cells: document.querySelectorAll('#site-styles [data-pal-pair]').length, fail, marks: Object.fromEntries([...document.querySelectorAll('#site-styles [data-pal-pair]')].map((b) => [b.dataset.palPair, b.querySelector('.ss-pc-m').textContent])), depth: fe.undoDepth }); })()`;
  const pc0 = evalJs(S, pcRead);
  add('palette contrast: the Contrast tab shows 25 cells', pc0.cells === 25, JSON.stringify(pc0.cells));
  const id = pc0.fail[0];
  evalJs(S, `(() => { document.querySelector('#site-styles [data-pal-pair="${id}"]').click(); return 'true'; })()`); await pause(200);
  evalJs(S, `(() => { document.querySelector('#site-styles [data-pal-fix]')?.click(); return 'true'; })()`); await pause(300);
  const pc1 = evalJs(S, pcRead);
  add('palette contrast: Fix makes a failing pair pass in one undo step', !!id && ['AA', 'AAA'].includes(pc1.marks[id]) && pc1.depth === pc0.depth + 1, JSON.stringify({ id, before: pc0.marks[id], after: pc1.marks[id], depth: [pc0.depth, pc1.depth] }));
  evalJs(S, `(() => { fe.undo(); return 'true'; })()`); await pause(300);
  const pc2 = evalJs(S, pcRead);
  add('palette contrast: one undo puts the failing pair back', !!id && pc2.marks[id] === pc0.marks[id] && pc2.depth === pc0.depth, JSON.stringify({ id, before: pc0.marks[id], after: pc2.marks[id] }));
}

// Edit Color Theme's search box and Changed switch (ours): typed words keep the rows whose name holds them,
// Changed keeps the rows this theme changed, and clearing both brings every row back.
await openView('Colors');
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme]').click(); return 'true'; })()`); await pause(300);
const rowNames = `(() => JSON.stringify([...document.querySelectorAll('#site-styles .ss-theme-row')].map((e) => e.textContent.trim())))()`;
const allRows = evalJs(S, rowNames);
browser(S, 'fill', '#site-styles .ss-rf-q', 'button'); await pause(300);
const buttonRows = evalJs(S, rowNames);
add('Theme rows search: every row shown holds the typed words', allRows.length === 313 && buttonRows.length > 0 && buttonRows.length < 313 && buttonRows.every((t) => t.toLowerCase().includes('button')), `${buttonRows.length} of ${allRows.length}: ${buttonRows.filter((t) => !t.toLowerCase().includes('button')).slice(0, 3)}`);
const undoBefore = evalJs(S, `(() => JSON.stringify(document.getElementById('undo').disabled))()`);
evalJs(S, `(() => { document.querySelector('#site-styles .ss-theme-row').click(); return 'true'; })()`); await pause(250);
evalJs(S, `(() => { document.querySelector('#ss-dot-pop input[data-dot-role]:not(:checked)').click(); return 'true'; })()`); await pause(250);
browser(S, 'fill', '#site-styles .ss-rf-q', ''); await pause(300);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-row-changed]').click(); return 'true'; })()`); await pause(300);
const changedRows = evalJs(S, rowNames);
add('Theme rows Changed: exactly the one changed row shows', undoBefore === true && changedRows.length === 1 && changedRows[0] === buttonRows[0], JSON.stringify(changedRows));
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-row-changed]').click(); return 'true'; })()`); await pause(300);
add('Theme rows: clearing both shows every row again', evalJs(S, rowNames).length === 313);

// Edit Color Theme's Heading Links row (ours): Light 1's row set to the Accent circle colours a link in a Heading 2 of a
// Light 1 section; the heading's own text and a paragraph link keep their colours.
const { ROW_NAMES } = await import('../app/src/theme-rows.js');
await openView('Colors');
const linkRead = (rows) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const m = JSON.parse(JSON.stringify(fe.model));
  m.siteStyles = { ...(m.siteStyles || {}), themeRows: ${JSON.stringify(rows)} }; fe.load(m); await sleep(400);
  const f = document.querySelector('iframe'), d = f.contentDocument, W = f.contentWindow, s = d.createElement('section');
  s.className = 'page-section'; s.dataset.sectionTheme = 'light'; s.style.cssText = 'position:absolute;left:-9999px';
  s.innerHTML = '<div class="sqs-html-content"><h2>Head <a href="#">link</a></h2><p>Text <a href="#">link</a></p><i style="color: hsla(var(--accent-hsl), 1)">x</i></div>';
  d.querySelector('#page').append(s); const c = (q) => W.getComputedStyle(s.querySelector(q)).color;
  const r = { h2: c('h2'), h2a: c('h2 a'), pa: c('p a'), accent: c('i') }; s.remove(); return JSON.stringify(r); })()`);
const linkBefore = linkRead({});
const linkAfter = linkRead({ 'Light 1': { [ROW_NAMES.indexOf('Heading Links')]: { role: 'accent', a: 1 } } });
add('Theme rows: Heading Links colours a heading\'s link', linkBefore.h2a !== linkAfter.accent && linkAfter.h2a === linkAfter.accent && linkAfter.h2 === linkBefore.h2 && linkAfter.pa === linkBefore.pa, `before ${JSON.stringify(linkBefore)}, after ${JSON.stringify(linkAfter)}`);

// Edit Color Theme's Secondary Button Background row (ours): Light 1's row set to the Accent circle colours a secondary
// Button in a Light 1 section; a primary Button keeps the Primary rows; Cmd+Z puts it back.
await openView('Colors');
const tierRead = () => evalJs(S, `(() => { const f = document.querySelector('iframe'), d = f.contentDocument, W = f.contentWindow, s = d.createElement('section');
  s.className = 'page-section'; s.dataset.sectionTheme = 'light'; s.style.cssText = 'position:absolute;left:-9999px';
  const b = (t) => '<div class="sqs-block-button-container"><a class="sqs-button-element--' + t + ' sqs-block-button-element">Go</a></div>';
  s.innerHTML = b('primary') + b('secondary') + '<i style="color: hsla(var(--accent-hsl), 1)">x</i>';
  d.querySelector('#page').append(s); const c = (q) => W.getComputedStyle(s.querySelector(q));
  const r = { primary: c('.sqs-button-element--primary').backgroundColor, secondary: c('.sqs-button-element--secondary').backgroundColor, accent: c('i').color }; s.remove(); return JSON.stringify(r); })()`);
const tier0 = tierRead();
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme="Light 1"]').click(); return 'true'; })()`); await pause(300);
evalJs(S, `(() => { document.querySelector('#site-styles .ss-theme-row[data-ss-row="${ROW_NAMES.indexOf('Secondary Button Background')}"]').click(); return 'true'; })()`); await pause(250);
evalJs(S, `(() => { document.querySelector('#ss-dot-pop input[data-dot-role="accent"]').click(); return 'true'; })()`); await pause(300);
const tier1 = tierRead();
add('Theme rows: Secondary Button Background colours secondary buttons', tier0.secondary !== tier1.accent && tier1.secondary === tier1.accent && tier1.primary === tier0.primary, `before ${JSON.stringify(tier0)}, after ${JSON.stringify(tier1)}`);
browser(S, 'press', 'Meta+z'); await pause(300);
const tier2 = tierRead();
add('Theme rows: Cmd+Z puts the secondary button back', tier2.secondary === tier0.secondary && tier2.primary === tier0.primary, `before ${JSON.stringify(tier0)}, undone ${JSON.stringify(tier2)}`);

// The Colors view's changed marks (ours): two rows of Dark 1 changed in Edit Color Theme put '2 changed' on Dark 1's
// chip back in Colors, Light 1's chip has no mark, and Reset Color Theme on Dark 1 takes the mark away.
await openView('Colors');
const chipRead = `(() => { const c = (n) => { const e = document.querySelector('#site-styles .ss-tr[data-ss-theme="' + n + '"]'); return { mark: e.querySelector('.ss-tr-mark')?.textContent || '', label: e.getAttribute('aria-label') || '' }; }; return JSON.stringify({ view: !!document.querySelector('#site-styles .ss-palette'), dark: c('Dark 1'), light: c('Light 1') }); })()`;
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme="Dark 1"]').click(); return 'true'; })()`); await pause(300);
for (const i of [0, 1]) {
  evalJs(S, `(() => { document.querySelector('#site-styles .ss-theme-row[data-ss-row="${i}"]').click(); return 'true'; })()`); await pause(250);
  evalJs(S, `(() => { document.querySelector('#ss-dot-pop input[data-dot-role]:not(:checked)').click(); return 'true'; })()`); await pause(250);
}
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-back]').click(); return 'true'; })()`); await pause(300);
const marks0 = evalJs(S, chipRead);
add('Colors: Dark 1 reads 2 changed, Light 1 has no mark', marks0.view && marks0.dark.mark === '2 changed' && marks0.dark.label.endsWith('with 2 changed rows') && marks0.light.mark === '' && marks0.light.label === '', JSON.stringify(marks0));
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme="Dark 1"]').click(); return 'true'; })()`); await pause(300);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-theme-reset]').click(); return 'true'; })()`); await pause(250);
evalJs(S, `(() => { document.getElementById('ss-confirm-reset').click(); return 'true'; })()`); await pause(300);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-back]').click(); return 'true'; })()`); await pause(300);
const marks1 = evalJs(S, chipRead);
add('Colors: Reset Color Theme on Dark 1 takes its mark away', marks1.view && marks1.dark.mark === '' && marks1.dark.label === '', JSON.stringify(marks1));

// Reset row in a row's colour popover (ours): in Light 1, Heading 1 set to the Accent circle and Paragraph 1 to Dark;
// Reset row on Heading 1 drops only its entry, the h1 draws its default colour, Changed lists only Paragraph 1, and Cmd+Z
// brings the accent back. A row not changed has no Reset row.
await openView('Colors');
const H1 = ROW_NAMES.indexOf('Heading 1'), P1 = ROW_NAMES.indexOf('Paragraph 1');
const resetRead = () => evalJs(S, `(() => { const f = document.querySelector('iframe'), d = f.contentDocument, W = f.contentWindow, s = d.createElement('section');
  s.className = 'page-section'; s.dataset.sectionTheme = 'light'; s.style.cssText = 'position:absolute;left:-9999px';
  s.innerHTML = '<h1>Head</h1><i style="color: hsla(var(--accent-hsl), 1)">x</i>';
  d.querySelector('#page').append(s); const c = (q) => W.getComputedStyle(s.querySelector(q)).color;
  const r = { h1: c('h1'), accent: c('i'), rows: Object.keys(fe.model.siteStyles?.themeRows?.['Light 1'] || {}), button: !!document.querySelector('#ss-dot-pop:not([hidden]) [data-dot-reset]') }; s.remove(); return JSON.stringify(r); })()`);
const rowPress = (i) => evalJs(S, `(() => { document.querySelector('#site-styles .ss-theme-row[data-ss-row="${i}"]').click(); return 'true'; })()`);
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme="Light 1"]').click(); return 'true'; })()`); await pause(300);
rowPress(H1); await pause(250);
const reset0 = resetRead();
evalJs(S, `(() => { document.querySelector('#ss-dot-pop input[data-dot-role="accent"]').click(); return 'true'; })()`); await pause(250);
rowPress(P1); await pause(250);
evalJs(S, `(() => { document.querySelector('#ss-dot-pop input[data-dot-role="black"]').click(); return 'true'; })()`); await pause(250);
rowPress(H1); await pause(250);
const reset1 = resetRead();
add('Reset row: an unchanged row has none, a changed row has it', !reset0.button && reset1.button && reset1.h1 === reset1.accent && same(reset1.rows.map(Number).sort((a, b) => a - b), [H1, P1].sort((a, b) => a - b)), `before ${JSON.stringify(reset0)}, set ${JSON.stringify(reset1)}`);
evalJs(S, `(() => { document.querySelector('#ss-dot-pop [data-dot-reset]').click(); return 'true'; })()`); await pause(300);
const reset2 = resetRead();
add('Reset row: Heading 1 goes back alone, Paragraph 1 stays', same(reset2.rows, [String(P1)]) && reset2.h1 === reset0.h1 && !reset2.button, `before ${JSON.stringify(reset0)}, reset ${JSON.stringify(reset2)}`);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-row-changed]').click(); return 'true'; })()`); await pause(300);
const resetChanged = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#site-styles .ss-theme-row')].map((e) => Number(e.dataset.ssRow))))()`);
add('Reset row: Changed lists only Paragraph 1', same(resetChanged, [P1]), JSON.stringify(resetChanged));
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-row-changed]').click(); return 'true'; })()`); await pause(300);
browser(S, 'press', 'Meta+z'); await pause(300);
const reset3 = resetRead();
add('Reset row: Cmd+Z brings the accent back', reset3.h1 === reset3.accent && reset3.rows.map(Number).includes(H1) && reset3.rows.map(Number).includes(P1), JSON.stringify(reset3));

// The font list's Recently Used group (ours): Georgia, Verdana and then Times New Roman picked for Headings leave Times
// In Use, so Paragraphs' list shows Verdana then Georgia under Recently Used; typed words in the search box hide the group.
await openView('Fonts');
browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
browser(S, 'click', '[data-ss-fontrow="h"]'); await pause(300);
for (const n of ['Georgia', 'Verdana', 'Times New Roman']) { evalJs(S, `(() => { document.querySelector('#ss-font-list [aria-label="${n}"]').click(); return 'true'; })()`); await pause(200); }
browser(S, 'click', '[data-ss-fontrow="h"]'); await pause(200);
browser(S, 'click', '[data-ss-back]'); await pause(300);
browser(S, 'click', '[data-ss-view="Paragraphs"]'); await pause(300);
browser(S, 'click', '[data-ss-fontrow="p"]'); await pause(300);
const recentRead = `(() => { const h = [...document.querySelectorAll('#ss-font-list .ss-fl-h')].find((e) => e.textContent === 'Recently Used'); const rows = []; for (let e = h?.nextElementSibling; e && e.matches('.ss-fl-row'); e = e.nextElementSibling) rows.push(e.getAttribute('aria-label')); return JSON.stringify({ head: !!h, rows, stored: localStorage.getItem('fe-recent-fonts') !== null, inModel: JSON.stringify(fe.model).includes('fe-recent-fonts') }); })()`;
const recent0 = evalJs(S, recentRead);
add('Font list: Recently Used lists Verdana then Georgia', recent0.head && same(recent0.rows, ['Verdana', 'Georgia']) && recent0.stored && !recent0.inModel, JSON.stringify(recent0));
browser(S, 'fill', '#ss-font-list input', 'a'); await pause(300);
const recent1 = evalJs(S, recentRead);
add('Font list: searching hides Recently Used', !recent1.head, JSON.stringify(recent1));

// font pairs (ours): Headings set to Libre Baskerville puts 'Pairs with Libre Baskerville' in Paragraphs' list, holding
// Almarai, the paragraph font its pack gives it; a press on that row sets the Paragraphs row to Almarai.
const { pairsFor } = await import('../app/src/font-pairs.js');
const pairs0 = pairsFor({ type: { h: { family: 'Libre Baskerville' } } }, 'p');
add('Font pairs: pairsFor gives Almarai for Libre Baskerville', pairs0.with === 'Libre Baskerville' && pairs0.fonts.includes('Almarai'), JSON.stringify(pairs0));
await openView('Fonts');
browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
browser(S, 'click', '[data-ss-fontrow="h"]'); await pause(300);
evalJs(S, `(() => { document.querySelector('#ss-font-list [aria-label="Libre Baskerville"]').click(); return 'true'; })()`); await pause(200);
browser(S, 'click', '[data-ss-fontrow="h"]'); await pause(200);
browser(S, 'click', '[data-ss-back]'); await pause(300);
browser(S, 'click', '[data-ss-view="Paragraphs"]'); await pause(300);
browser(S, 'click', '[data-ss-fontrow="p"]'); await pause(300);
const pairsRead = `(() => { const h = [...document.querySelectorAll('#ss-font-list h3.ss-fl-h')].find((e) => e.textContent === 'Pairs with Libre Baskerville'); const rows = []; for (let e = h?.nextElementSibling; e && e.matches('.ss-fl-row'); e = e.nextElementSibling) rows.push(e.getAttribute('aria-label')); return JSON.stringify({ head: !!h, rows, row: document.querySelector('#site-styles [data-ss-fontrow="p"]')?.textContent || '' }); })()`;
const pairs1 = evalJs(S, pairsRead);
add('Font pairs: Paragraphs list holds Pairs with Libre Baskerville, Almarai', pairs1.head && pairs1.rows.includes('Almarai'), JSON.stringify(pairs1));
evalJs(S, `(() => { const h = [...document.querySelectorAll('#ss-font-list h3.ss-fl-h')].find((e) => e.textContent === 'Pairs with Libre Baskerville'); let e = h?.nextElementSibling; while (e && e.matches('.ss-fl-row') && e.getAttribute('aria-label') !== 'Almarai') e = e.nextElementSibling; e?.click(); return 'true'; })()`); await pause(300);
const pairs2 = evalJs(S, pairsRead);
add('Font pairs: a press on Almarai sets the Paragraphs row', pairs2.row === 'Almarai', JSON.stringify(pairs2));

// The font list's keys (ours): 'geor' in Headings' search box, then ArrowDown and Enter, picks Georgia, keeps the list open
// with the focus on Georgia's row, and ArrowUp from that first row puts the focus back in the search box.
await openView('Fonts');
browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
browser(S, 'click', '[data-ss-fontrow="h"]'); await pause(300);
browser(S, 'fill', '#ss-font-list input', 'geor'); await pause(300);
evalJs(S, `(() => { document.querySelector('#ss-font-list input').focus(); return 'true'; })()`);
const keyRead = `(() => { const a = document.activeElement, L = document.getElementById('ss-font-list'); return JSON.stringify({ open: !L.hidden, family: fe.model.siteStyles?.type?.h?.family || '', focus: a?.getAttribute('aria-label') || '', row: !!a?.matches('.ss-fl-row'), pressed: a?.getAttribute('aria-pressed'), stops: [...L.querySelectorAll('.ss-fl-row')].filter((r) => r.tabIndex === 0).length }); })()`;
browser(S, 'press', 'ArrowDown'); await pause(150);
browser(S, 'press', 'Enter'); await pause(300);
const keys0 = evalJs(S, keyRead);
add('Font list keys: ArrowDown then Enter picks Georgia, list stays open', keys0.family.startsWith('Georgia') && keys0.open && keys0.row && keys0.focus === 'Georgia' && keys0.pressed === 'true' && keys0.stops === 1, JSON.stringify(keys0));
browser(S, 'press', 'ArrowUp'); await pause(150);
const keys1 = evalJs(S, keyRead);
add('Font list keys: ArrowUp from the first row goes to the search box', keys1.focus === 'Search all fonts' && keys1.open, JSON.stringify(keys1));

// A slider row's value box (ours): in Headings' Line Height box, ArrowUp twice and Shift+ArrowUp once step it by the
// slider's 0.1, ten steps with Shift; the box keeps its em, the model follows, and one Cmd+Z takes back only the last press.
await openView('Fonts');
browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
const lhBox = '#site-styles .ss-slide > input[type="text"][data-ss-set="type.h.lh"]';
const lhRead = `(() => { const b = document.querySelector('${lhBox}'); return JSON.stringify({ box: b?.value, lh: fe.model.siteStyles?.type?.h?.lh ?? null, focus: document.activeElement === b }); })()`;
evalJs(S, `(() => { document.querySelector('${lhBox}').focus(); return 'true'; })()`);
const lh0 = evalJs(S, lhRead), v0 = parseFloat(lh0.box), r1 = (x) => Math.round(x * 10) / 10;
for (const k of ['ArrowUp', 'ArrowUp', 'Shift+ArrowUp']) { browser(S, 'press', k); await pause(200); }
const lh1 = evalJs(S, lhRead);
add('Value box arrows: Line Height steps by 0.1, Shift by 1, keeps em', lh0.box === '1.3em' && lh1.box === `${r1(v0 + 1.2)}em` && lh1.lh === r1(v0 + 1.2) && lh1.focus, `before ${JSON.stringify(lh0)}, after ${JSON.stringify(lh1)}`);
browser(S, 'press', 'Meta+z'); await pause(300);
const lh2 = evalJs(S, lhRead);
add('Value box arrows: one Cmd+Z takes back one press', lh2.box === `${r1(v0 + 0.2)}em` && lh2.lh === r1(v0 + 0.2), JSON.stringify(lh2));

// All Font Packs' search box (ours): 'inter' lists the packs of every tab whose font names hold Inter, each with its tab's
// name; 'zzz' says none match; clearing the box brings back the tabs on the one last open.
await openView('Fonts');
browser(S, 'click', '[data-ss-view="FontPacks"]'); await pause(300);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-packtab="Serif"]').click(); return 'true'; })()`); await pause(300);
const packRead = `(() => JSON.stringify({ tiles: [...document.querySelectorAll('#site-styles .ss-pack-font')].map((t) => [t.querySelector('.ss-pv-n').textContent, t.querySelector('.ss-pv-tab')?.textContent || '']), tabs: [...document.querySelectorAll('#site-styles [data-ss-packtab]')].map((t) => t.dataset.ssPacktab), on: document.querySelector('#site-styles .ss-tab.is-on')?.dataset.ssPacktab || null, none: document.querySelector('#site-styles .ss-rf-none')?.textContent || null }))()`;
browser(S, 'fill', '#site-styles .ss-pf-q', 'inter'); await pause(300);
const packs1 = evalJs(S, packRead), packTabs1 = new Set(packs1.tiles.map((t) => t[1]));
add('Font pack search: every pack shown names Inter, from Sans-serif and Mixed', packs1.tiles.length > 1 && packs1.tabs.length === 0 && packs1.tiles.every(([n]) => /inter/i.test(n)) && packTabs1.has('Sans-serif') && packTabs1.has('Mixed'), JSON.stringify(packs1));
browser(S, 'fill', '#site-styles .ss-pf-q', 'zzz'); await pause(300);
const packs2 = evalJs(S, packRead);
add('Font pack search: no match says so', packs2.tiles.length === 0 && packs2.none === 'No font packs match', JSON.stringify(packs2));
browser(S, 'fill', '#site-styles .ss-pf-q', ''); await pause(300);
const packs3 = evalJs(S, packRead);
add('Font pack search: clearing it shows the tabs on the one last open', packs3.tabs.join() === 'Sans-serif,Serif,Mixed' && packs3.on === 'Serif' && packs3.tiles.length > 0 && packs3.tiles.every((t) => t[1] === '') && !packs3.none, JSON.stringify(packs3));

// Edit Color Theme's contrast marks (ours, WCAG AA): Light 1's Section Background at rgb 255,255,255 and Paragraph 2 at
// 200,200,200 mark Paragraph 2 with 1.7:1 and leave Heading 1 unmarked; Low contrast shows Paragraph 2 and not Heading 1.
await openView('Colors');
const P2 = ROW_NAMES.indexOf('Paragraph 2'), SB = ROW_NAMES.indexOf('Section Background');
evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); m.siteStyles = { ...(m.siteStyles || {}), themeRows: { 'Light 1': { ${SB}: { rgb: [255, 255, 255], a: 1 }, ${P2}: { rgb: [200, 200, 200], a: 1 } } } }; fe.load(m); return 'true'; })()`); await pause(400);
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme="Light 1"]').click(); return 'true'; })()`); await pause(300);
const lowRead = `(() => { const e = (i) => document.querySelector('#site-styles .ss-theme-row[data-ss-row="' + i + '"]'); const m = (i) => e(i) ? [e(i).dataset.contrast || '', e(i).getAttribute('aria-label')] : null;
  return JSON.stringify({ p2: m(${P2}), h1: m(${H1}), mark: e(${P2}) ? getComputedStyle(e(${P2}), '::after').content : '' }); })()`;
const low0 = evalJs(S, lowRead);
add('Contrast: Paragraph 2 marked 1.7:1, Heading 1 none', !!low0.p2 && low0.p2[0] === '1.7:1' && low0.p2[1] === 'Paragraph 2, low contrast 1.7 to 1' && low0.mark === '"1.7:1"' && !!low0.h1 && low0.h1[0] === '' && low0.h1[1] === 'Heading 1', JSON.stringify(low0));
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-row-low]').click(); return 'true'; })()`); await pause(300);
const low1 = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#site-styles .ss-theme-row')].map((e) => Number(e.dataset.ssRow))))()`);
add('Contrast: Low contrast shows Paragraph 2, not Heading 1', low1.includes(P2) && !low1.includes(H1), JSON.stringify(low1));

// Copy changes to... (ours): Light 1's rows 5 and 9 go onto Dark 1, whose own row 12 stays and whose row 9 is replaced;
// Light 1 is unchanged. In the panel the copy is one undo step: Dark 1 reads 3 changed, and one undo gives 2.
const { copyThemeRows } = await import('../app/src/theme-rows.js');
const copyRows = { 'Light 1': { 5: { role: 'accent', a: 1 }, 9: { rgb: [1, 2, 3], a: 0.5 } }, 'Dark 1': { 9: { role: 'white', a: 1 }, 12: { role: 'black', a: 1 } } };
const copied = copyThemeRows({ themeRows: copyRows }, 'Light 1', 'Dark 1').themeRows;
add('Copy rows: Dark 1 gets rows 5 and 9, keeps 12, Light 1 unchanged', JSON.stringify(Object.keys(copied['Dark 1'])) === '["5","9","12"]' && copied['Dark 1'][5].role === 'accent' && JSON.stringify(copied['Dark 1'][9]) === '{"rgb":[1,2,3],"a":0.5}' && copied['Dark 1'][12].role === 'black' && JSON.stringify(copied['Light 1']) === JSON.stringify(copyRows['Light 1']), JSON.stringify(copied));
await openView('Colors');
evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); m.siteStyles = { ...(m.siteStyles || {}), themeRows: ${JSON.stringify(copyRows)} }; fe.load(m); return 'true'; })()`); await pause(400);
evalJs(S, `(() => { document.querySelector('#site-styles .ss-tr[data-ss-theme="Light 1"]').click(); return 'true'; })()`); await pause(300);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-copy-list]').click(); return 'true'; })()`); await pause(250);
const copyList = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('#site-styles [data-ss-copy-to]')].map((e) => e.dataset.ssCopyTo)))()`);
const depth0 = evalJs(S, `(() => String(fe.undoDepth))()`);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-copy-to="Dark 1"]').click(); return 'true'; })()`); await pause(300);
const copyNote = evalJs(S, `(() => JSON.stringify(document.querySelector('#site-styles .ss-copy-note')?.textContent || ''))()`);
const depth1 = evalJs(S, `(() => String(fe.undoDepth))()`);
evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-back]').click(); return 'true'; })()`); await pause(300);
const copy0 = evalJs(S, chipRead);
evalJs(S, `(() => { fe.undo(); return 'true'; })()`); await pause(300);
const copy1 = evalJs(S, chipRead);
add('Copy rows: the list holds the nine other themes', Array.isArray(copyList) && copyList.length === 9 && !copyList.includes('Light 1') && copyList.includes('Dark 1'), JSON.stringify(copyList));
add('Copy rows: one undo step, note, Dark 1 reads 3 changed, undo gives 2', Number(depth1) === Number(depth0) + 1 && copyNote === 'Copied 2 rows to Dark 1' && copy0.dark.mark === '3 changed' && copy1.dark.mark === '2 changed', JSON.stringify({ depth0, depth1, copyNote, copy0, copy1 }));

// Save styles to a file and Open a styles file (styles-file.js; ours): a file holding the second palette preset and Base Size 18
// becomes the site's styles in one undo step and the canvas's html reads 18px; one undo gives the old styles; a file of
// another kind changes nothing and says so under the rows; Save gives <page name>-styles.json that reads back the same.
const { stylesFile } = await import('../app/src/styles-file.js');
const wantStyles = { palette: '#209D50', base: 18 }; // PALETTES[1].id in site-style-packs.js
add('Styles file: stylesFile(model) parses back to the same siteStyles', JSON.stringify(JSON.parse(stylesFile({ siteStyles: wantStyles })).siteStyles) === JSON.stringify(wantStyles) && JSON.parse(stylesFile({ siteStyles: wantStyles })).kind === 'fluid-site-styles', stylesFile({ siteStyles: wantStyles }));
await openView('Misc');
const giveStyles = (body, name) => `const input = document.getElementById('styles-file-input'), dt = new DataTransfer(); dt.items.add(new File([${JSON.stringify(body)}], '${name}', { type: 'application/json' })); input.files = dt.files; input.dispatchEvent(new Event('change')); await new Promise((r) => setTimeout(r, 500));`;
const htmlSize = `getComputedStyle(document.querySelector('iframe').contentDocument.documentElement).fontSize`;
const sf0 = evalJs(S, `(() => JSON.stringify({ styles: JSON.stringify(fe.model.siteStyles ?? null), depth: fe.undoDepth, rows: [...document.querySelectorAll('#site-styles [data-ss-file]')].map((b) => b.textContent.trim()) }))()`);
const sf1 = evalJs(S, `(async () => { ${giveStyles(JSON.stringify({ kind: 'fluid-site-styles', version: 1, siteStyles: wantStyles }), 'look-styles.json')}
  return JSON.stringify({ styles: JSON.stringify(fe.model.siteStyles), depth: fe.undoDepth, size: ${htmlSize} }); })()`);
const sf2 = evalJs(S, `(async () => { fe.undo(); await new Promise((r) => setTimeout(r, 300)); return JSON.stringify({ styles: JSON.stringify(fe.model.siteStyles ?? null), size: ${htmlSize} }); })()`);
const sf3 = evalJs(S, `(async () => { const was = JSON.stringify(fe.model.siteStyles ?? null), depth = fe.undoDepth; ${giveStyles(JSON.stringify({ kind: 'other' }), 'other.json')}
  return JSON.stringify({ same: JSON.stringify(fe.model.siteStyles ?? null) === was && fe.undoDepth === depth, note: document.querySelector('#site-styles .ss-styles-note')?.textContent || '' }); })()`);
add('Styles file: the two rows sit under Animations, Spacing and Image Blocks', JSON.stringify(sf0.rows) === '["Save styles to a file","Open a styles file"]', JSON.stringify(sf0.rows));
add('Styles file: opening one makes it the site styles, one undo step, html 18px', sf1.styles === JSON.stringify(wantStyles) && sf1.depth === sf0.depth + 1 && sf1.size === '18px', JSON.stringify(sf1));
add('Styles file: one undo gives the old styles', sf2.styles === sf0.styles && sf2.size !== '18px', JSON.stringify({ sf0, sf2 }));
add('Styles file: another kind is refused, nothing changes, the note says so', sf3.same && sf3.note === 'other.json is not a styles file; nothing changed', JSON.stringify(sf3));
evalJs(S, `(async () => { ${giveStyles(JSON.stringify({ kind: 'fluid-site-styles', version: 1, siteStyles: wantStyles }), 'look-styles.json')} return 'true'; })()`);
const sf4 = evalJs(S, `(async () => { const click = HTMLAnchorElement.prototype.click; let got = null; HTMLAnchorElement.prototype.click = function () { got = { name: this.download, href: this.href }; };
  try { document.querySelector('#site-styles [data-ss-file="save"]').click(); } finally { HTMLAnchorElement.prototype.click = click; }
  const text = got ? await (await fetch(got.href)).text() : '';
  return JSON.stringify({ name: got?.name, text, styles: JSON.stringify(fe.model.siteStyles) }); })()`);
const saved = (() => { try { return JSON.parse(sf4.text); } catch { return null; } })();
add('Styles file: Save gives <page name>-styles.json holding the site styles', /-styles\.json$/.test(sf4.name || '') && saved?.kind === 'fluid-site-styles' && saved?.version === 1 && JSON.stringify(saved.siteStyles) === sf4.styles, JSON.stringify(sf4));

// Custom fonts (ours): a font file from the list's Upload is kept in siteStyles.fonts as { name, src }, drawn from an @font-face rule with no
// font service link asked for it, listed under Custom before In Use. A 3 MB file is refused with a note and adds nothing; a small
// .woff2 adds one undo step, its row picks it, and Remove takes it out and puts the row back on the pack's font.
const { siteStylesHead } = await import('../app/src/site-style-packs.js');
const { fontRowsHtml } = await import('../app/src/font-list.js');
const ownStyles = { fonts: [{ name: 'My Sans', src: 'data:font/woff2;base64,AAAA' }], type: { h: { family: 'My Sans' } } };
const ownHead = siteStylesHead(ownStyles);
add('Custom font: the head holds its @font-face and no font service link for it', ownHead.includes('@font-face { font-family: "My Sans"; src: url("data:font/woff2;base64,AAAA")') && !/fonts\.googleapis\.com[^"]*My\+Sans/.test(ownHead), ownHead);
const ownRows = fontRowsHtml(ownStyles, 'h'), ownHeads = [...ownRows.matchAll(/class="ss-fl-h">([^<]+)</g)].map((m) => m[1]);
add('Custom font: the list shows My Sans under Custom, before In Use', ownHeads[0] === 'Custom' && ownHeads[1] === 'In Use' && ownRows.indexOf('data-ss-font="My Sans"') > ownRows.indexOf('>Custom<') && ownRows.indexOf('data-ss-font="My Sans"') < ownRows.indexOf('>In Use<'), JSON.stringify(ownHeads));
await openView('Fonts');
browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
browser(S, 'click', '[data-ss-fontrow="h"]'); await pause(300);
const giveFont = (size, name) => `const input = document.querySelector('#ss-font-list .ss-fl-file'), dt = new DataTransfer(); dt.items.add(new File([new Uint8Array(${size})], '${name}', { type: 'font/woff2' })); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 600));`;
const ownRead = `JSON.stringify({ fonts: (fe.model.siteStyles?.fonts || []).map((f) => f.name), family: fe.model.siteStyles?.type?.h?.family || '', depth: fe.undoDepth, note: document.querySelector('#ss-font-list .ss-fl-refuse')?.textContent || '', heads: [...document.querySelectorAll('#ss-font-list .ss-fl-h')].map((e) => e.textContent).slice(0, 2), face: [...document.querySelector('iframe').contentDocument.querySelectorAll('style')].some((e) => e.textContent.includes('font-family: "My Sans Bold"')) })`;
const own0 = evalJs(S, `(() => ${ownRead})()`);
const own1 = evalJs(S, `(async () => { ${giveFont(3 * 1024 * 1024, 'Big Sans.woff2')} return ${ownRead}; })()`);
add('Custom font: a 3 MB file is refused with a note and adds nothing', own1.note === 'Big Sans.woff2 is larger than 2 MB' && !own1.fonts.length && own1.depth === own0.depth, JSON.stringify({ own0, own1 }));
const own2 = evalJs(S, `(async () => { ${giveFont(64, 'My Sans Bold.woff2')} return ${ownRead}; })()`);
add('Custom font: a .woff2 is added as My Sans Bold, one undo step, under Custom', JSON.stringify(own2.fonts) === '["My Sans Bold"]' && own2.depth === own0.depth + 1 && own2.note === '' && own2.heads[0] === 'Custom' && own2.heads[1] === 'In Use', JSON.stringify(own2));
evalJs(S, `(() => { document.querySelector('#ss-font-list [data-ss-font="My Sans Bold"]').click(); return 'true'; })()`); await pause(300);
const own3 = evalJs(S, `(() => ${ownRead})()`);
add('Custom font: its row picks it and the page draws it from @font-face', own3.family === 'My Sans Bold' && own3.face, JSON.stringify(own3));
evalJs(S, `(() => { document.querySelector('#ss-font-list [data-ss-font-remove="My Sans Bold"]').click(); return 'true'; })()`); await pause(300);
const own4 = evalJs(S, `(() => ${ownRead})()`);
add('Custom font: Remove takes it out in one step and the row falls back', !own4.fonts.length && own4.family === '' && own4.depth === own3.depth + 1 && !own4.face, JSON.stringify(own4));

// Saved palettes (ours): Save current palette adds a Saved row holding the five as they stand; after a preset, a press on the
// saved row puts those five back and one undo gives the preset's; Remove leaves no Saved row; a saved row outlives a reload.
const openPalette = async () => { browser(S, 'click', '[data-ss-view="EditPalette"]'); await pause(300); browser(S, 'click', '[data-pal-tab="Presets"]'); await pause(200); };
const palRead = `JSON.stringify({ five: Object.fromEntries([...document.querySelectorAll('.ss-swatch')].map((b) => [b.dataset.palSwatch, getComputedStyle(b).backgroundColor])), saved: [...document.querySelectorAll('[data-pal-saved]')].map((r) => [...r.querySelectorAll('.ss-strip span')].map((e) => getComputedStyle(e).backgroundColor).join(' ')), current: document.querySelectorAll('.ss-pal-saved.is-on').length, presets: document.querySelectorAll('.ss-pal-row').length, head: !!document.querySelector('.ss-pal-saved-h') })`;
const fiveStr = (r) => ['white', 'lightAccent', 'accent', 'darkAccent', 'black'].map((k) => r.five[k]).join(' ');
await openView('Colors'); await openPalette();
const sp0 = evalJs(S, `(() => ${palRead})()`);
evalJs(S, `(() => { document.querySelector('[data-pal-save]').click(); return 'true'; })()`); await pause(300);
const sp1 = evalJs(S, `(() => ${palRead})()`);
add('Saved palette: Save adds a Saved row with the five, marked current', !sp0.saved.length && sp1.saved.length === 1 && sp1.saved[0] === fiveStr(sp0) && sp1.current === 1 && sp1.presets === sp0.presets, JSON.stringify({ sp0, sp1 }));
evalJs(S, `(() => { document.querySelector('#site-styles [aria-label="Palette with accent #209D50"]').click(); return 'true'; })()`); await pause(300);
const sp2 = evalJs(S, `(() => ${palRead})()`);
evalJs(S, `(() => { document.querySelector('[data-pal-saved="0"]').click(); return 'true'; })()`); await pause(300);
const sp3 = evalJs(S, `(() => ${palRead})()`);
add('Saved palette: its press after a preset puts the saved five back', fiveStr(sp2) !== fiveStr(sp0) && sp2.current === 0 && fiveStr(sp3) === fiveStr(sp0) && sp3.current === 1, JSON.stringify({ sp2, sp3 }));
evalJs(S, `(() => { fe.undo(); return 'true'; })()`); await pause(300);
const sp4 = evalJs(S, `(() => ${palRead})()`);
add('Saved palette: one undo gives the preset\'s palette back', fiveStr(sp4) === fiveStr(sp2), JSON.stringify({ sp2, sp4 }));
goto(S, `${BASE}/index.html`); await pause(1500);
browser(S, 'click', '#site-styles-toggle'); await pause(300);
browser(S, 'click', '[aria-label="Open Colors style disclosure"]'); await pause(300);
await openPalette();
const sp5 = evalJs(S, `(() => ${palRead})()`);
add('Saved palette: a reload keeps the saved row', sp5.saved.length === 1 && sp5.saved[0] === sp1.saved[0], JSON.stringify(sp5));
evalJs(S, `(() => { document.querySelector('[data-pal-saved-rm="0"]').click(); return 'true'; })()`); await pause(300);
const sp6 = evalJs(S, `(() => ${palRead})()`);
add('Saved palette: Remove leaves no Saved row', !sp6.saved.length && !sp6.head, JSON.stringify(sp6));

// Pack preview (pack-preview.js; ours): 300 ms on the second palette tile draws its accent on the canvas with the model
// unchanged and no undo step; moving off puts the old accent back; a press stores that palette and one undo restores the old.
goto(S, `${BASE}/index.html`); await pause(800);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1500);
browser(S, 'click', '#site-styles-toggle'); await pause(300);
browser(S, 'click', '[data-ss-pop="Colors"]'); await pause(300);
const pv = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const accent = () => getComputedStyle(document.querySelector('iframe').contentDocument.documentElement).getPropertyValue('--accent-hsl').trim();
  const styles = () => JSON.stringify(fe.model.siteStyles ?? null);
  const t = document.querySelectorAll('#ss-popover button[data-ss-pick="palette"]')[1], id = t.dataset.v;
  const r0 = { accent: accent(), styles: styles(), depth: fe.undoDepth };
  t.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); await sleep(300);
  const r1 = { accent: accent(), styles: styles(), depth: fe.undoDepth };
  t.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: document.body })); await sleep(100);
  const r2 = { accent: accent(), styles: styles() };
  document.querySelectorAll('#ss-popover button[data-ss-pick="palette"]')[1].click(); await sleep(300);
  const r3 = { accent: accent(), palette: fe.model.siteStyles?.palette, depth: fe.undoDepth };
  fe.undo(); await sleep(300);
  const r4 = { accent: accent(), styles: styles() };
  return JSON.stringify({ id, r0, r1, r2, r3, r4 }); })()`);
add('Pack preview: hovering a palette tile draws its accent, model and undo unchanged', pv.r1.accent !== pv.r0.accent && pv.r1.accent === pv.r3.accent && pv.r1.styles === pv.r0.styles && pv.r1.depth === pv.r0.depth, JSON.stringify(pv));
add('Pack preview: moving off puts the old accent back', pv.r2.accent === pv.r0.accent && pv.r2.styles === pv.r0.styles, JSON.stringify(pv));
add('Pack preview: a press stores the palette in one undo step, one undo restores the old', pv.r3.palette === pv.id && pv.r3.depth === pv.r0.depth + 1 && pv.r4.styles === pv.r0.styles && pv.r4.accent === pv.r0.accent, JSON.stringify(pv));

// Pack popovers from the keyboard (ss-pack-keys.js; ours): with the second font pack picked, Enter on the Fonts card (a click
// with detail 0) focuses that tile; the arrows go round, End and Home go to the ends; Escape closes it onto the card.
goto(S, `${BASE}/index.html`); await pause(800);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1500);
browser(S, 'click', '#site-styles-toggle'); await pause(300);
const pk = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const card = () => document.querySelector('#site-styles [data-ss-pop="Fonts"]'), pop = document.getElementById('ss-popover');
  const tiles = () => [...pop.querySelectorAll('button[data-ss-pick="font"]')];
  const at = () => tiles().indexOf(document.activeElement);
  const key = (k) => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const r = { popup: card()?.getAttribute('aria-haspopup'), n: 0 };
  card().click(); await sleep(300);
  r.n = tiles().length; const second = tiles()[1]?.dataset.v; tiles()[1].click(); await sleep(300);
  card().click(); await sleep(200); r.closed = pop.hidden;
  card().focus(); card().click(); await sleep(300);
  r.open = !pop.hidden; r.first = at(); r.picked = document.activeElement?.dataset?.v === second;
  key('ArrowRight'); await sleep(100); r.right = at();
  key('End'); await sleep(100); r.end = at();
  key('ArrowDown'); await sleep(100); r.wrap = at();
  key('End'); key('Home'); await sleep(100); r.home = at();
  key('Escape'); await sleep(200);
  r.escHidden = pop.hidden; r.escCard = document.activeElement === card(); r.expanded = card()?.getAttribute('aria-expanded');
  return JSON.stringify(r); })()`);
add('Pack keys: the Fonts card says it opens a dialog', pk.popup === 'dialog', JSON.stringify(pk));
add('Pack keys: Enter on the Fonts card focuses the picked font pack tile', pk.closed && pk.open && pk.first === 1 && pk.picked, JSON.stringify(pk));
add('Pack keys: arrows go round, End and Home go to the ends', pk.n > 2 && pk.right === 2 && pk.end === pk.n - 1 && pk.wrap === 0 && pk.home === 0, JSON.stringify(pk));
add('Pack keys: Escape closes the popover and focuses the Fonts card', pk.escHidden && pk.escCard && pk.expanded === 'false', JSON.stringify(pk));

// Compare held (ss-compare.js; ours): with a palette picked since Site Styles opened, holding Compare draws the first section
// as it was at open with Showing original; letting go draws the pick; Space held does the same; the model and undo stay.
goto(S, `${BASE}/index.html`); await pause(800);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1500);
browser(S, 'click', '#site-styles-toggle'); await pause(300);
browser(S, 'click', '[data-ss-pop="Colors"]'); await pause(300);
const cmp = evalJs(S, `(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const bg = () => { const f = document.querySelector('iframe'), s = f.contentDocument.querySelector('.page-section'); const e = s?.querySelector('.section-background') || s; return e ? f.contentWindow.getComputedStyle(e).backgroundColor : null; };
  const btn = () => document.querySelector('#site-styles [data-ss-compare]');
  const state = () => ({ bg: bg(), styles: JSON.stringify(fe.model.siteStyles ?? null), depth: fe.undoDepth, note: !document.querySelector('#site-styles .ss-compare-note')?.hidden, pressed: btn()?.getAttribute('aria-pressed'), off: !!btn()?.disabled });
  const r0 = state();
  for (const t of [...document.querySelectorAll('#ss-popover button[data-ss-pick="palette"]')]) { if (t.hasAttribute('data-unbuilt')) continue; t.click(); await sleep(250); if (bg() !== r0.bg) break; }
  document.querySelector('[data-ss-pop="Colors"]')?.click(); await sleep(200);
  const r1 = state();
  btn().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); await sleep(150);
  const r2 = state();
  btn().dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 })); await sleep(150);
  const r3 = state();
  btn().focus(); btn().dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ' ' })); await sleep(150);
  const r4 = state();
  document.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' })); await sleep(150);
  const r5 = state();
  btn().dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key: ' ' })); await sleep(100);
  return JSON.stringify({ r0, r1, r2, r3, r4, r5 }); })()`);
add('Compare held: off until a style changed, a palette pick changes the first section', cmp.r0.off === true && cmp.r1.off === false && cmp.r1.bg !== cmp.r0.bg, JSON.stringify(cmp));
add('Compare held: holding draws the styles from open with Showing original', cmp.r2.bg === cmp.r0.bg && cmp.r2.note && cmp.r2.pressed === 'true', JSON.stringify(cmp));
add('Compare held: letting go draws the pick again', cmp.r3.bg === cmp.r1.bg && !cmp.r3.note && cmp.r3.pressed === 'false', JSON.stringify(cmp));
add('Compare held: Space held shows the original, Escape puts the pick back', cmp.r4.bg === cmp.r0.bg && cmp.r4.note && cmp.r5.bg === cmp.r1.bg && !cmp.r5.note, JSON.stringify(cmp));
add('Compare held: the model and the undo stack stay as they were', [cmp.r2, cmp.r3, cmp.r4, cmp.r5].every((r) => r.styles === cmp.r1.styles && r.depth === cmp.r1.depth), JSON.stringify(cmp));

// List keys (ss-list-keys.js; ours): Enter on Weight opens it with the focus on the current weight; ArrowDown then Enter stores
// the next and gives the focus back to Weight; '7' in the open list goes to 700. A button type's Padding picks by ArrowRight.
await openView('Fonts');
browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
const lkFocus = `JSON.stringify({ sel: document.activeElement?.dataset.ssSelect || '', v: document.activeElement?.dataset.v || '', on: document.activeElement?.getAttribute('aria-selected'), now: document.querySelector('[data-ss-select="type.h.weight"]')?.textContent.trim(), stored: String(fe.model.siteStyles?.type?.h?.weight ?? '') })`;
evalJs(S, `(() => { document.querySelector('[data-ss-select="type.h.weight"]').focus(); return 'true'; })()`);
browser(S, 'press', 'Enter'); await pause(200);
const lk1 = evalJs(S, `(() => ${lkFocus})()`);
add('List keys: Enter on Weight focuses the current weight', lk1.v !== '' && lk1.on === 'true' && lk1.v === lk1.now, JSON.stringify(lk1));
browser(S, 'press', 'ArrowDown'); await pause(100);
browser(S, 'press', 'Enter'); await pause(300);
const lk2 = evalJs(S, `(() => ${lkFocus})()`), lkNext = String(Number(lk1.v) === 900 ? 100 : Number(lk1.v) + 100);
add('List keys: ArrowDown then Enter stores the next weight, the focus on Weight', lk2.stored === lkNext && lk2.sel === 'type.h.weight', JSON.stringify({ lk1, lk2 }));
browser(S, 'press', 'Enter'); await pause(200);
browser(S, 'press', '7'); await pause(100);
const lk3 = evalJs(S, `(() => ${lkFocus})()`);
add('List keys: typing 7 in the open Weight list focuses 700', lk3.v === '700', JSON.stringify(lk3));
browser(S, 'press', 'Escape'); await pause(200);
await openView('Buttons');
browser(S, 'click', '[data-ss-view="ButtonTier"][data-ss-tier="primary"]'); await pause(300);
const lkPad = evalJs(S, `(() => { const g = document.querySelector('#site-styles [role="radiogroup"][aria-label="Padding"]'), items = [...g.querySelectorAll('button')], at = items.findIndex((b) => b.getAttribute('aria-checked') === 'true');
  items[at].focus(); return JSON.stringify({ next: items[(at + 1) % items.length].dataset.v, stops: items.filter((b) => b.tabIndex === 0).length }); })()`);
browser(S, 'press', 'ArrowRight'); await pause(300);
const lk4 = evalJs(S, `(() => JSON.stringify({ pad: fe.model.siteStyles?.buttons?.primary?.pad ?? '', focus: document.activeElement?.dataset.v || '' }))()`);
add('List keys: ArrowRight on the picked Padding stores the next, one Tab stop', lk4.pad === lkPad.next && lk4.focus === lkPad.next && lkPad.stops === 1, JSON.stringify({ lkPad, lk4 }));

// type scale (ours): Headings' Scale list keeps Heading 4 and sets Heading 3, 2 and 1 by the ratio, its square and cube,
// rounded to 0.1 rem, as one undo step; a hand change of one size shows None again.
{
  const { scaled } = await import('../app/src/type-scale.js');
  const want = { s3: 2.1, s2: 2.8, s1: 3.8 }, got = scaled(1.6, 1.333);
  add('type scale: scaled(1.6, 1.333) is 2.1, 2.8, 3.8', JSON.stringify(got) === JSON.stringify(want), JSON.stringify(got));
  await openView('Fonts');
  browser(S, 'click', '[data-ss-view="Headings"]'); await pause(300);
  const scRead = `(() => { const P = document.getElementById('site-styles'), f = document.querySelector('iframe'), h1 = f.contentDocument.querySelector('h1');
    return JSON.stringify({ sizes: [1, 2, 3, 4].map((n) => Math.round(Number(P.querySelector('input[type="range"][data-ss-set="type.h.s' + n + '"]')?.value) * 10) / 10), scale: P.querySelector('[data-ss-select="type.h.scale"]')?.textContent.trim() ?? null, h1: h1 ? parseFloat(f.contentWindow.getComputedStyle(h1).fontSize) : null, depth: fe.undoDepth }); })()`;
  const sc0 = evalJs(S, scRead);
  browser(S, 'click', '[data-ss-select="type.h.scale"]'); await pause(200);
  browser(S, 'click', '[data-ss-set="type.h.scale"][data-v="Perfect Fourth (1.333)"]'); await pause(300);
  const sc1 = evalJs(S, scRead);
  add('type scale: Perfect Fourth sets Heading 1 to 3 to 3.8, 2.8, 2.1 in one undo step', JSON.stringify(sc0.sizes) === '[4,3.5,2.5,1.6]' && JSON.stringify(sc1.sizes) === '[3.8,2.8,2.1,1.6]' && sc1.scale === 'Perfect Fourth (1.333)' && sc1.depth === sc0.depth + 1, JSON.stringify({ sc0, sc1 }));
  add('type scale: a page h1 follows Heading 1', sc0.h1 > 0 && sc1.h1 > 0 && Math.abs(sc1.h1 / sc0.h1 - 3.8 / 4) < 0.02, JSON.stringify({ before: sc0.h1, after: sc1.h1 }));
  browser(S, 'press', 'Meta+z'); await pause(300);
  const sc2 = evalJs(S, scRead);
  add('type scale: one Cmd+Z gives 4, 3.5, 2.5 back', JSON.stringify(sc2.sizes) === '[4,3.5,2.5,1.6]' && sc2.scale === 'None' && sc2.depth === sc0.depth, JSON.stringify(sc2));
  browser(S, 'click', '[data-ss-select="type.h.scale"]'); await pause(200);
  browser(S, 'click', '[data-ss-set="type.h.scale"][data-v="Perfect Fourth (1.333)"]'); await pause(300);
  evalJs(S, `(() => { const b = document.querySelector('#site-styles .ss-slide > input[type="text"][data-ss-set="type.h.s2"]'); b.value = '3rem'; b.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(300);
  const sc3 = evalJs(S, scRead);
  add('type scale: Heading 2 set to 3 by hand shows None', sc3.sizes[1] === 3 && sc3.scale === 'None', JSON.stringify(sc3));
}

// spacing guide (ours): Page Width with the focus draws two dashed lines on the canvas at the content's edges with the
// width between them; they go with the focus and are never in the published page.
{
  const { contentBox } = await import('../app/src/ss-spacing-guide.js');
  await openView('Misc');
  browser(S, 'click', '[data-ss-view="Spacing"]'); await pause(300);
  const sgRead = `(() => { const d = document.querySelector('iframe').contentDocument, xs = [...d.querySelectorAll('.fe-space-guide')].map((e) => e.getBoundingClientRect().left);
    return JSON.stringify({ vw: d.defaultView.innerWidth, xs, label: d.querySelector('.fe-space-guide-label')?.textContent ?? null, pe: d.getElementById('fe-space-guides') ? getComputedStyle(d.getElementById('fe-space-guides')).pointerEvents : null }); })()`;
  evalJs(S, `(() => { const r = document.querySelector('#site-styles input[type="range"][data-ss-set="space.width"]'); r.focus(); r.value = '1000'; r.dispatchEvent(new Event('input', { bubbles: true })); return 'true'; })()`); await pause(200);
  const sg1 = evalJs(S, sgRead), want = Math.round(contentBox(sg1.vw, 1000, 4).width);
  add('spacing guide: focused Page Width 1000 draws two lines its width apart', sg1.xs.length === 2 && Math.abs(Math.abs(sg1.xs[1] - sg1.xs[0]) - want) <= 1 && sg1.pe === 'none', JSON.stringify({ sg1, want }));
  add('spacing guide: the label reads the width', sg1.label === `${want}px`, JSON.stringify(sg1));
  // The page as Export writes it, taken in the editor while the lines are on the canvas (they never enter the model).
  const sgPub = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'); const html = exportHtml(fe.model, '');
    return JSON.stringify({ drawn: document.querySelector('iframe').contentDocument.querySelectorAll('.fe-space-guide').length, len: html.length, guide: html.includes('fe-space-guide') }); })()`);
  add('spacing guide: the published page holds no guide', sgPub.drawn === 2 && sgPub.len > 0 && !sgPub.guide, JSON.stringify(sgPub));
  evalJs(S, `(() => { document.querySelector('#site-styles input[type="range"][data-ss-set="space.width"]').blur(); return 'true'; })()`); await pause(200);
  const sg2 = evalJs(S, sgRead);
  add('spacing guide: blurring the slider takes the lines away', sg2.xs.length === 0 && sg2.label === null, JSON.stringify(sg2));
}

// spacing presets (ours, ss-spacing-presets.js): Narrow, Standard and Wide set Page Width and Site Margin together; the
// tile matching the values is pressed. In the page, Wide sets 2400 px and 2 vw in one undo step and one Cmd+Z puts them back.
{
  const { presetValues, presetOf, presetTilesHtml } = await import('../app/src/ss-spacing-presets.js');
  add('spacing presets: Narrow is 1000 px and 6 vw', JSON.stringify(presetValues('Narrow')) === JSON.stringify({ width: 1000, margin: 6 }), JSON.stringify(presetValues('Narrow')));
  add('spacing presets: 1000 px and 6 vw is Narrow', presetOf({ width: 1000, margin: 6 }) === 'Narrow', String(presetOf({ width: 1000, margin: 6 })));
  add('spacing presets: the defaults are Standard', presetOf({}) === 'Standard', String(presetOf({})));
  add('spacing presets: a hand-set width is no preset', presetOf({ width: 1234, margin: 6 }) === null, String(presetOf({ width: 1234, margin: 6 })));
  const spTiles = presetTilesHtml({ width: 2400, margin: 2 });
  add('spacing presets: 2400 px and 2 vw press the Wide tile', /data-ss-preset="Wide" aria-pressed="true"/.test(spTiles) && (spTiles.match(/aria-pressed="true"/g) || []).length === 1, spTiles);
  await openView('Misc');
  browser(S, 'click', '[data-ss-view="Spacing"]'); await pause(300);
  const spRead = `(() => JSON.stringify({ space: fe.model.siteStyles?.space ?? null, depth: fe.undoDepth, on: [...document.querySelectorAll('#site-styles [data-ss-preset][aria-pressed="true"]')].map((b) => b.dataset.ssPreset) }))()`;
  const sp0 = evalJs(S, spRead);
  evalJs(S, `(() => { document.querySelector('#site-styles [data-ss-preset="Wide"]').click(); return 'true'; })()`); await pause(300);
  const sp1 = evalJs(S, spRead);
  add('spacing presets: Wide sets 2400 px and 2 vw in one undo step and is pressed', sp1.space?.width === 2400 && sp1.space?.margin === 2 && sp1.depth === sp0.depth + 1 && JSON.stringify(sp1.on) === '["Wide"]', JSON.stringify({ sp0, sp1 }));
  browser(S, 'press', 'Meta+z'); await pause(300);
  const sp2 = evalJs(S, spRead);
  add('spacing presets: one Cmd+Z puts the width and margin back', JSON.stringify(sp2.space) === JSON.stringify(sp0.space) && sp2.depth === sp0.depth, JSON.stringify({ sp0, sp2 }));
}

// animation sample (ours): pointing at a style in Animations plays it on the view's sample card at the picked speed, and
// back to still after the style's time; Slow plays longer than Fast; pointing writes nothing to the site's styles.
{
  const { SPEED } = await import('../app/src/site-anim.js');
  await openView('Misc');
  browser(S, 'click', '[data-ss-view="Animations"]'); await pause(300);
  const pickAnim = async (sel) => { evalJs(S, `(() => { document.querySelector('#site-styles ${sel}').click(); return 'true'; })()`); await pause(300); };
  await pickAnim('input[data-ss-set="anim.style"][data-v="Fade"]');
  // Point at Slide, then read the card's transform at `at` ms after.
  const point = (at) => evalJs(S, `(async () => { const lab = document.querySelector('#site-styles input[data-ss-set="anim.style"][data-v="Slide"]').closest('.ss-radio');
    lab.dispatchEvent(new PointerEvent('pointerover', { bubbles: true })); const t0 = performance.now(); await new Promise((r) => setTimeout(r, ${at}));
    const card = document.querySelector('#site-styles .ss-anim-card');
    return JSON.stringify({ tf: card ? getComputedStyle(card).transform : null, ms: Math.round(performance.now() - t0) }); })()`);
  await pickAnim('.ss-speed[data-v="Medium"]');
  const was = evalJs(S, `JSON.stringify(fe.model.siteStyles ?? null)`);
  const an1 = point(50), an2 = point(SPEED.Medium * 1000 + 200);
  const now = evalJs(S, `JSON.stringify(fe.model.siteStyles ?? null)`);
  add('animation sample: pointing at Slide moves the card within 100 ms', an1.tf && an1.tf !== 'none' && an1.ms < 100, JSON.stringify(an1));
  add('animation sample: still again after the style\'s time plus 200 ms', an2.tf === 'none', JSON.stringify(an2));
  // evalJs hands back the parsed object, so compare the two as JSON text.
  add('animation sample: pointing leaves the site styles as they were', JSON.stringify(now) === JSON.stringify(was) && now?.anim?.style === 'Fade', JSON.stringify({ was, now }));
  const at = Math.round((SPEED.Fast + SPEED.Slow) * 500); // after Fast ends, before Slow does
  await pickAnim('.ss-speed[data-v="Slow"]');
  const slow = point(at);
  await pickAnim('.ss-speed[data-v="Fast"]');
  const fast = point(at);
  add('animation sample: Slow plays longer than Fast', slow.tf !== 'none' && fast.tf === 'none', JSON.stringify({ at, slow, fast }));
}

// browser parts (ours, site-accent-parts.js): with a teal palette accent the published file selects text in teal and ticks
// its checkboxes in teal; a light accent takes the darkest colour as selection ink; the default palette writes no rule.
{
  const { exportHtml } = await import('../app/src/render.js');
  const { browserPartsCss } = await import('../app/src/site-accent-parts.js');
  const { rgbToHsl, hexToRgb } = await import('../app/src/color-math.js');
  const bpModel = (siteStyles) => ({ header: { title: 'x' }, title: 'x', siteStyles, sections: [{ id: 'a', theme: 'white', blocks: [], rows: { desktop: 8, mobile: 8 } }] });
  const bpTeal = exportHtml(bpModel({ colors: { accent: rgbToHsl(hexToRgb('#0f766e')) } }), '');
  add('browser parts: a teal accent selects text and ticks boxes in teal', /::selection \{ background: #0f766e;/.test(bpTeal) && bpTeal.includes('accent-color: #0f766e'), String(bpTeal.match(/::selection[^}]*\}/)?.[0]));
  const bpPal = { white: '0,0%,100%', black: '0,0%,0%', accent: '50,90%,80%', lightAccent: '50,60%,95%', darkAccent: '50,60%,20%' };
  const bpLight = browserPartsCss(bpPal);
  add('browser parts: a light accent takes the darkest colour as selection ink', /::selection \{ background: #[0-9a-f]{6}; color: #000000; \}/.test(bpLight), bpLight.split('\n')[1]);
  const bpDefault = exportHtml(bpModel(undefined), '');
  add('browser parts: the default palette writes no ::selection', typeof bpDefault === 'string' && !bpDefault.includes('::selection'), String(bpDefault?.length));
}

// link styles (ours): Site Styles > Links sets how a Text block's link looks: Underline On hover takes the line away until
// a hover, Thickness 3 draws it 3px; a Button keeps its own decoration; each change is one Cmd+Z; the published page has it.
{
  const { exportHtml } = await import('../app/src/render.js');
  goto(S, `${BASE}/index.html`); await pause(800);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(1500);
  browser(S, 'click', '#site-styles-toggle'); await pause(300);
  browser(S, 'click', '.ss-links-row'); await pause(300);
  // A Text block's link and a Button, added to the canvas for each read; the hover rule is the sheet rule whose selector,
  // without :hover, takes the link.
  const lsRead = `(() => { const f = document.querySelector('iframe'), d = f.contentDocument, W = f.contentWindow, s = d.createElement('section');
    s.className = 'page-section'; s.dataset.sectionTheme = 'light'; s.style.cssText = 'position:absolute;left:-9999px';
    s.innerHTML = '<div class="sqs-block html-block sqs-block-html"><div class="sqs-html-content"><p>Text <a href="#">link</a></p></div></div><div class="sqs-block button-block sqs-block-button"><a class="sqs-block-button-element" href="#">Button</a></div>';
    d.querySelector('#page').append(s); const a = s.querySelector('p a'), b = s.querySelector('.sqs-block-button-element'), c = W.getComputedStyle(a), cb = W.getComputedStyle(b);
    let hover = null; for (const sh of d.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } for (const r of rules) { if (!r.selectorText?.includes(':hover') || !r.style.textDecorationLine) continue; const plain = r.selectorText.split(',').filter((x) => x.includes(':hover')).map((x) => x.replace(':hover', '')).join(','); if (a.matches(plain)) hover = r.style.textDecorationLine; } }
    const r = { line: c.textDecorationLine, thick: c.textDecorationThickness, hover, btn: cb.textDecorationLine + ' ' + cb.textDecorationThickness, title: document.querySelector('#site-styles .ss-title')?.textContent, depth: fe.undoDepth };
    s.remove(); return JSON.stringify(r); })()`;
  const ls0 = evalJs(S, lsRead);
  browser(S, 'click', '[data-ss-select="links.underline"]'); await pause(200);
  browser(S, 'click', '[data-ss-set="links.underline"][data-v="On hover"]'); await pause(300);
  const ls1 = evalJs(S, lsRead);
  add('link styles: the Links view opens from Site Styles', ls0.title === 'Links', JSON.stringify(ls0));
  add('link styles: Underline On hover takes the line away, a hover puts it back', ls0.line === 'underline' && ls1.line === 'none' && ls1.hover === 'underline' && ls1.depth === ls0.depth + 1, JSON.stringify({ ls0, ls1 }));
  evalJs(S, `(() => { const b = document.querySelector('#site-styles .ss-slide > input[type="text"][data-ss-set="links.thick"]'); b.value = '3px'; b.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(300);
  const ls2 = evalJs(S, lsRead);
  add('link styles: Thickness 3 draws the line 3px', ls2.thick === '3px' && ls2.depth === ls1.depth + 1, JSON.stringify(ls2));
  add('link styles: a Button keeps its decoration', ls2.btn === ls0.btn, JSON.stringify({ before: ls0.btn, after: ls2.btn }));
  const lsHtml = exportHtml(evalJs(S, `JSON.stringify(fe.model)`), ''); // the whole file: renderPage writes the sections only, no head
  add('link styles: the published page has the link look', typeof lsHtml === 'string' && lsHtml.includes('text-decoration-thickness: 3px') && lsHtml.includes('a:not(.sqs-block-button-element):hover'), String(lsHtml?.length));
  evalJs(S, `(() => { document.activeElement?.blur(); return 'true'; })()`); // Cmd+Z in the value box would undo its text
  browser(S, 'press', 'Meta+z'); await pause(300);
  const ls3 = evalJs(S, lsRead);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const ls4 = evalJs(S, lsRead);
  add('link styles: one Cmd+Z per change', ls3.thick === ls1.thick && ls3.line === 'none' && ls4.line === 'underline' && ls4.depth === ls0.depth, JSON.stringify({ ls3, ls4 }));
}

// Custom CSS (custom-css.js, ours): the view's box holds the site's own CSS, written after the site's styles. Typed and let go,
// a canvas h1 takes it, one undo step, and one Cmd+Z takes it back; the published page has it; '</style' cannot end its element.
{
  const { exportHtml } = await import('../app/src/render.js');
  goto(S, `${BASE}/index.html`); await pause(800);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(1500);
  browser(S, 'click', '#site-styles-toggle'); await pause(300);
  browser(S, 'click', '.ss-css-row'); await pause(300);
  const ccRead = `(() => { const f = document.querySelector('iframe'), h1 = f.contentDocument.querySelector('h1');
    return JSON.stringify({ ls: h1 ? f.contentWindow.getComputedStyle(h1).letterSpacing : null, depth: fe.undoDepth, css: fe.model.siteStyles?.css ?? null, title: document.querySelector('#site-styles .ss-title')?.textContent, painted: !!document.querySelector('#site-styles .bp-code[data-lang="css"] .bp-code-hl span') }); })()`;
  const cc0 = evalJs(S, ccRead);
  evalJs(S, `(async () => { const t = document.querySelector('#site-styles textarea[data-ss-css]'); t.focus(); t.value = 'h1 { letter-spacing: 7px; }'; t.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 500)); t.blur(); await new Promise((r) => setTimeout(r, 300)); return 'true'; })()`);
  const cc1 = evalJs(S, ccRead);
  add('custom css: the view opens from Site Styles, coloured as CSS', cc0.title === 'Custom CSS' && cc1.painted, JSON.stringify({ cc0, cc1 }));
  add('custom css: a typed rule reaches the canvas, one undo step', cc0.ls !== '7px' && cc1.ls === '7px' && cc1.depth === cc0.depth + 1 && cc1.css === 'h1 { letter-spacing: 7px; }', JSON.stringify({ cc0, cc1 }));
  const ccHtml = exportHtml(evalJs(S, `JSON.stringify(fe.model)`), '');
  add('custom css: the published page holds the rule after the site styles', typeof ccHtml === 'string' && /data-fe-custom-css>h1 \{ letter-spacing: 7px; \}<\/style>/.test(ccHtml), String(ccHtml?.length));
  browser(S, 'press', 'Meta+z'); await pause(300);
  const cc2 = evalJs(S, ccRead);
  add('custom css: one Cmd+Z takes it back', cc2.ls === cc0.ls && cc2.css === null && cc2.depth === cc0.depth, JSON.stringify(cc2));
  const shut = (css) => { const head = siteStylesHead({ css }), own = head.slice(head.indexOf('data-fe-custom-css>')), ends = [...own.matchAll(/<\/style/gi)]; return head.includes('data-fe-custom-css>') && ends.length === 1 && own.endsWith('</style>') && ends[0].index === own.length - 8; };
  add("custom css: '</style' in any case cannot end the style element", shut('</style><b>x') && shut('h1{}</STYLE ><b>x') && shut('a{}</Style'), siteStylesHead({ css: '</style><b>x' }));
  const big = 'a{}'.repeat(40000);
  add('custom css: a box over 100 KB writes nothing', !siteStylesHead({ css: big }).includes('data-fe-custom-css'), String(big.length));
}

// Scout 9's typed values (lib/typed-values.mjs): Page Width out of range and not a number say what became of them, Site Margin
// takes a comma decimal, and Custom CSS names an unknown property and a dropped value with the line, at 1440 and 390.
for (const r of await (await import('./lib/typed-values.mjs')).siteStylesRows({ S, evalJs, goto, viewport, pause, browser, cleanStart: (await import('./lib/cmux.mjs')).cleanStart, BASE })) add(r.name, r.ok, r.detail);
viewport(S, 1600, 1000); // the check's own size again for the rows after

// hover on touch (ours, button-touch.js): a type's Hover effect plays on :hover away from finger pointers and under (hover: none)
// on :active, so a phone shows it while the Button is pressed; None writes nothing; Nudge keeps its less-motion rule.
{
  const { hoverCss: touchHover } = await import('../app/src/button-hover.js');
  const { moreHoverCss } = await import('../app/src/button-hover-more.js');
  const tc = { bg: '#123456', sweep: '#000000', over: '#ffffff' };
  const both = (css) => css.includes('@media (hover: none)') && css.includes('.btn:active') && css.includes('@media not all and (pointer: coarse) { ') && css.includes('.btn:hover');
  const tDarken = touchHover(['.btn'], 'Darken', tc), tGlow = moreHoverCss(['.btn'], 'Glow', tc), tNudge = touchHover(['.btn'], 'Nudge', tc);
  add('hover on touch: Darken plays on :hover and, with no hover, on :active', both(tDarken), tDarken);
  add('hover on touch: Glow plays on :hover and, with no hover, on :active', both(tGlow), tGlow);
  add('hover on touch: None writes nothing', touchHover(['.btn'], 'None', tc) === '', touchHover(['.btn'], 'None', tc));
  add('hover on touch: Nudge keeps its less-motion rule', both(tNudge) && /prefers-reduced-motion: reduce\) \{[^}]*\.btn:active[^}]*\{ transform: none; \}/.test(tNudge), tNudge);
}

// button hover (ours, button-hover.js): Buttons > Primary ends with Hover effect tiles. Lift is one undo step and one Cmd+Z
// puts None back; on the published page a Primary Button block and a form's Send button rise 2px with a shadow while
// hovered, and not before; None leaves them still.
{
  await openView('Buttons');
  browser(S, 'click', '[data-ss-view="ButtonTier"][data-ss-tier="primary"]'); await pause(300);
  const bhRead = `(() => JSON.stringify({ hover: fe.model.siteStyles?.buttons?.primary?.hover ?? null, on: document.querySelector('#site-styles .ss-bh-grid[aria-label="Hover effect"] .ss-bh.is-on')?.dataset.v ?? null, tiles: [...document.querySelectorAll('#site-styles .ss-bh-grid[aria-label="Hover effect"] .ss-bh')].map((b) => b.dataset.v).join(), depth: fe.undoDepth }))()`;
  const lift = '#site-styles [data-ss-set="buttons.primary.hover"][data-v="Lift"]';
  const pickLift = async () => { evalJs(S, `(() => { document.querySelector('${lift}')?.scrollIntoView({ block: 'center', behavior: 'instant' }); return 'true'; })()`); await pause(100); browser(S, 'click', lift); await pause(300); };
  const bh0 = evalJs(S, bhRead);
  await pickLift();
  const bh1 = evalJs(S, bhRead);
  add('button hover: Primary shows None, Darken, Lift, Grow, Fill from left and the five more; Lift is one undo step', bh0.tiles === 'None,Darken,Lift,Grow,Fill from left,Underline slide,Shine,Outline fill,Glow,Nudge' && bh0.on === 'None' && bh1.hover === 'Lift' && bh1.on === 'Lift' && bh1.depth === bh0.depth + 1, JSON.stringify({ bh0, bh1 }));
  evalJs(S, `(() => { document.activeElement?.blur(); return 'true'; })()`);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const bh2 = evalJs(S, bhRead);
  add('button hover: one Cmd+Z puts None back', bh2.hover === null && bh2.on === 'None' && bh2.depth === bh0.depth, JSON.stringify(bh2));
  await pickLift();
  const place = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
  const save = (hover) => evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)), s = m.sections[1]; m.siteStyles = { ...(m.siteStyles || {}), buttons: { ...(m.siteStyles?.buttons || {}), primary: { ...(m.siteStyles?.buttons?.primary || {}), hover: '${hover}' } } };
    s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'bh1', type: 'button', label: 'Go', href: '#', layout: { desktop: ${JSON.stringify(place([1, 2, 6, 6]))}, mobile: ${JSON.stringify(place([1, 2, 6, 6]))} } },
      { id: 'bh2', type: 'form', button: 'Send', formName: 'Hover Form', fields: [{ kind: 'email', label: 'Email' }], layout: { desktop: ${JSON.stringify(place([7, 2, 13, 30]))}, mobile: ${JSON.stringify(place([1, 8, 13, 36]))} } }];
    localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  // The pointer goes to the corner first: left where the last button was, the next one scrolled to the middle sits under it.
  const feel = async (sel) => {
    mouse(S, 'move', 2, 2); await pause(300);
    evalJs(S, `(() => { document.querySelector('${sel}')?.scrollIntoView({ block: 'center', behavior: 'instant' }); return 'true'; })()`); await pause(200);
    const rd = `(() => { const e = document.querySelector('${sel}'); if (!e) return JSON.stringify(null); const c = getComputedStyle(e); return JSON.stringify({ t: c.transform, s: c.boxShadow }); })()`;
    const off = evalJs(S, rd);
    browser(S, 'hover', sel); await pause(600);
    return { off, on: evalJs(S, rd) };
  };
  const rises = (r) => r.off?.t === 'none' && r.on?.t === 'matrix(1, 0, 0, 1, 0, -2)' && r.on.s !== 'none' && r.on.s !== r.off.s;
  save('Lift');
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pb = await feel('#block-bh1 .sqs-block-button-element'), pf = await feel('#block-bh2 .form-submit');
  add('button hover: Lift, a published Primary button rises 2px with a shadow while hovered', rises(pb), JSON.stringify(pb));
  add("button hover: Lift, a published form's Send button does the same", rises(pf), JSON.stringify(pf));
  goto(S, `${BASE}/index.html`); await pause(1500);
  save('None');
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const nb = await feel('#block-bh1 .sqs-block-button-element');
  add('button hover: None, a hovered published Primary button stays still', nb.off?.t === 'none' && nb.on?.t === 'none', JSON.stringify(nb));
}

// focus ring (ss-focus-ring.js, ours): Miscellaneous > Focus Ring, Thickness 4 and Style Dashed, one undo step each and one
// Cmd+Z per change. In Preview a button reached by Tab draws a 4px dashed outline; the same button pressed with the mouse none.
{
  await openView('Misc');
  browser(S, 'click', '[data-ss-view="FocusRing"]'); await pause(300);
  const frRead = `(() => JSON.stringify({ title: document.querySelector('#site-styles .ss-title')?.textContent ?? null, focus: fe.model.siteStyles?.focus ?? null, depth: fe.undoDepth }))()`;
  const fr0 = evalJs(S, frRead);
  evalJs(S, `(() => { const b = document.querySelector('#site-styles .ss-slide > input[type="text"][data-ss-set="focus.w"]'); b.value = '4px'; b.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(300);
  const fr1 = evalJs(S, frRead);
  evalJs(S, `(() => { document.activeElement?.blur(); return 'true'; })()`);
  browser(S, 'click', '[data-ss-select="focus.style"]'); await pause(200);
  browser(S, 'click', '[data-ss-set="focus.style"][data-v="Dashed"]'); await pause(300);
  const fr2 = evalJs(S, frRead);
  add('focus ring: the view opens from Miscellaneous; Thickness 4 and Style Dashed, one undo step each', fr0.title === 'Focus Ring' && fr0.focus === null && fr1.focus?.w === 4 && fr1.depth === fr0.depth + 1 && fr2.focus?.style === 'Dashed' && fr2.focus?.w === 4 && fr2.depth === fr1.depth + 1, JSON.stringify({ fr0, fr1, fr2 }));
  evalJs(S, `(() => { document.activeElement?.blur(); return 'true'; })()`);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const fr3 = evalJs(S, frRead);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const fr4 = evalJs(S, frRead);
  add('focus ring: one Cmd+Z per change', fr3.focus?.w === 4 && fr3.focus?.style === undefined && !fr4.focus?.w && fr4.depth === fr0.depth, JSON.stringify({ fr3, fr4 }));
  // Preview: the site's styles hold the ring and the first section holds one Button block.
  const place = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)), s = m.sections[0]; m.siteStyles = { ...(m.siteStyles || {}), focus: { w: 4, style: 'Dashed' } };
    s.blocks = [{ id: 'fr1', type: 'button', label: 'Go', href: '#fr', layout: { desktop: ${JSON.stringify(place([1, 2, 6, 6]))}, mobile: ${JSON.stringify(place([1, 2, 6, 6]))} } }];
    fe.load(m); await new Promise((r) => setTimeout(r, 400)); if (!document.body.classList.contains('is-preview')) document.getElementById('preview').click(); await new Promise((r) => setTimeout(r, 400));
    const d = document.getElementById('site-frame').contentDocument; d.defaultView.focus(); d.activeElement?.blur(); return 'true'; })()`); await pause(300);
  const btnRead = `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, b = d.querySelector('[data-block-id="fr1"] .sqs-block-button-element, #block-fr1 .sqs-block-button-element'); if (!b) return JSON.stringify(null);
    const c = f.contentWindow.getComputedStyle(b), r = b.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify({ on: d.activeElement === b, w: c.outlineWidth, s: c.outlineStyle, x: Math.round(o.left + r.left + r.width / 2), y: Math.round(o.top + r.top + r.height / 2) }); })()`;
  let tab = evalJs(S, btnRead);
  for (let t = 0; t < 40 && tab && !tab.on; t++) { browser(S, 'press', 'Tab'); await pause(80); tab = evalJs(S, btnRead); }
  add('focus ring: in Preview a button reached by Tab has a 4px dashed outline', tab?.on === true && tab.w === '4px' && tab.s === 'dashed', JSON.stringify(tab));
  evalJs(S, `(() => { document.getElementById('site-frame').contentDocument.activeElement?.blur(); return 'true'; })()`); await pause(100);
  const at = evalJs(S, btnRead);
  mouse(S, 'move', at.x, at.y); await pause(40); mouse(S, 'down', at.x, at.y, { buttons: 1 }); await pause(80);
  const press = evalJs(S, btnRead);
  mouse(S, 'up', at.x, at.y); await pause(200);
  add('focus ring: the same button pressed with the mouse has no outline', press?.on === true && press.s === 'none', JSON.stringify(press));
  evalJs(S, `(() => { if (document.body.classList.contains('is-preview')) document.getElementById('preview').click(); return 'true'; })()`); await pause(300);
}

// image hover (image-hover-fx.js, ours): Miscellaneous > Image Hover shows five tiles; Zoom is one undo step and one Cmd+Z puts
// None back. In Preview a linked Image block's picture, hovered, is scaled 1.06 after the speed's time and not before;
// Colour from grey draws it grey at rest; None leaves it as it is.
{
  await openView('Misc');
  browser(S, 'click', '[data-ss-view="ImageHover"]'); await pause(300);
  const ihRead = `(() => JSON.stringify({ title: document.querySelector('#site-styles .ss-title')?.textContent ?? null, style: fe.model.siteStyles?.imageHover?.style ?? null, on: document.querySelector('#site-styles .ss-ih.is-on')?.dataset.v ?? null, tiles: [...document.querySelectorAll('#site-styles .ss-ih')].map((b) => b.dataset.v).join(), depth: fe.undoDepth }))()`;
  const zoom = '#site-styles [data-ss-set="imageHover.style"][data-v="Zoom"]';
  const ih0 = evalJs(S, ihRead);
  browser(S, 'click', zoom); await pause(300);
  const ih1 = evalJs(S, ihRead);
  add('image hover: the view shows None, Zoom, Lift, Colour from grey, Brighten; Zoom is one undo step', ih0.title === 'Image Hover' && ih0.tiles === 'None,Zoom,Lift,Colour from grey,Brighten' && ih0.on === 'None' && ih1.style === 'Zoom' && ih1.on === 'Zoom' && ih1.depth === ih0.depth + 1, JSON.stringify({ ih0, ih1 }));
  evalJs(S, `(() => { document.activeElement?.blur(); return 'true'; })()`);
  browser(S, 'press', 'Meta+z'); await pause(300);
  const ih2 = evalJs(S, ihRead);
  add('image hover: one Cmd+Z puts None back', ih2.style === null && ih2.on === 'None' && ih2.depth === ih0.depth, JSON.stringify(ih2));
  // Preview: the first section holds one Image block with a picture and a link.
  const place = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
  const pic = { id: 'ih1', type: 'image', alt: 'Sample', src: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='8' height='8'%3E%3Crect width='8' height='8' fill='%2336c'/%3E%3C/svg%3E", href: '#ih', layout: { desktop: place([1, 2, 7, 14]), mobile: place([1, 2, 13, 14]) } };
  const show = (style) => evalJs(S, `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await wait(300); }
    const m = JSON.parse(JSON.stringify(fe.model)); m.siteStyles = { ...(m.siteStyles || {}), imageHover: { style: '${style}', speed: 'Medium' } }; m.sections[0].blocks = [${JSON.stringify(pic)}];
    fe.load(m); await wait(400); document.getElementById('preview').click(); await wait(400); return 'true'; })()`);
  const imgRead = `(() => { const f = document.getElementById('site-frame'), i = f.contentDocument.querySelector('#block-ih1 img'); if (!i) return JSON.stringify(null);
    const c = f.contentWindow.getComputedStyle(i), r = i.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify({ t: c.transform, f: c.filter, x: Math.round(o.left + r.left + r.width / 2), y: Math.round(o.top + r.top + r.height / 2) }); })()`;
  const feel = async (style) => {
    await show(style); mouse(S, 'move', 2, 2); await pause(500);
    const off = evalJs(S, imgRead);
    if (off) { mouse(S, 'move', off.x, off.y); await pause(700); }
    const on = evalJs(S, imgRead); mouse(S, 'move', 2, 2); await pause(200);
    return { off, on };
  };
  const z = await feel('Zoom');
  add('image hover: Zoom, a linked picture hovered in Preview is scaled 1.06, and not before', z.off?.t === 'none' && z.on?.t === 'matrix(1.06, 0, 0, 1.06, 0, 0)', JSON.stringify(z));
  const g = await feel('Colour from grey');
  add('image hover: Colour from grey, the picture is grey at rest and in colour hovered', g.off?.f === 'grayscale(1)' && g.on?.f === 'grayscale(0)', JSON.stringify(g));
  const n = await feel('None');
  add('image hover: None, a hovered picture stays as it is', n.off?.t === 'none' && n.on?.t === 'none' && n.off.f === 'none' && n.on.f === 'none', JSON.stringify(n));
  evalJs(S, `(() => { if (document.body.classList.contains('is-preview')) document.getElementById('preview').click(); return 'true'; })()`); await pause(300);
}

// type sheet (ss-type-sheet.js, ours): Fonts > Type Sheet lists 14 text styles. Heading 1 draws in the Headings font and its
// label is a canvas h1's size in px; a press opens Headings, Back returns to the sheet, and Heading 1 at 5rem grows its label.
{
  await openView('Fonts');
  const headFont = evalJs(S, `(() => JSON.stringify(document.querySelector('#site-styles .ss-dis[data-ss-view="Headings"] .ss-dis-v')?.textContent ?? null))()`);
  const depth0 = evalJs(S, `(() => JSON.stringify(fe.undoDepth))()`);
  browser(S, 'click', '#site-styles [data-ss-view="TypeSheet"]'); await pause(300);
  const tsRead = `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow; let h = d.querySelector('h1'), probe = null;
    if (!h) { probe = d.createElement('h1'); probe.textContent = 'x'; d.body.append(probe); h = probe; }
    const canvas = Math.round(parseFloat(W.getComputedStyle(h).fontSize)); probe?.remove();
    const lines = [...document.querySelectorAll('#site-styles .ss-ts-line')], h1 = lines.find((l) => l.querySelector('.ss-ts-s')?.textContent === 'Heading 1');
    return JSON.stringify({ title: document.querySelector('#site-styles .ss-title')?.textContent ?? null, back: document.querySelector('#site-styles .ss-back span')?.textContent ?? null, n: lines.length,
      ff: h1 ? getComputedStyle(h1.querySelector('.ss-ts-s')).fontFamily : null, label: h1 ? parseFloat(h1.querySelector('.ss-ts-px').textContent) : null, canvas, depth: fe.undoDepth }); })()`;
  const ts0 = evalJs(S, tsRead);
  add('type sheet: Fonts > Type Sheet lists 14 lines and writes nothing', ts0.title === 'Type Sheet' && ts0.n === 14 && ts0.depth === depth0, JSON.stringify(ts0));
  add('type sheet: Heading 1 draws in the Headings font, its label a canvas h1\'s size', !!headFont && fam(ts0.ff) === headFont && ts0.label === ts0.canvas, JSON.stringify({ headFont, ts0 }));
  browser(S, 'click', '#site-styles .ss-ts-line[aria-label^="Heading 1,"]'); await pause(300);
  const ts1 = evalJs(S, tsRead);
  add('type sheet: a press on Heading 1 opens Headings, its Back names the sheet', ts1.title === 'Headings' && ts1.back === 'Type Sheet', JSON.stringify(ts1));
  browser(S, 'click', '#site-styles [data-ss-back]'); await pause(300);
  const ts2 = evalJs(S, tsRead);
  add('type sheet: Back returns to the sheet', ts2.title === 'Type Sheet' && ts2.n === 14, JSON.stringify(ts2));
  browser(S, 'click', '#site-styles .ss-ts-line[aria-label^="Heading 1,"]'); await pause(300);
  evalJs(S, `(() => { const b = document.querySelector('#site-styles .ss-slide > input[type="text"][data-ss-set="type.h.s1"]'); b.value = '5rem'; b.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(300);
  evalJs(S, `(() => { document.activeElement?.blur(); return 'true'; })()`);
  browser(S, 'click', '#site-styles [data-ss-back]'); await pause(300);
  const ts3 = evalJs(S, tsRead);
  add('type sheet: Heading 1 at 5rem grows its label, still a canvas h1\'s size', ts3.title === 'Type Sheet' && ts3.label > ts0.label && ts3.label === ts3.canvas, JSON.stringify({ ts0, ts3 }));
}

// dark mode (ss-dark-mode.js, ours): Colors has a Dark Mode row, Off at first. With Follow visitor, Preview draws a Lightest 1
// section as Darkest 1 while the system asks for dark, and as itself in light; Off leaves it in dark too. The export carries it.
{
  await openView('Colors');
  const row = evalJs(S, `(() => JSON.stringify(document.querySelector('#site-styles .ss-dis[data-ss-view="DarkMode"] .ss-dis-v')?.textContent ?? null))()`);
  add('dark mode: Colors shows a Dark Mode row, Off', row === 'Off', JSON.stringify(row));
  const pure = evalJs(S, `(async () => { const { darkTheme, DEFAULT_MAP } = await import('./src/ss-dark-mode.js'); return JSON.stringify([darkTheme('Lightest 1', DEFAULT_MAP), darkTheme('Light 2', DEFAULT_MAP), darkTheme('Bright 1', DEFAULT_MAP), darkTheme('Light 1', { 'Light 1': 'Dark 2' })]); })()`);
  add("dark mode: darkTheme maps Lightest 1 to Darkest 1, Light 2 to Dark 2, keeps Bright 1, takes an edited map", JSON.stringify(pure) === JSON.stringify(['Darkest 1', 'Dark 2', 'Bright 1', 'Dark 2']), JSON.stringify(pure));
  const show = (follow) => evalJs(S, `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await wait(300); }
    const m = JSON.parse(JSON.stringify(fe.model)); m.siteStyles = { ...(m.siteStyles || {}), darkMode: { follow: '${follow}' } }; m.sections[0].theme = 'white'; m.sections[1].theme = 'black';
    fe.load(m); await wait(400); document.getElementById('preview').click(); await wait(400); return JSON.stringify(m.sections.length); })()`);
  const read = `(async () => { await new Promise((r) => setTimeout(r, 400)); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
    const s = [...d.querySelectorAll('main#page .page-section')], bg = (e) => e ? W.getComputedStyle(e.querySelector('.section-background')).backgroundColor : null;
    return JSON.stringify({ dark: W.matchMedia('(prefers-color-scheme: dark)').matches, theme: s[0]?.dataset.sectionTheme ?? null, first: bg(s[0]), darkest: bg(s[1]) }); })()`;
  const as = (value) => (String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-color-scheme', value }], js: read })) : null);
  show('Follow visitor'); await pause(300);
  const dk = as('dark'), lt = as('light');
  add('dark mode: Follow visitor, dark emulated in Preview, a Lightest 1 section draws as Darkest 1', !!dk?.dark && dk.theme === 'black' && !!dk.first && dk.first === dk.darkest, JSON.stringify(dk));
  add('dark mode: Follow visitor, light emulated, the Lightest 1 section is unchanged', !!lt && !lt.dark && lt.theme === 'white' && lt.first !== lt.darkest, JSON.stringify(lt));
  const file = evalJs(S, `(async () => { const { exportHtml } = await import('./src/render.js'); return JSON.stringify(exportHtml(fe.model, '').includes('fe-dark-mode')); })()`);
  add('dark mode: the export carries Follow visitor', file === true, JSON.stringify(file));
  show('Off'); await pause(300);
  const off = as('dark');
  add('dark mode: Off, dark emulated, the Lightest 1 section is unchanged', !!off?.dark && off.theme === 'white' && off.first !== off.darkest && off.first === lt?.first, JSON.stringify({ off, lt }));
  evalJs(S, `(() => { if (document.body.classList.contains('is-preview')) document.getElementById('preview').click(); return 'true'; })()`); await pause(300);
}

// dark mode contrast (ss-dark-contrast.js, ours): with the starter palette and Follow visitor, Preview in emulated dark
// draws a Light 1 section as Dark 1 and a Light 2 one as Dark 2, each with body text at 4.5:1 or more and headings at
// 3:1 or more (white on the purple read 3.43:1); a section the author set to Dark 1 keeps the palette's purple. Preview
// shows the footer's Light / Dark switch the published page draws, and its Light puts the light theme back. The Dark
// Mode view warns once, naming the colour, when the author's own Paragraph 2 in Dark 1 can't be read, and not otherwise.
{
  const P2 = (await import('../app/src/theme-rows.js')).ROW_NAMES.indexOf('Paragraph 2');
  const load = (styles) => evalJs(S, `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); if (document.body.classList.contains('is-preview')) { document.getElementById('preview').click(); await wait(300); }
    try { document.getElementById('site-frame').contentWindow.sessionStorage.removeItem('fe-dark-mode'); } catch {}
    const m = JSON.parse(JSON.stringify(fe.model)); m.siteStyles = ${JSON.stringify(styles)}; ['light', 'dark', 'light-bold'].forEach((t, i) => { if (m.sections[i]) m.sections[i].theme = t; });
    fe.load(m); await wait(400); return JSON.stringify(m.sections.length); })()`);
  const preview = () => evalJs(S, `(async () => { if (!document.body.classList.contains('is-preview')) document.getElementById('preview').click(); await new Promise((r) => setTimeout(r, 400)); return 'true'; })()`);
  // Each of the first three sections: its theme, its dark mark, its background and how a paragraph and a heading read on it.
  const read = (press) => `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); await wait(400); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
    const sw = d.querySelector('#footer-sections .fe-dark-switch'), pressed = () => [...(sw?.querySelectorAll('button') || [])].map((b) => b.textContent + ':' + b.getAttribute('aria-pressed')).join(' ');
    const before = pressed(); ${press ? `sw?.querySelector('[data-fe-scheme="${press}"]')?.click(); await wait(300);` : ''}
    const rgb = (c) => (String(c).match(/[\\d.]+/g) || []).slice(0, 3).map(Number), lum = (c) => rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }).reduce((t, x, i) => t + x * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100; };
    const ink = (sec, tag) => { const e = d.createElement(tag); e.textContent = 'Probe'; e.style.position = 'absolute'; sec.append(e); const c = W.getComputedStyle(e).color; e.remove(); return c; };
    const s = [...d.querySelectorAll('main#page .page-section')].slice(0, 3).map((e) => { const bg = W.getComputedStyle(e.querySelector('.section-background')).backgroundColor, p = ink(e, 'p'), h = ink(e, 'h2'); return { theme: e.dataset.sectionTheme, set: e.getAttribute('data-dark-set'), bg, p: ratio(p, bg), h: ratio(h, bg) }; });
    return JSON.stringify({ dark: W.matchMedia('(prefers-color-scheme: dark)').matches, s, switch: !!sw, inFooter: !!sw?.closest('#footer-sections'), before, after: pressed() }); })()`;
  const as = (value, press) => (String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-color-scheme', value }], js: read(press) })) : null);
  load({ darkMode: { follow: 'Follow visitor' } }); preview(); await pause(300);
  const dk = as('dark'), lt = as('light');
  const [s0, s1, s2] = dk?.s || [];
  add('dark contrast: Light 1 shown as Dark 1 in dark, body 4.5:1, headings 3:1', !!dk?.dark && s0?.theme === 'dark' && s0.set === 'dark' && s0.p >= 4.5 && s0.h >= 3, JSON.stringify(s0));
  add('dark contrast: Light 2 shown as Dark 2 in dark, body 4.5:1, headings 3:1', !!dk?.dark && s2?.theme === 'dark-bold' && s2.set === 'dark-bold' && s2.p >= 4.5 && s2.h >= 3, JSON.stringify(s2));
  add("dark contrast: a section set to Dark 1 keeps the palette's purple in dark and light", !!s1 && s1.theme === 'dark' && !s1.set && s1.bg === lt?.s?.[1]?.bg && s1.bg !== s0?.bg, JSON.stringify({ dark: s1, light: lt?.s?.[1] }));
  add('dark contrast: light emulated, the light themes stay', !!lt && !lt.dark && lt.s[0]?.theme === 'light' && !lt.s[0].set && lt.s[2]?.theme === 'light-bold', JSON.stringify(lt));
  add('dark contrast: Preview shows the footer Light / Dark switch, Dark pressed in dark', !!dk?.switch && dk.inFooter && dk.before === 'Light:false Dark:true', JSON.stringify(dk && { switch: dk.switch, inFooter: dk.inFooter, before: dk.before }));
  const back = as('dark', 'light');
  add("dark contrast: Preview's footer Light puts Light 1 back in a dark system", !!back?.dark && back.s[0]?.theme === 'light' && back.after === 'Light:true Dark:false', JSON.stringify(back && { s0: back.s[0], after: back.after }));
  // Out of Preview the switch goes with the dark themes.
  const out = evalJs(S, `(async () => { if (document.body.classList.contains('is-preview')) document.getElementById('preview').click(); await new Promise((r) => setTimeout(r, 400)); try { document.getElementById('site-frame').contentWindow.sessionStorage.removeItem('fe-dark-mode'); } catch {} return JSON.stringify(!!document.getElementById('site-frame').contentDocument.querySelector('.fe-dark-switch')); })()`);
  add('dark contrast: out of Preview the canvas has no footer switch', out === false, JSON.stringify(out));
  const warnRead = `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)); if (!document.querySelector('#site-styles .ss-title')) { document.getElementById('site-styles-toggle').click(); await wait(300); }
    document.querySelector('#site-styles .ss-dis[data-ss-view="DarkMode"]')?.click(); await wait(300); const w = document.querySelectorAll('#site-styles .ss-dark-warn');
    return JSON.stringify({ n: w.length, text: w[0]?.textContent || '', role: w[0]?.getAttribute('role') || '', help: document.querySelector('#site-styles .ss-theme-help')?.textContent || '' }); })()`;
  await openView('Colors');
  load({ darkMode: { follow: 'Follow visitor' } }); await pause(300);
  const none = evalJs(S, warnRead);
  add('dark contrast: the starter palette gives no warning; the help text names the footer switch and Preview', none.n === 0 && /switch at the bottom of the footer/.test(none.help) && /Preview shows it too/.test(none.help), JSON.stringify(none));
  await openView('Colors');
  load({ darkMode: { follow: 'Follow visitor' }, themeRows: { 'Dark 1': { [P2]: { rgb: [160, 120, 200], a: 1 } } } }); await pause(300);
  const warn = evalJs(S, warnRead);
  add("dark contrast: the author's own Paragraph 2 in Dark 1 puts one warning naming its colour and the fix", warn.n === 1 && warn.role === 'note' && warn.text.includes('Paragraph 2 #A078C8 on #A441F5 reads 1.29:1') && warn.text.includes('open Colors, then Dark 1'), JSON.stringify(warn));
  evalJs(S, `(() => { if (document.body.classList.contains('is-preview')) document.getElementById('preview').click(); return 'true'; })()`); await pause(300);
}

// reading progress (reading-progress.js, ours): Back to Top's view has a Reading progress switch; on, the page head holds a CSS
// scroll-driven bar on the root scroller inside @supports, its height held to 2 to 6px; off writes nothing.
{
  const { progressCss, progressRowsHtml } = await import('../app/src/reading-progress.js');
  const { siteStylesHead } = await import('../app/src/site-style-packs.js');
  const rp = progressCss({ readingProgress: { on: true, height: 4 } });
  add('reading progress: on, a scroll(root) bar 4px high inside @supports', rp.includes('animation-timeline: scroll(root)') && rp.includes('height: 4px') && rp.includes('@supports') && rp.includes('pointer-events: none') && rp.includes('@media print'), rp);
  add('reading progress: off or unset writes nothing', progressCss({}) === '' && progressCss({ readingProgress: { on: false } }) === '' && progressCss({ readingProgress: { on: 'Off' } }) === '', progressCss({}));
  add('reading progress: a height of 40 is held to 6px', progressCss({ readingProgress: { on: 'On', height: 40 } }).includes('height: 6px'), progressCss({ readingProgress: { on: 'On', height: 40 } }));
  const rpHead = siteStylesHead({ readingProgress: { on: true } });
  add('reading progress: the page head holds the rule', rpHead.includes('animation-timeline: scroll(root)') && !siteStylesHead({}).includes('scroll(root)'), rpHead);
  const rpRows = progressRowsHtml({}, { select: (k, l, v) => `[${k}|${l}|${v}]`, slide: (k, l, v) => `[${k}|${l}|${v}]` });
  add('reading progress: the rows read Off, Accent and 3', rpRows.includes('[readingProgress.on|Reading progress|Off]') && rpRows.includes('[readingProgress.color|Colour|Accent]') && rpRows.includes('[readingProgress.height|Height|3]'), rpRows);
}

// The focus when Site Styles opens and closes from the keys (ours; scout 4 found it left behind at 1440, so Tab walked the page
// and its section chrome, about 25 stops, before it reached the panel). Real key presses from the top bar's Site Styles button:
// at 1440 by 900 Enter opens the side panel with the focus on its first control, Close, with a ring; Tab stays in the panel;
// Close by Enter shuts it with the focus back on the button, with its ring. A pointer press leaves the focus where it was. At
// 390 by 844 the sheet does the same with Done (ss-sheet.js).
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const N = `focus by keys ${w}`, wide = w >= 768;
  viewport(S, w, h); goto(S, `${BASE}/index.html`); await pause(1500);
  const where = () => evalJs(S, `(() => { const a = document.activeElement, P = document.getElementById('site-styles');
    return JSON.stringify({ open: !P.hidden, focus: a === document.body ? 'body' : a?.id === 'site-styles-toggle' ? 'toggle' : a?.matches?.('[data-ss="close"]') ? (a.classList.contains('ss-done') ? 'done' : 'close') : P.contains(a) ? 'in panel' : (a?.id || a?.className || a?.tagName || ''), ring: !!a && a !== document.body && a.matches(':focus-visible') }); })()`);
  // Shift+Tab from the control after it in the bar puts a keyboard focus on the button.
  evalJs(S, `(() => { const t = document.getElementById('site-styles-toggle'), all = [...document.querySelectorAll('#top-bar button:not([disabled]), #top-bar a[href]')].filter((e) => e.getClientRects().length); (all[all.indexOf(t) + 1] || t).focus(); return 'true'; })()`);
  if (where().focus !== 'toggle') { browser(S, 'press', 'Shift+Tab'); await pause(150); }
  const before = where();
  browser(S, 'press', 'Enter'); await pause(400);
  const opened = where();
  browser(S, 'press', 'Tab'); await pause(150);
  const tabbed = where();
  browser(S, 'press', 'Shift+Tab'); await pause(150);
  browser(S, 'press', 'Enter'); await pause(400);
  const closed = where();
  const first = wide ? 'close' : 'done';
  add(`${N}: Enter on Site Styles opens it with the focus on its ${wide ? 'Close' : 'Done'}, with a ring`, before.focus === 'toggle' && opened.open && opened.focus === first && opened.ring, JSON.stringify({ before, opened }));
  add(`${N}: Tab from there stays in the panel`, tabbed.open && tabbed.focus === 'in panel', JSON.stringify(tabbed));
  add(`${N}: ${wide ? 'Close' : 'Done'} by Enter shuts it with the focus back on the button, with its ring`, !closed.open && closed.focus === 'toggle' && closed.ring, JSON.stringify(closed));
  if (wide) {
    const c = evalJs(S, `(() => { const r = document.getElementById('site-styles-toggle').getBoundingClientRect(); return JSON.stringify([Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)]); })()`);
    mouse(S, 'move', ...c); mouse(S, 'down', ...c, { buttons: 1 }); mouse(S, 'up', ...c); await pause(400);
    const pressed = where();
    add(`${N}: a pointer press opens it and leaves the focus out of the panel`, pressed.open && pressed.focus !== 'close' && pressed.focus !== 'in panel', JSON.stringify(pressed));
    mouse(S, 'down', ...c, { buttons: 1 }); mouse(S, 'up', ...c); await pause(300);
  }
}

// The focus going in and out of Site Styles' levels by keys (ours; scout 5 found Enter on a card's arrow or on Back redrew
// the panel with the focus on <body>, at every level). Real key presses at 1440 by 900 (side panel) and 390 by 844 (sheet):
// Enter on Fonts' arrow opens Fonts with the focus on its Back; Enter on Font Packs opens that with the focus on its Back;
// Back by Enter returns to Fonts on Font Packs, then to Site Styles on Fonts' arrow; each with its ring.
for (const [w, h] of [[1440, 900], [390, 844]]) {
  const N = `levels by keys ${w}`;
  viewport(S, w, h); goto(S, `${BASE}/index.html`); await pause(800);
  evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
  goto(S, `${BASE}/index.html`); await pause(1500);
  browser(S, 'click', '#site-styles-toggle'); await pause(300);
  const at = () => evalJs(S, `(() => { const a = document.activeElement, P = document.getElementById('site-styles'), cs = getComputedStyle(a);
    return JSON.stringify({ title: P.querySelector('.ss-title')?.textContent || null, focus: a === document.body ? 'body' : a.matches('[data-ss-back]') ? 'back' : a.dataset?.ssView ? 'open ' + a.dataset.ssView : (a.id || a.className || a.tagName),
      inPanel: P.contains(a), ring: a.matches(':focus-visible') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 }); })()`);
  const enterOn = async (q) => { evalJs(S, `(() => { document.querySelector('#site-styles ${q}').focus(); return 'true'; })()`); browser(S, 'press', 'Enter'); await pause(300); return at(); };
  const fonts = await enterOn('[data-ss-view="Fonts"]');
  add(`${N}: Enter on Fonts' arrow opens Fonts with the focus on its Back, with a ring`, fonts.title === 'Fonts' && fonts.focus === 'back' && fonts.inPanel && fonts.ring, JSON.stringify(fonts));
  const packs = await enterOn('[data-ss-view="FontPacks"]');
  add(`${N}: Enter on Font Packs opens it with the focus on its Back, with a ring`, packs.title !== 'Fonts' && packs.focus === 'back' && packs.inPanel && packs.ring, JSON.stringify(packs));
  browser(S, 'press', 'Enter'); await pause(300);
  const up = at();
  add(`${N}: Back by Enter returns to Fonts with the focus on Font Packs, with a ring`, up.title === 'Fonts' && up.focus === 'open FontPacks' && up.ring, JSON.stringify(up));
  const top = await enterOn('[data-ss-back]');
  add(`${N}: Back by Enter again returns to Site Styles with the focus on Fonts' arrow, with a ring`, top.title === 'Site Styles' && top.focus === 'open Fonts' && top.ring, JSON.stringify(top));
}

// Scout 8's slices 13 to 15 at 1440 and 390: no sideways scroll with a scrollbar shown, off switches at 3:1, and a ring on a
// Search styles hit reached by Tab (lib/ss-panel-contrast.mjs).
await ssPanelContrast({ S, evalJs, goto, viewport, pause, browser, add, BASE });
// Case files (scripts/cases/site-styles-check/<feature>.mjs, scripts/lib/case-files.mjs), last: each starts over in a window
// of its own size. add(what, ok, detail) is one row.
await runCaseFiles('site-styles-check', { S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add });

console.log(`Site Styles: ${pass} of ${total} checks match`);
writeFileSync(new URL('../parity/site-styles-check.json', import.meta.url), `${JSON.stringify({ pass, total, fails }, null, 2)}\n`);
if (!total || pass !== total) process.exit(1);
