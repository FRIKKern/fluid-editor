// T4: the Edit menu and the full-screen image editor on a new image with a picture, through real
// presses, against parity/findings/IMAGEEDITOR.json. Writes parity/image-editor-check.json.
// Usage: npm run image-editor-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, mouse, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { FILTER_ORDER } from '../app/src/image-filters.js';
import { near } from './lib/near.mjs';
import { histogram } from '../app/src/image-histogram.js';
import { autoAdjust, filterPixel, startState, toneOf, saturationFactor, ratioBox, boxForSize, savedSize, dragBox } from '../app/src/image-edit.js';
import { fitSize } from '../app/src/image-save-size.js';
import { WARMTH_ROWS } from '../app/src/image-warmth.js';
import { VIGNETTE_ROWS } from '../app/src/image-vignette.js';
const CASES = 154; // the rows image-editor-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/IMAGEEDITOR.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; results.push({ what, ok }); console.log(`${what.padEnd(48)} ${ok ? 'match' : `DIFF ${detail}`}`); };

// The arithmetic against what the oracle drew.
for (const [name, list] of Object.entries(F.filter.samples)) {
  const e = list.reduce((sum, [i, o]) => { const p = filterPixel(name, ...i); return sum + (Math.abs(p[0] - o[0]) + Math.abs(p[1] - o[1]) + Math.abs(p[2] - o[2])) / 3; }, 0) / list.length;
  add(`Filter ${name}: mean error under 4 levels`, e < 4, e.toFixed(1));
}
const a0 = startState().adjust;
add('Brightness adds 49 at 97', Math.round(toneOf(100, { ...a0, Brightness: 97 })) === 149);
add('Highlights grow with the square', Math.abs(toneOf(240, { ...a0, Highlights: -97 }) - (240 - 107)) < 1, String(toneOf(240, { ...a0, Highlights: -97 })));
add('Shadows at their middle', Math.abs(toneOf(144, { ...a0, Shadows: 97 }) - 174.7) < 0.1, String(toneOf(144, { ...a0, Shadows: 97 })));
for (const [v, k] of Object.entries(F.tone.Saturation.factor)) add(`Saturation factor at ${v}`, Math.abs(saturationFactor(Number(v)) - k) < 0.03, String(saturationFactor(Number(v))));
// Auto (ours): a dull picture gets more Contrast and Brightness; one already spread end to end gets 0 and 0.
const greys = (f) => Uint8ClampedArray.from({ length: 64 * 64 * 4 }, (_, i) => (i % 4 === 3 ? 255 : f(i >> 2)));
const dull = greys((p) => 60 + Math.round(((p % 64) * 60) / 63)), dullAuto = autoAdjust(dull), evenAuto = autoAdjust(greys((p) => p >> 4));
add('Auto on grey 60 to 120 raises both', dullAuto.Contrast > 0 && dullAuto.Brightness > 0, JSON.stringify(dullAuto));
add('Auto on grey 0 to 255 gives 0 and 0', evenAuto.Contrast === 0 && evenAuto.Brightness === 0, JSON.stringify(evenAuto));
// histogram: black, white and pure red land in luminance bins 0, 255 and 76.
const hg = histogram(Uint8ClampedArray.from([0, 0, 0, 255, 255, 255, 255, 255, 255, 0, 0, 255]), 1);
add('histogram: bins 0, 76 and 255 hold one each', hg.lum[0] === 1 && hg.lum[76] === 1 && hg.lum[255] === 1 && hg.n === 3, JSON.stringify([hg.lum[0], hg.lum[76], hg.lum[255], hg.n]));
for (const [n, f] of Object.entries(F.crop.frames)) if (n !== 'note') {
  const b = ratioBox(n, 896, 1200), box = [341 + b[0] * 598, 89 + b[1] * 801, b[2] * 598, b[3] * 801];
  add(`Ratio ${n}: the frame's rule`, near(box, f, 3), JSON.stringify(box));
}
// A Custom crop typed to a size: from the centre, clamped to the picture.
const custom = { ...startState(), ratio: 'Custom' }, typed = boxForSize(2000, 1000, custom, 1200, 600);
add('Custom 1200 x 600 on 2000 x 1000: the box', near(typed, [0.2, 0.2, 0.6, 0.6], 1e-9), JSON.stringify(typed));
add('and the size line reads 1200 x 600', JSON.stringify(savedSize(2000, 1000, { ...custom, box: typed }).slice(0, 2)) === '[1200,600]');
add('H 5000 is clamped to 1000', boxForSize(2000, 1000, { ...custom, box: typed }, NaN, 5000)[3] === 1);
// A frame dragged with Shift keeps its shape, with Alt it sizes from its middle and stops on both sides at an edge.
const dragged = dragBox([0.2, 0.2, 0.4, 0.2], 'se', 0.2, 0.1, { lock: true, aspect: 2 });
add('Shift on a corner keeps 2:1', near(dragged, [0.2, 0.2, 0.6, 0.3], 1e-9), JSON.stringify(dragged));
const grown = dragBox([0.2, 0.2, 0.4, 0.4], 'e', 0.1, 0, { centre: true });
add('Alt on an edge grows from the middle', near(grown, [0.1, 0.2, 0.6, 0.4], 1e-9), JSON.stringify(grown));
const stopped = dragBox([0.1, 0.2, 0.4, 0.4], 'e', 0.3, 0, { centre: true });
add('Alt stops both sides at the edge', near(stopped, [0, 0.2, 0.6, 0.4], 1e-9), JSON.stringify(stopped));

viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1600);
const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
mouse(S, 'move', spot[0], spot[1]); await pause(350);
// The picture: left half red, right half blue, top dark, bottom light, so a flip and a turn can be read.
const made = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="Image"]').click(); await sleep(450); const s = fe.model.sections[1]; const b = s.blocks.at(-1); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); const P = document.getElementById('block-panel'); P.querySelector('[data-btab="Content"]')?.click(); await sleep(150); const c = document.createElement('canvas'); c.width = 896; c.height = 1200; const g = c.getContext('2d'); g.fillStyle = '#c04030'; g.fillRect(0, 0, 448, 600); g.fillStyle = '#3040c0'; g.fillRect(448, 0, 448, 600); g.fillStyle = '#e09080'; g.fillRect(0, 600, 448, 600); g.fillStyle = '#8090e0'; g.fillRect(448, 600, 448, 600); const blob = await new Promise((res) => c.toBlob(res, 'image/png')); const dt = new DataTransfer(); dt.items.add(new File([blob], 'room.png', { type: 'image/png' })); const inp = P.querySelector('[data-image-file]'); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await sleep(600); return JSON.stringify({ sid: s.id, bid: b.id }); })()`);
const { sid, bid } = made;
const M = `fe.model.sections.find((s) => s.id === '${sid}').blocks.find((b) => b.id === '${bid}')`;
const PX = `const P = document.getElementById('block-panel'), E = document.getElementById('image-editor'), C = E?.querySelector('.ie-canvas'); const B = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };`;
const R = (js) => evalJs(S, `(() => { ${PX} return JSON.stringify(${js}); })()`);
const press = async (sel, wait = 300) => {
  const c = R(`(() => { const e = ${sel}; if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, top: e === t || e.contains(t) }; })()`);
  if (!c?.top) throw new Error(`not on top: ${sel}`);
  mouse(S, 'move', c.x, c.y); await pause(30); mouse(S, 'down', c.x, c.y, { buttons: 1 }); await pause(30); mouse(S, 'up', c.x, c.y); await pause(wait);
};
const drag = async (x0, y0, x1, y1, during, mods = []) => {
  mouse(S, 'move', x0, y0); await pause(30); mouse(S, 'down', x0, y0, { buttons: 1, mods }); await pause(40);
  for (let i = 1; i <= 5; i++) { mouse(S, 'move', x0 + ((x1 - x0) * i) / 5, y0 + ((y1 - y0) * i) / 5, { buttons: 1, mods }); await pause(30); }
  const seen = during ? during() : null;
  mouse(S, 'up', x1, y1); await pause(300);
  return seen;
};
const pixel = (fx, fy) => R(`(() => { const d = C.getContext('2d').getImageData(Math.floor(C.width * ${fx}), Math.floor(C.height * ${fy}), 1, 1).data; return [d[0], d[1], d[2]]; })()`);
const srcOf = () => evalJs(S, `(() => JSON.stringify(${M}.src))()`);
const set = async (sel, v) => { evalJs(S, `(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${v}; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(300); };
const openEditor = async () => { await press(`P.querySelector('[data-image-act="edit"]')`, 250); await press(`document.querySelector('[data-image-edit]')`, 700); };
const state = () => R(`({ undo: !E.querySelector('[data-ie="undo"]').disabled, redo: !E.querySelector('[data-ie="redo"]').disabled, reset: E.querySelector('[data-ie="reset"]') ? !E.querySelector('[data-ie="reset"]').disabled : null })`);

// The menu.
const src0 = srcOf();
await press(`P.querySelector('[data-image-act="edit"]')`, 250);
const menu = R(`(() => { const m = document.getElementById('shape-pop'), q = B(m), b = B(P.querySelector('[data-image-act="edit"]')); return { off: [q[0] - b[0], q[1] - b[1], q[2], q[3]], rows: [...m.querySelectorAll('button')].map((x) => [x.textContent.trim(), B(x)[3], x.disabled]) }; })()`);
const mb = F.menu.box, eb = F.menu.editButton;
add('Menu sits by Edit', near(menu.off, [mb[0] - eb[0], mb[1] - eb[1], mb[2], mb[3]]), JSON.stringify(menu.off));
add('Its rows', JSON.stringify(menu.rows.map((r) => r[0].replace(/\s*AI$/, ''))) === JSON.stringify(F.menu.rows) && menu.rows.every((r) => r[1] === F.menu.rowHeight), JSON.stringify(menu.rows));
add('The AI rows are named as not built', menu.rows[0][2] && menu.rows[1][2] && !menu.rows[2][2], JSON.stringify(menu.rows));
await press(`document.querySelector('[data-image-edit]')`, 700);

// Adjust.
const bar = R(`({ save: B(E.querySelector('[data-ie="save"]')), cancel: B(E.querySelector('[data-ie="cancel"]')), undo: B(E.querySelector('[data-ie="undo"]')), redo: B(E.querySelector('[data-ie="redo"]')), tabs: [...E.querySelectorAll('[data-ie-tab]')].map((t) => { const q = B(t); return [t.getAttribute('aria-label'), q[0] + q[2] / 2]; }), pic: B(C) })`);
for (const k of ['save', 'cancel', 'undo', 'redo']) add(`Bar: ${k}`, near(bar[k], F.bar[k]), JSON.stringify(bar[k]));
const oracleTabs = bar.tabs.filter((t) => t[0] !== 'Markup');
add('Tabs', JSON.stringify(oracleTabs.map((t) => t[0])) === JSON.stringify(F.bar.tabs) && near(oracleTabs.map((t) => t[1]), F.bar.tabCentres), JSON.stringify(bar.tabs));
add('markup: its tab (ours) sits left of Adjust', bar.tabs[0]?.[0] === 'Markup' && near([bar.tabs[0][1]], [F.bar.tabCentres[0] - 44]), JSON.stringify(bar.tabs[0]));
add('Adjust: the picture', near(bar.pic, [312, 89, 655, 877], 2.5), JSON.stringify(bar.pic));
const rows = R(`[...E.querySelectorAll('.ie-row')].map((r) => { const i = r.querySelector('input[type=range]'), q = B(i), l = B(r.querySelector('span')); return [i.getAttribute('aria-label'), +i.min, +i.max, l[1], q[0], q[1], q[3]]; })`);
// The oracle's seven rows, then Warmth, Tint, Vignette and Grain (ours) on the same pitch, which push Reset down by as many rows.
const OURS = [...WARMTH_ROWS, ...VIGNETTE_ROWS];
const readRows = F.adjust.rows.length, pitch = F.adjust.rows[1][3] - F.adjust.rows[0][3], topOf = (i) => (i < readRows ? F.adjust.rows[i][3] : F.adjust.rows[readRows - 1][3] + pitch * (i - readRows + 1));
add('Adjust: seven rows, then Warmth, Tint, Vignette and Grain', JSON.stringify(rows.map((r) => r.slice(0, 3))) === JSON.stringify([...F.adjust.rows.map((r) => r.slice(0, 3)), ...OURS]), JSON.stringify(rows));
add('Adjust: row tops', rows.every((r, i) => Math.abs(r[3] - topOf(i)) <= 1 && Math.abs(r[4] - F.adjust.range[0]) <= 2 && r[6] === F.adjust.range[2]), JSON.stringify(rows));
add('Reset is off, Undo and Redo off', JSON.stringify(state()) === '{"undo":false,"redo":false,"reset":false}', JSON.stringify(state()));
const histNames = () => R(`[E.querySelector('[data-ie="undo"]'), E.querySelector('[data-ie="redo"]')].map((b) => b.getAttribute('aria-label') + '|' + b.title)`);
add('With nothing to undo the buttons read Undo and Redo', JSON.stringify(histNames()) === '["Undo|Undo","Redo|Redo"]', JSON.stringify(histNames()));
const resetAt = [F.adjust.reset[0], F.adjust.reset[1] + pitch * OURS.length, ...F.adjust.reset.slice(2)];
add('Reset box, under Grain', near(R(`B(E.querySelector('[data-ie="reset"]'))`), resetAt), JSON.stringify(R(`B(E.querySelector('[data-ie="reset"]'))`)));
add('Picture drawn', near(pixel(0.25, 0.25), [0xc0, 0x40, 0x30], 3), JSON.stringify(pixel(0.25, 0.25)));
// histogram: on Adjust it is drawn from the painted pixels, so Brightness +50 moves its mean up; one undo puts it back.
const histMean = () => R(`(() => { const h = E.querySelector('canvas.ie-histo'); return h ? +h.dataset.mean : null; })()`);
const mean0 = histMean();
await set('input[type=range][aria-label="Brightness"]', 50);
const mean1 = histMean();
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('histogram: on Adjust, its mean rises with Brightness +50', mean0 > 0 && mean1 > mean0 + 15, JSON.stringify([mean0, mean1]));
// A slider, by real drag.
const tr = R(`B(E.querySelector('input[type=range][aria-label="Brightness"]'))`);
await drag(tr[0] + tr[2] / 2, tr[1] + 22, tr[0] + tr[2] * 0.75, tr[1] + 22);
const bv = R(`+E.querySelector('input[type=range][aria-label="Brightness"]').value`);
add('Brightness moves by drag and its field follows', bv > 30 && bv < 70 && R(`E.querySelector('input[type=text][aria-label="Brightness"]').value`) === String(bv), String(bv));
const lit = pixel(0.25, 0.25);
add('The picture lightens by the rule', near(lit, [0xc0 + Math.round((bv * 49) / 97), 0x40 + Math.round((bv * 49) / 97), 0x30 + Math.round((bv * 49) / 97)], 3), JSON.stringify(lit));
add('Then Undo and Reset are on', state().undo && state().reset, JSON.stringify(state()));
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('A slider is one undo step', R(`+E.querySelector('input[type=range][aria-label="Brightness"]').value`) === 0 && state().redo && !state().undo, JSON.stringify(state()));
await press(`E.querySelector('[data-ie="redo"]')`, 300);
add('Redo brings it back', R(`+E.querySelector('input[type=range][aria-label="Brightness"]').value`) === bv);
// Compare: held, the picture as it came in; let go, the edit again; no undo step either way.
const cmp = R(`(() => { const r = B(E.querySelector('[data-ie="compare"]')); return [r[0] + r[2] / 2, r[1] + r[3] / 2]; })()`);
mouse(S, 'move', cmp[0], cmp[1]); await pause(30); mouse(S, 'down', cmp[0], cmp[1], { buttons: 1 }); await pause(300);
const held = pixel(0.25, 0.25), heldOn = R(`E.querySelector('[data-ie="compare"]').getAttribute('aria-pressed')`);
mouse(S, 'up', cmp[0], cmp[1]); await pause(300);
const back = pixel(0.25, 0.25);
add('Compare held shows the picture unedited', near(held, [0xc0, 0x40, 0x30], 3) && heldOn === 'true', JSON.stringify([held, heldOn]));
add('Let go, the edit is back', near(back, lit, 2), JSON.stringify(back));
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('Compare left no undo step', R(`+E.querySelector('input[type=range][aria-label="Brightness"]').value`) === 0 && !state().undo, JSON.stringify(state()));
await press(`E.querySelector('[data-ie="redo"]')`, 300);
await set('input[type=range][aria-label="Saturation"]', -100);
const gray = pixel(0.25, 0.25);
add('Saturation -100 goes to the brightest channel', gray[0] === gray[1] && gray[1] === gray[2] && gray[0] >= lit[0] - 1, JSON.stringify(gray));
await set('input[type=range][aria-label="Saturation"]', 0);
await set('input[type=range][aria-label="Blur"]', 50);
add('Blur softens the edge between colours', (() => { const m = pixel(0.5, 0.25); return m[2] > 80 && m[0] > 80; })(), JSON.stringify(pixel(0.5, 0.25)));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
const cleared = R(`[...E.querySelectorAll('.ie-row input[type=range]')].map((i) => +i.value)`);
add('Reset clears the sliders, and stays on the undo list', cleared.length === readRows + OURS.length && cleared.every((v) => v === 0) && state().undo && !state().reset, `${JSON.stringify(cleared)} ${JSON.stringify(state())}`);
evalJs(S, `(() => { const f = document.querySelector('#image-editor input[type=text][aria-label="Contrast"]'); f.value = '500'; f.dispatchEvent(new Event('change', { bubbles: true })); return 'true'; })()`); await pause(300);
add('A field keeps to its range', R(`+E.querySelector('input[type=range][aria-label="Contrast"]').value`) === 100);
const field = (n) => R(`E.querySelector('input[type=text][aria-label="${n}"]').value`);
// The value box takes the arrows: 1 a press, 10 with Shift, one undo step each.
R(`(() => { E.querySelector('input[type=text][aria-label="Brightness"]').focus(); return true; })()`);
for (const k of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'Shift+ArrowUp']) { browser(S, 'press', k); await pause(200); }
const arrowed = R(`({ box: E.querySelector('input[type=text][aria-label="Brightness"]').value, range: +E.querySelector('input[type=range][aria-label="Brightness"]').value, focus: document.activeElement?.getAttribute('aria-label') })`);
const arrowUndo = state().undo;
browser(S, 'press', 'Meta+z'); await pause(250);
add('Arrows step a value box, one undo step each', arrowed.box === '13' && arrowed.range === 13 && arrowed.focus === 'Brightness' && arrowUndo && field('Brightness') === '3' && R(`+E.querySelector('input[type=range][aria-label="Brightness"]').value`) === 3, JSON.stringify([arrowed, arrowUndo, field('Brightness')]));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
await set('input[type=range][aria-label="Brightness"]', 40);
await set('input[type=range][aria-label="Contrast"]', 20);
evalJs(S, `(() => { document.querySelector('#image-editor input[type=range][aria-label="Brightness"]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 })); return 'true'; })()`); await pause(300);
const dbl = [field('Brightness'), field('Contrast')];
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('Double-click a slider puts only it back to 0, one undo step', JSON.stringify(dbl) === '["0","20"]' && field('Brightness') === '40' && field('Contrast') === '20', JSON.stringify([dbl, field('Brightness')]));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
// Undo and Redo name the step they would undo or redo.
await set('input[type=range][aria-label="Contrast"]', 20);
await press(`E.querySelector('[data-ie-tab="crop"]')`, 400);
await press(`E.querySelector('[data-ie-ratio="1:1"]')`, 250);
const named1 = histNames();
await press(`E.querySelector('[data-ie="undo"]')`, 250);
const named2 = histNames();
add('Undo and Redo name their step', named1[0] === 'Undo Crop 1:1|Undo Crop 1:1' && JSON.stringify(named2) === '["Undo Contrast|Undo Contrast","Redo Crop 1:1|Redo Crop 1:1"]', JSON.stringify([named1, named2]));
await press(`E.querySelector('[data-ie="undo"]')`, 250);
await press(`E.querySelector('[data-ie-tab="adjust"]')`, 400);

// Crop.
await press(`E.querySelector('[data-ie-tab="crop"]')`, 400);
add('Crop: the picture', near(R(`B(C)`), F.picture.cropBox, 2.5), JSON.stringify(R(`B(C)`)));
add('histogram: absent on Crop', R(`!E.querySelector('.ie-histo')`) === true);
const cropRows = R(`Object.fromEntries([...E.querySelectorAll('.ie-opt')].map((b) => [b.textContent.trim(), B(b)]))`);
const badRows = Object.entries(F.crop.rows).filter(([n, q]) => !cropRows[n] || !near(cropRows[n], q)).map(([n]) => n);
add('Crop: every row', !badRows.length, JSON.stringify(badRows));
add('Crop: Original is on', R(`E.querySelector('.ie-opt.is-on').textContent.trim()`) === 'Original');
add('Crop: Reset box', near(R(`B(E.querySelector('[data-ie="reset"]'))`), F.crop.reset), JSON.stringify(R(`B(E.querySelector('[data-ie="reset"]'))`)));
add('Crop: straighten slider', near(R(`B(E.querySelector('[data-ie-straight]'))`), F.crop.straighten.range, 2), JSON.stringify(R(`B(E.querySelector('[data-ie-straight]'))`)));
const frameBox = () => R(`B(E.querySelector('.ie-box'))`);
for (const [n, f] of Object.entries(F.crop.frames)) if (n !== 'note') {
  await press(`E.querySelector('[data-ie-ratio="${n}"]')`, 250);
  add(`Frame at ${n}`, near(frameBox(), f, 3), JSON.stringify(frameBox()));
}
add('Only Custom has edge bars', R(`E.querySelectorAll('.ie-mid').length`) === 0);
const corner = R(`getComputedStyle(E.querySelector('.ie-nw')).borderTopWidth + ' ' + B(E.querySelector('.ie-nw'))[2]`);
add('Corner handle 26 long, 4 thick', corner === '4px 26', corner);
await press(`E.querySelector('[data-ie="undo"]')`, 250);
add('A ratio is one undo step', near(frameBox(), F.crop.frames['3:2'], 2.5), JSON.stringify(frameBox()));
await press(`E.querySelector('[data-ie-ratio="Custom"]')`, 250);
add('Custom keeps the frame and adds the bars', near(frameBox(), F.crop.frames['3:2'], 2.5) && R(`E.querySelectorAll('.ie-mid').length`) === 4);
const f0 = frameBox();
const grid = await drag(f0[0] + f0[2] / 2, f0[1] + f0[3] / 2, f0[0] + f0[2] / 2 + 20, f0[1] + f0[3] / 2 + 50, () => R(`getComputedStyle(E.querySelector('.ie-box u')).display`));
add('Thirds show while it goes', grid === 'block', String(grid));
const f1 = frameBox();
add('Inside moves the frame, kept in the picture', near([f1[0] - f0[0], f1[1] - f0[1]], [0, 50], 1.5) && f1[2] === f0[2], JSON.stringify(f1));
await drag(f1[0] + f1[2] - 3, f1[1] + f1[3] - 3, f1[0] + f1[2] - 103, f1[1] + f1[3] - 53);
const f2 = frameBox();
add('A corner resizes on Custom', near([f2[0], f2[1], f2[2], f2[3]], [f1[0], f1[1], f1[2] - 100, f1[3] - 50], 1.5), JSON.stringify(f2));
// The frame from the keyboard (J14): it is a Tab stop, Shift+Arrow moves it a tenth of the picture, Alt+Arrow
// grows it from its bottom edge, each one step of the editor's undo.
const kf = R(`(() => { const f = E.querySelector('.ie-frame'); f.focus(); return { tab: f.tabIndex, on: document.activeElement === f }; })()`);
add('The crop frame takes the Tab focus', kf.tab === 0 && kf.on, JSON.stringify(kf));
browser(S, 'press', 'Shift+ArrowRight'); await pause(250);
const k1 = frameBox();
add('Shift+ArrowRight moves the frame a tenth', near([k1[0] - f2[0], k1[1] - f2[1], k1[2] - f2[2], k1[3] - f2[3]], [59.8, 0, 0, 0], 1.5), JSON.stringify(k1));
browser(S, 'press', 'Alt+ArrowDown'); await pause(250);
const k2 = frameBox();
add('Alt+ArrowDown grows it downward', near([k2[0] - k1[0], k2[1] - k1[1], k2[2] - k1[2], k2[3] - k1[3]], [0, 0, 0, 8.01], 1.5), JSON.stringify(k2));
browser(S, 'press', 'Meta+z'); await pause(250);
browser(S, 'press', 'Meta+z'); await pause(250);
add('Cmd+Z twice puts the frame back', near(frameBox(), f2, 1) && R(`document.activeElement === E.querySelector('.ie-frame') && !E.querySelector('.ie-frame').classList.contains('is-drag')`) === true, JSON.stringify(frameBox()));
// Shift on a Custom corner keeps the frame's shape: the size line's W to H stays within a pixel.
const px0 = R(`[...E.querySelectorAll('[data-ie-px]')].map((i) => +i.value)`), sf = frameBox();
await drag(sf[0] + sf[2] - 3, sf[1] + sf[3] - 3, sf[0] + sf[2] - 63, sf[1] + sf[3] - 13, null, ['Shift']);
const px1 = R(`[...E.querySelectorAll('[data-ie-px]')].map((i) => +i.value)`);
add('Shift on a Custom corner keeps its shape', px1.length === 2 && px1[0] < px0[0] && Math.abs(px1[0] - (px1[1] * px0[0]) / px0[1]) <= 1, JSON.stringify([px0, px1]));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
add('Reset brings it all back', near(frameBox(), F.picture.cropBox, 2.5) && R(`E.querySelector('.ie-opt.is-on').textContent.trim()`) === 'Original', JSON.stringify(frameBox()));
// Custom turns the size line into W and H boxes in picture pixels; a typed size is one undo step from the centre.
await press(`E.querySelector('[data-ie-ratio="Custom"]')`, 250);
const pxBoxes = () => R(`[...E.querySelectorAll('[data-ie-px]')].map((i) => i.value)`), cb = F.picture.cropBox;
add('Custom shows W and H boxes', JSON.stringify(pxBoxes()) === '["896","1200"]', JSON.stringify(pxBoxes()));
await set('#image-editor [data-ie-px="w"]', 448);
add('W 448 halves the frame from its centre', near(frameBox(), [cb[0] + cb[2] / 4, cb[1], cb[2] / 2, cb[3]], 1.5), JSON.stringify(frameBox()));
await press(`E.querySelector('[data-ie="undo"]')`, 250);
add('One Undo restores the full frame', near(frameBox(), cb, 1.5) && JSON.stringify(pxBoxes()) === '["896","1200"]', JSON.stringify(frameBox()));
await press(`E.querySelector('[data-ie="redo"]')`, 250);
await set('#image-editor [data-ie-px="h"]', 600);
add('W 448 and H 600 frame the middle quarter', near(frameBox(), [cb[0] + cb[2] / 4, cb[1] + cb[3] / 4, cb[2] / 2, cb[3] / 2], 1.5) && JSON.stringify(pxBoxes()) === '["448","600"]', JSON.stringify([frameBox(), pxBoxes()]));
await set('#image-editor [data-ie-px="h"]', 5000);
add('H 5000 is clamped to the picture', JSON.stringify(pxBoxes()) === '["448","1200"]', JSON.stringify(pxBoxes()));
await press(`E.querySelector('[data-ie-ratio="1:1"]')`, 250);
add('Other ratios keep the read-only size line', R(`!E.querySelector('[data-ie-px]') && E.querySelector('.ie-size').textContent`) === '896 x 896 px');
await press(`E.querySelector('[data-ie="reset"]')`, 300);
await press(`E.querySelector('[data-ie-act="flipX"]')`, 300);
add('Flip X mirrors', near(pixel(0.25, 0.25), [0x30, 0x40, 0xc0], 3), JSON.stringify(pixel(0.25, 0.25)));
await press(`E.querySelector('[data-ie-act="flipY"]')`, 300);
add('Flip Y mirrors', near(pixel(0.25, 0.25), [0x80, 0x90, 0xe0], 3), JSON.stringify(pixel(0.25, 0.25)));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
await press(`E.querySelector('[data-ie-act="right"]')`, 400);
const t = R(`B(C)`);
add('90 refits the picture to the view', near(t, [640 - 536.5, 89, 1073, 801], 3), JSON.stringify(t));
add('90 turns clockwise', near(pixel(0.75, 0.25), [0xc0, 0x40, 0x30], 3) && near(pixel(0.25, 0.25), [0xe0, 0x90, 0x80], 3), JSON.stringify([pixel(0.75, 0.25), pixel(0.25, 0.25)]));
await press(`E.querySelector('[data-ie-act="left"]')`, 400);
add('-90 turns it back', near(pixel(0.25, 0.25), [0xc0, 0x40, 0x30], 3) && near(R(`B(C)`), F.picture.cropBox, 2.5));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
await set('[data-ie-straight]', 15);
const st = pixel(0.03, 0.03);
add('Straighten leaves no corner empty', R(`(() => { const g = C.getContext('2d'); return [[1, 1], [C.width - 2, 1], [1, C.height - 2], [C.width - 2, C.height - 2]].every(([x, y]) => g.getImageData(x, y, 1, 1).data[3] === 255); })()`) === true, JSON.stringify(st));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
await set('[data-ie-straight]', 12);
evalJs(S, `(() => { document.querySelector('#image-editor [data-ie-straight]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 })); return 'true'; })()`); await pause(300);
const straightBack = R(`+E.querySelector('[data-ie-straight]').value`);
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('Double-click Straighten puts it back to 0, one undo step', straightBack === 0 && R(`+E.querySelector('[data-ie-straight]').value`) === 12, JSON.stringify([straightBack, R(`+E.querySelector('[data-ie-straight]').value`)]));
await press(`E.querySelector('[data-ie="reset"]')`, 300);
// A crop shows alone on Adjust and Filter.
await press(`E.querySelector('[data-ie-ratio="1:1"]')`, 250);
await press(`E.querySelector('[data-ie-tab="adjust"]')`, 400);
add('Adjust draws only the crop', near(R(`B(C)`), [640 - 438.5, 89, 877, 877], 3), JSON.stringify(R(`B(C)`)));
add('and has no frame', R(`E.querySelector('.ie-frame').hidden`) === true);
add('Adjust Reset leaves the crop', R(`E.querySelector('[data-ie="reset"]').disabled`) === true);
await press(`E.querySelector('[data-ie-tab="filter"]')`, 500);
add('Filter draws only the crop', near(R(`B(C)`), [640 - 400.5, 89, 801, 801], 3), JSON.stringify(R(`B(C)`)));

// Filter.
const tiles = R(`[...E.querySelectorAll('.ie-tile')].map((b) => [b.getAttribute('aria-label'), ...B(b)])`);
// The oracle's filters in its order, then the six of ours #1255 added after Frieze (image-filters-more.js, not on the oracle).
const OURS_FILTERS = ['Warm Film', 'Cool Film', 'Faded', 'Noir', 'Golden Hour', 'Matte'];
add('Filter: the order', JSON.stringify(tiles.map((x) => x[0])) === JSON.stringify([...F.filter.order, ...OURS_FILTERS]), JSON.stringify(tiles.map((x) => x[0])));
add('Filter: tile boxes', tiles.slice(0, 10).every((x, i) => near(x.slice(1), [F.filter.tiles.lefts[i % 2], F.filter.tiles.firstTop + F.filter.tiles.pitch * (i >> 1), 136, 136], 1.5)), JSON.stringify(tiles.slice(0, 4)));
add('Original is chosen, no Strength', R(`E.querySelector('.ie-tile.is-on').getAttribute('aria-label')`) === 'Original' && R(`!E.querySelector('[data-ie-strength]')`) === true);
const plain = pixel(0.25, 0.25);
await press(`E.querySelector('[data-ie-filter="Voyager"]')`, 400);
const voy = pixel(0.25, 0.25);
add('A filter draws, here gray', voy[0] === voy[1] && voy[1] === voy[2] && voy[0] !== plain[0], JSON.stringify(voy));
add('Strength shows at 100', R(`+E.querySelector('[data-ie-strength]').value`) === 100 && near(R(`B(E.querySelector('[data-ie-strength]'))`), F.filter.strength.range, 2), JSON.stringify(R(`B(E.querySelector('[data-ie-strength]'))`)));
await set('[data-ie-strength]', 50);
const half = pixel(0.25, 0.25);
add('Strength 50 is a straight mix', near(half, plain.map((v, i) => (v + voy[i]) / 2), 2), JSON.stringify(half));
add('Its label follows', R(`E.querySelector('.ie-strength output').textContent`) === '50 %');
await set('[data-ie-strength]', 40);
evalJs(S, `(() => { document.querySelector('#image-editor [data-ie-strength]').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 })); return 'true'; })()`); await pause(300);
const strengthBack = R(`E.querySelector('.ie-strength output').textContent`);
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('Double-click Strength puts it back to 100 %, one undo step', strengthBack === '100 %' && R(`E.querySelector('.ie-strength output').textContent`) === '40 %', JSON.stringify([strengthBack, R(`E.querySelector('.ie-strength output').textContent`)]));
await press(`E.querySelector('[data-ie-filter="Frieze"]')`, 400);
add('A low tile comes into reach', R(`E.querySelector('.ie-tile.is-on').getAttribute('aria-label')`) === 'Frieze', 'scrolled');
await press(`E.querySelector('[data-ie-filter="Original"]')`, 400);
// The Filter list and the Crop ratios are one Tab stop each (ours): the arrows move along them and pick as they go,
// a run of presses one undo step.
const focused = () => R(`(() => { const a = document.activeElement; return a?.dataset.ieFilter || a?.dataset.ieRatio || a?.className || ''; })()`);
R(`(E.querySelector('[data-ie-tab="filter"]').focus(), true)`);
browser(S, 'press', 'Tab'); await pause(200);
const tileStops = R(`[...E.querySelectorAll('.ie-tile')].filter((b) => b.tabIndex === 0).map((b) => b.dataset.ieFilter)`);
add('Tab into the Filter list lands on Original, its only stop', focused() === 'Original' && JSON.stringify(tileStops) === '["Original"]', JSON.stringify([focused(), tileStops]));
browser(S, 'press', 'ArrowDown'); await pause(250);
browser(S, 'press', 'ArrowDown'); await pause(300);
const faceted = pixel(0.25, 0.25);
add('ArrowDown twice picks Facet and redraws', R(`E.querySelector('.ie-tile[aria-pressed="true"]').dataset.ieFilter`) === 'Facet' && focused() === 'Facet' && !near(faceted, plain, 1), JSON.stringify([faceted, plain, focused()]));
browser(S, 'press', 'Tab'); await pause(200);
add('One Tab leaves the list', R(`!document.activeElement.closest('.ie-list')`) === true, JSON.stringify(focused()));
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('One Undo gives Original', R(`E.querySelector('.ie-tile[aria-pressed="true"]').dataset.ieFilter`) === 'Original' && near(pixel(0.25, 0.25), plain, 1), JSON.stringify(pixel(0.25, 0.25)));
await press(`E.querySelector('[data-ie-tab="crop"]')`, 400);
const ratioStops = R(`[...E.querySelectorAll('[data-ie-ratio]')].filter((b) => b.tabIndex === 0).map((b) => b.dataset.ieRatio)`), size1 = R(`E.querySelector('.ie-size').textContent`);
R(`(E.querySelector('[data-ie-ratio="1:1"]').focus(), true)`);
browser(S, 'press', 'ArrowDown'); await pause(300);
const size2 = R(`E.querySelector('.ie-size').textContent`);
add('In Crop, ArrowDown from 1:1 picks 3:2 and the size follows', JSON.stringify(ratioStops) === '["1:1"]' && R(`E.querySelector('[data-ie-ratio][aria-pressed="true"]').dataset.ieRatio`) === '3:2' && focused() === '3:2' && size2 !== size1, JSON.stringify([ratioStops, size1, size2, focused()]));
add('Flip and rotate stay their own stops', R(`[...E.querySelectorAll('[data-ie-act]')].every((b) => b.tabIndex === 0)`) === true);
await press(`E.querySelector('[data-ie="undo"]')`, 300);
await press(`E.querySelector('[data-ie-tab="filter"]')`, 400);

// Cancel.
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
const dlg = R(`(() => { const d = E.querySelector('.ie-dialog'); return d && { text: d.querySelector('p').textContent, btn: [...d.querySelectorAll('button')].map((b) => b.textContent), box: B(d) }; })()`);
add('Cancel asks when something changed', dlg && dlg.text === "Are you sure you want to discard your changes? This can't be undone." && JSON.stringify(dlg.btn) === '["Resume","Discard"]', JSON.stringify(dlg));
add('Its box', dlg && near(dlg.box, F.cancel.box, 3), JSON.stringify(dlg?.box));
await press(`E.querySelector('[data-ie="resume"]')`, 250);
add('Resume stays in the editor', R(`!!E && !E.querySelector('.ie-dialog')`) === true);
await press(`E.querySelector('[data-ie="cancel"]')`, 250);
await press(`E.querySelector('[data-ie="discard"]')`, 400);
add('Discard leaves, the picture as it was', R(`!E`) === true && srcOf() === src0);
await openEditor();
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
add('Cancel with nothing set leaves at once', R(`!E`) === true);

// Save, in ours only.
await openEditor();
await press(`E.querySelector('[data-ie-tab="crop"]')`, 300);
await press(`E.querySelector('[data-ie-ratio="16:9"]')`, 300);
await press(`E.querySelector('[data-ie="save"]')`, 700);
const saved = evalJs(S, `(() => { const b = ${M}; return JSON.stringify({ aspect: b.aspect, name: b.filename }); })()`);
add('Save writes a picture of the crop', R(`!E`) === true && srcOf() !== src0 && Math.abs(saved.aspect - 16 / 9) < 0.01, JSON.stringify(saved));
add('The name stays', saved.name === 'room.png', JSON.stringify(saved));
evalJs(S, `(() => { document.getElementById('undo').click(); return 'true'; })()`); await pause(400);
add('Save is one undo step on the page', srcOf() === src0);
add('No other image changed', evalJs(S, `(() => JSON.stringify(fe.model.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'image' && b.id !== '${bid}' && b.filename === 'room.png').length))()`) === 0);
// The Crop tab names the saved picture's size, and Save gives a picture of that size.
await openEditor();
await press(`E.querySelector('[data-ie-tab="crop"]')`, 300);
await press(`E.querySelector('[data-ie-ratio="1:1"]')`, 300);
const sizeLine = R(`E.querySelector('.ie-size')?.textContent`);
add('Crop names the saved size at 1:1', sizeLine === '896 x 896 px', String(sizeLine));
await press(`E.querySelector('[data-ie="save"]')`, 700);
const natural = evalJs(S, `(async () => { const i = new Image(); i.src = ${M}.src; await i.decode(); return JSON.stringify(\`\${i.naturalWidth} x \${i.naturalHeight} px\`); })()`);
add('Save gives a picture of that size', natural === sizeLine, String(natural));
evalJs(S, `(() => { document.getElementById('undo').click(); return 'true'; })()`); await pause(400);

// Apply last edits (ours): Save keeps the Adjust and Filter it used; the next Edit image puts them back in one undo step, crop untouched.
const lastFilter = FILTER_ORDER.find((n) => n !== 'Original');
await openEditor();
await set('#image-editor input[type=range][aria-label="Brightness"]', 40);
await press(`E.querySelector('[data-ie-tab="filter"]')`, 400);
await press(`E.querySelector('[data-ie-filter="${lastFilter}"]')`, 300);
await press(`E.querySelector('[data-ie="save"]')`, 700);
evalJs(S, `(() => { document.getElementById('undo').click(); return 'true'; })()`); await pause(400);
await openEditor();
const recallShown = R(`E.querySelector('[data-ie="recall"]')?.textContent`);
await press(`E.querySelector('[data-ie="recall"]')`, 400);
const recallBright = field('Brightness');
await press(`E.querySelector('[data-ie-tab="filter"]')`, 400);
const recallTile = R(`E.querySelector('[data-ie-filter="${lastFilter}"]').getAttribute('aria-pressed')`);
await press(`E.querySelector('[data-ie-tab="crop"]')`, 300);
const recallRatio = R(`E.querySelector('[data-ie-ratio][aria-pressed="true"]')?.dataset.ieRatio`);
await press(`E.querySelector('[data-ie-tab="adjust"]')`, 300);
await press(`E.querySelector('[data-ie="undo"]')`, 300);
const recallUndone = field('Brightness');
add('Apply last edits: Brightness, Filter, one undo step', recallShown === 'Apply last edits' && recallBright === '40' && recallTile === 'true' && recallRatio === 'Original' && recallUndone === '0' && !state().undo, JSON.stringify([recallShown, recallBright, recallTile, recallRatio, recallUndone, state()]));
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
add('and Cancel after its Undo leaves at once', R(`!E`) === true);

// Auto in the editor, on the grey 60 to 120 picture: one undo step named Auto; a second press adds none.
evalJs(S, `(async () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); for (let x = 0; x < 64; x++) { const v = 60 + Math.round((x * 60) / 63); g.fillStyle = \`rgb(\${v},\${v},\${v})\`; g.fillRect(x, 0, 1, 64); } const { openImageEditor } = await import('./src/image-editor.js'); openImageEditor({ src: c.toDataURL('image/png'), onSave() {} }); await new Promise((res) => setTimeout(res, 500)); return 'true'; })()`); await pause(300);
await press(`E.querySelector('[data-ie="auto"]')`, 300);
const autoField = field('Contrast'), autoNames = histNames();
await press(`E.querySelector('[data-ie="auto"]')`, 300);
const autoAgain = histNames();
await press(`E.querySelector('[data-ie="undo"]')`, 300);
add('Auto sets Contrast, one undo step named Auto', autoField === String(dullAuto.Contrast) && autoNames[0] === 'Undo Auto|Undo Auto' && JSON.stringify(autoAgain) === JSON.stringify(autoNames) && !state().undo && field('Contrast') === '0', JSON.stringify([autoField, autoNames, autoAgain, state()]));
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
add('and Cancel without a change leaves at once', R(`!E`) === true);

// Zoom on Adjust (ours): a 2000 by 1000 picture. + zooms past fit, 100% draws one picture pixel a device pixel,
// a drag pans it, no undo step is added, and Crop is at fit again.
evalJs(S, `(async () => { const c = document.createElement('canvas'); c.width = 2000; c.height = 1000; const g = c.getContext('2d'); g.fillStyle = '#c04030'; g.fillRect(0, 0, 1000, 1000); g.fillStyle = '#3040c0'; g.fillRect(1000, 0, 1000, 1000); const { openImageEditor } = await import('./src/image-editor.js'); openImageEditor({ src: c.toDataURL('image/png'), onSave() {} }); await new Promise((res) => setTimeout(res, 700)); return 'true'; })()`); await pause(300);
const fitBox = R(`B(C)`);
for (let i = 0; i < 3; i++) { browser(S, 'press', '+'); await pause(250); }
const zIn = R(`({ w: B(C)[2], reads: parseInt(E.querySelector('.ie-zoom output').textContent, 10), fit: Number(E.querySelector('.ie-zoom').dataset.fit) })`);
add('Zoom: + three times is past fit', zIn.w > fitBox[2] + 1 && zIn.reads > zIn.fit, JSON.stringify([fitBox, zIn]));
await press(`E.querySelector('[data-ie="zoom-100"]')`, 400);
const at100 = R(`({ w: B(C)[2], want: 2000 / Math.min(devicePixelRatio || 1, 2), reads: E.querySelector('.ie-zoom output').textContent })`);
add('Zoom: 100% draws 2000 / devicePixelRatio css px', Math.abs(at100.w - at100.want) < 1.5 && at100.reads === '100%', JSON.stringify(at100));
for (let i = 0; i < 4; i++) { browser(S, 'press', '+'); await pause(250); }
const before = R(`B(C)`), [sx, sy, sw, sh] = [22, 89, 1600 - 364, 1000 - 123], mx = sx + sw / 2, my = sy + sh / 2;
await drag(mx, my, mx - 200, my);
const after = R(`B(C)`);
add('Zoom: a drag left moves the picture left', after[0] < before[0] - 100, JSON.stringify([before, after]));
add('Zoom: no undo step', state().undo === false, JSON.stringify(state()));
await press(`E.querySelector('[data-ie-tab="crop"]')`, 400);
const cropBox = R(`({ c: B(C), hidden: E.querySelector('.ie-zoom').hidden })`);
await press(`E.querySelector('[data-ie-tab="adjust"]')`, 400);
const backBox = R(`B(C)`);
add('Zoom: Crop is at fit, and Adjust after it too', cropBox.hidden && cropBox.c[2] <= fitBox[2] + 1 && near(backBox, fitBox, 1.5), JSON.stringify([cropBox, backBox, fitBox]));
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
add('and Cancel after a zoom leaves at once', R(`!E`) === true);

// Fit to block (ours): a block drawn 600 by 400 px and a 1000 by 1000 picture. Fit to block in Crop sets the frame to
// 3:2 in picture pixels, the full width, as a Custom one; Undo puts Original back. With no block behind it, it is off.
const openSquare = (extra) => { evalJs(S, `(async () => { const c = document.createElement('canvas'); c.width = 1000; c.height = 1000; const g = c.getContext('2d'); g.fillStyle = '#30a060'; g.fillRect(0, 0, 1000, 1000); const { openImageEditor } = await import('./src/image-editor.js'); openImageEditor({ src: c.toDataURL('image/png'), onSave() {}${extra} }); await new Promise((res) => setTimeout(res, 700)); return 'true'; })()`); };
openSquare(', blockAspect: 600 / 400'); await pause(300);
await press(`E.querySelector('[data-ie-tab="crop"]')`, 400);
await press(`E.querySelector('[data-ie="fit"]')`, 300);
const fit = R(`(() => { const c = B(C), f = B(E.querySelector('.ie-box')), w = (f[2] / c[2]) * 1000, h = (f[3] / c[3]) * 1000; return { w, h, ratio: w / h, on: E.querySelector('.ie-opt.is-on')?.textContent.trim(), undo: E.querySelector('[data-ie="undo"]').getAttribute('aria-label') }; })()`);
add('fit to block: the frame is 3:2, the full width', Math.abs(fit.ratio - 1.5) < 0.01 && Math.abs(fit.w - 1000) < 2 && fit.on === 'Custom' && fit.undo === 'Undo Fit to Block', JSON.stringify(fit));
await press(`E.querySelector('[data-ie="undo"]')`, 300);
const fitBack = R(`({ on: E.querySelector('.ie-opt.is-on')?.textContent.trim(), undo: !E.querySelector('[data-ie="undo"]').disabled })`);
add('fit to block: Undo puts Original back', fitBack.on === 'Original' && !fitBack.undo, JSON.stringify(fitBack));
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
openSquare(''); await pause(300);
await press(`E.querySelector('[data-ie-tab="crop"]')`, 400);
add('fit to block: off with no block behind it', R(`E.querySelector('[data-ie="fit"]').disabled`) === true);
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
add('and Cancel leaves at once', R(`!E`) === true);

// save size (ours): Medium makes the long side 1600 px, never larger than the crop. On a 4000 by 3000 picture with no
// other change, Save writes the block's picture at 1600 by 1200 as a JPEG; the list under it weighs the file; the
// choice is kept for the next picture.
add('save size: fitSize(4000, 3000, 1600) is 1600 x 1200', JSON.stringify(fitSize(4000, 3000, 1600)) === '[1600,1200]', JSON.stringify(fitSize(4000, 3000, 1600)));
add('save size: fitSize(800, 600, 1600) stays 800 x 600', JSON.stringify(fitSize(800, 600, 1600)) === '[800,600]', JSON.stringify(fitSize(800, 600, 1600)));
evalJs(S, `(() => { const c = document.createElement('canvas'); c.width = 4000; c.height = 3000; const g = c.getContext('2d'); g.fillStyle = '#c04030'; g.fillRect(0, 0, 2000, 3000); g.fillStyle = '#3040c0'; g.fillRect(2000, 0, 2000, 3000); ${M}.src = c.toDataURL('image/png'); return 'true'; })()`);
await openEditor(); await pause(400);
await set('#image-editor [data-ie-out]', "'Medium'"); await pause(900);
const weight = R(`E.querySelector('.ie-weight')?.textContent`);
add('save size: the line under it reads the file size', /^about \d+(\.\d)? (KB|MB)$/.test(weight || ''), String(weight));
await press(`E.querySelector('[data-ie="save"]')`, 900);
const medium = evalJs(S, `(async () => { const src = ${M}.src, i = new Image(); i.src = src; await i.decode(); return JSON.stringify({ w: i.naturalWidth, h: i.naturalHeight, jpeg: src.startsWith('data:image/jpeg') }); })()`);
add('save size: Medium saves 4000 x 3000 as a 1600 x 1200 JPEG', R(`!E`) === true && medium.w === 1600 && medium.h === 1200 && medium.jpeg, JSON.stringify(medium));
await openEditor(); await pause(400);
const keptPick = R(`E.querySelector('[data-ie-out]')?.value`);
add('save size: the next picture opens on Medium', keptPick === 'Medium', String(keptPick));
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
evalJs(S, `(() => { localStorage.removeItem('fe.imageSaveSize'); return 'true'; })()`);

// markup (ours): on a white 2400 by 1800 picture whose palette's Accent is red, the Box tool dragged from (100, 100) to
// (200, 150) of the canvas at width 4 is one mark, one undo step named Box; Undo takes it off, and after Redo, Save draws
// it into the saved picture: the middle of its top edge is red. Save size and Format start fresh (Original, as it came):
// the save size rows above leave Medium kept in this browser (image-save-size.js). Original keeps the long side to 1600
// (image-edit.js savedSize, since 88d8af12), so the saved picture is 1600 by 1200 and the Box is read at its scale.
evalJs(S, `(async () => { localStorage.removeItem('fe.imageSaveSize'); localStorage.removeItem('fe.imageFormat'); const c = document.createElement('canvas'); c.width = 2400; c.height = 1800; const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 2400, 1800); const { openImageEditor } = await import('./src/image-editor.js'); window.__markupSaved = null; openImageEditor({ src: c.toDataURL('image/png'), vars: ['0,0%,100%', '0,0%,0%', '0,100%,50%', '0,0%,90%', '0,0%,20%'], onSave({ src }) { window.__markupSaved = src; } }); await new Promise((res) => setTimeout(res, 700)); return 'true'; })()`); await pause(300);
await press(`E.querySelector('[data-ie-tab="markup"]')`, 400);
await press(`E.querySelector('[data-ie-tool="box"]')`, 250);
await press(`E.querySelector('[data-ie-ink="hsl(0,100%,50%)"]')`, 250);
await set('#image-editor [data-ie-width]', 4);
const mc = R(`B(C)`);
await drag(mc[0] + 100, mc[1] + 100, mc[0] + 200, mc[1] + 150);
const marked = () => R(`(() => { const k = C.width / B(C)[2], d = C.getContext('2d').getImageData(Math.floor(150 * k), Math.floor(100 * k), 1, 1).data; return { marks: C.dataset.marks, undo: E.querySelector('[data-ie="undo"]').getAttribute('aria-label'), edge: [d[0], d[1], d[2]] }; })()`);
const boxed = marked();
add('markup: a red Box drag is one mark, one undo step', boxed.marks === '1' && boxed.undo === 'Undo Box' && near(boxed.edge, [255, 0, 0], 3), JSON.stringify(boxed));
await press(`E.querySelector('[data-ie="undo"]')`, 300);
const unboxed = marked();
add('markup: editor Undo leaves no mark', unboxed.marks === '0' && near(unboxed.edge, [255, 255, 255], 3), JSON.stringify(unboxed));
await press(`E.querySelector('[data-ie="redo"]')`, 300);
await press(`E.querySelector('[data-ie="save"]')`, 900);
const markSaved = evalJs(S, `(async () => { const src = window.__markupSaved; if (!src) return JSON.stringify(null); const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const k = c.width / ${mc[2]}, d = g.getImageData(Math.floor(150 * k), Math.floor(100 * k), 1, 1).data; return JSON.stringify({ w: c.width, px: [d[0], d[1], d[2]] }); })()`);
add('markup: Save draws the Box, red at its top edge', R(`!E`) === true && markSaved?.w === 1600 && markSaved.px[0] > 200 && markSaved.px[1] < 60 && markSaved.px[2] < 60, JSON.stringify(markSaved));

// A short window (1280 by 800): Adjust's panel scrolls, so its last slider and Reset come in view below the bar.
viewport(S, 1280, 800); await pause(400);
evalJs(S, `(async () => { const c = document.createElement('canvas'); c.width = 800; c.height = 600; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 800, 600); const { openImageEditor } = await import('./src/image-editor.js'); openImageEditor({ src: c.toDataURL('image/png') }); await new Promise((res) => setTimeout(res, 700)); return 'true'; })()`); await pause(300);
const short = R(`(() => { const p = E.querySelector('.ie-panel'); p.scrollTop = p.scrollHeight; const r = B(E.querySelector('[data-ie="reset"]')), t = B(E.querySelector('input[type=range][aria-label="Grain"]')), bar = B(E.querySelector('.ie-bar')); return { h: innerHeight, bar: bar[1] + bar[3], reset: [r[1], r[1] + r[3]], tint: [t[1], t[1] + t[3]] }; })()`);
add('short window: Adjust scrolls to Grain and Reset', short.h <= 800 && short.reset[1] <= short.h && short.reset[0] >= short.bar && short.tint[1] <= short.h && short.tint[0] >= short.bar, JSON.stringify(short));
await press(`E.querySelector('[data-ie="cancel"]')`, 300);
viewport(S, 1600, 1000); await pause(300);

writeFileSync(new URL('../parity/image-editor-check.json', import.meta.url), `${JSON.stringify({ check: 'Edit menu and image editor', pass, total, results }, null, 1)}\n`);
console.log(`Image editor: ${pass} of ${total} checks match`);
process.exit(total && pass === total ? 0 : 1);
