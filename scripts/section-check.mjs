// P3, P5, S2: apply each measured Edit Section option to section 2 of our demo page and
// compare with the oracle readings in parity/findings (SETTINGS, VALIGN-TOP, FILL-SCREEN) at
// the same frame sizes: section height, wrapper padding, grid height, gaps and theme colors.
// Writes parity/section-check.json. Usage: npm run section-check (dev server on 5178).
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, requireSameEngine, cleanStart, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
const FIND = (n) => JSON.parse(readFileSync(new URL('../parity/findings/' + n + '.json', import.meta.url)));

const design = FIND('SETTINGS').results;
const S = process.env.FLUID_SURFACE || 'surface:59'; ensureVisible(S);
requireSameEngine(S, 'section-check', FIND('SETTINGS'));
// [name, class changes, style, oracle reads [{w,h,height,padTop,padBottom,gridHeight}]]
const px = (v) => parseFloat(v);
const one = (r, w, h) => ({ w, h, height: r.height, padTop: px(r.wrapPadding.split(' ')[0]), padBottom: px(r.wrapPadding.split(' ')[2] ?? r.wrapPadding.split(' ')[0]), gridHeight: r.gridHeight });
const cases = [
  ['S', { height: 'small' }, null, [one(design.S, 1600, 945)]],
  ['L', { height: 'large' }, null, [one(design.L, 1600, 945)]],
  ['Custom 1', { height: 'custom' }, '--custom-height: 1;', [one(design['Custom height'], 1600, 945)]],
  ['Bottom', { valign: 'bottom' }, null, [one(design['Vertical bottom'], 1600, 945)]],
  ['Top', { valign: 'top' }, null, FIND('VALIGN-TOP').reads.map((r) => ({ w: r.w, h: r.h, height: r.height, padTop: px(r.padTop), padBottom: px(r.padBottom), gridHeight: r.gridHeight }))],
  ['Zero gap', { gap: 0 }, null, [one(design['Zero gap'], 1600, 945)]],
  ['Fit content', { height: 'custom' }, '--custom-height: 0;', FIND('FILL-SCREEN').reads.map((r) => ({ w: r.w, h: r.h, height: r.height, padTop: px(r.padTop), padBottom: px(r.padBottom), gridHeight: r.gridHeight }))],
];
let bad = 0, n = 0;
for (const [name, ch, style, reads] of cases) for (const o of reads) {
  viewport(S, o.w, o.h); goto(S, `${BASE}/page.html`); await pause(2200);
  const r = evalJs(S, `(() => { const sec = document.querySelectorAll('.page-section')[2]; const ch = ${JSON.stringify(ch)};
    if (ch.height) sec.className = sec.className.replace(/section-height--\\w+/, 'section-height--' + ch.height);
    if (ch.valign) sec.className = sec.className.replace(/vertical-alignment--\\w+/, 'vertical-alignment--' + ch.valign);
    ${style ? `sec.setAttribute('style', ${JSON.stringify(style)});` : ''}
    if (ch.gap === 0) { const css = sec.querySelector('style[data-fe-css]'); css.textContent = css.textContent.replaceAll('11.0px', '0.0px'); } // section 2 has the 11px Medium gap
    const ws = getComputedStyle(sec.querySelector('.content-wrapper'));
    return JSON.stringify({ iw: innerWidth, ih: innerHeight, height: Math.round(sec.getBoundingClientRect().height * 10) / 10, padTop: parseFloat(ws.paddingTop), padBottom: parseFloat(ws.paddingBottom), gridHeight: Math.round(sec.querySelector('.fluid-engine').getBoundingClientRect().height * 10) / 10 }); })()`);
  const ok = ['height', 'padTop', 'padBottom', 'gridHeight'].every((k) => Math.abs(r[k] - o[k]) <= 1) && r.iw === o.w && r.ih === o.h;
  n++; if (!ok) bad++;
  console.log(name.padEnd(12), `${o.w}x${o.h}`.padEnd(10), ok ? 'match' : `DIFF oracle ${JSON.stringify(o)} ours ${JSON.stringify(r)}`);
}
// Divider (parity/findings/DIVIDER.json): section height and the clip edge at 41 x positions,
// found on our page by hit-testing the clipped background, at the oracle's three frame sizes.
const div = FIND('DIVIDER');
const divReads = [['1600x945', div.on], ...Object.entries(div.widths)];
const dividers = [];
for (const [size, o] of divReads) {
  const [w, h] = size.split('x').map(Number);
  viewport(S, w, h); goto(S, `${BASE}/page.html`); await pause(2200);
  evalJs(S, `(() => { window.__div = null; Promise.all([import('./src/render.js'), import('./src/demo.js')]).then(([r, d]) => { const m = d.demoModel(); const s = m.sections[2]; s.divider = true;
    const old = document.querySelectorAll('.page-section')[2]; old.outerHTML = r.renderSection(s, m); window.__div = true; }); return 'true'; })()`);
  await pause(1200);
  const r = evalJs(S, `(() => { const sec = document.querySelectorAll('.page-section')[2]; const q = sec.getBoundingClientRect(); const bg = sec.querySelector('.section-background');
    sec.querySelectorAll('.content-wrapper, .section-divider-stroke').forEach((e) => { e.style.pointerEvents = 'none'; });
    scrollTo({ top: scrollY + q.bottom - innerHeight + 10, behavior: 'instant' }); const b = sec.getBoundingClientRect();
    const band = innerWidth * 0.06; const xs = [...Array(41).keys()].map((k) => Math.min(b.width - 1, Math.max(0.5, k / 40 * b.width)));
    const ys = xs.map((x) => { let lo = b.bottom - band - 2, hi = b.bottom + 0.5; if (document.elementFromPoint(x, lo) !== bg) return null; for (let n = 0; n < 20; n++) { const m = (lo + hi) / 2; if (document.elementFromPoint(x, m) === bg) lo = m; else hi = m; } return Math.round((lo - b.top) * 10) / 10; });
    return JSON.stringify({ height: Math.round(b.height * 10) / 10, ys }); })()`);
  const diffs = o.edge.ys.map((y, k) => (y == null || r.ys[k] == null ? 99 : Math.abs(y - r.ys[k])));
  const worst = Math.max(...diffs);
  const ok = Math.abs(r.height - o.section[3]) <= 1 && worst <= 1;
  n++; if (!ok) bad++;
  dividers.push({ size, ok, height: [o.section[3], r.height], worstEdge: worst });
  console.log('Divider'.padEnd(12), size.padEnd(10), ok ? 'match' : 'DIFF', `height ${o.section[3]} vs ${r.height}, edge within ${worst.toFixed(1)}px`);
}

// Divider Stroke and Thickness (parity/findings/DIVOPTS.json): computed stroke width, dash and caps.
const dopts = FIND('DIVOPTS').options;
const strokes = [];
viewport(S, 1600, 945); goto(S, `${BASE}/page.html`); await pause(2200);
for (const [name, o] of Object.entries(dopts)) {
  if (!o.stroke || name === 'Thickness custom') continue;
  const set = { 'Stroke none': { dividerStroke: 'none' }, 'Stroke dashed': { dividerStroke: 'dashed' }, 'Stroke solid': {}, 'Thickness S': { dividerThickness: 'S' }, 'Thickness L': { dividerThickness: 'L' }, 'Thickness M': {} }[name];
  evalJs(S, `(() => { window.__div = null; Promise.all([import('./src/render.js'), import('./src/demo.js')]).then(([r, d]) => { const m = d.demoModel(); const s = Object.assign(m.sections[2], { divider: true }, ${JSON.stringify(set)});
    document.querySelectorAll('.page-section')[2].outerHTML = r.renderSection(s, m); window.__div = true; }); return 'true'; })()`);
  await pause(700);
  const r = evalJs(S, `(() => { const e = document.querySelectorAll('.page-section')[2].querySelector('.section-divider-stroke path'); if (!e) return JSON.stringify({ width: '0px', dash: '0px' }); const cs = getComputedStyle(e); return JSON.stringify({ width: cs.strokeWidth, dash: cs.strokeDasharray === 'none' ? '0px' : cs.strokeDasharray, linecap: cs.strokeLinecap }); })()`);
  const ok = r.width === o.stroke.width && r.dash === o.stroke.dash && (o.stroke.width === '0px' || r.linecap === o.stroke.linecap);
  n++; if (!ok) bad++;
  strokes.push({ name, ok });
  console.log(name.padEnd(16), ok ? 'match' : `DIFF oracle ${JSON.stringify(o.stroke)} ours ${JSON.stringify(r)}`);
}

// Colors tab: each theme's background, heading and paragraph color at 1600 by 945.
const themes = [];
viewport(S, 1600, 945); goto(S, `${BASE}/page.html`); await pause(2200);
for (const [label, o] of Object.entries(design).filter(([k, v]) => (k === 'base' || /^(Light|Bright|Dark)/.test(k)) && v.ink)) {
  const r = evalJs(S, `(() => { const sec = document.querySelectorAll('.page-section')[2]; sec.dataset.sectionTheme = ${JSON.stringify(o.theme)};
    return JSON.stringify({ bg: getComputedStyle(sec.querySelector('.section-background')).backgroundColor, ink: ['h1, h2, h3', 'p'].map((q) => getComputedStyle(sec.querySelector(q)).color) }); })()`);
  const ok = r.bg === o.bg && r.ink[0] === o.ink[0] && r.ink[1] === o.ink[1];
  n++; if (!ok) bad++;
  themes.push({ label, theme: o.theme, ok });
  console.log(label.padEnd(12), (o.theme || 'default').padEnd(15), ok ? 'match' : `DIFF oracle ${o.bg} ${o.ink} ours ${r.bg} ${r.ink}`);
}
// Move Section Down from the keyboard (ours, not read on the oracle: section-moves.js). From the top of the page, the first
// section's Move Down pressed four times by Enter: after each press the section is in the canvas's view and the focus is on
// its Move Down button, on Move Up once it is the last. The page must have scrolled, else nothing was checked.
const moves = [];
{ viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html?replay`); await pause(2500);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
    const sec = (k) => ({ id: 's' + k, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [shape('b' + k)] });
    fe.load({ version: 1, title: 't', sections: [0, 1, 2, 3, 4].map(sec) }); await sleep(300);
    const f = document.getElementById('site-frame'); f.contentWindow.scrollTo({ top: 0, behavior: 'instant' }); await sleep(150);
    fe.select('s0', 'b0'); await sleep(200);
    const b = f.contentDocument.querySelector('.fe-block[data-block-id="b0"]'); if (!b.hasAttribute('tabindex')) b.tabIndex = -1; f.focus(); b.focus(); await sleep(100); return 1; })()`);
  browser(S, 'press', 'Alt+Shift+e'); await pause(250);
  evalJs(S, `(() => { document.querySelector('#section-chrome [data-sc="down"]').focus(); return 1; })()`);
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), W = f.contentWindow, q = f.contentDocument.querySelector('section[data-section-id="s0"]').getBoundingClientRect(), h = W.innerHeight;
    return JSON.stringify({ at: fe.model.sections.findIndex((x) => x.id === 's0'), inView: (q.top >= -1 && q.bottom <= h + 1) || (q.top <= 1 && q.bottom >= h - 1), top: Math.round(q.top), bottom: Math.round(q.bottom), h, scrollY: Math.round(W.scrollY), focus: document.activeElement?.dataset?.sc || document.activeElement?.tagName }); })()`);
  const start = read();
  for (let i = 1; i <= 4; i++) {
    browser(S, 'press', 'Enter'); await pause(350);
    const r = read(), want = i < 4 ? 'down' : 'up', ok = r.at === i && r.inView && r.focus === want;
    n++; if (!ok) bad++;
    moves.push({ press: i, ok, ...r });
    console.log(`Move Down ${i}`.padEnd(12), ok ? 'match' : `DIFF want at ${i}, in view, focus ${want}; ours ${JSON.stringify(r)}`);
  }
  const scrolled = start.scrollY === 0 && moves.at(-1)?.scrollY > 0;
  n++; if (!scrolled) bad++;
  console.log('Move scroll'.padEnd(12), scrolled ? 'match' : `DIFF the canvas never scrolled: from ${start.scrollY} to ${moves.at(-1)?.scrollY}`);
}
// Copy Style and Paste Style (ours, not read on the oracle: section-style-copy.js). Section 1 set to Large with a divider in its
// panel, Copy Style; section 2's panel: Paste is greyed until then, and after Paste its height and divider match and its blocks
// are as they were, in one undo step that puts section 2 back.
const styleCopy = [];
{ viewport(S, 1600, 1000); cleanStart(S, BASE); goto(S, `${BASE}/index.html?replay`); await pause(2500);
  const r = evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop');
    const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
    const sec = (k) => ({ id: 's' + k, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 24 }, blocks: [shape('b' + k)] });
    fe.load({ version: 1, title: 't', sections: [0, 1].map(sec) }); await sleep(300);
    const P = document.getElementById('section-panel'), q = (x) => P.querySelector(x);
    const open = async (k) => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); await sleep(100); fe.select('s' + k, 'b' + k); await sleep(150); document.querySelector('#section-chrome [data-sc="edit"]').click(); await sleep(200); };
    const S1 = () => fe.model.sections[1], look = (s) => JSON.stringify({ height: s.height, divider: !!s.divider }), blocks = () => JSON.stringify(S1().blocks);
    await open(0); const greyed = !!q('[data-sact="pasteStyle"]')?.disabled;
    q('[data-sact="height"][data-v="large"]').click(); await sleep(100); q('input[data-act="divider"]').click(); await sleep(150);
    q('[data-sact="copyStyle"]').click(); await sleep(100);
    await open(1); const was = JSON.stringify(S1()), blocksWas = blocks(), depth = fe.undoDepth;
    q('[data-sact="pasteStyle"]').click(); await sleep(200);
    const pasted = look(S1()), want = look(fe.model.sections[0]), steps = fe.undoDepth - depth, blocksSame = blocks() === blocksWas;
    fe.undo(); await sleep(200);
    return JSON.stringify({ greyed, want, pasted, steps, blocksSame, back: JSON.stringify(S1()) === was }); })()`);
  const ok = r.greyed && r.want === JSON.stringify({ height: 'large', divider: true }) && r.pasted === r.want && r.steps === 1 && r.blocksSame && r.back;
  n++; if (!ok) bad++;
  styleCopy.push({ ok, ...r });
  console.log('Paste Style'.padEnd(12), ok ? 'match' : `DIFF want Paste greyed first, Large with a divider pasted in one step, blocks kept, one undo back; ours ${JSON.stringify(r)}`);
}
console.log(`Section settings: ${n - bad} of ${n} readings match`);
writeFileSync(new URL('../parity/section-check.json', import.meta.url), JSON.stringify({ check: 'section settings', tolerance: 1, pass: n - bad, total: n, dividers, strokes, themes, moves, styleCopy }, null, 2) + '\n');
process.exit(n && !bad ? 0 : 1);
