// T4: what the importer takes from an image on a page, against parity/findings/IMAGEIMPORT.json.
// Writes parity/image-import-check.json. Usage: npm run image-import-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { near } from './lib/near.mjs';
import { imageContent } from './lib/image-read.mjs';
const CASES = 117; // the rows image-import-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/IMAGEIMPORT.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; results.push({ what, ok }); console.log(`${what.padEnd(48)} ${ok ? 'match' : `DIFF ${detail}`}`); };

// The read gives the fields a block keeps.
const P = F.probe;
const lit = imageContent(P.overlayMultiplyLightboxFocal);
add('Overlay on, with its blend', lit.overlay === true && lit.overlayBlend === 'multiply' && !lit.overlayColor, JSON.stringify(lit));
add('Lightbox, and no link beside it', lit.lightbox === true && !lit.lightboxTheme && !lit.href, JSON.stringify(lit));
add('The focal point', near(lit.focal, [0.2963, 0.6961], 0.001), JSON.stringify(lit.focal));
add('Fill keeps no mode', !lit.mode, lit.mode);
const shape = imageContent(P.shape), wide = imageContent(P.shapeStretched), link = imageContent(P.link);
add('Circle is the plain Shape, square', shape.mode === 'shape' && !shape.imageShape && shape.shapeRatio === 1 && !shape.stretch, JSON.stringify(shape));
add('Stretch on Shape has no fixed box', wide.mode === 'shape' && wide.stretch === true && !wide.shapeRatio, JSON.stringify(wide));
add('A link', link.href === '/services' && !link.newTab, JSON.stringify(link));
const off = imageContent({ ...P.shape, mask: null, overlay: { opacity: '0', color: 'rgba(1, 2, 3, 0.5)', blend: 'screen' } });
add('Overlay off keeps its color and blend', !off.overlay && off.overlayColor === 'rgba(1, 2, 3, 0.5)' && off.overlayBlend === 'screen', JSON.stringify(off));
add('A plain image keeps no overlay', !imageContent({ ...P.shape, mask: null }).overlayColor);
add('Four corners from the computed radius', JSON.stringify(imageContent({ ...P.shape, radius: '1px 2px 3px' }).corners) === '[1,2,3,2]');
let threw = false;
try { imageContent({ ...P.shape, mask: 'not-a-shape' }); } catch { threw = true; }
add('An unknown shape stops the import', threw);

// Ours, not on the oracle: a PNG dropped from the computer on section 1 adds an Image block at the cell under the
// drop, holding the picture, selected, one undo step; a file over 20 MB adds nothing (app/src/picture-drop.js).
viewport(S, 1242, 923);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1600);
const dropped = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await sleep(350);
  const d = document.getElementById('site-frame').contentDocument, grid = () => d.querySelectorAll('.page-section')[1].querySelector('.fluid-engine'); grid().scrollIntoView(); await sleep(200);
  const m = fe.measure(s.id), x = m.colStart[4] + 3, y = m.r.top + m.rows[0] + m.rg + 3;
  const drop = async (file) => { const g = grid(), dt = new DataTransfer(); dt.items.add(file); const over = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y }); g.dispatchEvent(over); g.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y })); await sleep(700); return over.defaultPrevented; };
  const c = document.createElement('canvas'); c.width = 40; c.height = 20; const g = c.getContext('2d'); g.fillStyle = '#0a0'; g.fillRect(0, 0, 40, 20);
  const blob = await new Promise((res) => c.toBlob(res, 'image/png')), depth = fe.undoDepth, out = {};
  out.taken = await drop(new File([blob], 'green.png', { type: 'image/png' }));
  const b = fe.model.sections[1].blocks.find((o) => o.type === 'image');
  out.src = (b?.src || '').slice(0, 10); out.area = b?.layout.desktop.area; out.aspect = b?.aspect; out.empty = !!b?.empty; out.steps = fe.undoDepth - depth;
  out.selected = d.querySelector('.fe-block[data-block-id="' + b?.id + '"]')?.dataset.isSelected === 'true';
  out.drawn = !!d.querySelector('.fe-block[data-block-id="' + b?.id + '"] img');
  const src0 = b?.src; document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300); const P = document.getElementById('block-panel'); P.querySelector('[data-btab="Content"]')?.click(); await sleep(150);
  const inp = P.querySelector('[data-image-file]'); out.replaceBox = !!inp;
  if (inp) { const big = new DataTransfer(); big.items.add(new File([new Uint8Array(21 * 1024 * 1024)], 'big.png', { type: 'image/png' })); inp.files = big.files; inp.dispatchEvent(new Event('change', { bubbles: true })); await sleep(700); }
  out.replaceNote = (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0]; out.replaceKept = fe.model.sections[1].blocks.find((o) => o.id === b?.id)?.src === src0 && fe.undoDepth - depth === 1;
  fe.undo(); await sleep(250); out.undone = fe.model.sections[1].blocks.length === 0;
  out.bigTaken = await drop(new File([new Uint8Array(21 * 1024 * 1024)], 'big.png', { type: 'image/png' }));
  out.bigAdded = fe.model.sections[1].blocks.length; out.bigSteps = fe.undoDepth - depth;
  return JSON.stringify(out); })()`);
add('A dropped picture file is taken by the section', dropped.taken === true, JSON.stringify(dropped));
add('It adds an Image block holding the picture', dropped.src === 'data:image' && dropped.aspect === 2 && !dropped.empty && dropped.drawn, JSON.stringify(dropped));
add('At the cell under the drop, 6 by 6', JSON.stringify(dropped.area) === '[2,5,8,11]', JSON.stringify(dropped.area));
add('Selected, one undo step', dropped.selected && dropped.steps === 1 && dropped.undone, JSON.stringify(dropped));
add('Replace with a 21 MB picture is refused with its note', dropped.replaceBox && dropped.replaceNote === 'That picture is over 20 MB' && dropped.replaceKept, JSON.stringify([dropped.replaceBox, dropped.replaceNote, dropped.replaceKept]));
add('A file over 20 MB adds nothing', dropped.bigAdded === 0 && dropped.bigSteps === 0, JSON.stringify(dropped));

// Ours, not on the oracle: three PNG files dropped at once on the blank section add three Image blocks in a row, left
// to right without overlap, selected together, one undo step; a .txt among them is skipped and named (picture-drop.js dropMany).
const batch = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const s = fe.model.sections[1];
  const d = document.getElementById('site-frame').contentDocument, grid = d.querySelectorAll('.page-section')[1].querySelector('.fluid-engine'); await sleep(200);
  const m = fe.measure(s.id), x = m.colStart[4] + 3, y = m.r.top + m.rows[0] + m.rg + 3;
  const png = async (color) => { const c = document.createElement('canvas'); c.width = 30; c.height = 30; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 30, 30); return new Promise((res) => c.toBlob(res, 'image/png')); };
  const files = [new File([await png('#a00')], 'a.png', { type: 'image/png' }), new File([await png('#0a0')], 'b.png', { type: 'image/png' }), new File(['words'], 'notes.txt', { type: 'text/plain' }), new File([await png('#00a')], 'c.png', { type: 'image/png' })];
  const dt = new DataTransfer(); for (const f of files) dt.items.add(f);
  const n0 = fe.model.sections[1].blocks.length, depth = fe.undoDepth, out = { n0 };
  grid.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y }));
  grid.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y })); await sleep(1000);
  const imgs = fe.model.sections[1].blocks.filter((o) => o.type === 'image').sort((p, q) => p.layout.desktop.area[1] - q.layout.desktop.area[1]);
  out.count = imgs.length; out.names = imgs.map((o) => o.filename); out.areas = imgs.map((o) => o.layout.desktop.area); out.steps = fe.undoDepth - depth;
  out.selected = d.querySelectorAll('.page-section')[1].querySelectorAll('.fe-indicator.is-member').length; out.group = !!d.querySelector('.fe-indicator.is-group');
  out.note = (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0];
  fe.undo(); await sleep(250); out.undone = fe.model.sections[1].blocks.length === n0;
  return JSON.stringify(out); })()`);
const apart = (a, b) => !(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]);
const cols = (batch.areas || []).map((a) => a[1]);
add('Three dropped pictures add three Image blocks', batch.n0 === 0 && batch.count === 3 && JSON.stringify(batch.names) === '["a.png","b.png","c.png"]', JSON.stringify(batch));
add('Their areas do not overlap, left to right', batch.count === 3 && batch.areas.every((a, i) => batch.areas.slice(i + 1).every((b) => apart(a, b))) && cols[0] < cols[1] && cols[1] < cols[2], JSON.stringify(batch.areas));
add('Selected together, one undo step, undone at once', batch.selected === 3 && batch.group && batch.steps === 1 && batch.undone, JSON.stringify(batch));
add('The skipped file is named in the note', batch.note === '3 added, notes.txt is not a picture', JSON.stringify(batch.note));

// Ours, not on the oracle: a .md file dropped on the demo's first section at row 4, line 3 adds a Text there with its
// heading and paragraph; a .txt pair adds two Texts in one undo step; a 2 MB .txt adds nothing, named in the note (text-drop.js).
const texts = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const s = fe.model.sections[0];
  const d = document.getElementById('site-frame').contentDocument; d.querySelectorAll('.page-section')[0].scrollIntoView(); await sleep(300);
  const m = fe.measure(s.id), x = m.colStart[2] + 3, y = m.r.top + m.rows[0] + m.rows[1] + m.rows[2] + 3 * m.rg + 3;
  const drop = async (files) => { const grid = d.querySelectorAll('.page-section')[0].querySelector('.fluid-engine'), ids = fe.model.sections[0].blocks.map((o) => o.id), depth = fe.undoDepth, dt = new DataTransfer(); for (const f of files) dt.items.add(f);
    grid.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y }));
    grid.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y })); await sleep(700);
    const added = fe.model.sections[0].blocks.filter((o) => !ids.includes(o.id));
    const r = { added: added.length, types: added.map((o) => o.type), htmls: added.map((o) => o.html), areas: added.map((o) => o.layout.desktop.area), steps: fe.undoDepth - depth, note: (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0] };
    if (r.steps) { fe.undo(); await sleep(250); r.undone = fe.model.sections[0].blocks.length === ids.length; }
    return r; };
  const out = {};
  out.md = await drop([new File(['# Hi\\n\\nThere'], 'notes.md', { type: 'text/markdown' })]);
  out.pair = await drop([new File(['one\\ntwo'], 'a.txt', { type: 'text/plain' }), new File(['three'], 'b.txt', { type: 'text/plain' })]);
  out.big = await drop([new File([new Uint8Array(2 * 1024 * 1024).fill(97)], 'big.txt', { type: 'text/plain' })]);
  return JSON.stringify(out); })()`);
const mdHtml = texts.md?.htmls?.[0] || '', mdArea = texts.md?.areas?.[0] || [];
add('A dropped .md adds one Text', texts.md?.added === 1 && texts.md.types[0] === 'text' && texts.md.steps === 1 && texts.md.undone, JSON.stringify(texts.md));
add('Its html has an h1 Hi and a p There', /<h1[^>]*>Hi<\/h1>/.test(mdHtml) && /<p[^>]*>There<\/p>/.test(mdHtml), mdHtml);
add('Its desktop area starts at 4/3', mdArea[0] === 4 && mdArea[1] === 3, JSON.stringify(mdArea));
add('Two .txt files add two Texts in one undo step', texts.pair?.added === 2 && texts.pair.types.every((t) => t === 'text') && texts.pair.steps === 1 && texts.pair.undone && /one<\/p><p[^>]*>two/.test(texts.pair.htmls[0] || ''), JSON.stringify(texts.pair));
add('A 2 MB .txt adds nothing, named in the note', texts.big?.added === 0 && texts.big.steps === 0 && texts.big.note.includes('big.txt'), JSON.stringify(texts.big));

// Ours, not on the oracle: a picture dropped on an Image block replaces its picture in place, as Replace in its
// panel does: no block added, the same area, outlined while dragged over, selected, one undo step (picture-drop.js).
const swap = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const s = fe.model.sections[1];
  const d = document.getElementById('site-frame').contentDocument, grid = d.querySelectorAll('.page-section')[1].querySelector('.fluid-engine'); await sleep(200);
  const m = fe.measure(s.id), x = m.colStart[4] + 3, y = m.r.top + m.rows[0] + m.rg + 3;
  const png = async (color) => { const c = document.createElement('canvas'); c.width = 40; c.height = 20; const g = c.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, 40, 20); return new Promise((res) => c.toBlob(res, 'image/png')); };
  const drop = async (el, file, px, py) => { const dt = new DataTransfer(); dt.items.add(file); el.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: px, clientY: py })); const ring = !!d.querySelectorAll('.page-section')[1].querySelector('.fe-indicator.is-hover'); el.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: px, clientY: py })); await sleep(700); return ring; };
  await drop(grid, new File([await png('#0a0')], 'a.png', { type: 'image/png' }), x, y);
  const a = fe.model.sections[1].blocks.find((o) => o.type === 'image'), out = { made: !!a };
  if (!a) return JSON.stringify(out);
  const srcA = a.src, areaA = JSON.stringify(a.layout.desktop.area), n0 = fe.model.sections[1].blocks.length, depth = fe.undoDepth;
  fe.select?.(null); await sleep(100);
  const el = d.querySelector('.fe-block[data-block-id="' + a.id + '"]'), r = el.getBoundingClientRect();
  out.ring = await drop(el, new File([await png('#a00')], 'b.png', { type: 'image/png' }), r.left + r.width / 2, r.top + r.height / 2);
  const b = fe.model.sections[1].blocks.find((o) => o.id === a.id);
  out.count = fe.model.sections[1].blocks.length - n0; out.changed = !!b && b.src !== srcA && b.filename === 'b.png'; out.sameArea = JSON.stringify(b?.layout.desktop.area) === areaA; out.steps = fe.undoDepth - depth;
  out.selected = d.querySelector('.fe-block[data-block-id="' + a.id + '"]')?.dataset.isSelected === 'true';
  fe.undo(); await sleep(250); out.back = fe.model.sections[1].blocks.find((o) => o.id === a.id)?.src === srcA;
  fe.undo(); await sleep(250); out.cleared = fe.model.sections[1].blocks.length === 0;
  return JSON.stringify(out); })()`);
add('A picture dropped on an Image block replaces it', swap.made && swap.count === 0 && swap.changed && swap.sameArea, JSON.stringify(swap));
add('The Image block is outlined while dragged over', swap.ring === true, JSON.stringify(swap));
add('Replaced in place, selected, one undo step', swap.selected && swap.steps === 1 && swap.back, JSON.stringify(swap));

// Ours, not on the oracle: a picture on the clipboard pasted with a block selected adds an Image block holding it in
// that section, selected, one undo step; a .txt file pastes nothing (app/src/picture-drop.js pastePicture).
const pasted = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  const s = fe.model.sections[0], n0 = s.blocks.length, ids = s.blocks.map((o) => o.id); fe.select(s.id, s.blocks[0].id); await sleep(200); d.activeElement?.blur?.(); document.activeElement?.blur?.();
  const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d'); g.fillStyle = '#a00'; g.fillRect(0, 0, 40, 30);
  const blob = await new Promise((res) => c.toBlob(res, 'image/png'));
  const paste = async (file) => { const dt = new W.DataTransfer(); dt.items.add(file); const ev = new W.ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }); d.body.dispatchEvent(ev); await sleep(700); return ev.defaultPrevented; };
  const depth = fe.undoDepth, out = {};
  out.taken = await paste(new W.File([blob], 'image.png', { type: 'image/png' }));
  const sec = () => fe.model.sections.find((o) => o.id === s.id), b = sec().blocks.find((o) => o.type === 'image' && !ids.includes(o.id));
  out.added = sec().blocks.length - n0; out.type = b?.type; out.src = (b?.src || '').slice(0, 5); out.aspect = b?.aspect; out.steps = fe.undoDepth - depth;
  out.selected = d.querySelector('.fe-block[data-block-id="' + b?.id + '"]')?.dataset.isSelected === 'true';
  fe.undo(); await sleep(250); out.undone = sec().blocks.length === n0;
  const d2 = fe.undoDepth; await paste(new W.File(['some words'], 'notes.txt', { type: 'text/plain' }));
  out.txtAdded = sec().blocks.length - n0; out.txtSteps = fe.undoDepth - d2;
  return JSON.stringify(out); })()`);
add('A pasted picture adds one Image block', pasted.taken === true && pasted.added === 1 && pasted.type === 'image' && /^(data:|blob:)/.test(pasted.src), JSON.stringify(pasted));
add('It keeps the picture\'s 4:3 aspect', Math.abs(pasted.aspect - 4 / 3) < 0.01, JSON.stringify(pasted.aspect));
add('Selected, one undo step', pasted.selected && pasted.steps === 1 && pasted.undone, JSON.stringify(pasted));
add('A pasted .txt file adds nothing', pasted.txtAdded === 0 && pasted.txtSteps === 0, JSON.stringify(pasted));

// Ours, not on the oracle: a link or picture dragged from another tab and dropped on the first section at row 3, line 4
// adds a block there: a picture's address an Image showing it, a YouTube address a Video, any other address a Button
// labelled with the link's words linking there, each one undo step; a javascript: address adds nothing (app/src/link-drop.js).
const linked = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const d = document.getElementById('site-frame').contentDocument;
  const s = fe.model.sections[0]; fe.select(null); d.querySelectorAll('.page-section')[0].scrollIntoView(); await sleep(200);
  const m = fe.measure(s.id), x = m.colStart[3] + 3, y = m.r.top + m.rows[0] + m.rg + m.rows[1] + m.rg + 3;
  const sect = () => fe.model.sections.find((o) => o.id === s.id), out = {};
  const drop = async (data) => { const grid = d.querySelectorAll('.page-section')[0].querySelector('.fluid-engine'), ids = sect().blocks.map((o) => o.id), depth = fe.undoDepth, dt = new DataTransfer(); for (const [k, v] of Object.entries(data)) dt.setData(k, v);
    const over = new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y }); grid.dispatchEvent(over);
    grid.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y })); await sleep(500);
    const added = sect().blocks.filter((o) => !ids.includes(o.id)), b = added[0];
    const got = { taken: over.defaultPrevented, added: added.length, steps: fe.undoDepth - depth, type: b?.type, src: b?.src, videoUrl: b?.videoUrl, label: b?.label, href: b?.href, area: b?.layout.desktop.area.slice(0, 2) };
    if (added.length) { fe.undo(); await sleep(250); got.undone = sect().blocks.length === ids.length; }
    return got; };
  out.image = await drop({ 'text/uri-list': 'https://example.com/a.png' });
  out.video = await drop({ 'text/uri-list': 'https://www.youtube.com/watch?v=abc123' });
  out.button = await drop({ 'text/uri-list': 'https://example.com/shop', 'text/html': '<a href="https://example.com/shop">Shop now</a>' });
  out.bad = await drop({ 'text/uri-list': 'javascript:alert(1)' });
  return JSON.stringify(out); })()`);
const at34 = (g) => JSON.stringify(g.area) === '[3,4]';
add('A dropped picture address adds an Image at 3/4', linked.image.taken && linked.image.added === 1 && linked.image.type === 'image' && linked.image.src === 'https://example.com/a.png' && at34(linked.image) && linked.image.steps === 1 && linked.image.undone, JSON.stringify(linked.image));
add('A dropped YouTube address adds a Video', linked.video.added === 1 && linked.video.type === 'video' && linked.video.videoUrl === 'https://www.youtube.com/watch?v=abc123' && at34(linked.video) && linked.video.steps === 1, JSON.stringify(linked.video));
add('A dropped link adds a Button with its words', linked.button.added === 1 && linked.button.type === 'button' && linked.button.label === 'Shop now' && linked.button.href === 'https://example.com/shop' && at34(linked.button) && linked.button.steps === 1, JSON.stringify(linked.button));
add('A dropped javascript: address adds nothing', linked.bad.added === 0 && linked.bad.steps === 0, JSON.stringify(linked.bad));

// Ours, not on the oracle: 30 large pictures dropped on a blank section still save. Save keeps each in the browser's
// picture store (IndexedDB) and the saved page holds 'store:' references, not the pictures; the editor and page.html?saved
// put them back (app/src/picture-store.js).
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(async () => { localStorage.clear(); await new Promise((res) => { const r = indexedDB.deleteDatabase('fe-pictures'); r.onsuccess = r.onerror = r.onblocked = () => res(); }); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1600);
const many = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.blocks = []; s.rows = { desktop: 40, mobile: 40 }; fe.load(next); await sleep(350);
  const d = document.getElementById('site-frame').contentDocument, sec = d.querySelectorAll('.page-section')[1], grid = sec.querySelector('.fluid-engine'); sec.scrollIntoView(); await sleep(200);
  const m = fe.measure(s.id), x = m.colStart[1] + 3, y = m.r.top + m.rows[0] + m.rg + 3;
  const noise = async (n) => { const c = document.createElement('canvas'); c.width = 200; c.height = 150; const g = c.getContext('2d'), im = g.createImageData(200, 150);
    for (let i = 0; i < im.data.length; i++) im.data[i] = i % 4 === 3 ? 255 : Math.random() * 256;
    g.putImageData(im, 0, 0); const big = document.createElement('canvas'); big.width = 1600; big.height = 1200; big.getContext('2d').drawImage(c, 0, 0, 1600, 1200);
    return new File([await new Promise((res) => big.toBlob(res, 'image/png'))], 'noise-' + n + '.png', { type: 'image/png' }); };
  const dt = new DataTransfer(); for (let n = 0; n < 30; n++) dt.items.add(await noise(n));
  grid.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y }));
  grid.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: x, clientY: y }));
  const imgs = () => fe.model.sections[1].blocks.filter((o) => o.type === 'image' && (o.src || '').startsWith('data:image'));
  for (let t = 0; t < 240 && imgs().length < 30; t++) await sleep(250);
  const out = { added: imgs().length, bytes: imgs().reduce((n, o) => n + o.src.length, 0) };
  await sleep(300); document.getElementById('save').click();
  const log = () => (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0];
  for (let t = 0; t < 240 && !/Saved to this browser|storage/.test(log()); t++) await sleep(250);
  out.note = log();
  const raw = localStorage.getItem('fluid-editor:model:v2') || '';
  out.length = raw.length; out.refs = new Set(raw.match(/store:[0-9a-f]{32}/g) || []).size; out.inline = raw.includes('data:image');
  out.ids = imgs().map((o) => o.id);
  return JSON.stringify(out); })()`);
add('30 large pictures are added', many.added === 30, JSON.stringify({ added: many.added, bytes: many.bytes }));
add('Save keeps them: Saved to this browser', many.note === 'Saved to this browser', JSON.stringify(many.note));
add('The saved page holds store: references, no pictures', many.refs === 30 && many.inline === false && many.length > 0 && many.length < 100000, JSON.stringify({ refs: many.refs, inline: many.inline, length: many.length }));
const shown = (where) => `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const ids = ${JSON.stringify(many.ids || [])};
  const doc = ${where === 'editor' ? "document.getElementById('site-frame').contentDocument" : 'document'};
  const imgOf = (id) => ${where === 'editor' ? `doc.querySelector('.fe-block[data-block-id="' + id + '"] img')` : `doc.getElementById('block-' + id)?.querySelector('img')`};
  for (let t = 0; t < 120 && ids.some((id) => !imgOf(id)); t++) await sleep(250);
  const imgs = ids.map(imgOf).filter(Boolean); for (const i of imgs) i.loading = 'eager';
  await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
  return JSON.stringify({ found: imgs.length, wide: imgs.filter((i) => i.naturalWidth === 1600).length }); })()`;
goto(S, `${BASE}/index.html`); await pause(2500);
const back = evalJs(S, shown('editor'));
add('Reloaded, the editor shows all 30 pictures', many.ids?.length === 30 && back.found === 30 && back.wide === 30, JSON.stringify(back));
goto(S, `${BASE}/page.html?saved`); await pause(2500);
const pub = evalJs(S, shown('page'));
add('page.html?saved draws all 30 pictures', many.ids?.length === 30 && pub.found === 30 && pub.wide === 30, JSON.stringify(pub));
evalJs(S, `(async () => { localStorage.clear(); await new Promise((res) => { const r = indexedDB.deleteDatabase('fe-pictures'); r.onsuccess = r.onerror = r.onblocked = () => res(); }); return 'true'; })()`);

// Every saved image on the oracle, drawn from the imported page at the same frame width.
viewport(S, 1242, 923);
for (const [page, { images }] of Object.entries(F.pages)) {
  goto(S, `${BASE}/page.html?page=${page}`); await pause(1200);
  const seen = evalJs(S, `(() => JSON.stringify(Object.fromEntries(${JSON.stringify(images.map((i) => i.id))}.map((id) => { const b = document.getElementById('block-' + id), c = b?.querySelector('.fluid-image-container'); if (!c) return [id, null]; const fe = b.closest('.fe-block') || b, q = fe.getBoundingClientRect(), r = c.getBoundingClientRect(), cs = getComputedStyle(c); return [id, { block: [q.width, q.height], box: [r.left - q.left, r.top - q.top, r.width, r.height], radius: cs.borderRadius, clip: cs.clipPath, cls: b.className }]; }))))()`);
  for (const im of images) {
    const got = seen[im.id], name = `${page} ${im.id.slice(0, 6)}`, raw = im.raw;
    if (!got) { add(name, false, 'not drawn'); continue; }
    add(`${name} block`, near(got.block, im.block, 1.5), JSON.stringify(got.block));
    add(`${name} picture box`, near(got.box, im.box, 1.5), `${JSON.stringify(got.box)} oracle ${JSON.stringify(im.box)}`);
    add(`${name} corner`, got.radius === raw.radius, got.radius);
    add(`${name} mode`, got.cls.includes('image-mode-fit') === raw.fit && got.cls.includes('image-mode-shape') === (raw.mask !== null) && got.cls.includes('image-stretch') === (raw.mask !== null && raw.stretched), got.cls);
    add(`${name} clip`, raw.mask !== null ? got.clip !== 'none' : got.clip === 'none', got.clip);
  }
}

writeFileSync(new URL('../parity/image-import-check.json', import.meta.url), `${JSON.stringify({ check: 'Image import', pass, total, results }, null, 1)}\n`);
console.log(`Image import: ${pass} of ${total} checks match`);
process.exit(total && pass === total ? 0 : 1);
