// T11: a new Line, Map and Social Links through the real menu, against parity/findings/T11.json.
// Writes parity/t11-check.json. Usage: FLUID_SURFACE=cdp:<port> npm run t11-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, mouse, drag, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { renderSection } from '../app/src/render.js';
import { hoursLine } from '../app/src/map-hours.js';
import { clockIn } from '../app/src/map-hours-zone.js';
import { drawFrom } from '../app/src/line-draw.js';
import { COUNT_UP_SCRIPT } from '../app/src/count-up.js';
import { pdfTarget, PDF_VIEW_SCRIPT } from '../app/src/pdf-view.js';
import { LIGHTBOX_SCRIPT } from '../app/src/lightbox.js';
import { socialRows, headingLinkRows } from './lib/scout9-visitors.mjs';
const CASES = 294; // the rows t11-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/T11.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail) => { total++; if (ok) pass++; results.push({ what, ok: !!ok }); console.log(`${what.padEnd(50)} ${ok ? 'match' : `DIFF ${detail ?? ''}`}`); };
const near = (a, b, tol = 0.7) => Math.abs(a - b) <= tol;
const nearAll = (a, b, tol) => a.length === b.length && a.every((v, i) => near(v, b[i], tol));

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
const fresh = async (name) => {
  goto(S, `${BASE}/index.html`); await pause(1600);
  const spot = evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await new Promise((res) => setTimeout(res, 350)); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await new Promise((res) => setTimeout(res, 200)); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.left + 40, Math.max(o.top + r.top + 30, 120)]); })()`);
  mouse(S, 'move', spot[0], spot[1]); await pause(350);
  return evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); document.querySelector('[data-sc="add-block"]').click(); await sleep(200); document.querySelector('button[data-add="${name}"]').click(); await sleep(450); const s = fe.model.sections[1]; const b = s.blocks.at(-1); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); return JSON.stringify({ sid: s.id, id: b.id }); })()`);
};
const q = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const panel = document.getElementById('block-panel'); const pop = document.getElementById('shape-pop'); const fr = document.getElementById('site-frame'); const W = fr.contentWindow; const block = (id) => fr.contentDocument.querySelector('.fe-block[data-block-id="' + id + '"]'); const P = () => panel.getBoundingClientRect(); const rel = (e) => { const r = e.getBoundingClientRect(), o = P(); return [r.left - o.left, r.top - o.top + panel.scrollTop, r.width, r.height].map((v) => Math.round(v * 10) / 10); }; const box = (e, q) => { const r = e.getBoundingClientRect(); return [r.left - q.left, r.top - q.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); }; ${body} })()`);
const click = (sel, wait = 240) => q(`const e = (${sel}); if (!e) throw new Error('no element: ' + ${JSON.stringify(sel)}); e.click(); await sleep(${wait}); return 'true';`);
const tab = (t) => click(`panel.querySelector('[data-btab="${t}"]')`);
const tabs = () => q(`return JSON.stringify([...panel.querySelectorAll('[data-btab]')].map((t) => t.textContent));`);
const words = () => q(`return JSON.stringify([...panel.querySelectorAll('.sp-body *')].filter((e) => e.childElementCount === 0 && e.textContent.trim() && e.getBoundingClientRect().width > 0).map((e) => e.textContent.trim()));`);

// Line
let { id } = await fresh('Line');
const line = q(`const f = block('${id}'), q = f.getBoundingClientRect(), W2 = fr.contentWindow, c = W2.getComputedStyle(f); const content = f.querySelector('.sqs-block-content'), hr = f.querySelector('hr'); return JSON.stringify({ area: [c.gridRowStart, c.gridColumnStart, c.gridRowEnd, c.gridColumnEnd].map(Number), box: [q.width, q.height], content: box(content, q), hr: box(hr, q), bg: W2.getComputedStyle(hr).backgroundColor, ink: W2.getComputedStyle(f).color });`);
add('Line: area', line.area.join() === F.line.area.join(), line.area);
add('Line: block', nearAll(line.box, F.line.box), line.box);
add('Line: content box', nearAll(line.content, F.line.content), line.content);
add('Line: 1px rule', nearAll(line.hr, F.line.hr), line.hr);
add('Line: rule in the section ink', line.bg === line.ink, `${line.bg} ${line.ink}`);
add('Line: Design and Animation tabs', tabs().join() === F.line.tabs.join(), tabs());
add('Line: Design has transforms alone', q(`return JSON.stringify(!panel.querySelector('input[data-design="background"]') && !!panel.querySelector('input[data-design="opacity"]'));`));

// Line style (line-style.js): a 4px Line, Dashed draws dashes of 12 and gaps of 8, Dotted with Round ends round dots 4 apart,
// Solid as before; each pick one undo step; the published page's section draws the same.
q(`const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks.find((x) => x.id === '${id}').thickness = 4; fe.load(next); await sleep(300); fe.select(next.sections[1].id, '${id}'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(250); return 'true';`);
tab('Design');
const stroke = () => q(`const l = block('${id}').querySelector('.fe-line line'), hr = block('${id}').querySelector('hr'); return JSON.stringify(l ? { dash: l.getAttribute('stroke-dasharray') || '', cap: l.getAttribute('stroke-linecap'), width: l.getAttribute('stroke-width') } : { hr: !!hr });`);
const lineSet = (k, v) => click(`panel.querySelector('[data-line-set="${k}"][data-v="${v}"]')`, 300);
const pubLine = () => { const s = q(`return JSON.stringify(fe.model.sections[1]);`); const h = renderSection(s, { sections: [] }); const i = h.indexOf(`id="block-${id}"`), j = i < 0 ? -1 : h.indexOf('</svg>', i), m = j < 0 ? '' : h.slice(i, j); return m ? { dash: (m.match(/stroke-dasharray="([^"]*)"/) || [])[1] || '', cap: (m.match(/stroke-linecap="([^"]*)"/) || [])[1] } : null; };
add('Line style: Style and Ends rows', q(`return JSON.stringify(['lineStyle:solid', 'lineStyle:dashed', 'lineStyle:dotted', 'lineEnds:square', 'lineEnds:round'].every((k) => { const [a, v] = k.split(':'); return !!panel.querySelector('[data-line-set="' + a + '"][data-v="' + v + '"]'); }));`));
add('Line draw: Draw in row with Off, From start, From middle', q(`return JSON.stringify(['off', 'start', 'middle'].every((v) => !!panel.querySelector('[data-line-set="lineDraw"][data-v="' + v + '"]')));`));
lineSet('lineStyle', 'dashed');
const dashed = stroke(), pubDashed = pubLine();
add('Line style: Dashed 4px draws dashes of 12, gaps of 8', dashed.dash === '12 8' && dashed.cap === 'butt' && dashed.width === '4', JSON.stringify(dashed));
add('Line style: published Dashed matches', pubDashed?.dash === '12 8' && pubDashed.cap === 'butt', JSON.stringify(pubDashed));
lineSet('lineStyle', 'dotted'); lineSet('lineEnds', 'round');
const dotted = stroke(), pubDotted = pubLine();
add('Line style: Dotted Round draws round dots 4 apart', dotted.dash === '0 8' && dotted.cap === 'round', JSON.stringify(dotted));
add('Line style: published Dotted Round matches', pubDotted?.dash === '0 8' && pubDotted.cap === 'round', JSON.stringify(pubDotted));
q(`fe.undo(); await sleep(250); return 'true';`);
const lsUndone = stroke();
add('Line style: one undo takes Round off alone', lsUndone.dash === '4 4' && lsUndone.cap === 'butt', JSON.stringify(lsUndone));
lineSet('lineStyle', 'solid'); lineSet('lineEnds', 'square');
q(`const next = JSON.parse(JSON.stringify(fe.model)); delete next.sections[1].blocks.find((x) => x.id === '${id}').thickness; fe.load(next); await sleep(300); return 'true';`);
const solid = stroke();
add('Line style: Solid draws the 1px rule as before', solid.hr === true && !q(`const b = fe.model.sections[1].blocks.find((x) => x.id === '${id}'); return JSON.stringify(!!(b.lineStyle || b.lineEnds));`), JSON.stringify(solid));

// Draw in (line-draw.js): published, the line's svg carries data-draw only with the row on; words draw from the middle; the page
// script that grows it rides on COUNT_UP_SCRIPT and parses as source.
const ldSec = q(`return JSON.stringify(fe.model.sections[1]);`), ldLine = (v) => { const s2 = JSON.parse(JSON.stringify(ldSec)), b = s2.blocks.find((x) => x.id === id); if (v) b.lineDraw = v; else delete b.lineDraw; return renderSection(s2, { sections: [] }); };
add('Line draw: From start marks the published svg', ldLine('start').includes('data-draw="start"'));
add('Line draw: unset has no data-draw', !ldLine(null).includes('data-draw'));
add('Line draw: drawFrom start, middle, words', drawFrom('middle', false) === 'middle' && drawFrom('start', true) === 'middle' && drawFrom('start', false) === 'start' && drawFrom('off', false) === '');
add('Line draw: page script parses and holds bindLineDraw', (() => { try { new Function(COUNT_UP_SCRIPT); return COUNT_UP_SCRIPT.includes('bindLineDraw'); } catch { return false; } })());
add('PDF viewer target', pdfTarget('/files/menu.pdf?v=2', 'https://example.com/') === 'menu.pdf' && pdfTarget('/about', 'https://example.com/') === null
  && pdfTarget('mailto:a@b.c', 'https://example.com/') === null && pdfTarget('https://other.org/a%20b.PDF', 'https://example.com/') === 'a b.PDF',
  [pdfTarget('/files/menu.pdf?v=2', 'https://example.com/'), pdfTarget('https://other.org/a%20b.PDF', 'https://example.com/')].join());
add('PDF viewer: page script parses, rides with the lightbox', (() => { try { new Function(PDF_VIEW_SCRIPT); return LIGHTBOX_SCRIPT.includes('bindPdfView'); } catch { return false; } })());
// Code view keys (code-view-keys.js): Option+Z flips Wrap by its code, not its Ω; Cmd (Ctrl off a Mac) =, - and 0 size the text.
const { viewKeyOf } = await import('../app/src/code-view-keys.js');
const cvk = [viewKeyOf({ altKey: true, code: 'KeyZ', key: 'Ω' }, true), viewKeyOf({ metaKey: true, code: 'Digit0', key: '0' }, true), viewKeyOf({ ctrlKey: true, code: 'Equal', key: '=' }, false), viewKeyOf({ code: 'KeyZ', key: 'z' }, true)];
add('code view keys', cvk.join() === 'wrap,reset,bigger,' && cvk[3] === null, cvk.join());

{
  const { invertPick, isInvertKey } = await import('../app/src/select-invert.js');
  const on = { desktop: { x: 1 } }, sec = { blocks: ['a', 'b', 'c', 'd'].map((id) => ({ id, layout: on })) };
  const two = invertPick({ sel: { sid: 's', bid: 'a', more: ['b'] }, section: sec, view: 'desktop' });
  const hid = { blocks: [...sec.blocks, { id: 'h', layout: { desktop: { hidden: true } } }] };
  const fromHid = invertPick({ sel: { sid: 's', bid: 'a' }, section: () => hid, view: 'desktop' });
  add('Select others: the section\'s other blocks, as a group', JSON.stringify(two) === JSON.stringify({ sid: 's', bid: 'c', more: ['d'] })
    && invertPick({ sel: { sid: 's', bid: 'a', more: ['b', 'c', 'd'] }, section: sec, view: 'desktop' }) === null
    && invertPick({ sel: null, section: sec, view: 'desktop' }) === null
    && fromHid && !fromHid.more.includes('h') && fromHid.bid !== 'h'
    && isInvertKey({ metaKey: true, shiftKey: true, code: 'KeyA' }) && !isInvertKey({ metaKey: true, code: 'KeyA' }), JSON.stringify([two, fromHid]));
}

// Social Links
({ id } = await fresh('Social Links'));
const soc = () => q(`const f = block('${id}'), q = f.getBoundingClientRect(), c = W.getComputedStyle(f), o = f.querySelector('.sqs-svg-icon--outer'), n = f.querySelector('nav'), as = [...f.querySelectorAll('nav a')], first = as[0], svg = first?.querySelector('svg'), ct = f.querySelector('.sqs-block-content'); const s1 = first && W.getComputedStyle(first); return JSON.stringify({ turn: first && W.getComputedStyle(first.querySelector(':scope > div')).transform, rows: Number(c.gridRowEnd) - Number(c.gridRowStart), area: [c.gridRowStart, c.gridColumnStart, c.gridRowEnd, c.gridColumnEnd].map(Number), size: [q.width, q.height], content: [ct.getBoundingClientRect().top - q.top, ct.getBoundingClientRect().height], gap: W.getComputedStyle(n).gap, cls: o.className, n: as.length, labels: as.map((a) => a.getAttribute('aria-label')), first: first && box(first, q), svg: first && box(svg, first.getBoundingClientRect()), radius: s1?.borderRadius, shadow: s1?.boxShadow, bg: s1?.backgroundColor, blockBg: W.getComputedStyle(f.querySelector('.sqs-block')).backgroundColor, firstFill: svg && W.getComputedStyle(svg.querySelector('.sqs-use--icon') || svg).fill, mask: !!svg?.querySelector('mask') });`);
const set = (k, v) => click(`panel.querySelector('[data-soc-set="${k}"][data-v="${v}"]')`);
let r = soc();
add('Social: area and box', r.area.join() === F.social.area.join() && nearAll(r.size, F.social.box), `${r.area} ${r.size}`);
add('Social: the oracle classes', r.cls === F.social.classes, r.cls);
add('Social: three icons, 20 apart 12', r.n === 3 && r.gap === '12px' && nearAll(r.first, [70.1, 0, 20, 20]), `${r.n} ${r.gap} ${r.first}`);
add('Social: svg twice the link at -50%', nearAll(r.svg, [-10, -10, 40, 40]), r.svg);
add('Social: by a scale of 2 (96)', r.turn === 'matrix(2, 0, 0, 2, 0, 0)', r.turn); // CAP-BLEND.json
add('Social: tabs', tabs().join() === F.social.tabs.join(), tabs());
add('Social: starts on Content', q(`return JSON.stringify(panel.querySelector('[data-btab="Content"]').classList.contains('is-on'));`));
const row0 = q(`const R = panel.querySelector('.bp-soc-row'); const name = R.querySelector('.bp-soc-name'), st = R.querySelector('.bp-soc-state'), go = R.querySelector('.bp-soc-go'), addB = panel.querySelector('.bp-soc-add'); return JSON.stringify({ h: R.getBoundingClientRect().height, name: rel(name).slice(0, 2), state: rel(st), go: rel(go), add: rel(addB), text: name.textContent, s: st.textContent, aria: go.getAttribute('aria-label') });`);
const C = F.social.content;
add('Social: a row is 56 high', row0.h === C.row.height, row0.h);
add('Social: row name and state where they are', nearAll(row0.name, C.row.label.slice(0, 2), 1.5) && nearAll(row0.state, C.row.state, 1.5), `${row0.name} ${row0.state}`);
// The arrow's name is ours since scout 9: the oracle's 'Navigate to /squarespace' was the same on every row.
add('Social: row arrow, named by its service', nearAll(row0.go, C.row.chevron, 1.5) && row0.aria === 'Edit Instagram link, /squarespace', `${row0.go} ${row0.aria}`);
add('Social: Add Social Link box', nearAll(row0.add, C.add, 1.5), row0.add);
add('Social: rows read /squarespace, visible', row0.text === '/squarespace' && row0.s === 'visible');

await tab('Design');
const seg = () => q(`return JSON.stringify([...panel.querySelectorAll('.bp-sgrp')].map(rel));`);
const sg = seg();
add('Social: Border, Alignment and Size groups', sg.length === 3 && near(sg[0][1], 119, 1.5) && near(sg[1][1], 212, 1.5) && near(sg[2][1], 305, 1.5) && near(sg[0][0], 16) && near(sg[0][2], 288), JSON.stringify(sg));
add('Social: Background row under them', near(q(`return JSON.stringify(rel(panel.querySelector('input[data-design="background"]').closest('.sp-row'))[1]);`), 344, 1.5));
const dw = words();
add('Social: the words in order', ['Border', 'Alignment', 'Size', 'XS', 'S', 'M', 'L', 'XL', 'Background', 'Stroke', 'Blend Mode', 'Blur'].every((w, i, a) => dw.indexOf(w) >= 0 && (i === 0 || dw.indexOf(w) > dw.indexOf(a[i - 1]))), dw.join());
// Rows and sizes in the oracle's own order, so the row rule shows.
const NONE = F.social.none, BORDER = F.social.border;
const WORD = { XS: 'extra-small', S: 'small', M: 'medium', L: 'large', XL: 'extra-large' };
for (const [z, rows] of F.social.sequences) {
  await set('iconSize', z);
  r = soc();
  add(`Size ${z}: ${NONE[z][0]}px, gap ${NONE[z][1]}, ${rows} row${rows > 1 ? 's' : ''}`, near(r.first[2], NONE[z][0]) && r.gap === `${NONE[z][1]}px` && r.rows === rows && r.cls.includes(`social-icons-size-${WORD[z]}`), `${r.first} ${r.gap} ${r.rows} ${r.cls}`);
}
for (const [a, x] of Object.entries(F.social.alignFirstX)) {
  await set('align', a.toLowerCase());
  r = soc();
  add(`Alignment ${a}: first icon at ${x}`, near(r.first[0], x), r.first);
}
await set('align', 'center');
for (const [name, v] of [['Square', 'square'], ['Circle', 'circle'], ['Rounded', 'rounded']]) {
  await set('iconBorder', v);
  r = soc();
  add(`${name}: S is 28, gap 8, radius ${F.social.radius[name]}`, near(r.first[2], 28) && r.gap === '8px' && r.radius === F.social.radius[name] && r.cls.includes(`social-icons-shape-${v}`) && r.cls.includes('social-icons-style-knockout'), `${r.first} ${r.gap} ${r.radius} ${r.cls}`);
  add(`${name}: svg fills the link, mask cut`, nearAll(r.svg, [0, 0, 28, 28]) && r.mask, `${r.svg} ${r.mask}`);
  add(`${name}: a scale of 1, as read (96)`, r.turn === 'matrix(1, 0, 0, 1, 0, 0)', r.turn); // Square: SAMPLE-ROWS.json round 3; Circle, Rounded: CAP-T15CHEAP.json
}
for (const z of ['XS', 'M', 'L', 'XL']) {
  await set('iconSize', z);
  r = soc();
  add(`Border size ${z}: ${BORDER[z][0]}px, gap ${BORDER[z][1]}`, near(r.first[2], BORDER[z][0]) && r.gap === `${BORDER[z][1]}px`, `${r.first} ${r.gap}`);
}
await set('iconSize', 'S');
add('Style: three choices under Border', q(`return JSON.stringify([...panel.querySelectorAll('[data-soc-set="iconStyle"]')].map((b) => b.textContent).join() === ${JSON.stringify(Object.keys(F.social.styles).join())});`));
await set('iconStyle', 'border');
r = soc();
const [lo, hi, step, def] = F.social.styles.Outline.thickness;
const range = q(`const t = panel.querySelector('[data-soc-thick]'); return JSON.stringify([t.min, t.max, t.step, t.value].map(Number));`);
add('Outline: Thickness 1 to 5, 2 by default', range.join() === [lo, hi, step, def].join(), range);
add('Outline: inset 2px of the ink, no fill', /inset/.test(r.shadow) && /2px/.test(r.shadow) && r.bg === 'rgba(0, 0, 0, 0)' && r.cls.includes('social-icons-style-border'), `${r.shadow} ${r.bg}`);
q(`const t = panel.querySelector('[data-soc-thick]'); t.value = 5; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); await sleep(220); return 'true';`);
r = soc();
add('Outline: Thickness 5', /5px/.test(r.shadow), r.shadow);
const under = q(`return JSON.stringify(rel(panel.querySelectorAll('.bp-soccap')[1]));`);
add('Outline: Alignment moves to 313', near(under[1], 313, 1.5), under);
await set('iconStyle', 'solid');
r = soc();
add('Solid: ink box, lightAccent glyph', r.bg !== 'rgba(0, 0, 0, 0)' && r.cls.includes('social-icons-style-solid') && /^rgb\(\d+, \d+, \d+\)$/.test(r.firstFill) && r.firstFill !== r.bg, `${r.bg} ${r.firstFill}`);
await set('iconBorder', '');
r = soc();
add('None: back to 20 and 12, regular', near(r.first[2], 20) && r.gap === '12px' && r.cls.includes('social-icons-style-regular'), `${r.first} ${r.gap} ${r.cls}`);
await click(`panel.querySelector('input[data-design="background"]')`, 300);
r = soc();
const bw = words();
add('Background: white, padding 6%', r.blockBg === F.social.background.blockBg && near(r.content[1], F.social.background.content[1]) && near(r.first[1], F.social.background.firstY), `${r.blockBg} ${r.content} ${r.first}`);
add('Background: its rows in order', ['Background', 'Background Color', 'Stroke', 'Corner', 'Padding', 'Blend Mode', 'Blur'].every((w, i, a) => bw.indexOf(w) >= 0 && (i === 0 || bw.indexOf(w) > bw.indexOf(a[i - 1]))), bw.join());
await click(`panel.querySelector('input[data-design="background"]')`, 300);

// The list: one for the whole site, in the browser here.
await tab('Content');
const type = (text) => q(`const f = panel.querySelector('[data-soc-add]') || panel.querySelector('[data-soc-url]'); f.focus(); f.value = ${JSON.stringify(text)}; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(240); return 'true';`);
const list = () => q(`return JSON.stringify([...panel.querySelectorAll('.bp-soc-row')].map((x) => [x.querySelector('.bp-soc-name').textContent, x.querySelector('.bp-soc-state').textContent]));`);
await click(`panel.querySelector('[data-social="add"]')`);
add('Add: a field takes its place, focused', q(`return JSON.stringify(document.activeElement === panel.querySelector('[data-soc-add]') && !panel.querySelector('.bp-soc-add'));`));
for (const t of F.social.typed) {
  const before = list().length;
  const text = t.typed === 'hello' ? 'hello' : t.typed.includes('youtube') ? 'https://www.youtube.com/abc' : t.typed.includes('mailto') ? 'mailto:a@example.com' : 'https://example.com/me';
  if (!q(`return JSON.stringify(!!panel.querySelector('[data-soc-add]'));`)) await click(`panel.querySelector('[data-social="add"]')`);
  await type(text);
  if (t.error) {
    add(`Add ${text}: ${t.error}`, q(`return JSON.stringify(panel.querySelector('.bp-soc-err')?.textContent);`) === t.error && list().length === before);
  } else {
    const l = list(), want = t.label === 'the whole text' ? text : t.label;
    r = soc();
    add(`Add ${text}: named ${want}, icon ${t.aria}`, l.length === before + 1 && l.at(-1)[0] === want && l.at(-1)[1] === 'visible' && r.labels.at(-1) === t.aria, `${JSON.stringify(l.at(-1))} ${r.labels}`);
  }
}
// Several addresses pasted at once: the known ones are added in order as one undo step, the rest stay in the box.
if (!q(`return JSON.stringify(!!panel.querySelector('[data-soc-add]'));`)) await click(`panel.querySelector('[data-social="add"]')`);
const urlsNow = () => q(`return JSON.stringify(fe.model.socialLinks.map((l) => l.url));`);
const had = urlsNow();
const pasted = q(`const f = panel.querySelector('[data-soc-add]'); f.focus(); f.value = ''; const dt = new DataTransfer(); dt.setData('text/plain', ${JSON.stringify('https://instagram.com/a https://x.com/b\nnot a link')}); f.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(260); const g = panel.querySelector('[data-soc-add]'); return JSON.stringify({ urls: fe.model.socialLinks.map((l) => l.url), box: g?.value ?? null, err: panel.querySelector('.bp-soc-err')?.textContent ?? null });`);
add('Paste several: Instagram then X added, the rest left with the note', JSON.stringify(pasted.urls) === JSON.stringify([...had, 'https://instagram.com/a', 'https://x.com/b']) && pasted.box === 'not a link' && /URL not found/.test(pasted.err || '') && /1 left/.test(pasted.err || ''), JSON.stringify(pasted));
const pasteUndo = q(`fe.undo(); await sleep(280); return JSON.stringify(fe.model.socialLinks.map((l) => l.url));`);
add('Paste several: one undo removes both', JSON.stringify(pasteUndo) === JSON.stringify(had), JSON.stringify(pasteUndo));
if (!q(`return JSON.stringify(!!panel.querySelector('[data-soc-add]'));`)) await click(`panel.querySelector('[data-social="add"]')`);
q(`const f = panel.querySelector('[data-soc-add]'); f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(200); return 'true';`);
await click(`panel.querySelector('[data-social="open:0"]')`);
const det = q(`const w = [...panel.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && e.textContent.trim()).map((e) => e.textContent.trim()); w.push(panel.querySelector('.bp-back').textContent.trim()); return JSON.stringify({ w, tabs: panel.querySelectorAll('[data-btab]').length, v: panel.querySelector('[data-soc-url]').value });`);
add('Row: Back, title, Profile Link, switch, Delete', [F.social.detail.title, F.social.detail.field, F.social.detail.switch, F.social.detail.delete].every((x) => det.w.includes(x)) && det.w.includes('Back') && det.tabs === 0, det.w.join());
add('Row: Profile Link holds the link', det.v.endsWith(F.social.detail.value), det.v);
const nBefore = soc().n;
await click(`panel.querySelector('[data-soc-show="0"]')`, 260);
r = soc();
add('Display Social Icon off: icon goes, others close up', r.n === nBefore - 1 && !r.labels.includes('Instagram') && !r.labels.includes('instagram-unauth'), r.labels);
await click(`panel.querySelector('[data-social="back"]')`);
add('The row then reads hidden', list()[0][1] === F.social.hidden.state, list()[0]);
await click(`panel.querySelector('[data-social="open:0"]')`);
await click(`panel.querySelector('[data-social="delete:0"]')`);
const dlg = q(`const d = document.querySelector('.ss-confirm-box'), r = d.getBoundingClientRect(); return JSON.stringify({ box: [r.left, r.top, r.width, r.height].map(Math.round), t: document.getElementById('ss-confirm-title').textContent, b: document.getElementById('ss-confirm-body').textContent, btn: [...d.querySelectorAll('button')].map((x) => x.textContent) });`);
add('Delete asks first, as on the oracle', dlg.t === F.social.dialog.title && dlg.b === F.social.dialog.body && dlg.btn.join() === F.social.dialog.buttons.join() && nearAll(dlg.box, F.social.dialog.box, 2), JSON.stringify(dlg));
await click(`[...document.querySelectorAll('.ss-confirm-box button')][0]`);
add('Cancel keeps the row', list().length === 0 && q(`return JSON.stringify(document.getElementById('ss-confirm').hidden);`) && JSON.parse(JSON.stringify(fe_len())) === nBefore);
function fe_len() { return q(`return JSON.stringify(fe.model.socialLinks.length);`); }
await click(`panel.querySelector('[data-social="delete:0"]')`);
await click(`document.getElementById('ss-confirm-reset')`, 300);
add('Delete takes it from the list', fe_len() === nBefore - 1 && list().length === nBefore - 1, `${fe_len()} ${list().length} ${nBefore}`);
add('Reset dialog keeps its own word', q(`document.getElementById('ss-confirm').hidden = true; return JSON.stringify(document.getElementById('ss-confirm').classList.contains('is-social') === false);`));
const undone = q(`const had = fe.model.socialLinks.length; fe.undo(); await sleep(280); return JSON.stringify([had, fe.model.socialLinks.length]);`);
add('Undo brings a deleted row back', undone[1] === undone[0] + 1, undone);

// Map
// A published Map's hours line reads the site's time zone, not the visitor's clock (map-hours-zone.js).
const zWeek = ['9am-6pm', '9am-6pm', '9am-6pm', '9am-6pm', '9am-6pm', 'Closed', ''];
const zNight = hoursLine(zWeek, new Date('2026-01-05T02:00:00Z'), 'Europe/Oslo'), zDay = hoursLine(zWeek, new Date('2026-01-05T10:00:00Z'), 'Europe/Oslo');
add('Map hours: Oslo at 02:00 UTC is closed', zNight.startsWith('Closed'), zNight);
add('Map hours: Oslo at 10:00 UTC is open', zDay.startsWith('Open now'), zDay);
const zNy = clockIn('America/New_York', new Date('2026-01-05T15:30:00Z'));
add('Map hours: New York clock is Monday 10:30', zNy.day === 0 && zNy.minutes === 630, JSON.stringify(zNy));
const zLocal = new Date(2026, 0, 5, 10);
add('Map hours: no zone reads the visitor clock', hoursLine(zWeek, zLocal) === 'Open now · until 6 pm' && hoursLine(zWeek, zLocal, '') === 'Open now · until 6 pm', hoursLine(zWeek, zLocal));
({ id } = await fresh('Map'));
const map = () => q(`const f = block('${id}'), q = f.getBoundingClientRect(), c = W.getComputedStyle(f), pm = f.querySelector('.page-map'), pin = f.querySelector('.fe-map-pin'), ctl = f.querySelector('.fe-map-controls'); return JSON.stringify({ area: [c.gridRowStart, c.gridColumnStart, c.gridRowEnd, c.gridColumnEnd].map(Number), size: [q.width, q.height], map: box(pm, q), ctx: JSON.parse(pm.dataset.context), tip: [pin.getBoundingClientRect().left + pin.getBoundingClientRect().width / 2 - q.left, pin.getBoundingClientRect().bottom - q.top], ctl: ctl && box(ctl, q), labels: !!f.querySelector('.m-label'), hills: !!f.querySelector('.m-hill'), land: W.getComputedStyle(pm).getPropertyValue('--m-land') });`);
r = map();
add('Map: area and box', r.area.join() === F.map.area.join() && nearAll(r.size, F.map.box), `${r.area} ${r.size}`);
add('Map: fills the block', nearAll(r.map, [0, 0, F.map.box[0], F.map.box[1]]), r.map);
add('Map: defaults', r.ctx.style === F.map.defaults.style && r.ctx.labels === F.map.defaults.labels && r.ctx.terrain === F.map.defaults.terrain && r.ctx.controls === F.map.defaults.controls && r.ctx.location.mapZoom === F.map.defaults.zoom, JSON.stringify(r.ctx));
add('Map: pin tip at the middle', near(r.tip[0], F.map.box[0] / 2, 1) && near(r.tip[1], F.map.box[1] / 2, 1), r.tip);
add('Map: tabs', tabs().join() === F.map.tabs.join(), tabs());
const fields = q(`return JSON.stringify([...panel.querySelectorAll('.bp-mapf')].map((l) => { const i = l.querySelector('input'); return { label: l.querySelector('.bp-soccap').textContent, placeholder: i.placeholder, box: rel(i) }; }));`);
add('Map: the four fields, placeholders and boxes', fields.length === 4 && fields.every((x, i) => x.label === F.map.fields[i].label && x.placeholder === F.map.fields[i].placeholder && nearAll(x.box, F.map.fields[i].box, 1.5)), JSON.stringify(fields));
await tab('Design');
const dbox = q(`return JSON.stringify({ picker: rel(panel.querySelector('.bp-map-style')), zoom: rel(panel.querySelector('[data-map-zoomfield]')), dec: rel(panel.querySelector('[aria-label="decrement"]')), inc: rel(panel.querySelector('[aria-label="increment"]')), v: panel.querySelector('[data-map-zoomfield]').value });`);
add('Map: picker box', nearAll(dbox.picker, F.map.picker, 1.5), dbox.picker);
add('Map: Zoom field and buttons', nearAll(dbox.zoom, F.map.zoomField, 1.5) && nearAll(dbox.dec, F.map.decrement, 1.5) && nearAll(dbox.inc, F.map.increment, 1.5) && dbox.v === '1', JSON.stringify(dbox));
const mw = words();
add('Map: Design words in order', ['Grayscale', 'Elements', 'Zoom', 'x', 'Labels', 'Terrain', 'Controls', 'Transforms'].every((w, i, a) => mw.indexOf(w) >= 0 && (i === 0 || mw.indexOf(w) > mw.indexOf(a[i - 1]))), mw.join());
await click(`panel.querySelector('.bp-map-style')`);
const popup = q(`const r = pop.getBoundingClientRect(), t = panel.querySelector('.bp-map-style').getBoundingClientRect(), on = pop.querySelector('.is-on').getBoundingClientRect(); return JSON.stringify({ names: [...pop.querySelectorAll('[data-map-pick]')].map((b) => b.querySelector('span').textContent), w: r.width, h: r.height, row: on.height, over: [on.left - t.left, on.top - t.top], check: !!pop.querySelector('.is-on svg:last-child') });`);
add('Map: style list, in order', popup.names.join() === F.map.styles.map(([n]) => n).join(), popup.names);
add('Map: list 276 by 540, rows of 88', popup.w === F.map.stylePopup.box[2] && popup.h === F.map.stylePopup.box[3] && popup.row === F.map.stylePopup.row, JSON.stringify(popup));
add('Map: the chosen row sits over the picker, with a check', near(popup.over[0], 0, 1) && near(popup.over[1], 0, 1) && popup.check, popup.over);
await click(`panel.querySelector('.bp-map-style')`);
add('Map: pressing the picker again closes the list', q(`return JSON.stringify(pop.hidden);`));
const lands = new Set();
for (const [n, v] of F.map.styles) {
  await click(`panel.querySelector('.bp-map-style')`);
  await click(`pop.querySelector('[data-map-pick="${v}"]')`, 260);
  r = map(); lands.add(r.land);
  add(`Map style ${n} is ${v}`, r.ctx.style === v && q(`return JSON.stringify(panel.querySelector('.bp-map-style').textContent.trim());`) === n, r.ctx.style);
}
add('Map: six looks', lands.size === 6, [...lands].join());
await click(`panel.querySelector('.bp-map-style')`);
await click(`pop.querySelector('[data-map-pick="2"]')`, 260);
const ladder = F.map.zoomLadder;
let zok = true, bad = '';
for (let z = 11; z >= 0; z--) { await click(`panel.querySelector('[aria-label="decrement"]')`, 60); const v = q(`return JSON.stringify(panel.querySelector('[data-map-zoomfield]').value);`); const c = map().ctx.location.mapZoom; if (v !== ladder[z] || c !== z) { zok = false; bad = `${z} ${v} ${c}`; } }
add('Zoom down: the ladder to 0, then disabled', zok && q(`return JSON.stringify(panel.querySelector('[aria-label="decrement"]').disabled);`), bad);
zok = true;
for (let z = 1; z <= 22; z++) { await click(`panel.querySelector('[aria-label="increment"]')`, 60); const v = q(`return JSON.stringify(panel.querySelector('[data-map-zoomfield]').value);`); const c = map().ctx.location.mapZoom; if (v !== ladder[z] || c !== z) { zok = false; bad = `${z} ${v} ${c}`; } }
add('Zoom up: the ladder to 7, then disabled', zok && q(`return JSON.stringify(panel.querySelector('[aria-label="increment"]').disabled);`), bad);
await click(`panel.querySelector('[data-map-set="mapLabels"]')`, 200);
r = map(); add('Labels off', r.ctx.labels === false && !r.labels, JSON.stringify(r.ctx));
await click(`panel.querySelector('[data-map-set="mapTerrain"]')`, 200);
r = map(); add('Terrain on', r.ctx.terrain === true && r.hills, JSON.stringify(r.ctx));
await click(`panel.querySelector('[data-map-set="mapControls"]')`, 200);
r = map();
const cb = F.map.controls.box;
add('Controls on: the zoom box in place', r.ctx.controls === true && r.ctl && near(r.ctl[0], cb[0] - 100, 3) && near(r.ctl[1], cb[1] - 298, 3) && near(r.ctl[2], cb[2]) && near(r.ctl[3], cb[3]), r.ctl);
// Only Controls goes back: Terrain stays on and Labels off, as the two presses before it left them.
const pad = q(`fe.undo(); await sleep(250); const b = fe.model.sections[1].blocks.at(-1); return JSON.stringify({ controls: !!b.mapControls, terrain: !!b.mapTerrain, labels: b.mapLabels !== false });`);
add('One undo step per press', pad?.controls === false && pad.terrain === true && pad.labels === false, JSON.stringify(pad));

// Labels, the grip, typing in Zoom and the phone (T11.json: social.labels, social.phone, map.zoomTyped).
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
({ id } = await fresh('Social Links'));
r = soc();
// The oracle's labels for untouched rows are class names (instagram-unauth); ours read the service's name (scout 9).
add('Labels: a row nobody touched reads its service', r.labels.join() === 'Instagram,Facebook,Twitter' && r.labels.map((l) => `${l.toLowerCase()}-unauth`).join() === F.social.labels.untouched.join(), r.labels);
const hosts = () => q(`return JSON.stringify(fe.model.socialLinks ? fe.model.socialLinks.map((l) => l.url.split('/')[2].split('.')[0]) : null);`);
const canvasHosts = () => q(`return JSON.stringify([...block('${id}').querySelectorAll('nav a')].map((a) => a.getAttribute('href').split('/')[2].split('.')[0]));`);
const gripAt = (n) => q(`const g = panel.querySelectorAll('.bp-soc-grip')[${n}], r = g.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2, g.hasAttribute('data-unbuilt')]);`);
let grip = gripAt(0);
add('Grip: not dim', grip[2] === false);
mouse(S, 'move', grip[0], grip[1]); await pause(40); mouse(S, 'down', grip[0], grip[1], { buttons: 1 }); await pause(40); mouse(S, 'up', grip[0], grip[1]); await pause(300);
add('Grip: a press alone opens no row', q(`return JSON.stringify(panel.querySelectorAll('.bp-soc-row').length === 3 && !fe.model.socialLinks);`));
grip = gripAt(0);
mouse(S, 'move', grip[0], grip[1]); await pause(40); mouse(S, 'down', grip[0], grip[1], { buttons: 1 }); await pause(40);
for (let i = 1; i <= 6; i++) { mouse(S, 'move', grip[0], grip[1] + i * 20, { buttons: 1 }); await pause(30); }
mouse(S, 'up', grip[0], grip[1] + 120); await pause(400);
add('Grip: first below third', hosts().join() === 'facebook,twitter,instagram' && canvasHosts().join() === 'facebook,twitter,instagram', `${hosts()} ${canvasHosts()}`);
add('Grip: the labels go with their rows', soc().labels.join() === 'Facebook,Twitter,Instagram', soc().labels);
q(`fe.undo(); await sleep(280); return 'true';`);
add('Grip: one undo step', canvasHosts().join() === 'instagram,facebook,twitter', canvasHosts());
await click(`panel.querySelector('[data-social="open:0"]')`);
await click(`panel.querySelector('[data-soc-show="0"]')`, 260);
await click(`panel.querySelector('[data-soc-show="0"]')`, 260);
r = soc();
add('Labels: a toggle rewrites the row, seen once', r.labels[0] === F.social.labels.afterToggle && r.labels[1] === 'Facebook', r.labels);

// A Line's toolbar and Align Vertically, read on a new Line (parity/findings/CAP-U4LINE.json).
const LN = JSON.parse(readFileSync(new URL('../parity/findings/CAP-U4LINE.json', import.meta.url)));
const barOf = () => q(`return JSON.stringify([...document.querySelectorAll('#block-toolbar > .tb-btn')].map((b) => [b.getAttribute('aria-label'), b.getBoundingClientRect().left, b.getBoundingClientRect().top]));`);
const lefts = (r) => r.controls.filter((c) => ['Edit', 'Align Vertically', 'Pin', 'Move Up', 'Move Down', 'Duplicate', 'Remove'].includes(c.label)).map((c) => [c.label, c.box[0]]);
const sameBar = (ours, read) => JSON.stringify(ours.map((b) => [b[0], Math.round((b[1] - ours[0][1]) * 10) / 10])) === JSON.stringify(read.map((b) => [b[0], Math.round((b[1] - read[0][1]) * 10) / 10]));
({ id } = await fresh('Line'));
const lnPick = async () => { browser(S, 'press', 'Escape'); await pause(120); browser(S, 'press', 'Escape'); await pause(120); const c = q(`const f = block('${id}').getBoundingClientRect(), o = fr.getBoundingClientRect(); return JSON.stringify([o.left + f.left + f.width / 2, o.top + f.top + f.height / 2]);`); mouse(S, 'move', c[0], c[1]); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(30); mouse(S, 'up', c[0], c[1]); await pause(250); };
await lnPick();
const lnTop = () => q(`const f = block('${id}'), c = f.querySelector('.sqs-block-content'); return JSON.stringify(c.getBoundingClientRect().top - f.getBoundingClientRect().top);`);
const lnPress = (v) => click(`document.querySelector('#block-toolbar [data-tb="${v}"]')`, 300);
const lnBar = barOf();
add('Line bar: five buttons where the oracle has them', sameBar(lnBar, lefts(LN.reads['1 row'])), JSON.stringify(lnBar.map((b) => b[0])));
add('Line bar: 205 wide, 207 with its halo', Math.abs(q(`return JSON.stringify(document.getElementById('block-toolbar').getBoundingClientRect().width);`) - 205) <= 0.5, q(`return JSON.stringify(document.getElementById('block-toolbar').getBoundingClientRect().width);`));
// the size chip (toolbar-size.js, ours) hangs past the bar's end and is left out, as the bar's width rows do
add('Line bar: one line, before Duplicate', q(`return JSON.stringify([...document.querySelectorAll('#block-toolbar > :not(.tb-size)')].map((e) => e.getAttribute('aria-label') || 'line').join());`) === 'Edit,Align Vertically,Pin,line,Duplicate,Remove', '');
add('A new Line is Center', Math.abs(lnTop() - 6.6) <= 0.6 && q(`const f = block('${id}'); return JSON.stringify(W.getComputedStyle(f.querySelector('.sqs-block')).justifyContent);`) === 'center', lnTop());
await lnPress('align');
add('The menu marks Center', q(`return JSON.stringify(document.querySelector('[data-tb="valign:center"]').classList.contains('tb-open'));`), '');
await lnPress('valign:flex-start');
add('Line, 1 row, Top: 0', Math.abs(lnTop()) <= 0.6, lnTop());
add('A value keeps the menu open', q(`return JSON.stringify(!!document.querySelector('#block-toolbar .tb-vmenu'));`));
q(`fe.undo(); await sleep(250); return 'true';`);
add('One undo back to Center', Math.abs(lnTop() - 6.6) <= 0.6, lnTop());
await lnPress('valign:flex-end');
add('Line, 1 row, Bottom: 13.1', Math.abs(lnTop() - 13.1) <= 0.6, lnTop());
await lnPress('align');
add('A press on Align Vertically closes the menu', q(`return JSON.stringify(!document.querySelector('#block-toolbar .tb-vmenu'));`));
// 4 rows, as on the oracle: a real pull on the east half of the south edge, past the toolbar.
const lnSouth = q(`const f = block('${id}').getBoundingClientRect(), o = fr.getBoundingClientRect(); return JSON.stringify([o.left + f.right, o.top + f.bottom]);`);
drag(S, lnSouth, [lnSouth[0], lnSouth[1] + 130], { steps: 4, holdMs: 60 }); await pause(300);
add('Line: 4 rows high', q(`const c = W.getComputedStyle(block('${id}')); return JSON.stringify(Number(c.gridRowEnd) - Number(c.gridRowStart));`) === 4, '');
add('Line, 4 rows, Bottom: 136.4', Math.abs(lnTop() - 136.4) <= 1, lnTop());
await lnPick(); await lnPress('align'); await lnPress('valign:center');
add('Line, 4 rows, Center: 68.2', Math.abs(lnTop() - 68.2) <= 1, lnTop());
await lnPress('valign:flex-start');
add('Line, 4 rows, Top: 0', Math.abs(lnTop()) <= 0.6, lnTop());
const lnDesk = q(`return JSON.stringify(fe.model.sections[1].blocks.find((b) => b.id === '${id}').layout.desktop.justify);`);
q(`document.getElementById('bp-mobile').click(); await sleep(500); return 'true';`);
await lnPick();
add('The phone keeps its own Center', Math.abs(lnTop() - 3.5) <= 0.6 && lnDesk === 'flex-start', lnTop());
const lnPhone = barOf();
add('Line phone bar: Edit, Align, Pin, Remove', lnPhone.map((b) => b[0]).join() === 'Edit,Align Vertically,Pin,Remove', lnPhone.map((b) => b[0]));
await lnPress('align'); await lnPress('valign:flex-end');
add('Line phone Bottom: 7, desktop stays', Math.abs(lnTop() - 7) <= 0.6 && q(`return JSON.stringify(fe.model.sections[1].blocks.find((b) => b.id === '${id}').layout.desktop.justify);`) === 'flex-start', lnTop());
await lnPress('align');
q(`fe.addBlock(fe.model.sections[1].id, 'Shape'); await sleep(300); return 'true';`);
await lnPick();
const lnTwo = barOf();
add('Line phone bar with a block above it, as read', sameBar(lnTwo, lefts(LN.reads['phone, second of two'])), JSON.stringify(lnTwo.map((b) => b[0])));
q(`document.getElementById('bp-desktop').click(); await sleep(500); return 'true';`);
await lnPick();
// The buttons stop at window y 81 (CAP-TBTOP.json): the frame's top + 26.
q(`document.getElementById('site-frame').contentWindow.scrollBy({ top: block('${id}').getBoundingClientRect().top - 2, behavior: 'instant' }); await sleep(300); return 'true';`);
const stopY = barOf()[0][2];
add('No room above: the buttons stop at y 81', Math.abs(stopY - 81) <= 0.2, stopY);

// The phone: Line and Map take the measured box; Social Links follows, then keeps its own.
const phoneView = () => click(`document.getElementById('bp-mobile')`, 700);
const deskView = () => click(`document.getElementById('bp-desktop')`, 700);
const frameW = () => q(`return JSON.stringify(document.getElementById('site-frame').contentWindow.innerWidth);`);
const boxOf = () => q(`const f = block('${id}'), b = f.getBoundingClientRect(), c = W.getComputedStyle(f); return JSON.stringify([b.width, b.height, Number(c.gridColumnStart), Number(c.gridColumnEnd), Number(c.gridRowEnd) - Number(c.gridRowStart)]);`);
({ id } = await fresh('Line'));
await phoneView();
add('Phone: the frame', frameW() === F.social.phone.frame, frameW());
let pb = boxOf();
add('Phone: Line', nearAll(pb.slice(0, 2), F.line.phone.box, 1) && pb[2] === 2 && pb[3] === 10 && pb[4] === F.line.phone.rows, pb);
({ id } = await fresh('Map'));
const zf = `panel.querySelector('[data-map-zoomfield]')`;
await tab('Design');
q(`const f = ${zf}; f.value = '${F.map.zoomTyped.typed}'; f.dispatchEvent(new Event('change', { bubbles: true })); await sleep(260); return 'true';`);
add('Zoom: a typed number is the map zoom', q(`return JSON.stringify(${zf}.value);`) === F.map.zoomTyped.field && map().ctx.location.mapZoom === F.map.zoomTyped.zoom, `${q(`return JSON.stringify(${zf}.value);`)} ${map().ctx.location.mapZoom}`);
await phoneView();
pb = boxOf();
add('Phone: Map', nearAll(pb.slice(0, 2), F.map.phone.box, 1) && pb[2] === 2 && pb[3] === 10 && pb[4] === F.map.phone.rows, pb);
({ id } = await fresh('Social Links'));
const desk0 = soc();
await phoneView();
pb = boxOf(); r = soc();
const PH = F.social.phone;
add('Phone: Social Links box', nearAll(pb.slice(0, 2), PH.box, 1) && pb[2] === 2 && pb[3] === 10 && pb[4] === PH.rows, pb);
add('Phone: icons in the middle, 20 and 12', nearAll(r.first, PH.links[0], 0.6) && r.gap === '12px', `${r.first} ${r.gap}`);
await tab('Design');
const socPress = (k, v) => click(`panel.querySelector('[data-soc-set="${k}"][data-v="${v}"]')`, 300);
const classAt0 = r.cls;
await socPress('iconSize', 'L'); r = soc();
add('Phone L: 28, gap 16', nearAll(r.first.slice(0, 1).concat(r.first[2]), PH.sizes.L.first, 0.6) && r.gap === PH.sizes.L.gap, `${r.first} ${r.gap}`);
add('Phone L: the classes stay the desktop\'s', r.cls === classAt0, r.cls);
add('Phone L: the panel shows it', q(`return JSON.stringify(panel.querySelector('[data-soc-set="iconSize"][data-v="L"]').classList.contains('is-on'));`));
await socPress('iconBorder', 'rounded'); r = soc();
add('Phone Rounded: 36, gap 10, 15%', nearAll(r.first.slice(0, 1).concat(r.first[2]), PH.sizes.LRounded.first, 0.6) && r.gap === PH.sizes.LRounded.gap && r.radius === PH.sizes.LRounded.radius, `${r.first} ${r.gap} ${r.radius}`);
await socPress('iconStyle', 'solid'); r = soc();
add('Phone Solid: ink box', r.bg !== 'rgba(0, 0, 0, 0)', r.bg);
await socPress('iconStyle', 'border'); r = soc();
add('Phone Outline: inset 2px', /inset/.test(r.shadow) && /2px/.test(r.shadow), r.shadow);
await socPress('iconBorder', 'square'); r = soc();
add('Phone Square: no radius', r.radius === PH.style.Square.radius, r.radius);
await socPress('align', 'left'); r = soc();
add('Phone Left: first at 0', near(r.first[0], PH.left.first), r.first);
await deskView(); r = soc();
add('Desktop keeps its own', nearAll(r.first, desk0.first, 0.6) && r.gap === desk0.gap && r.cls === desk0.cls, `${r.first} ${r.gap}`);
await socPress('iconSize', 'XL');
await phoneView(); r = soc();
add('A desktop press does not reach a row the phone set', near(r.first[2], 28 + 8) && r.gap === PH.sizes.LRounded.gap, `${r.first} ${r.gap}`);
add('...but the classes follow the desktop', r.cls.includes('social-icons-size-extra-large'), r.cls);
await socPress('iconBorder', ''); await socPress('iconSize', 'S'); r = soc();
const rowsAfter = boxOf();
add('Phone S again: 1 row, 24 high', rowsAfter[4] === 1 && near(rowsAfter[1], 24, 1), rowsAfter);
({ id } = await fresh('Social Links'));
await tab('Design');
await socPress('iconSize', 'L'); await socPress('iconBorder', 'circle');
const deskLC = soc();
await phoneView(); r = soc();
add('An untouched phone follows the desktop', near(r.first[2], deskLC.first[2]) && r.gap === deskLC.gap && r.radius === '50%', `${r.first} ${r.gap} ${r.radius}`);

// Read 2026-11-06: typed Zoom, how narrow Social Links goes, its Thickness field, with real keys and pulls.
const read26 = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/${n}.json`, import.meta.url))).reads;
const ZR = read26('CAP-T11ZOOM'), SR = read26('CAP-T11SOCIAL');
const typeIn = async (sel, text) => { browser(S, 'fill', sel, text); browser(S, 'press', 'Enter'); await pause(260); };
const fieldV = (sel) => q(`return JSON.stringify(document.querySelector(${JSON.stringify(sel)}).value);`);
({ id } = await fresh('Map'));
await tab('Design');
const ZF = '#block-panel [data-map-zoomfield]';
const zoomWas = (t) => ZR[`typed "${t}"`].parts.Zoom[1].value;
for (const [t, z] of [['5', 5], ['2.5', 2], ['12.5', 12], ['abc', 12], ['', 12], ['-1', -1], ['99', 99], ['0.3', 0], ['1.2', 1], ['12', 12]]) {
  await typeIn(ZF, t);
  const v = fieldV(ZF), c = map().ctx.location.mapZoom;
  add(`Zoom typed "${t}": field ${zoomWas(t)}, zoom ${z}`, v === zoomWas(t) && c === z, `${v} ${c}`);
}
await typeIn(ZF, '2.5'); await click(`panel.querySelector('[aria-label="increment"]')`, 120);
add('Zoom: increment from a cut 2.5', fieldV(ZF) === ZR['increment from 2.5'].parts.Zoom[1].value, fieldV(ZF));
await click(`panel.querySelector('[aria-label="decrement"]')`, 120); await click(`panel.querySelector('[aria-label="decrement"]')`, 120);
add('Zoom: decrement twice', fieldV(ZF) === ZR['decrement twice'].parts.Zoom[1].value, fieldV(ZF));
// Not read on the oracle, ours: a zoom past the ladder draws at the ladder's end and the buttons step back onto it.
const drawn = () => q(`return JSON.stringify(block('${id}').querySelector('.fe-map g').getAttribute('transform'));`);
await typeIn(ZF, '22'); const at22 = drawn();
await typeIn(ZF, '99');
add('Ours: 99 draws as 22, increment off', drawn() === at22 && q(`return JSON.stringify(panel.querySelector('[aria-label="increment"]').disabled);`), drawn());
await click(`panel.querySelector('[aria-label="decrement"]')`, 120);
add('Ours: decrement from 99 lands on 7', fieldV(ZF) === '7', fieldV(ZF));
await typeIn(ZF, '-1');
await click(`panel.querySelector('[aria-label="increment"]')`, 120);
add('Ours: increment from -1 lands on 0', fieldV(ZF) === '0', fieldV(ZF));
// 88, one key at a time (CAP-T11ZOOMKEYS.json): each key commits, the field shows the step again; then the sample's
// End, eight Backspaces, 5 and 0 (SAMPLE-ROWS.json), which end at 0.01.
{
  const KR = read26('CAP-T11ZOOMKEYS');
  await typeIn(ZF, '12');
  const keys = [['End, Backspace', ['End', 'Backspace']], ['2', ['2']], ['3', ['3']], ['Backspace', ['Backspace']], ['9', ['9']], ['5', ['5']], ['0', ['0']]];
  let ok = 0; const miss = [];
  for (const [name, ks] of keys) { for (const k of ks) { browser(S, 'press', k); await pause(120); } const v = fieldV(ZF); if (v === KR[name].focused.value) ok++; else miss.push(`${name}: ${v}, oracle ${KR[name].focused.value}`); }
  add(`88: Zoom key by key, ${keys.length} reads`, ok === keys.length, `${ok} of ${keys.length}; ${miss.join('; ')}`);
  await typeIn(ZF, '12');
  browser(S, 'press', 'End'); for (let n = 0; n < 8; n++) browser(S, 'press', 'Backspace'); for (const k of '50') browser(S, 'press', k); await pause(200); browser(S, 'press', 'Tab'); await pause(200);
  let got = [null, null]; try { got = [fieldV(ZF), map().ctx.location.mapZoom]; } catch { /* the field or map is gone */ }
  add('88: the sample\'s 50 key by key gives 0.01, zoom 1', got[0] === '0.01' && got[1] === 1, got.join(' '));
}

const socPull = async (cols) => {
  const p = q(`fe.select(fe.model.sections[1].id, '${id}'); await sleep(150); const o = fr.getBoundingClientRect(), r = fr.contentDocument.querySelector('.fe-handle[data-dir="e"]').getBoundingClientRect(), m = fe.measure(fe.model.sections[1].id); return JSON.stringify({ x: o.left + r.x + r.width / 2, y: o.top + r.y + r.height / 2, col: m.colStart[2] - m.colStart[1] });`);
  drag(S, [p.x, p.y], [p.x + cols * p.col, p.y]); await pause(350);
};
const areaOf = (view) => q(`return JSON.stringify(fe.model.sections[1].blocks.find((b) => b.id === '${id}').layout.${view}.area.join('/'));`);
({ id } = await fresh('Social Links'));
for (const n of [1, 2, 3, 4]) {
  await socPull(-1);
  const want = SR[`e in ${n}`].block.desktop.split('/').map((v, i) => (i === 2 ? null : v)).join('/');
  const got = areaOf('desktop').split('/').map((v, i) => (i === 2 ? null : v)).join('/');
  add(`Social e in ${n}: columns as read`, got === want, `${got} ${want}`);
}
await phoneView();
for (let n = 1; n <= 7; n++) {
  await socPull(-1);
  add(`Social phone e in ${n}`, areaOf('mobile') === SR[`phone e in ${n}`].block.mobile, `${areaOf('mobile')} ${SR[`phone e in ${n}`].block.mobile}`);
}
const nb = boxOf();
add('Social phone: 2 columns wide as read', near(nb[0], SR['phone e in 7'].block.box[2], 1), nb);
await deskView();

({ id } = await fresh('Social Links'));
await tab('Design');
await set('iconBorder', 'circle'); await set('iconStyle', 'border');
const TF = '#block-panel [data-soc-thickfield]';
const thick = () => q(`const t = panel.querySelector('[data-soc-thickfield]'), rg = panel.querySelector('[data-soc-thick]'), seg = panel.querySelector('[data-soc-set="iconStyle"]'), row = rg.getBoundingClientRect(), f = t.getBoundingClientRect(), s = seg.getBoundingClientRect(); return JSON.stringify({ tag: t.tagName, v: t.value, range: rg.value, f: [f.right - (row.left + row.width), f.top - s.bottom, f.width, f.height], r: [row.top - s.bottom, row.width], shadow: W.getComputedStyle(block('${id}').querySelector('nav a')).boxShadow });`);
// The oracle's boxes (CAP-T11SOCIAL.json): the field's right edge 6 in from the slider's, 28 or 29 under the Style row, 22 high.
const oc = (k) => Object.fromEntries(SR[k].controls.filter((c) => /Thickness|Solid/.test(c.label)).map((c) => [c.role + c.label, c]));
const O1 = oc('desktop Circle Outline 1');
const sb = O1['radioSolid'].box, of = O1['input:textThickness'].box, ofr = O1['input:rangeThickness'].box;
let tk = thick();
add('Thickness: a text field, 2px', tk.tag === 'INPUT' && tk.v === '2px', JSON.stringify(tk));
const lab = q(`const t = panel.querySelector('[data-soc-thickfield]').getBoundingClientRect(), l = panel.querySelector('.bp-soc-thick .sp-label').getBoundingClientRect(); return JSON.stringify((l.top + l.height / 2) - (t.top + t.height / 2));`);
add('Thickness: label level with the field', near(lab, 0, 0.6), lab);
add('Thickness: the field box by the slider', near(tk.f[0], of[0] + of[2] - (ofr[0] + ofr[2]), 1) && near(tk.f[1], of[1] - (sb[1] + sb[3]), 1.5) && near(tk.f[2], 28, 2) && near(tk.f[3], of[3], 0.5), JSON.stringify(tk.f));
await typeIn(TF, '4'); tk = thick();
add('Thickness: typed 4 reads 4px, slider 4, inset 4', tk.v === SR['phone Square Outline'].controls.find((c) => c.role === 'input:text').value && tk.range === '4' && /4px/.test(tk.shadow), JSON.stringify(tk));
q(`const t = panel.querySelector('[data-soc-thick]'); t.value = 3; t.dispatchEvent(new Event('input', { bubbles: true })); await sleep(60); return 'true';`);
add('Thickness: the slider drives the field while held', thick().v === '3px', thick().v);
q(`const t = panel.querySelector('[data-soc-thick]'); t.dispatchEvent(new Event('change', { bubbles: true })); await sleep(220); return 'true';`);
await typeIn(TF, 'abc'); add('Thickness: words keep the old value', thick().v === '3px', thick().v);
await typeIn(TF, '99'); add('Ours: 99 stops at 5px, as the stroke field stops', thick().v === '5px', thick().v);
await typeIn(TF, '-5'); add('Ours: -5 stops at 1px', thick().v === '1px', thick().v);
await typeIn(TF, '3.5'); tk = thick(); add('Ours: 3.5 stays, slider 4', tk.v === '3.5px' && tk.range === '4', JSON.stringify(tk));
q(`fe.undo(); await sleep(260); return 'true';`);
add('Thickness: one undo step', thick().v === '1px', thick().v);

// Difference 75: Align Vertically on every tile but Button, Shape and Map (CAP-COVERAGE.json), its menu and what it moves (CAP-75QUOTE, CODE, FORM, VIDEO), a new Image's two more buttons (CAP-75IMAGE, 2, 3).
{
  const read75 = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/CAP-75${n}.json`, import.meta.url))).reads;
  // The bar and any menu under it, each as [label, x from Edit, y from Edit].
  const barOf = (r) => { const edit = r.controls.find((c) => c.label === 'Edit' && c.box[2] === 36); return r.controls.filter((c) => c.role === 'button' && c.box[2] === 36 && c.box[1] >= edit.box[1] && c.box[1] <= edit.box[1] + 47).map((c) => [c.label, +(c.box[0] - edit.box[0]).toFixed(1), +(c.box[1] - edit.box[1]).toFixed(1)]); };
  const ourBar = () => q(`const bar = [...document.querySelectorAll('#block-toolbar button[aria-label]')].filter((e) => e.getBoundingClientRect().width > 0), edit = bar.find((e) => e.getAttribute('aria-label') === 'Edit').getBoundingClientRect(); return JSON.stringify(bar.map((e) => { const c = e.getBoundingClientRect(); return [e.getAttribute('aria-label'), +(c.left - edit.left).toFixed(1), +(c.top - edit.top).toFixed(1)]; }));`);
  const sameBar = (what, r) => { const got = ourBar(), want = barOf(r); add(what, got.length === want.length && want.every((w) => got.some((g) => g[0] === w[0] && near(g[1], w[1], 1) && near(g[2], w[2], 1))), `${JSON.stringify(got)} wants ${JSON.stringify(want)}`); };
  const tb = (act) => q(`const e = document.querySelector('#block-toolbar [data-tb="${act}"]'); e?.click(); await sleep(240); return JSON.stringify(!!e);`); // No throw: a missing button fails the cases after it.
  const pick = async (name, area) => { const { sid, id } = await fresh(name); q(`const next = JSON.parse(JSON.stringify(fe.model)); ${area ? `next.sections[1].blocks.at(-1).layout.desktop.area = ${JSON.stringify(area)};` : ''} fe.load(next); await sleep(250); fe.select('${sid}', '${id}'); await sleep(250); return 'true';`); return id; };
  // Oracle: the gap over the content at Top, under it at Bottom, and how far it moves (Video: the block's content is shorter than the block and doesn't move).
  for (const [type, nm, area, gap, moves] of [['Quote', 'QUOTE', [1, 2, 11, 8], 36.5, true], ['Code', 'CODE', [1, 2, 11, 6], 0, true], ['Form', 'FORM', [1, 2, 21, 11], 0, true], ['Video', 'VIDEO', [1, 2, 13, 10], 0, false]]) {
    const R = read75(nm), id = await pick(type, area);
    const gaps = () => q(`const B = block('${id}').getBoundingClientRect(), c = block('${id}').querySelector('.sqs-block-content > :first-child').getBoundingClientRect(); return JSON.stringify([c.top - B.top, B.bottom - c.bottom]);`);
    tb('align');
    sameBar(`75, ${type}: the bar and its menu`, R.menu);
    const top = gaps();
    add(`75, ${type}: Top, ${gap} over it`, near(top[0], gap, 2), JSON.stringify(top));
    tb('valign:flex-end');
    const low = gaps();
    add(`75, ${type}: ${moves ? `Bottom, ${gap} under it` : 'Bottom, no move'}`, moves ? near(low[1], gap, 2) : near(low[0], top[0], 0.5), JSON.stringify(low));
    add(`75, ${type}: a pick keeps the menu open`, q(`return JSON.stringify(!!document.querySelector('#block-toolbar [data-tb="valign:center"]'));`), 'closed');
    tb('valign:center');
    const mid = gaps();
    add(`75, ${type}: ${moves ? 'Center, even' : 'Center, no move'}`, moves ? near(mid[0], mid[1], 1) : near(mid[0], top[0], 0.5), JSON.stringify(mid));
  }
  // A new Image with no picture: the placeholder doesn't move, what it does to a picture isn't read (no uploads).
  const I1 = read75('IMAGE'), I2 = read75('IMAGE2'), I3 = read75('IMAGE3');
  const img = await pick('Image');
  sameBar('75, Image: the bar', I1.new);
  add('75, Image: Align Vertically starts at center', q(`return JSON.stringify(getComputedStyle(block('${img}').querySelector('.sqs-block')).justifyContent === 'center');`), 'other');
  tb('halign');
  sameBar('75, Image: Align Center opens its menu', I2['h menu']);
  tb('halign');
  sameBar('75, Image: pressed again, it closes', I2['h menu pressed again']);
  tb('align');
  sameBar('75, Image: Align Vertically opens its menu', I2['v menu']);
  tb('align'); tb('halign'); tb('halign:left');
  sameBar('75, Image: Align Left names the button, menu stays', I3.left);
  q(`const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks.at(-1).layout.desktop.area = [1, 8, 7, 14]; fe.load(next); await sleep(250); fe.select(next.sections[1].id, '${img}'); await sleep(250); return 'true';`);
  tb('link');
  const lk = q(`const p = document.querySelector('#block-toolbar [data-tb="link"]')?.getBoundingClientRect(), i = document.querySelector('#link-popover .lk-row')?.getBoundingClientRect(); return JSON.stringify(p && i ? [i.left + i.width / 2 - (p.left + p.width / 2), i.top - p.top, i.width, i.height] : null);`);
  const lf = I1['link popover'].controls.find((c) => c.role === 'combobox').box, lb = I1['link popover'].controls.find((c) => c.label === 'Open link editor popover').box;
  const lwant = [lf[0] + lf[2] / 2 - (lb[0] + lb[2] / 2), lf[1] - lb[1], lf[2], lf[3]];
  add('75, Image: the link popover and its field', !!lk && lk.every((v, n) => near(v, lwant[n], 2)), `${JSON.stringify(lk)} wants ${JSON.stringify(lwant)}`);
  const hrefNow = q(`const i = document.querySelector('#link-popover .lk-input'); if (!i) return 'null'; i.focus(); i.value = '/services'; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await sleep(250); return JSON.stringify(fe.model.sections[1].blocks.at(-1).href ?? null);`);
  add('75, Image: a link is kept on the block', hrefNow === '/services', JSON.stringify(hrefNow));
  // A Button, a Shape and a Map have none.
  for (const t of ['Button', 'Map']) { await pick(t); add(`75, ${t}: no Align Vertically`, q(`return JSON.stringify(!document.querySelector('#block-toolbar [data-tb="align"]'));`), 'there'); }
  // Difference 77: a phone's Design has no More actions.
  const vid = await pick('Video');
  q(`document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(250); panel.querySelector('[data-btab="Design"]').click(); await sleep(200); return 'true';`);
  add('77: More actions on desktop', q(`return JSON.stringify(!!panel.querySelector('.bp-more'));`), 'none');
  q(`fe.setBp('mobile'); await sleep(350); fe.select(fe.model.sections[1].id, '${vid}'); await sleep(250); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(250); panel.querySelector('[data-btab="Design"]').click(); await sleep(200); return 'true';`);
  add('77: none on a phone, its Design still there', q(`return JSON.stringify(!panel.hidden && !panel.querySelector('.bp-more') && panel.querySelector('[data-btab="Design"]').classList.length > 0);`), 'there');
  add('75, Video phone: Align Vertically', q(`return JSON.stringify(!!document.querySelector('#block-toolbar [data-tb="align"]'));`), 'none');
  q(`fe.setBp('desktop'); await sleep(200); return 'true';`);
}

// A Video's Blend Mode: a name and a menu (CAP-VBLEND.json, CAP-VBLEND2.json).
{
  const R = JSON.parse(readFileSync(new URL('../parity/findings/CAP-VBLEND.json', import.meta.url))).reads, R2 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-VBLEND2.json', import.meta.url))).reads;
  const { sid, id } = await fresh('Video');
  q(`panel.querySelector('[data-btab="Design"]').click(); await sleep(250); panel.querySelector('[data-image-sel="vblend"]')?.scrollIntoView({ block: 'nearest' }); await sleep(100); return 'true';`);
  const P = 578; // The oracle's panel left in these reads.
  const closed = R.closed.controls.find((c) => c.role === 'combobox' && c.label === 'Normal').box;
  const look = q(`const e = panel.querySelector('[data-image-sel="vblend"]'); if (!e) return 'null'; const c = e.getBoundingClientRect(), p = panel.getBoundingClientRect(), l = e.previousElementSibling.getBoundingClientRect(); return JSON.stringify({ role: e.getAttribute('role'), text: e.textContent.trim(), x: c.left - p.left, w: c.width, h: c.height, label: e.previousElementSibling.textContent, labelX: l.left - p.left });`);
  add('Video, Blend Mode: a name and a menu', look?.role === 'combobox' && look.text === 'Normal' && look.label === 'Blend Mode' && near(look.labelX, 22, 1), JSON.stringify(look));
  add('Video, Blend Mode: the menu\'s box', !!look && near(look.x, closed[0] - P, 1) && near(look.w, closed[2], 1) && near(look.h, closed[3], 1), `${JSON.stringify(look)} wants ${closed}`);
  const gaps = q(`const e = panel.querySelector('[data-image-sel="vblend"]'); if (!e) return 'null'; const t = e.getBoundingClientRect().top, head = [...panel.querySelectorAll('.bp-thead')].find((x) => x.textContent === 'Effects'), a = panel.querySelector('.bp-anchor').getBoundingClientRect(), h = head.firstElementChild.getBoundingClientRect(); return JSON.stringify([t - a.bottom, t - (h.top + h.height / 2)]);`);
  add('Video, Blend Mode: 74 under the Anchor, 29 under Effects', !!gaps && near(gaps[0], 74, 2) && near(gaps[1], 29, 2), JSON.stringify(gaps));
  const press = () => q(`const e = panel.querySelector('[data-image-sel="vblend"]'); e?.click(); await sleep(200); return JSON.stringify(!!e);`);
  const list = () => q(`const c = panel.querySelector('[data-image-sel="vblend"]')?.getBoundingClientRect(), r = pop.getBoundingClientRect(), o = [...pop.querySelectorAll('[role="option"]')]; return JSON.stringify(!pop.hidden && c ? { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height, n: o.length, first: o[0]?.textContent, last: o.at(-1)?.textContent, cur: pop.querySelector('.is-cur')?.textContent, row: o[0]?.getBoundingClientRect().height } : null);`);
  press();
  const l1 = list(), o0 = R.list.controls.find((c) => c.label === 'Normal').box;
  add('Video, Blend Mode: no ring while the list is open', q(`return JSON.stringify(getComputedStyle(panel.querySelector('[data-image-sel="vblend"]')).outlineStyle === 'none');`), 'ring');
  add('Video, Blend Mode: its list over it, 9 left, five rows', !!l1 && near(l1.x, o0[0] - closed[0], 1) && near(l1.y, o0[1] - closed[1], 1) && near(l1.w, o0[2], 1) && near(l1.h, 220, 1) && near(l1.row, 44, 0.5), JSON.stringify(l1));
  add('Video, Blend Mode: Normal to Luminosity, sixteen', l1?.n === 16 && l1.first === 'Normal' && l1.last === R['list end'].controls.filter((c) => c.role === 'option').at(-1).label && l1.cur === 'Normal', JSON.stringify(l1));
  q(`pop.querySelector('[data-image-opt="Multiply"]')?.click(); await sleep(300); return 'true';`);
  const after = () => q(`const e = panel.querySelector('[data-image-sel="vblend"]'); return JSON.stringify(e ? { text: e.textContent.trim(), blend: W.getComputedStyle(block('${id}')).mixBlendMode, focus: document.activeElement === e, open: !pop.hidden, ring: getComputedStyle(e).outlineWidth } : null);`);
  const a1 = after();
  add('Video, Blend Mode: Multiply, on the block, closed, and focused', a1?.text === 'Multiply' && a1.blend === R.multiply.block.css.mixBlendMode && a1.focus && !a1.open && a1.ring === '2px', JSON.stringify(a1));
  press(); q(`pop.querySelector('[data-image-opt="Screen"]')?.click(); await sleep(300); return 'true';`);
  add('Video, Blend Mode: Screen, a second read', after()?.blend === R2['screen picked'].block.css.mixBlendMode, JSON.stringify(after()));
  press();
  const l2 = list(), rows = R2['list on Screen'].controls.filter((c) => c.role === 'option');
  add('Video, Blend Mode: another current keeps the list from the top', !!l2 && l2.cur === 'Screen' && near(l2.y, rows[0].box[1] - closed[1], 1), JSON.stringify(l2));
  q(`document.body.click(); await sleep(150); return 'true';`);
  q(`fe.setBp('mobile'); await sleep(350); fe.select('${sid}', '${id}'); await sleep(250); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(250); panel.querySelector('[data-btab="Design"]').click(); await sleep(200); return 'true';`);
  add('Video, Blend Mode: a phone has it too', q(`return JSON.stringify(!!panel.querySelector('[data-image-sel="vblend"]'));`), 'none');
  q(`fe.setBp('desktop'); await sleep(200); return 'true';`);
  // Others keep one button (CAP-COVERAGE.json Text > Design).
  await fresh('Text');
  q(`panel.querySelector('[data-btab="Design"]').click(); await sleep(250); return 'true';`);
  add('Text, Blend Mode: still one button', q(`const e = panel.querySelector('.bp-blend'); return JSON.stringify(!!e && e.getAttribute('role') === 'button' && !panel.querySelector('[data-image-sel="vblend"]'));`), 'not');
}

// U4: a Pin slider keeping the unit (CAP-U4PINUNIT.json, CAP-U4PINDRAG.json). The tip's delay is in marks-check.
{
  const { id } = await fresh('Quote');
  q(`fe.select(null); await sleep(150); fe.select(fe.model.sections[1].id, '${id}'); await sleep(250); return 'true';`); // Without the panel, so the bar shows.
  add('U4: the bar shows', q(`return JSON.stringify(panel.hidden && !document.getElementById('block-toolbar').hidden);`), 'no');
  const U = JSON.parse(readFileSync(new URL('../parity/findings/CAP-U4PINUNIT.json', import.meta.url))).reads;
  q(`document.querySelector('#block-toolbar [data-tb="pin"]').click(); await sleep(250); const f = document.querySelector('[data-pin-offset]'); f.focus(); f.value = '5vh'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); f.blur(); await sleep(200); return 'true';`);
  const pinNow = () => q(`const c = W.getComputedStyle(block('${id}')); return JSON.stringify({ field: document.querySelector('[data-pin-offset]').value, range: document.querySelector('[data-pin-range]').value, top: fe.model.sections[1].blocks.at(-1).layout.desktop.sticky });`);
  const stepRange = () => { evalJs(S, `(() => { document.querySelector('[data-pin-range]').focus(); return 'true'; })()`); browser(S, 'press', 'ArrowRight'); };
  stepRange(); await pause(200);
  const p1 = pinNow();
  add('U4: a Pin slider key, 5vh to 6vh', p1.field === '6vh' && p1.range === '6' && p1.top.offset === 6 && p1.top.unit === 'vh', JSON.stringify(p1));
  stepRange(); await pause(200);
  const p2 = pinNow();
  add('U4: and to 7vh', p2.field === '7vh' && p2.range === '7' && p2.top.unit === 'vh', JSON.stringify(p2));
  q(`const r = document.querySelector('[data-pin-range]'); r.value = 96; r.dispatchEvent(new Event('input', { bubbles: true })); await sleep(200); return 'true';`);
  const p3 = pinNow();
  add('U4: a drag, to 96vh', p3.field === '96vh' && p3.top.offset === 96 && p3.top.unit === 'vh', JSON.stringify(p3));
  q(`const r = document.querySelector('[data-pin-range]'); const f = document.querySelector('[data-pin-offset]'); f.focus(); f.value = '20px'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); f.blur(); await sleep(150); r.value = 21; r.dispatchEvent(new Event('input', { bubbles: true })); await sleep(200); return 'true';`);
  const p4 = pinNow();
  add('U4: from px it stays px', p4.field === '21px' && p4.top.offset === 21 && !p4.top.unit, JSON.stringify(p4));
}
// 97: each Pin option keeps its own Offset with its unit, one never set starts at 0px (CAP-U4PINTO2.json, as read in order).
{
  const { id } = await fresh('Quote');
  q(`fe.select(null); await sleep(150); fe.select(fe.model.sections[1].id, '${id}'); await sleep(250); return 'true';`);
  const R = JSON.parse(readFileSync(new URL('../parity/findings/CAP-U4PINTO2.json', import.meta.url))).reads;
  const want = (name) => R[name].panelEls.filter((e) => e.label === 'Offset').map((e) => e.value);
  const typed = (v) => q(`const f = document.querySelector('[data-pin-offset]'); f.focus(); f.value = '${v}'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); f.blur(); await sleep(200); return 'true';`);
  const pick = (k) => q(`document.querySelector('[data-pin="${k}"]').click(); await sleep(200); return 'true';`);
  const now = () => q(`return JSON.stringify([document.querySelector('[data-pin-offset]')?.value, document.querySelector('[data-pin-range]')?.value]);`);
  q(`document.querySelector('#block-toolbar [data-tb="pin"]').click(); await sleep(250); return 'true';`);
  typed('5vh');
  let ok = 0; const miss = [];
  const at = (name) => { const g = now(), w = want(name); if (JSON.stringify(g) === JSON.stringify(w)) ok++; else miss.push(`${name}: ${g}, oracle ${w}`); };
  at('Top 5vh');
  pick('center'); at('Center');
  typed('3vh'); at('Center 3vh');
  pick('bottom'); at('Bottom');
  pick('center'); at('Center again');
  pick('top'); at('Top again');
  pick('bottom'); at('Bottom again');
  add('97: each Pin option keeps its own Offset, 7 reads', ok === 7, `${ok} of 7; ${miss.join('; ')}`);
  const css = q(`pick: { document.querySelector('[data-pin="top"]').click(); await sleep(200); } return JSON.stringify(W.getComputedStyle(block('${id}')).top);`);
  add('97: back on Top the block is held 5vh down', Math.abs(parseFloat(css) - 0.05 * q(`return JSON.stringify(document.getElementById('site-frame').contentWindow.innerHeight);`)) <= 1, css);
}

// U4: Remove Pin closes the popover and keeps the pin; the toolbar's Pin puts it back where it was,
// each option's offset kept (CAP-U4UNPIN.json, CAP-U4REPIN.json, both reads of each case, in their order).
{
  const { id } = await fresh('Quote');
  q(`fe.select(null); await sleep(150); fe.select(fe.model.sections[1].id, '${id}'); await sleep(250); return 'true';`);
  const U = JSON.parse(readFileSync(new URL('../parity/findings/CAP-U4UNPIN.json', import.meta.url))).reads;
  const R = JSON.parse(readFileSync(new URL('../parity/findings/CAP-U4REPIN.json', import.meta.url))).reads;
  const offs = (r) => (r.panelEls || []).filter((e) => e.label === 'Offset').map((e) => e.value);
  const on = (r) => (r.radios || []).filter(([, c]) => c).map(([l]) => l);
  const typed = (v) => q(`const f = document.querySelector('[data-pin-offset]'); f.focus(); f.value = '${v}'; f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); f.blur(); await sleep(200); return 'true';`);
  const pick = (k) => q(`document.querySelector('[data-pin="${k}"]').click(); await sleep(200); return 'true';`);
  const pinBtn = () => q(`document.querySelector('#block-toolbar [data-tb="pin"]').click(); await sleep(250); return 'true';`);
  const now = () => q(`const open = [...document.querySelectorAll('[data-pin-offset]')].filter((e) => e.getBoundingClientRect().width > 0); return JSON.stringify({ offs: open.length ? [open[0].value, document.querySelector('[data-pin-range]').value] : [], on: open.length ? [...document.querySelectorAll('[data-pin]')].filter((e) => e.getAttribute('aria-checked') === 'true').map((e) => e.getAttribute('aria-label')) : [] });`);
  let ok = 0, n = 0; const miss = [];
  const at = (names, wantOn) => { const g = now(); for (const [r, name] of names) { n++; const w = { offs: offs(r[name]), on: wantOn ? on(r[name]) : g.on }; if (JSON.stringify(g) === JSON.stringify(w)) ok++; else miss.push(`${name}: ${JSON.stringify(g)}, oracle ${JSON.stringify(w)}`); } };
  const both = (r, name, wantOn) => at([[r, name], [r, `${name} again`]], wantOn);
  pinBtn(); typed('5vh'); both(U, 'U top 5vh');
  pick('center'); typed('3vh'); both(U, 'U center 3vh');
  pick('remove'); both(U, 'U removed');
  pinBtn(); both(U, 'U pinned again'); both(R, 'R pinned again A', true);
  pick('center'); both(U, 'U center again');
  pick('top'); both(U, 'U top again'); both(R, 'R top before remove B', true);
  pick('remove'); pinBtn(); both(R, 'R pinned again B', true);
  add('U4: Remove Pin closes, Pin puts it back, 18 reads', ok === n && n === 18, `${ok} of ${n}; ${miss.join('; ')}`);
}

// The shared Design tab (CAP-DESIGNTAB-QUOTE.json, -TEXT.json, -SHAPE2.json, -EFFECTS.json, -EFFECTS2.json): its rows and lines
// where the oracle's are, a chevron after Blend Mode's Normal, and on a Quote only Effects with an Appear list.
{
  const D = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/CAP-DESIGNTAB-${n}.json`, import.meta.url))).reads;
  const tab = () => q(`panel.querySelector('[data-btab="Design"]').click(); await sleep(250); return 'true';`);
  const ours = () => q(`const lab = {}; for (const e of panel.querySelectorAll('.bp-look-rows .sp-label, .bp-look-rows + .bp-thead > span, .bp-trow > .sp-label, .bp-effects > span, .bp-appear > span')) { const r = rel(e); lab[e.textContent.trim()] = r[1] + r[3] / 2; }
    const lines = []; for (const e of panel.querySelectorAll('.bp-look-rows > *, .bp-look-rows > .bp-blend-wrap > .sp-row')) { const r = rel(e); if (getComputedStyle(e).borderBottomWidth === '1px') lines.push([r[1] + r[3] - 1, r[0], r[2]]); }
    const th = panel.querySelector('.bp-look-rows + .bp-thead'); if (th) { const r = rel(th); lines.push([r[1], r[0], r[2]]); }
    const ap = panel.querySelector('.bp-appear'); if (ap) { const r = rel(ap), a = getComputedStyle(ap, '::after'); lines.push([r[1] + r[3] - 1, r[0] + parseFloat(a.left), r[2] - parseFloat(a.left) - parseFloat(a.right)]); }
    const v = panel.querySelector('.bp-blend-value'), vr = rel(v);
    // How far it scrolls without a Quote's Style row (ours), which the oracle's tab has not.
    const qs = panel.querySelector('.bp-q-style'), hide = qs && qs.previousElementSibling?.textContent === 'Style' ? [qs.previousElementSibling, qs] : []; const top0 = panel.scrollTop; for (const e of hide) e.style.display = 'none'; const bare = hide.length ? panel.scrollHeight - panel.clientHeight : null; for (const e of hide) e.style.display = ''; panel.scrollTop = top0;
    return JSON.stringify({ lab, lines, normal: [vr[0] + vr[2], getComputedStyle(v).color], chev: !!panel.querySelector('.bp-blend .bp-chev'), ap: ap && [...rel(ap), getComputedStyle(ap.firstElementChild).color], max: panel.scrollHeight - panel.clientHeight, bare });`);
  const theirs = (looks, left, top, scroll = 0) => {
    const lab = {}, lines = [];
    for (const o of looks) {
      if (o.text && o.box[3] >= 18 && o.box[0] - left < 60 && o.box[1] - top > 55) lab[o.text] = o.box[1] - top + scroll + o.box[3] / 2;
      if (o.box[3] === 1 && o.bg === 'rgb(231, 231, 231)' && o.box[1] - top > 60) lines.push([o.box[1] - top + scroll, o.box[0] - left, o.box[2]]);
    }
    return { lab, lines };
  };
  const same = (got, want, tol = 1) => Object.entries(want.lab).filter(([k, y]) => got.lab[k] == null || Math.abs(got.lab[k] - y) > tol).map(([k, y]) => `${k} ${got.lab[k]} vs ${y}`)
    .concat(want.lines.filter((w) => !got.lines.some((g) => w.every((v, i) => Math.abs(g[i] - v) <= tol))).map((w) => `line ${w}`));
  const Q = D('QUOTE').design, T = D('TEXT').design, E2 = D('EFFECTS2'), E = D('EFFECTS').end;
  await fresh('Quote'); tab();
  const oq = ours(), scroll = Q.looks.find((o) => o.text === 'Opacity').box[1] - E2.open.looks.find((o) => o.text === 'Opacity').box[1];
  const wq = theirs(Q.looks.concat(E2.end.looks.map((o) => ({ ...o, box: [o.box[0], o.box[1] + scroll, o.box[2], o.box[3]] }))), 461, 301);
  const mq = same(oq, wq);
  add(`Design tab, Quote: ${Object.keys(wq.lab).length} labels and ${wq.lines.length} lines where the oracle's are`, !mq.length, mq.join('; '));
  const n = Q.looks.find((o) => o.text === 'Normal');
  add('Design tab: Normal ends where the oracle\'s does, its colour, then a chevron', near(oq.normal[0], n.box[0] + n.box[2] - 461, 1) && oq.normal[1] === n.color && oq.chev, JSON.stringify(oq.normal));
  const ab = E.controls.find((c) => c.label === 'Appear').box, at = E2.end.looks.find((o) => o.text === 'Appear');
  add('Design tab, Quote: the Appear row\'s box and grey label', !!oq.ap && [ab[0] - 461, ab[1] - 301 + scroll, ab[2], ab[3]].every((v, i) => near(oq.ap[i], v, 1)) && oq.ap[4] === at.color, JSON.stringify(oq.ap));
  // Our Style row (#951) stays on the Design tab, under the oracle's rows, a departure from the oracle kept on purpose (lead,
  // 2026-12-01): so the tab scrolls as far as the oracle's with that row left out, and that row's depth further.
  add('Design tab, Quote: scrolls as far as the oracle\'s, and our Style row further', oq.bare != null && near(oq.bare, scroll, 1) && oq.max > oq.bare + 20, `${oq.max} (${oq.bare} without Style) vs ${scroll}`);
  const opts = E2.open.controls.filter((c) => c.role === 'option');
  const l = q(`const a = panel.querySelector('[data-appear]'); if (!a) return JSON.stringify({ shown: false, opts: [] }); a.scrollIntoView({ block: 'nearest' }); await sleep(150); const r = a.getBoundingClientRect(); a.click(); await sleep(250); return JSON.stringify({ shown: !pop.hidden, opts: [...pop.querySelectorAll('[data-appear-opt]')].map((o) => [o.textContent, ...box(o, r)]), cur: pop.querySelector('.is-cur')?.textContent });`);
  const wl = opts.map((o) => [o.label, o.box[0] - ab[0], o.box[1] - ab[1], o.box[2]]);
  add('Design tab, Quote: Appear opens its 6 options over the row, Site Default on', l.shown && l.cur === 'Site Default' && l.opts.length === wl.length && wl.every((w, i) => l.opts[i][0] === w[0] && near(l.opts[i][1], w[1], 1) && near(l.opts[i][2], w[2], 1) && near(l.opts[i][3], w[3], 1)), JSON.stringify(l.opts.map((o) => o.slice(0, 3))));
  // Low in a 700 tall window the list moves up, its foot 11 above the window's: Site Default at 413, Reveal at 638 (CAP-T12APPEARLOW.json).
  {
    const low = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12APPEARLOW.json', import.meta.url), 'utf8')).reads.list.controls.filter((c) => c.role === 'option').map((c) => Math.round(c.box[1]));
    q(`if (!pop.hidden) panel.querySelector('[data-appear]').click(); await sleep(200); return 'true';`);
    viewport(S, 1600, 700); await pause(500);
    const lo = q(`const a = panel.querySelector('[data-appear]'); a.scrollIntoView({ block: 'end' }); await sleep(150); const r = a.getBoundingClientRect(); a.click(); await sleep(250); return JSON.stringify({ row: Math.round(r.top), tops: [...pop.querySelectorAll('[data-appear-opt]')].map((o) => Math.round(o.getBoundingClientRect().top)) });`);
    add('Design tab, Quote: low in a 700 tall window the Appear list moves up as read', lo.row > 433 && lo.tops.length === 6 && nearAll([lo.tops[0], lo.tops[5]], [low[0], low[5]], 1), JSON.stringify(lo));
    viewport(S, 1600, 1000); await pause(500);
    q(`if (pop.hidden || !pop.querySelector('[data-appear-opt]')) { panel.querySelector('[data-appear]').click(); await sleep(250); } return 'true';`);
  }
  const pk = q(`if (!pop.querySelector('[data-appear-opt]')) return JSON.stringify(null); pop.querySelector('[data-appear-opt="Fade In"]').click(); await sleep(200); const b = fe.model.sections[1].blocks.at(-1), a = b.appear; panel.querySelector('[data-appear]').click(); await sleep(200); const cur = pop.querySelector('.is-cur')?.textContent; pop.querySelector('[data-appear-opt="Fade In"]').click(); await sleep(150); fe.undo(); await sleep(250); return JSON.stringify({ a, cur, after: fe.model.sections[1].blocks.at(-1).appear ?? null });`);
  add('Design tab, Quote: a pick is kept on the block and is one undo step', pk?.a === 'Fade In' && pk.cur === 'Fade In' && pk.after === null, JSON.stringify(pk));
  // A pick plays its effect once on the quote in the editor (CAP-T12QUOTEAPPEAR4.json, its press time; CAP-T12QUOTEAPPEAR3.json
  // agrees): opacity and move or scale at 200, 400, 700, 900, 1100 and 1400 ms after the press, as read.
  const AQ = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12QUOTEAPPEAR4.json', import.meta.url))).reads;
  const pose = (m, o) => { const v = /matrix\(([^)]+)\)/.exec(m || ''), n = v ? v[1].split(',').map(Number) : [1, 0, 0, 1, 0, 0]; return [Number(o), n[0], n[4], n[5]]; };
  const atT = (fr, t) => { let best = null; for (const f of fr) if (f[0] <= t) best = f; return best ? best[1] : [1, 1, 0, 0]; };
  const TIMES = [200, 400, 700, 900, 1100, 1400];
  const bid = q(`return JSON.stringify(fe.model.sections[1].blocks.at(-1).id);`);
  for (const v of ['Slide Up', 'Focus In', 'Reveal', 'Fade In', 'None']) {
    const r = AQ[v], them = r.frames.map(([t, on]) => { const f = on.find((o) => o[0].startsWith('FIGURE')); return [t - r.down, f ? pose(f[1], f[2]) : [1, 1, 0, 0]]; });
    const mine = q(`if (pop.hidden || !pop.querySelector('[data-appear-opt]')) { panel.querySelector('[data-appear]').click(); await sleep(250); } const o = pop.querySelector('[data-appear-opt="${v}"]'); const out = [], t0 = performance.now(); let on = true; const tick = () => { const f = block('${bid}')?.querySelector('.sqs-quote-block-contents'); if (f) { const c = W.getComputedStyle(f); out.push([Math.round(performance.now() - t0), c.transform, c.opacity]); } if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); o.click(); await sleep(1800); on = false; return JSON.stringify(out);`).map(([t, m, o]) => [t, pose(m, o)]);
    const bad = TIMES.filter((t) => { const a = atT(mine, t), b = atT(them, t); return Math.abs(a[0] - b[0]) > 0.08 || Math.abs(a[1] - b[1]) > 0.01 || Math.abs(a[2] - b[2]) > 2 || Math.abs(a[3] - b[3]) > 2; }).map((t) => `${t}: ${atT(mine, t).map((x) => Math.round(x * 100) / 100)} vs ${atT(them, t).map((x) => Math.round(x * 100) / 100)}`);
    add(`Design tab, Quote: Appear ${v} plays on the quote as read`, !bad.length, bad.join('; '));
  }
  // After a pick the row shows its value (CAP-T12APPEARROW.json rowShots, two shots, the mouse off the row): grey fill 3px round,
  // no line, dark label, the value ending where theirs does in #3e3e3e, a grey chevron centred where theirs is.
  const RS = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12APPEARROW.json', import.meta.url))).rowShots;
  const row = q(`if (pop.hidden || !pop.querySelector('[data-appear-opt]')) { panel.querySelector('[data-appear]').click(); await sleep(250); } pop.querySelector('[data-appear-opt="Slide Up"]').click(); await sleep(400); const a = panel.querySelector('[data-appear]'), r = a.getBoundingClientRect(), s = getComputedStyle(a), v = a.querySelector('.bp-appear-v'), c = v?.querySelector('svg path'); if (!v || !c) return JSON.stringify({ v: false }); const g = document.createRange(); g.selectNodeContents(v.firstChild); const t = g.getBoundingClientRect(), p = c.getBoundingClientRect(); return JSON.stringify({ v: v.firstChild.textContent, bg: s.backgroundColor, rad: s.borderTopLeftRadius, line: getComputedStyle(a, '::after').content, lab: getComputedStyle(a.firstElementChild).color, vc: getComputedStyle(v).color, cc: getComputedStyle(v.querySelector('svg')).color, vr: r.right - t.right, cx: r.right - (p.left + p.width / 2), cy: p.top + p.height / 2 - r.top });`);
  const rgb = (a) => `rgb(${a.join(', ')})`, rb = [472, 733, 298, 46];
  const want = { vr: rb[0] + rb[2] - (RS.value['Slide Up'].box[1] + 1), cx: rb[0] + rb[2] - (RS.chevron.box[0] + RS.chevron.box[1] + 1) / 2, cy: (RS.chevron.box[2] + RS.chevron.box[3] + 1) / 2 - rb[1] };
  add('Design tab, Quote: after a pick the Appear row shows its value as the oracle\'s does', row.v === 'Slide Up' && row.bg === rgb(RS.fill.color) && row.rad === '3px' && row.line === 'none' && row.lab === rgb(RS.label.darkest) && row.vc === rgb(RS.value.darkest) && row.cc === rgb(RS.chevron.darkest)
    && near(row.vr, want.vr, 1.5) && near(row.cx, want.cx, 1.5) && near(row.cy, want.cy, 1.5), JSON.stringify({ row, want }));
  // The fill and the hidden line are the focus's (CAP-T12FILL-A.json, -B): a Tab off clears them and keeps the value and the dark
  // label; Site Default picked shows as a value, focused with the fill.
  const FL = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12FILL-A.json', import.meta.url))).reads;
  const fillOf = (r) => { const f = r.looks.find((x) => x.tag === 'div' && x.box[2] > 280 && x.box[3] > 40); const l = r.looks.find((x) => x.tag === 'div' && x.box[3] === 1); const lab = r.looks.find((x) => x.text === 'Appear'); const v = r.looks.find((x) => x.tag === 'span' && x.text && x.text !== 'Appear'); return { fill: f ? f.bg : 'none', line: !!l, lab: lab.color, v: v?.text }; };
  const rowNow = () => q(`const a = panel.querySelector('[data-appear]'), s = getComputedStyle(a), v = a.querySelector('.bp-appear-v'); return JSON.stringify({ focused: document.activeElement === a, fill: s.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'none' : s.backgroundColor, line: getComputedStyle(a, '::after').content !== 'none', lab: getComputedStyle(a.firstElementChild).color, v: v?.firstChild.textContent });`);
  const sameRow = (o, w) => o.fill === w.fill && o.line === w.line && o.lab === w.lab && o.v === w.v;
  let fo = rowNow(), fw = fillOf(FL['2 slide up, focused']);
  add('Appear after a pick: the row keeps the focus, with the fill', fo.focused && sameRow(fo, fw), JSON.stringify({ fo, fw }));
  q(`panel.querySelector('[data-appear]').blur(); await sleep(150); return 'true';`);
  fo = rowNow(); fw = fillOf(FL['3 slide up, tabbed off']);
  add('Appear focus off: no fill, the line back, the value and dark label kept', sameRow(fo, fw), JSON.stringify({ fo, fw }));
  q(`panel.querySelector('[data-appear]').click(); await sleep(250); pop.querySelector('[data-appear-opt="Site Default"]').click(); await sleep(400); return 'true';`);
  fo = rowNow(); fw = fillOf(FL['4 site default, focused']);
  add('Appear Site Default picked: shown as a value, focused with the fill', fo.focused && sameRow(fo, fw), JSON.stringify({ fo, fw }));
  await fresh('Text'); q(`document.body.click(); await sleep(150); return 'true';`);
  const tid = q(`return JSON.stringify(fe.model.sections[1].blocks.at(-1).id);`);
  q(`fe.select(fe.model.sections[1].id, '${tid}'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`); tab();
  const ot = ours(), wt = theirs(T.looks, 578, 301), mt = same(ot, wt);
  add(`Design tab, Text: ${Object.keys(wt.lab).length} labels and ${wt.lines.length} lines where the oracle's are, no Effects`, !mt.length && !ot.ap && !ot.lab.Effects, mt.join('; ') + (ot.ap ? ' Appear shown' : ''));
  await fresh('Shape'); tab();
  add('Design tab, Shape: a chevron after Normal, no Effects', q(`return JSON.stringify(!!panel.querySelector('.bp-blend .bp-chev') && !panel.querySelector('.bp-appear, .bp-effects'));`), 'not');
  // The tab names, block and section panel alike (CAP-DESIGNTAB-QUOTE.json, CAP-SECTIONTABS.json): text 18.5 below the row's top, the rest in rgb(102).
  const names = (id) => q(`const p = document.getElementById('${id}'), row = p.querySelector('.sp-tabs').getBoundingClientRect(); return JSON.stringify([...p.querySelectorAll('.sp-tab')].map((t) => { const r = t.getBoundingClientRect(), c = getComputedStyle(t), n = (k) => parseFloat(c[k]); const top = r.top + n('paddingTop') + n('borderTopWidth'), bottom = r.bottom - n('paddingBottom') - n('borderBottomWidth'); return [t.textContent, Math.round(((top + bottom) / 2 - row.top) * 10) / 10, c.color]; }));`); // the middle of each name's line
  const wantTabs = (looks, tabs) => tabs.map((c) => { const sp = looks.find((o) => o.tag === 'span' && o.text === c.label); return [c.label, sp.box[1] + sp.box[3] / 2 - c.box[1], sp.color]; });
  const tabsOk = (got, want) => got.length > 1 && got.every(([l, y, c]) => { const w = want.find((x) => x[0] === l); return w && near(y, w[1], 0.5) && c === w[2]; });
  const QT = Q.controls.filter((c) => c.role === 'tab' && c.box[3] === 55), bt = names('block-panel'), bw = wantTabs(Q.looks, QT);
  add('Tab names, block panel (a Shape\'s): where the oracle\'s sit, and their colours', tabsOk(bt, bw), JSON.stringify(bt));
  const ST = JSON.parse(readFileSync(new URL('../parity/findings/CAP-SECTIONTABS.json', import.meta.url))).reads.tabs;
  const spot = q(`fe.select(null); await sleep(150); const f = document.getElementById('site-frame'), sec = f.contentDocument.querySelectorAll('.page-section')[1]; sec.scrollIntoView(); await sleep(250); const r = sec.getBoundingClientRect(), o = f.getBoundingClientRect(); return JSON.stringify([o.left + r.right - 150, o.top + Math.max(r.top, 0) + 60]);`);
  mouse(S, 'move', spot[0] - 40, spot[1] + 40); await pause(150); mouse(S, 'move', spot[0], spot[1]); await pause(400);
  q(`document.querySelector('[data-sc="edit"]').click(); await sleep(400); return 'true';`);
  const st = names('section-panel'), sw = wantTabs(ST.looks, ST.controls.filter((c) => c.role === 'tab'));
  add('Tab names, section panel: where the oracle\'s sit, and their colours', st.length === sw.length && tabsOk(st, sw), JSON.stringify(st));
}

// A Social Links address that is one post, a search or a share link, not a profile (social-profile.js, ours).
{
  const { profileProblem } = await import('../app/src/social-profile.js');
  const ig = profileProblem('https://www.instagram.com/p/Cx1/');
  add('Social profile: a post, a share link, a profile and an email', JSON.stringify(profileProblem('https://x.com/bakery/status/123')) === JSON.stringify({ kind: 'post', profile: 'https://x.com/bakery' })
    && ig?.kind === 'post' && ig.profile === null && profileProblem('https://www.facebook.com/sharer/sharer.php?u=a')?.kind === 'share'
    && profileProblem('https://x.com/bakery') === null && profileProblem('mailto:a@b.c') === null, JSON.stringify(ig));
}
// Layers' Filter box finds a block by what it holds (layers-words.js, ours): its words, a Button's label and link.
{
  const { blockHay, hitLine } = await import('../app/src/layers-words.js');
  const { matchRow } = await import('../app/src/layers-filter.js');
  const hay = blockHay({ type: 'button', label: 'Book', href: '/booking' }).toLowerCase();
  add('Layers words: rows found by what their blocks hold, marked', matchRow({ label: 'Text', type: 'text', hay: 'see our opening hours below' }, ['opening', 'hours'])
    && !matchRow({ label: 'Text', type: 'text' }, ['opening']) && hay.includes('book') && hay.includes('/booking')
    && hitLine('see our opening hours below', ['hours']).includes('<mark>hours</mark>') && hitLine('see our opening hours below', ['menu']) === '', hay);
}
// Favourites in Add Block (block-favs.js, ours): a star toggles a type, eight at most, drawn as its own group first.
{
  const { toggleFav, favGroupHtml, favBlocks } = await import('../app/src/block-favs.js');
  const eight = ['Text', 'Image', 'Button', 'Video', 'Form', 'Shape', 'Line', 'Map'], ninth = toggleFav(eight, 'Quote');
  const group = favGroupHtml(['Map'], ['Line', 'Map', 'Text'], (n) => n.join());
  add('add block favourites', toggleFav([], 'Line').join() === 'Line' && toggleFav(['Line', 'Map'], 'Line').join() === 'Map'
    && ninth.length === 8 && ninth.at(-1) === 'Quote' && group.replace(/<[^>]+>/g, '').startsWith('Favourites') && group.includes('Map')
    && favGroupHtml([], ['Map'], (n) => n.join()) === '' && favBlocks({ getItem() { throw new Error('no storage'); } }).length === 0, JSON.stringify({ ninth, group }));
}
// The hidden-blocks list (hidden-list.js, ours): the blocks hidden in a view by section, counted, each row with Display Block.
{
  const { hiddenGroups, hiddenCount, hiddenListHtml } = await import('../app/src/hidden-list.js');
  const at = [1, 1, 2, 4];
  const two = (mobileText) => [
    { id: 's1', name: 'Hero', blocks: [{ id: 'b1', type: 'button', layout: { desktop: { area: at, hidden: true }, mobile: { area: at } } },
      { id: 'b2', type: 'text', layout: { desktop: { area: at }, mobile: { area: at, hidden: mobileText } } }] },
    { id: 's2', blocks: [{ id: 'b3', type: 'text', layout: { desktop: { area: at }, mobile: { area: at } } }] }];
  const name = (sid, bid) => ({ b1: 'Button', b2: 'Text', b3: 'Text' })[bid];
  const desk = hiddenGroups(two(false), 'desktop', name), mob = hiddenGroups(two(true), 'mobile', name), html = hiddenListHtml(desk);
  add('hidden list', desk.length === 1 && desk[0].sid === 's1' && desk[0].title === 'Hero' && desk[0].rows.length === 1 && desk[0].rows[0].bid === 'b1'
    && mob.length === 1 && mob[0].rows.map((r) => r.bid).join() === 'b2' && hiddenCount(desk) === 1 && hiddenCount([]) === 0
    && (html.match(/>Display Block</g) || []).length === 1 && html.includes('role="menu"') && html.includes('Hero · Button'), JSON.stringify({ desk, mob }));
}
// The Undo history's This block switch (history-block.js, ours): the stack places whose kept selection held the block.
{
  const { stepsWith, blockSwitchHtml } = await import('../app/src/history-block.js');
  const sels = [{ before: { sid: 's', ids: ['a'] }, after: { sid: 's', ids: ['a'] } }, null, { before: { sid: 's', ids: ['b'] }, after: { sid: 's', ids: ['a', 'b'] } }];
  const sw = blockSwitchHtml(true, 'Button');
  add('undo this block', stepsWith(sels, 'a').join() === '0,2' && stepsWith(sels, 'c').length === 0
    && sw.includes('role="switch"') && sw.includes('aria-checked="true"') && sw.includes('This block'), JSON.stringify({ a: stepsWith(sels, 'a'), sw }));
}
// Q shows the page's QR code on screen (qr-show.js, ours): the script parses as source and rides on CODE_COPY_SCRIPT, the ?
// sheet's Page group names Q, and on page.html?saved a real Q opens a dialog with one svg path and the page's address; Escape closes it.
{
  const { QR_SHOW_SCRIPT } = await import('../app/src/qr-show.js');
  const { CODE_COPY_SCRIPT } = await import('../app/src/code-copy.js');
  const { PAGE_KEY_GROUPS } = await import('../app/src/page-keys.js');
  const qrParses = (() => { try { new Function(QR_SHOW_SCRIPT); return QR_SHOW_SCRIPT.includes('qrMatrix'); } catch { return false; } })();
  add('QR on screen: script parses and holds qrMatrix', qrParses);
  add('QR on screen: CODE_COPY_SCRIPT holds bindQrShow', CODE_COPY_SCRIPT.includes('bindQrShow'));
  add('QR on screen: the ? sheet names Q', PAGE_KEY_GROUPS.find((g) => g.name === 'Page').rows.some((r) => r[0] === 'Q'));
  goto(S, `${BASE}/page.html?saved`); await pause(1800);
  const qrRead = () => { const r = evalJs(S, `(() => { const d = document.querySelector('.fe-qr-show [role="dialog"]'); return JSON.stringify({ open: !!d, svgs: d ? d.querySelectorAll('svg').length : 0, path: !!d?.querySelector('svg path[d^="M"]'), named: d?.querySelector('[role="img"]')?.getAttribute('aria-label') ?? null, text: d?.querySelector('.fe-qr-show-address')?.textContent ?? null, want: location.origin + location.pathname }); })()`); return typeof r === 'string' ? JSON.parse(r) : r; };
  evalJs(S, `(() => { document.activeElement?.blur(); return '1'; })()`);
  browser(S, 'press', 'q'); await pause(250); const qrOpen = qrRead();
  browser(S, 'press', 'Escape'); await pause(250); const qrShut = qrRead();
  add('QR on screen: Q opens a dialog with the code and the address', qrOpen.open && qrOpen.svgs === 1 && qrOpen.path && qrOpen.named === 'QR code of this page' && qrOpen.text === qrOpen.want, JSON.stringify(qrOpen));
  add('QR on screen: Escape closes it', !qrShut.open, JSON.stringify(qrShut));
}
// Share mode (social-share.js, ours): Mode Share this page on a new Social Links block and its X switch off, through the panel.
// The canvas draws the buttons with no address; the published HTML holds Facebook, LinkedIn, Email and Copy link, and no X
// (the two new-tab links end their names with '(opens in a new tab)', new-tab-links.js);
// the site-wide profile list is as it was.
{
  const { shareHref, SOCIAL_SHARE_SCRIPT } = await import('../app/src/social-share.js');
  const li = shareHref('linkedin', 'https://a.b/c', 'T');
  add('share mode: LinkedIn share address', li === 'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fa.b%2Fc', li);
  add('share mode: page script parses', (() => { try { new Function(SOCIAL_SHARE_SCRIPT); return SOCIAL_SHARE_SCRIPT.includes('bindShareBar'); } catch { return false; } })());
  ({ id } = await fresh('Social Links'));
  const listBefore = q(`return JSON.stringify(fe.model.socialLinks || null);`);
  await click(`panel.querySelector('[data-soc-mode="share"]')`, 300);
  q(`const x = panel.querySelector('[data-soc-share="x"]'); x.checked = false; x.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); return 'true';`);
  const shared = q(`const f = block('${id}'), b = fe.model.sections[1].blocks.find((o) => o.id === '${id}'); return JSON.stringify({ mode: b.socialMode, off: b.shareOff, canvas: [...f.querySelectorAll('nav [data-share]')].map((e) => [e.dataset.share, e.getAttribute('href')]), list: fe.model.socialLinks || null, switches: panel.querySelectorAll('[data-soc-share]').length });`);
  add('share mode: the panel sets Mode and the X switch', shared.mode === 'share' && JSON.stringify(shared.off) === '["x"]' && shared.switches === 6, JSON.stringify(shared));
  add('share mode: the canvas draws them and they go nowhere', shared.canvas.map((c) => c[0]).join() === 'facebook,linkedin,email,copy,native' && shared.canvas.every((c) => c[1] === null), JSON.stringify(shared.canvas));
  const sec = q(`return JSON.stringify(fe.model.sections[1]);`), pub = renderSection(sec, { sections: [] });
  const labels = [...pub.matchAll(/data-share="(\w+)"[^>]*aria-label="([^"]+)"/g)].map((m) => m[2]);
  add('share mode: published buttons, no X', labels.join() === 'Share on Facebook (opens in a new tab),Share on LinkedIn (opens in a new tab),Share by email,Copy link,Share' && !pub.includes('data-share="x"') && pub.includes('aria-label="Share this page"')
    && pub.includes('href="https://www.facebook.com/sharer/sharer.php?u=" target="_blank"') && /<button type="button"[^>]*data-share="copy"/.test(pub), JSON.stringify(labels));
  add('share mode: the profile list is unchanged', JSON.stringify(shared.list) === JSON.stringify(listBefore), JSON.stringify([listBefore, shared.list]));
  const back = JSON.parse(JSON.stringify(sec)); delete back.blocks.find((o) => o.id === id).socialMode;
  const prof = renderSection(back, { sections: [] });
  add('share mode: Profiles draws the list again', prof.includes('aria-label="Social links"') && !prof.includes('data-share='), prof.slice(0, 200));
}
// Scout 9: Social Links' names and the headings' '#' as a visitor meets them, at 1440 and 390 (scripts/lib/scout9-visitors.mjs).
await socialRows({ S, add });
await headingLinkRows({ S, add });
writeFileSync(new URL('../parity/t11-check.json', import.meta.url), JSON.stringify({ pass, total, results }, null, 2) + '\n');
console.log(`\nT11: ${pass}/${total}`);
process.exit(pass === total && total > 0 ? 0 : 1);
