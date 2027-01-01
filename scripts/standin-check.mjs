// T12: five menu types whose content sets the rows and follows the width, against
// parity/findings/STANDINS.json. Writes parity/standin-check.json. FLUID_SURFACE=cdp:<port> npm run standin-check.
// `-- --fonts` (npm run standin-font-check) runs only Search Field's panel labels, the rows Linux reads in another font,
// and writes parity/standin-font-check.json: the macOS job, which scores them in full. browser-checks runs the rest on Linux.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, drag, mouse, wheel, screenshot, browser, cdp } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { near } from './lib/near.mjs';
import { placeholderOk, placeholderRatio } from './lib/placeholder-contrast.mjs';
import { menuParse, MENU_TEXT, tileHtml } from '../app/src/standin-tiles.js';
import { imageShapesOf } from '../app/src/image-shapes.js';
import { emptyAudioRows } from './lib/scout9-visitors.mjs';
import { audioFitRows } from './lib/scout9-audio-rows.mjs';
import { menuPhoneRows } from './lib/scout14-menu-phone.mjs';
const CASES = 273; // the rows standin-check runs: scripts/lib/cases-count.mjs
const STANDIN_FONT_CASES = 3; // the rows --fonts runs (npm run standin-font-check): scripts/lib/cases-count.mjs
const FONTS = process.argv.includes('--fonts');
// Any other argument is refused before the browser is used.
const stray = process.argv.slice(2).find((a) => a !== '--fonts');
if (stray !== undefined) { console.error(`standin-check refused, nothing ran: unknown argument ${stray}; it takes only --fonts`); process.exit(2); }

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/STANDINS.json', import.meta.url)));
let pass = 0, total = 0;
const results = [], known = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; results.push({ what, ok: !!ok }); console.log(`${what.padEnd(44)} ${ok ? 'match' : `DIFF ${detail}`}`); };
// Linux only (browser-checks runs standin-check on ubuntu-24.04): FONT_LABELS rows place words that follow other words in
// Helvetica Neue, which Linux lacks. Search Field's Content note ends "page. Learn more", the link inline after "page. ",
// and the stand-in draws "page. " 1.6 px narrower (Learn more at 55.4 against 57, room 1.5). In such a row a label whose
// height is right and whose x alone is off, by no more than FONT_ROOM, is a named known miss: printed every run, never a
// pass, not a failed run. Any other miss in the row fails on Linux too. On a Mac (npm run standin-font-check, --fonts)
// they're scored in full, as before.
const LINUX = process.platform === 'linux';
const FONT_ROOM = 8;
const FONT_LABELS = ['Search Field panel, Content: every label at its read place'];
const fontRow = (what, rest, width, inRoom, detail = '') => {
  if (!(LINUX && rest && !width && inRoom)) return add(what, rest && width, detail);
  total++; known.push(what); results.push({ what, ok: false, known: 'Linux font' }); console.log(`${what.padEnd(44)} KNOWN MISS (Linux: no Helvetica Neue, x only) ${detail}`);
};
const save = (file, check) => writeFileSync(new URL(`../parity/${file}`, import.meta.url), `${JSON.stringify({ check, pass, total, results, ...(known.length && { known }) }, null, 1)}\n`);

ensureVisible(S);
viewport(S, 1600, 1400);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1800);
const sid = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].id))()`);
if (FONTS) {
  await panelLabels(panelKit(), ['Search Field']);
  save('standin-font-check.json', 'content that follows the width, font rows');
  console.log(`Stand-ins, font rows: ${pass} of ${total} checks match`);
  process.exit(total && pass === total ? 0 : 1);
}
// One block of a type at a span and row count, as if the menu had made it.
const place = (type, span, rows) => evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'one', type: 'shape', fill: '#d9d4ca', radius: '0', label: ${JSON.stringify(type)}, standin: ${JSON.stringify(type.toLowerCase())}, layout: { desktop: { area: [1, 2, ${1 + rows}, ${2 + span}], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, ${1 + rows}, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(next); await new Promise((res) => setTimeout(res, 350)); document.getElementById('site-frame').contentDocument.querySelectorAll('.page-section')[1].scrollIntoView(); await new Promise((res) => setTimeout(res, 150)); return 'true'; })()`);
const area = () => evalJs(S, `(() => JSON.stringify(fe.model.sections[1].blocks[0].layout.desktop.area))()`);
const pull = async (dir, cols, rows) => {
  const p = evalJs(S, `(async () => { fe.select(${JSON.stringify(sid)}, 'one'); await new Promise((res) => setTimeout(res, 150)); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), d = f.contentDocument, h = d.querySelector('.fe-handle[data-dir="${dir}"]'), r = h.getBoundingClientRect(), g = d.defaultView.getComputedStyle(d.querySelectorAll('.fluid-engine')[1]), cols = g.gridTemplateColumns.split(' ').map(parseFloat); return JSON.stringify({ x: o.left + r.left + r.width / 2, y: o.top + r.top + r.height / 2, col: cols[3] + parseFloat(g.columnGap), row: parseFloat(g.gridTemplateRows) + parseFloat(g.rowGap) }); })()`);
  drag(S, [p.x, p.y], [p.x + cols * p.col, p.y + rows * p.row]); await pause(350);
  return area();
};
const content = () => evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, b = d.querySelector('.fe-block[data-block-id="one"]') || d.getElementById('block-one').closest('.fe-block'), q = b.getBoundingClientRect(), rel = (e) => { const r = e.getBoundingClientRect(); return [r.left - q.left, r.top - q.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); }, pick = (s) => { const e = b.querySelector(s); return e ? rel(e) : null; }; return JSON.stringify({ block: rel(b), inner: pick('.sqs-block-content'), figure: pick('figure'), quote: pick('blockquote'), source: pick('.source'), picture: pick('.fe-chart svg'), status: pick('.fe-status'), title: pick('.fe-status-title'), message: pick('.fe-status-message'), tile: pick('.fe-tiles span') }); })()`);

// The boxes inside, at the widths they were read.
const C = F.content;
place('Quote', 6, 6); let c = content();
add('Quote at span 6: the block', near(c.block.slice(2), C.Quote.at6.block), c.block);
add('Quote at span 6: its content box, inside the padding', near(c.inner, C.Quote.at6.content), c.inner);
add('Quote at span 6: its text box and wrap', Math.abs(c.figure[3] + 2 * C.Quote.figureMargin + 2 * c.block[2] * 0.06 - (C.Quote.at6.content[3] + 2 * C.Quote.at6.content[0])) <= 1.5 && Math.abs(c.figure[0] - C.Quote.at6.content[0]) <= 1, c.figure);
for (const [span, k] of [[8, 'at8'], [10, 'at10'], [12, 'at12']]) {
  place('Quote', span, 6); c = content();
  add(`Quote at span ${span}: text height follows the wrap`, Math.abs(c.figure[3] + 2 * C.Quote.figureMargin - C.Quote[k].content[3]) <= 1.5, c.figure);
}
place('Chart', 8, 8); c = content();
add('Chart at span 8: the picture', near(c.picture, C.Chart.at8.picture), c.picture);
add('Chart at span 8: the content', Math.abs(c.inner[3] - C.Chart.at8.content[3]) <= 1, c.inner);
place('SoundCloud', 8, 8); c = content();
add('SoundCloud at span 8: the content', near(c.inner, C.SoundCloud.at8.content), c.inner);
add('SoundCloud at span 8: the status box', near(c.status, C.SoundCloud.at8.status), c.status);
add('SoundCloud at span 8: title and message', near(c.title, C.SoundCloud.at8.title) && near(c.message, C.SoundCloud.at8.message), `${c.title} ${c.message}`);
for (const type of C.gallery.types) {
  place(type, 8, 9); c = content();
  add(`${type} at span 8: the content`, near(c.inner, C.gallery.at8.content), c.inner);
  add(`${type} at span 8: a tile`, near(c.tile, C.gallery.at8.tile), c.tile);
}

// The least rows at each width.
for (const type of ['Quote', 'Chart', 'SoundCloud', 'Flickr', 'Instagram']) {
  for (const [span, rows] of Object.entries(F.minRows[type])) {
    place(type, Number(span), 20);
    const a = await pull('s', 0, -30);
    add(`${type} span ${span}: the least rows`, a[2] - a[0] === rows, `${a[2] - a[0]}, oracle ${rows}`);
  }
}
// Widening: the rows after the pull, before any other gesture.
for (const type of ['Chart', 'Flickr', 'SoundCloud']) {
  const w = F.widen[type];
  place(type, w.from[0], w.from[1]);
  const a = await pull('e', w.to[0] - w.from[0], 0);
  add(`${type} widened: its rows`, a[2] - a[0] === w.to[1] && a[3] - a[1] === w.to[0], a.join('/'));
}

// T14: where a new one lands, on desktop and the phone (CAP-T14MENU.json, CAP-T14CONTROL.json, CAP-T14LAND.json, CAP-T14HEIGHTS2.json).
viewport(S, 1600, 1000);
await pause(200);
// Types added in turn, each after the frame moves so the new block lands on the given row. Section 1 starts fresh.
const addAll = (types, rows = {}, made = false) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; ${made ? 's.phoneFollows = true;' : 'delete s.phoneFollows;'} s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await sleep(200); const W = document.getElementById('site-frame').contentWindow, sec = () => W.document.querySelector('section[data-section-id="' + fe.model.sections[1].id + '"]'); W.scrollTo({ top: 0, behavior: 'instant' }); const RW = ${JSON.stringify(rows)}; for (const t of ${JSON.stringify(types)}) { const row = RW[t] ?? 1; W.scrollTo({ top: 0, behavior: 'instant' }); if (row > 1) W.scrollBy({ top: sec().getBoundingClientRect().top + (row - 1) * fe.measure(fe.model.sections[1].id).pitch + 1, behavior: 'instant' }); fe.addBlock(fe.model.sections[1].id, t); await sleep(120); } const x = fe.model.sections[1]; W.scrollTo({ top: 0, behavior: 'instant' }); return JSON.stringify({ rows: x.rows.desktop, areas: x.blocks.map((b) => b.layout.desktop.area.join('/') + ' ' + b.layout.mobile.area.join('/')).sort() }); })()`);
for (const [type, want] of [['Zola', '1/2/17/10 1/2/17/10'], ['Bandsintown', '1/2/6/10 1/2/6/10'], ['OpenTable', '1/2/9/10 1/2/9/10'], ['Flickr', '1/2/10/10 1/2/6/10'], ['SoundCloud', '1/2/9/10 1/2/6/10'], ['Instagram', '1/2/13/10 1/2/13/10'], ['Tock', '1/2/3/20 1/2/3/10']]) {
  const got = addAll([type]);
  add(`${type} lands alone`, got.areas.join() === want, got.areas.join());
}
add('Zola: the section grows to its last row', addAll(['Zola']).rows === 16);
const H2 = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T14HEIGHTS2.json', import.meta.url)));
for (const type of ['Instagram', 'Tock', 'SoundCloud', 'Flickr', 'RSS', 'Archive', 'Chart', 'Menu']) {
  const got = addAll([type]), want = H2.reads[`${type} at 1000`].areas[0].join(' ');
  add(`${type} at 1000: desktop and phone`, got.areas.join() === want, `${got.areas.join()} wants ${want}`);
}
// The phone order beside others, each landing on the row its read did (CAP-T14LAND.json's correction).
const LAND = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T14LAND.json', import.meta.url)));
const pairs = (name) => LAND.reads[name].areas.map((p) => p.join(' ')).sort();
const LOWER = { Zola: 3, OpenTable: 3, Bandsintown: 4 };
for (const [name, types] of [['SoundCloud alone', ['SoundCloud']], ['Zola beside it', ['SoundCloud', 'Zola']], ['a second Zola', ['SoundCloud', 'Zola', 'Zola']], ['OpenTable beside them', ['SoundCloud', 'Zola', 'Zola', 'OpenTable']], ['Bandsintown beside them', ['SoundCloud', 'Zola', 'Zola', 'OpenTable', 'Bandsintown']], ['Text after them', ['SoundCloud', 'Zola', 'Zola', 'OpenTable', 'Bandsintown', 'Text']]]) {
  // The read was in a section made there with Add Blank (its step «blank»), so the phone follows, as in one made here.
  const got = addAll(types, LOWER, true), want = pairs(name);
  add(`${name}: desktop and phone`, got.areas.join() === want.join() && got.rows === LAND.reads[name].section.rows, `${got.rows} ${got.areas.join()} wants ${LAND.reads[name].section.rows} ${want.join()}`);
}
// By the frame's scroll, on each read (CAP-T14FRAME.json, CAP-T14FRAME2.json): the section's top where the oracle's was, then a real add.
const addScrolled = (i, type, above) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const next = JSON.parse(JSON.stringify(fe.model)); const fresh = next.sections[${i}]; fresh.blocks = []; fresh.rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await sleep(200); const id = fe.model.sections[${i}].id, W = document.getElementById('site-frame').contentWindow, el = W.document.querySelector('section[data-section-id="' + id + '"]'); W.scrollTo({ top: 0, behavior: 'instant' }); W.scrollBy({ top: el.getBoundingClientRect().top + ${above}, behavior: 'instant' }); await sleep(60); const was = -el.getBoundingClientRect().top; fe.addBlock(id, ${JSON.stringify(type)}); await sleep(150); const x = fe.model.sections[${i}], a = x.blocks[0].layout; const top = el.isConnected ? el.getBoundingClientRect().top : W.document.querySelector('section[data-section-id="' + id + '"]').getBoundingClientRect().top; return JSON.stringify({ was, top, rows: x.rows.desktop, area: a.desktop.area.join('/') + ' ' + a.mobile.area.join('/') }); })()`);
for (const name of ['CAP-T14FRAME', 'CAP-T14FRAME2']) {
  const F2 = JSON.parse(readFileSync(new URL(`../parity/findings/${name}.json`, import.meta.url)));
  for (const [read, r] of Object.entries(F2.reads)) {
    const m = /^(\w+) s(\d) frame by \d+, area$/.exec(read);
    if (!m || !r.areas?.length) continue;
    const box = r.section.box[1], type = m[1], i = +m[2], landed = r.areas[0].join(' ');
    // A section that came back reads 0: the press was at the frame's step in the read's name.
    const back = box === 0, by = back ? +/by (\d+)/.exec(read)[1] : -box;
    const got = addScrolled(i, type, by);
    const topOk = back ? Math.abs(got.top) < 1 : Math.abs(-got.top - by) < 1;
    add(`${read}: ${landed}`, got.area === landed && got.rows === r.section.rows && topOk, `${got.area}, rows ${got.rows}, top ${got.top} wants ${landed}, rows ${r.section.rows}, was ${got.was}`);
  }
}
// Past the last row, below the first section: the new block's middle at the frame's middle, as near as the page allows (CAP-T14BACK.json, CAP-T14PLACE.json).
const readOf = (n) => JSON.parse(readFileSync(new URL(`../parity/findings/${n}.json`, import.meta.url))).reads;
const BACK = readOf('CAP-T14BACK'), PLACE = readOf('CAP-T14PLACE'), REACH = readOf('CAP-T14REACH');
const blankPage = (n) => evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); while (next.sections.length < ${n}) next.sections.push({ ...JSON.parse(JSON.stringify(next.sections.at(-1))), id: 'more' + next.sections.length }); next.sections = next.sections.slice(0, ${n}); for (const s of next.sections) { s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; } fe.setBp('desktop'); fe.load(next); await new Promise((res) => setTimeout(res, 300)); const W = document.getElementById('site-frame').contentWindow; W.scrollTo({ top: 0, behavior: 'instant' }); return JSON.stringify([...W.document.querySelectorAll('section[data-section-id]')].map((e) => e.getBoundingClientRect().height)); })()`);
const landFrom = (i, type, y) => evalJs(S, `(async () => { const W = document.getElementById('site-frame').contentWindow, id = fe.model.sections[${i}].id; W.scrollTo({ top: ${y}, behavior: 'instant' }); await new Promise((res) => setTimeout(res, 60)); const was = W.scrollY; fe.addBlock(id, ${JSON.stringify(type)}); await new Promise((res) => setTimeout(res, 150)); return JSON.stringify({ was, now: W.scrollY, area: fe.model.sections[${i}].blocks[0].layout.desktop.area.join('/') }); })()`);
for (const [name, r, i, type, n] of [['Text s1 above 400', BACK, 1, 'Text', 4], ['Shape s1 above 400', BACK, 1, 'Shape', 4], ['Line s1 above 400', BACK, 1, 'Line', 4], ['Text s2 above 400', BACK, 2, 'Text', 5], ['s0 above 329', PLACE, 0, 'Text', 3], ['s0 above 500', PLACE, 0, 'Text', 3], ['s1 above 400', PLACE, 1, 'Text', 4]]) {
  const heights = blankPage(n), read = r[name], got = landFrom(i, type, read.atPress.frameY);
  add(`Past the last row, ${name}: from ${read.atPress.frameY} to ${read.afterFrameY}`, got.was === read.atPress.frameY && Math.abs(got.now - read.afterFrameY) <= 1 && got.area.startsWith('1/2/'), `${JSON.stringify(got)} sections ${heights}`);
}
// Add Block rides 26 below the frame's top, and can be pressed there (CAP-T14REACH.json: a real mouse over the section).
blankPage(3);
for (const [name, r] of Object.entries(REACH)) {
  evalJs(S, `(async () => { const W = document.getElementById('site-frame').contentWindow; W.scrollTo({ top: ${r.frameY}, behavior: 'instant' }); return 'true'; })()`);
  await pause(120);
  const over = name.includes('-300') ? 400 : 200; // as the read's mouse, over the section read
  mouse(S, 'move', 800, over); await pause(60); mouse(S, 'move', 801, over + 1); await pause(200);
  const want = r.buttons.find((b) => b.onTop), got = evalJs(S, `(() => { const e = [...document.querySelectorAll('[data-sc="add-block"]')].find((x) => x.getBoundingClientRect().width > 0); if (!e) return 'null'; const c = e.getBoundingClientRect(), x = c.left + c.width / 2, y = c.top + c.height / 2; return JSON.stringify({ x, y, on: !!document.elementFromPoint(x, y)?.closest('[data-sc="add-block"]') }); })()`);
  add(`Add Block, ${name}: its middle ${Math.round(want.at[1])}, on top`, !!got && Math.abs(got.y - want.at[1]) <= 1 && Math.abs(got.x - want.at[0]) <= 1 && got.on, JSON.stringify(got));
}
// The phone view has no Add Block, wherever the mouse is (CAP-T14PLACE.json).
evalJs(S, `(async () => { fe.setBp('mobile'); await new Promise((res) => setTimeout(res, 300)); document.getElementById('site-frame').contentWindow.scrollTo({ top: 0, behavior: 'instant' }); return 'true'; })()`);
for (const y of [200, 500, 700]) {
  mouse(S, 'move', 800, y); await pause(60); mouse(S, 'move', 801, y + 1); await pause(200);
  const got = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('[data-sc="add-block"]')].filter((x) => x.getBoundingClientRect().width > 0).length))()`);
  add(`Phone, the mouse at ${y}: no Add Block`, got === PLACE[`phone mouse at ${y}, hovered`].buttons.length, String(got));
}
evalJs(S, `(async () => { fe.setBp('desktop'); await new Promise((res) => setTimeout(res, 200)); return 'true'; })()`);
// The same by real presses: the frame moved, Add Block, then the tile. Frame by 100 on section 0 lands on row 3.
evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[0]; s.blocks = []; s.rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await new Promise((res) => setTimeout(res, 250)); document.getElementById('site-frame').contentWindow.scrollTo({ top: 100, behavior: 'instant' }); return 'true'; })()`);
await pause(200);
const middle = (sel) => evalJs(S, `(() => { const e = [...document.querySelectorAll('${sel}')].find((x) => x.getBoundingClientRect().width > 0); if (!e) return 'null'; const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); })()`);
mouse(S, 'move', 800, 300); await pause(300);
const realPress = async (sel) => { const p = middle(sel); if (!p) return false; drag(S, p, p, { steps: 1, holdMs: 30 }); await pause(300); return true; };
const opened = await realPress('[data-sc="add-block"]'), pressed = opened && await realPress('button[data-add="Text"]');
await pause(300);
const real = evalJs(S, `(() => JSON.stringify(fe.model.sections[0].blocks[0]?.layout.desktop.area.join('/') ?? null))()`);
add('Real presses, frame by 100: row 3', pressed && real === '3/2/5/10', `${opened} ${pressed} ${real}`);
// A section whose only block is hidden on desktop (phone only) is blank there: the same landing, by the same presses.
const PHONE_ONLY = JSON.stringify({ id: 'phone-only', type: 'shape', fill: '#d9d4ca', radius: '0', layout: {
  desktop: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start', hidden: true },
  mobile: { area: [1, 2, 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
const newArea = (i) => `fe.model.sections[${i}].blocks.find((b) => b.id !== 'phone-only')?.layout.desktop.area.join('/')`;
evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[0]; s.blocks = [${PHONE_ONLY}]; s.rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await new Promise((res) => setTimeout(res, 250)); document.getElementById('site-frame').contentWindow.scrollTo({ top: 100, behavior: 'instant' }); return 'true'; })()`);
await pause(200);
mouse(S, 'move', 800, 300); await pause(60); mouse(S, 'move', 801, 301); await pause(300);
const pickedHidden = await realPress('[data-sc="add-block"]') && await realPress('button[data-add="Text"]');
await pause(300);
const hidden = evalJs(S, `(() => JSON.stringify(${newArea(0)} ?? null))()`);
add('Real presses, phone-only section: row 3', pickedHidden && hidden === '3/2/5/10', `${pickedHidden} ${hidden}`);
// And past the last row, by real presses.
blankPage(4);
evalJs(S, `(async () => { document.getElementById('site-frame').contentWindow.scrollTo({ top: ${BACK['Text s1 above 400'].atPress.frameY}, behavior: 'instant' }); return 'true'; })()`);
await pause(200);
mouse(S, 'move', 800, 200); await pause(60); mouse(S, 'move', 801, 201); await pause(300);
const pickedPast = await realPress('[data-sc="add-block"]') && await realPress('button[data-add="Text"]');
await pause(300);
const pressedPast = evalJs(S, `(() => JSON.stringify({ y: document.getElementById('site-frame').contentWindow.scrollY, area: fe.model.sections[1].blocks[0]?.layout.desktop.area.join('/') }))()`);
add('Past the last row, by real presses: to 384', pickedPast && Math.abs(pressedPast.y - BACK['Text s1 above 400'].afterFrameY) <= 1
  && pressedPast.area === BACK['Text s1 above 400, area'].areas[0][0], JSON.stringify(pressedPast));
blankPage(4);
evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks = [${PHONE_ONLY}]; fe.load(next); await new Promise((res) => setTimeout(res, 300)); document.getElementById('site-frame').contentWindow.scrollTo({ top: ${BACK['Text s1 above 400'].atPress.frameY}, behavior: 'instant' }); return 'true'; })()`);
await pause(200);
mouse(S, 'move', 800, 200); await pause(60); mouse(S, 'move', 801, 201); await pause(300);
const pickedHiddenPast = await realPress('[data-sc="add-block"]') && await realPress('button[data-add="Text"]');
await pause(300);
const hiddenPast = evalJs(S, `(() => JSON.stringify({ y: document.getElementById('site-frame').contentWindow.scrollY, area: ${newArea(1)} }))()`);
add('Past the last row, phone-only section: to 384', pickedHiddenPast && Math.abs(hiddenPast.y - BACK['Text s1 above 400'].afterFrameY) <= 1
  && hiddenPast.area === BACK['Text s1 above 400, area'].areas[0][0], JSON.stringify(hiddenPast));
evalJs(S, `(async () => { const next = JSON.parse(JSON.stringify(fe.model)); fe.setBp('desktop'); fe.load(next); return 'true'; })()`);
if (process.env.T14_SHOT) screenshot(S, process.env.T14_SHOT);
viewport(S, 1600, 1400);

// Quote's Content tab (CAP-T12QUOTE.json): span 6 and 6 rows as read, Edit, Content; real keys at the end of each field.
{
  const QT = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12QUOTE.json', import.meta.url)));
  goto(S, `${BASE}/index.html`); await pause(1800);
  place('Quote', 6, 6);
  const qs = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const p = document.getElementById('block-panel'), d = document.getElementById('site-frame').contentDocument; ${body} })()`);
  qs(`fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); p.querySelector('[data-btab="Content"]')?.click(); await sleep(300); return 'true';`);
  const look = () => qs(`const P0 = p.getBoundingClientRect(), rel = (e) => { const r = e.getBoundingClientRect(); return [r.left - P0.left, r.top - P0.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); }; return JSON.stringify({ tabs: [...p.querySelectorAll('[data-btab]')].map((t) => t.textContent), caps: [...p.querySelectorAll('.bp-qf .bp-soccap')].map((e) => { const c = getComputedStyle(e); return { text: e.textContent, box: rel(e), font: c.fontSize + '/' + c.lineHeight + ' ' + c.fontWeight, color: c.color, up: c.textTransform }; }), fields: [...p.querySelectorAll('.bp-qta')].map((e) => { const c = getComputedStyle(e); return { label: e.getAttribute('aria-label'), placeholder: e.placeholder, box: rel(e), font: c.fontSize + '/' + c.lineHeight + ' ' + c.fontWeight, color: c.color, value: e.value }; }), rules: [...p.querySelectorAll('.bp-qf')].map((e) => { const b = rel(e); return [b[0], b[1] + b[3] - 1, b[2], getComputedStyle(e).borderBottomColor]; }) });`);
  const blk = () => qs(`const b = fe.model.sections[1].blocks[0], el = d.querySelector('.fe-block[data-block-id="one"]'), bq = el.querySelector('blockquote'), fc = el.querySelector('figcaption'); return JSON.stringify({ rows: b.layout.desktop.area[2] - b.layout.desktop.area[0], quote: bq.innerHTML.replace(/\\s+/g, ' ').trim(), figcaption: fc ? fc.outerHTML : null, undo: !document.getElementById('undo').disabled });`);
  const key = async (k, w = 150) => { browser(S, 'press', k); await pause(w); };
  const toEnd = async (label) => { const c = qs(`const e = p.querySelector('.bp-qta[aria-label="${label}"]'), r = e.getBoundingClientRect(); return JSON.stringify([r.left + 30, r.top + 11]);`); mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(150); qs(`const e = document.activeElement; e.setSelectionRange(e.value.length, e.value.length); return 'true';`); };
  let L = look();
  add('Quote panel: Content, Design, Animation', L.tabs.join() === 'Content,Design,Animation', L.tabs.join());
  add('Quote panel: the captions as read', L.caps.length === 2 && L.caps.every((c, n) => near(c.box, QT.captions[n].box, 1) && c.text === QT.captions[n].text && c.up === 'uppercase' && c.font === QT.captions[n].font && c.color === QT.captions[n].color), JSON.stringify(L.caps));
  add('Quote panel: the fields as read', L.fields.length === 2 && L.fields.every((f, n) => near(f.box, QT.fields[n].box, 1) && f.font === QT.fields[n].font && f.color === QT.fields[n].color && f.placeholder === QT.fields[n].placeholder && f.label === QT.fields[n].label), JSON.stringify(L.fields));
  add('Quote panel: the rule under Quote', near(L.rules[0].slice(0, 3), [QT.rule.x[0], QT.fields[0].box[1] + QT.fields[0].box[3] + QT.rule.under.Quote, QT.rule.x[1] - QT.rule.x[0] + 1], 1) && L.rules[0][3] === QT.rule.color, JSON.stringify(L.rules));
  const T = QT.typing;
  await toEnd('Quote'); await key('A'); await key('b', 300);
  let k = blk();
  add('Quote: each key shows at once, as read', k.quote === T.afterAb.quote && k.rows === T.afterAb.rows, JSON.stringify(k));
  await key('Enter'); await key('C', 400);
  k = blk(); L = look();
  add('Quote: Enter is a <br>, the rows grow to 7, as read', k.quote === T.afterEnterC.quote && k.rows === T.afterEnterC.rows && near([L.fields[0].box[3]], [66], 0.5), `${JSON.stringify(k)} ${L.fields[0].box}`);
  for (let n = 0; n < 6; n++) for (const ch of ' longer words') await key(ch === ' ' ? 'Space' : ch, 25);
  await pause(400); k = blk(); L = look();
  // The field wraps by our panel font, not the oracle's, so its lines are not compared here; the caption below still follows it.
  add('Quote: a long quote grows the rows to 10, as read', k.quote === T.afterLong.quote && k.rows === T.afterLong.rows && L.caps[1].box[1] === L.fields[0].box[1] + L.fields[0].box[3] + 44, `${k.rows} ${L.fields[0].box} ${L.caps[1].box}`);
  await toEnd('Source'); await key('Meta+a'); await key('Backspace', 400);
  k = blk();
  add('Quote: an empty Source removes the figcaption and keeps 9 rows', k.figcaption === T.sourceEmpty.figcaption && k.rows === T.sourceEmpty.rows, JSON.stringify(k));
  qs(`document.activeElement.blur(); await sleep(250); return 'true';`);
  const u = qs(`const b = document.getElementById('undo'), r = b.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  mouse(S, 'move', u[0], u[1]); await pause(60); mouse(S, 'down', u[0], u[1], { buttons: 1 }); await pause(40); mouse(S, 'up', u[0], u[1]); await pause(400);
  k = blk(); L = look();
  add('Quote: one Undo after leaving gives the Source back only', k.figcaption === T.undoAfterLeaving.figcaption && k.quote === T.undoAfterLeaving.quote && k.rows === T.undoAfterLeaving.rows && L.fields[1].value === 'Quote Source', `${JSON.stringify(k)} ${L.fields[1].value}`);
  await toEnd('Quote'); await key('Meta+a'); await key('Backspace', 400);
  k = blk();
  add('Quote: an empty Quote, 3 rows, as read', k.quote === T.quoteEmpty.quote && k.rows === T.quoteEmpty.rows, JSON.stringify(k));
  // Rows from the content (CAP-T12QUOTEROWS.json, refit 1, seen): up as it grows, down to whole rows as it shrinks.
  const QR = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12QUOTEROWS.json', import.meta.url))).reads;
  await toEnd('Source'); for (let n = 0; n < 5; n++) { await key('Enter', 60); await key('x', 200); }
  k = blk();
  add('Quote: Enter in Source is a plain newline, no rows', k.figcaption === `<figcaption class="source">${QR.sourceText.afterFiveEnters}</figcaption>` && k.rows === QR.sourceUp[4].rows, JSON.stringify(k));
  for (let n = 0; n < 10; n++) await key('Backspace', 60);
  await toEnd('Quote'); await key('A', 250);
  const up = [blk().rows];
  for (const ch of ['B', 'C', 'D']) { await key('Enter', 60); await key(ch, 300); up.push(blk().rows); }
  const down = [];
  for (let n = 0; n < 3; n++) { await key('Backspace', 60); await key('Backspace', 300); down.push(blk().rows); }
  const want = [QR.quoteA, ...QR.quoteUp].map((r) => r.rows).join() + ' ' + QR.quoteDown.map((r) => r.rows).join();
  add('Quote: rows grow 3,5,5,6 and shrink 4,4,4, as read (seen)', `${up.join()} ${down.join()}` === want, `${up.join()} ${down.join()} wants ${want}`);
  if (process.env.QUOTE_SHOT) screenshot(S, process.env.QUOTE_SHOT);
}

// Newsletter (CAP-T12NEWSLETTER.json): added at 10 columns by 8 rows, Edit; its panel's boxes; then each edit of the read in
// its order, by real presses and keys, and the block's boxes and rows after each.
{
  const NL = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12NEWSLETTER.json', import.meta.url)));
  const R = Object.fromEntries(NL.reads.map((r) => [r.step, r]));
  const NLP = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12NLPOST.json', import.meta.url)));
  goto(S, `${BASE}/index.html`); await pause(1800);
  place('Newsletter', 10, 8);
  const qs = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const p = document.getElementById('block-panel'), d = document.getElementById('site-frame').contentDocument; ${body} })()`);
  qs(`fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
  const blk = () => qs(`const b = fe.model.sections[1].blocks[0], el = d.querySelector('.fe-block[data-block-id="one"]'), Q = el.getBoundingClientRect(); return JSON.stringify({ rows: b.layout.desktop.area[2] - b.layout.desktop.area[0], boxes: [...el.querySelectorAll('h2, p, input, button, fieldset')].map((e) => { const q = e.getBoundingClientRect(); return [e.tagName, [q.left - Q.left, q.top - Q.top, q.width, q.height]]; }) });`);
  const same = (k, step) => k.rows === R[step].rows && k.boxes.length === R[step].boxes.length && k.boxes.every(([t, q], i) => t === R[step].boxes[i][0] && near(q, R[step].boxes[i][1], 0.6));
  const at = (sel) => qs(`const e = p.querySelector(${JSON.stringify(sel)}) || document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'center' }); await sleep(50); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  const press = async (sel, w = 300) => { const c = at(sel); mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(w); };
  const key = async (k, w = 120) => { browser(S, 'press', k); await pause(w); };
  const empty = async (label) => { await press(`[data-content][aria-label="${label}"]`, 150); await key('Meta+a'); await key('Backspace', 300); };
  // The panel: tabs, and the fields' and rules' boxes as read (the row of each rule is the top of a 1px line).
  const L = qs(`const P0 = p.getBoundingClientRect(), rel = (e) => { const r = e.getBoundingClientRect(); return [r.left - P0.left, r.top - P0.top, r.width, r.height]; }; return JSON.stringify({ tabs: [...p.querySelectorAll('[data-btab]')].map((t) => t.textContent), fields: ['Form Name', 'Title', 'Button Text'].map((l) => rel(p.querySelector('[aria-label="' + l + '"][data-content]'))), boxes: [...p.querySelectorAll('.bp-nl-box')].map(rel), rules: [...p.querySelectorAll('.bp-nl-name, .bp-nl-f, .bp-nl-row')].map((e) => { const r = rel(e); return r[1] + r[3] - 1; }) });`);
  add('Newsletter panel: Content, Design, Storage', L.tabs.join() === 'Content,Design,Storage', L.tabs.join());
  add('Newsletter panel: fields, boxes and rules as read', near(L.fields.flat(), [127, 120, 149, 44, 22, 214, 276, 44, 22, 626, 276, 44], 0.5) && near(L.boxes.flat(), [22, 308, 276, 110, 22, 467, 276, 110], 0.5) && near(L.rules, [164, 258, 670, 737, 804], 0.5), JSON.stringify(L));
  let k = blk();
  add('Newsletter: the block at add, as read', same(k, 'start'), JSON.stringify(k));
  // Show Name Field, Layout and Alignment: the rows follow the content up and down (refit 1, seen).
  const look = [];
  await press('input[data-nl-set="nlName"]'); look.push(['nameOn', blk()]);
  await press('input[data-nl-set="nlName"]'); look.push(['nameOff', blk()]);
  await press('[data-btab="Design"]');
  await press('button[aria-label="Stack"]'); look.push(['stack', blk()]);
  await press('button[aria-label="alignLeft"]'); look.push(['stackLeft', blk()]);
  await press('button[aria-label="Float"]'); look.push(['floatLeft', blk()]);
  await press('button[aria-label="alignRight"]'); look.push(['floatRight', blk()]);
  await press('button[aria-label="alignCenter"]'); look.push(['back', blk()]);
  const off = look.filter(([s, b]) => !same(b, s)).map(([s, b]) => `${s} ${b.rows}/${R[s].rows}`);
  add('Newsletter: Show Name Field, Layout, Alignment as read', !off.length, off.join(' '));
  // Title, Description, Disclaimer and Button Text by real keys.
  await press('[data-btab="Content"]');
  const typed = [];
  await empty('Title'); typed.push(['titleEmpty', blk()]);
  await key('H'); await key('i', 300); typed.push(['titleHi', blk()]);
  await empty('Description'); typed.push(['descEmpty', blk()]);
  for (const c of ['A', 'b', 'Enter', 'C', 'd']) await key(c);
  await pause(200); typed.push(['descTwo', blk()]);
  await empty('Disclaimer'); typed.push(['discEmpty', blk()]);
  await empty('Button Text'); typed.push(['btnEmpty', blk()]);
  await key('G'); await key('o', 300); typed.push(['btnGo', blk()]);
  const miss = typed.filter(([s, b]) => !same(b, s)).map(([s, b]) => `${s} ${b.rows}/${R[s].rows}`);
  add('Newsletter: typed Title, Description, Disclaimer, Button Text', !miss.length, miss.join(' '));
  // Description and Disclaimer are rich text on a short bar, 54 above the box, as read (CAP-T12READS-I.json).
  const rtBar = (label) => qs(`const a = p.querySelector('.bp-rt[aria-label="${label}"]'), w = a.closest('.bp-rt-wrap').getBoundingClientRect(), row = document.querySelector('#msg-bar .tx-row'), B = row.getBoundingClientRect(); return JSON.stringify({ focus: document.activeElement === a, bar: [B.left - w.left, B.top - w.top, B.width, B.height].map(Math.round), c: [...row.children].map((c) => { const r = c.getBoundingClientRect(); return [c.getAttribute('aria-label') || 'sep', Math.round(r.left - B.left), Math.round(r.top - B.top), Math.round(r.height)]; }) });`);
  const SHORT = '[["Squarespace AI",4,4,36],["sep",44,11,22],["Bold",49,4,36],["Italic",89,4,36],["Underline",129,4,36],["Link",169,4,36],["sep",209,11,22],["Clear Formatting",214,4,36]]';
  const rts = [];
  for (const l of ['Description', 'Disclaimer']) { await press(`.bp-rt[aria-label="${l}"]`, 400); rts.push(rtBar(l)); }
  add('Newsletter: Description and Disclaimer show the short bar, no Text Style, 54 above the box', rts.every((r) => r.focus && JSON.stringify(r.bar) === '[0,-54,254,44]' && JSON.stringify(r.c) === SHORT), JSON.stringify(rts));
  // Link fades at a caret in a box with text too, rgb(183, 183, 183) (CAP-T12READS-J.json); with a selection, all of it or three
  // letters, it is dark, rgb(14, 14, 14), as Bold (CAP-T12NLREADS1.json, CAP-T12NLREADS2.json, by pixel).
  const linkColor = () => qs(`return JSON.stringify(getComputedStyle(document.querySelector('#msg-bar [data-fmt="link"]')).color);`);
  await press('.bp-rt[aria-label="Description"]', 200); const caretLink = linkColor();
  await key('Meta+a', 200); const selLink = linkColor();
  await key('ArrowRight', 100); for (let n = 0; n < 3; n++) await key('Shift+ArrowLeft', 80); await pause(150); const someLink = linkColor();
  const boldColor = qs(`return JSON.stringify(getComputedStyle(document.querySelector('#msg-bar [data-fmt="bold"]')).color);`);
  add('Newsletter: Link faded at a caret in a box with text, dark as Bold with all or three letters selected', caretLink === 'rgb(183, 183, 183)' && selLink === boldColor && someLink === boldColor && selLink !== caretLink, JSON.stringify([caretLink, selLink, someLink, boldColor]));
  await press('#msg-bar [data-fmt="bold"]', 400);
  const boldOn = qs(`return JSON.stringify([fe.model.sections[1].blocks[0].nlDesc, !!d.querySelector('.newsletter-form-header-description strong')]);`);
  await press('#undo', 400);
  const boldOff = qs(`return JSON.stringify([fe.model.sections[1].blocks[0].nlDesc, !!d.querySelector('.newsletter-form-header-description strong')]);`);
  add('Newsletter: Bold on Description reaches the block; one undo step', /<strong>/.test(boldOn[0]) && boldOn[1] && !/<strong>/.test(boldOff[0] || '') && !boldOff[1], JSON.stringify({ boldOn, boldOff }));
  // A pause in typing ends an undo step (CAP-T12NLREADS1.json, CAP-T12NLREADS2.json, CAP-T12NLGAP.json): Button Text with a
  // second between G and o undoes to G, then to what it was; N and o 0.6 s apart are one step.
  const nlBtn = () => qs(`return JSON.stringify(p.querySelector('input[data-content="nlButton"]').value);`);
  const btn0 = nlBtn();
  await press('input[data-content="nlButton"]', 200); await key('Meta+a'); await key('G', 1100); await key('o'); await key('Tab', 300);
  await press('#undo', 400); const pu1 = nlBtn(); await press('#undo', 400); const pu2 = nlBtn();
  await press('input[data-content="nlButton"]', 200); await key('Meta+a'); await key('N', 600); await key('o'); await key('Tab', 300);
  const typed06 = nlBtn(); await press('#undo', 400); const pv1 = nlBtn();
  add('Newsletter: a second\'s pause in typing ends an undo step, 0.6 s does not', pu1 === 'G' && pu2 === btn0 && typed06 === 'No' && pv1 === btn0, JSON.stringify({ btn0, pu1, pu2, typed06, pv1 }));
  // Undo and Redo give the rows the content needs, whatever they were before the step (CAP-T12NLUNDO.json; its rule was
  // pushed in CAP-T12NLUNDO-PREDICTED.json): a Title emptied as typed holds 5 rows (CAP-T12NEWSLETTER.json titleEmpty), a
  // second's pause, Hi (7); Undo gives the empty Title at 6, Redo Hi at 7.
  qs(`const next = JSON.parse(JSON.stringify(fe.model)), b = next.sections[1].blocks[0]; for (const k of ['nlTitle', 'nlDesc', 'nlDisc', 'nlButton', 'nlName']) delete b[k]; b.layout.desktop.area[2] = b.layout.desktop.area[0] + 8; fe.load(next); await sleep(350); fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
  const nlTitle = () => qs(`return JSON.stringify([p.querySelector('[data-content][aria-label="Title"]').value, fe.model.sections[1].blocks[0].layout.desktop.area.reduce((r, v, i) => (i === 0 ? -v : i === 2 ? r + v : r), 0)]);`);
  await empty('Title'); const tEmpty = nlTitle(); await pause(1200); await key('H'); await key('i', 300); await key('Tab', 400); const tHi = nlTitle();
  await press('#undo', 500); const tUndo = nlTitle(); await press('#redo', 500); const tRedo = nlTitle();
  add('Newsletter: Undo and Redo give the rows the content needs', JSON.stringify([tEmpty, tHi, tUndo, tRedo]) === JSON.stringify([['', 5], ['Hi', 7], ['', 6], ['Hi', 7]]), JSON.stringify([tEmpty, tHi, tUndo, tRedo]));
  // Redo too: an emptied Title left at 5 rows, Undo (Subscribe, 7 as the content needs, not the 8 it was added at), Redo: 6.
  const nlReset = (hide = false) => qs(`const next = JSON.parse(JSON.stringify(fe.model)), b = next.sections[1].blocks[0]; for (const k of ['nlTitle', 'nlDesc', 'nlDisc', 'nlButton', 'nlName']) delete b[k]; b.layout.desktop.area[2] = b.layout.desktop.area[0] + 8; if (${hide}) b.layout.mobile.hidden = true; else delete b.layout.mobile.hidden; fe.load(next); await sleep(350); fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
  nlReset();
  await empty('Title'); await key('Tab', 400); const rEmpty = nlTitle();
  await press('#undo', 500); const rUndo = nlTitle(); await press('#redo', 500); const rRedo = nlTitle();
  add('Newsletter: Redo gives the rows the content needs too', JSON.stringify([rEmpty, rUndo, rRedo]) === JSON.stringify([['', 5], ['Subscribe', 7], ['', 6]]), JSON.stringify([rEmpty, rUndo, rRedo]));
  // A Newsletter hidden in the view Undo lands in keeps its rows there: it has no height to read.
  nlReset(true);
  const phoneArea = () => qs(`return JSON.stringify(fe.model.sections[1].blocks[0].layout.mobile.area);`), phone0 = phoneArea();
  await press('[data-content][aria-label="Title"]', 150); await key('Meta+a'); await key('X'); await key('Tab', 400);
  qs(`fe.setBp('mobile'); await sleep(400); fe.undo(); await sleep(400); fe.setBp('desktop'); await sleep(400); return 'true';`);
  const phone1 = phoneArea();
  add('Newsletter: Undo leaves a block hidden in that view at its rows', JSON.stringify(phone1) === JSON.stringify(phone0), JSON.stringify([phone0, phone1]));
  nlReset();
  if (process.env.NEWSLETTER_SHOT) screenshot(S, process.env.NEWSLETTER_SHOT);
  // CAP-T12NLPOST.json: the Form Name tip on hover, 11px above the ?; the rows names add; Post-Submit; the phone view.
  const help = at('.bp-nl-help');
  mouse(S, 'move', help[0], help[1]); await pause(150);
  const tip = qs(`const t = document.getElementById('bar-tip'), h = p.querySelector('.bp-nl-help').getBoundingClientRect(), r = t.getBoundingClientRect(); return JSON.stringify({ on: !t.hidden, text: t.textContent.slice(0, 26), box: [r.left - h.left, r.top - h.top, r.width, r.height] });`);
  mouse(S, 'move', help[0] - 200, help[1]); await pause(150);
  const gone = qs(`return JSON.stringify(document.getElementById('bar-tip').hidden);`);
  add('Newsletter: the Form Name tip shows on hover above the ?, as read, and goes', tip.on && tip.text === 'Use a descriptive name to ' && near(tip.box, [-149, -99, 320, 88], 0.6) && gone, JSON.stringify([tip, gone]));
  await press('input[data-nl-set="nlName"]');
  const rows = () => qs(`const P0 = p.getBoundingClientRect().top - p.scrollTop; return JSON.stringify([...p.querySelectorAll('.bp-nl-row')].map((e) => { const r = e.getBoundingClientRect(); return [e.textContent.trim(), r.top - P0, r.height, e.querySelector('input')?.checked ?? null]; }));`);
  const nr = rows(), want = [['Show Name Field', 693, 45, true], ['Require First Name', 738, 45, false], ['Require Last Name', 783, 45, false], ['Post-Submit', 850, 45, null]];
  add('Newsletter: Show Name Field adds Require First and Last Name, off, at the rows read', nr.length === 4 && nr.every((r, i) => r[0] === want[i][0] && near([r[1], r[2]], [want[i][1], want[i][2]], 0.6) && r[3] === want[i][3]), JSON.stringify(nr));
  const nlForm = () => qs(`const dd = document.getElementById('site-frame').contentDocument; return JSON.stringify({ text: [...dd.querySelectorAll('.newsletter-form')].map((f) => f.textContent.replace(/\\s+/g, ' ').trim()), inputs: [...dd.querySelectorAll('.newsletter-form input')].map((i) => [i.name, i.placeholder, i.required, i.getAttribute('aria-required')]), area: fe.model.sections[1].blocks[0].layout.desktop.area });`);
  const formWas = nlForm(), phColor = qs(`return JSON.stringify([...p.querySelectorAll('.bp-nl-in, .bp-nl-name > input')].map((e) => getComputedStyle(e, '::placeholder').color));`);
  await press('input[data-nl-set="nlReqFirst"]');
  await press('input[data-nl-set="nlReqLast"]');
  const formReq = nlForm();
  await press('#undo'); await press('#undo');
  // CAP-T12READS-H.json: the requires change nothing on the block; the panel's placeholders read rgb(148, 148, 148), 3.03:1
  // on the panel's white. Ours are --muted, 4.5:1 or more (WCAG 1.4.3, an intended difference); the row's name is kept.
  add('Newsletter: Require First and Last Name leave the block as it was; panel placeholders grey 148', JSON.stringify(formWas) === JSON.stringify(formReq) && phColor.length === 3 && phColor.every((c) => placeholderOk(c, 'rgb(148, 148, 148)')), JSON.stringify({ phColor, ratios: phColor.map((c) => placeholderRatio(c)), formWas, formReq }));
  await press('input[data-nl-set="nlReqFirst"]');
  const req = qs(`const b = fe.model.sections[1].blocks[0]; return JSON.stringify(b.nlReqFirst === true);`);
  await press('#undo');
  const reqUndo = qs(`const b = fe.model.sections[1].blocks[0]; return JSON.stringify([!b.nlReqFirst, b.nlName === true]);`);
  add('Newsletter: Require First Name is one undo step', req && reqUndo.every(Boolean), JSON.stringify([req, reqUndo]));
  const rowsWas = blk().rows;
  await press('[data-ff="post"]');
  const pv = qs(`return JSON.stringify({ title: p.querySelector('.bp-ff-title')?.textContent, segs: [...p.querySelectorAll('.bp-ffp-seg')].map((e) => e.textContent), rows: p.querySelectorAll('.bp-ffp-row').length, html: !!p.querySelector('[data-ff-post="html"]'), msg: p.querySelector('[data-ff-post="message"]')?.textContent });`);
  await press('[data-ff="post-mode:redirect"]');
  const rd = qs(`const b = fe.model.sections[1].blocks[0]; return JSON.stringify({ redirect: b.post?.redirect === true, url: !!p.querySelector('.bp-ffp-link'), fields: b.fields === undefined });`);
  const rowsIn = blk().rows;
  await press('[data-ff="back"]');
  const backTo = qs(`return JSON.stringify(!!p.querySelector('.bp-nl-name') && p.querySelector('[data-btab].is-on')?.textContent);`);
  add('Newsletter: Post-Submit is the form view titled Post-Submit, without Alignment and Position; Back to Content', pv.title === 'Post-Submit' && pv.segs.join() === 'Message,Redirect' && pv.rows === 0 && pv.html && pv.msg === 'Thank you!' && rd.redirect && rd.url && rd.fields && rowsIn === rowsWas && backTo === 'Content', JSON.stringify({ pv, rd, rowsWas, rowsIn, backTo }));
  // The phone view of a new Newsletter with names: each field on its own line, the disclaimer at Small text's size (14.92px).
  qs(`const next = JSON.parse(JSON.stringify(fe.model)), b = next.sections[1].blocks[0]; for (const k of ['nlTitle', 'nlDesc', 'nlDisc', 'nlButton']) delete b[k]; b.nlName = true; fe.load(next); await sleep(350); fe.setBp('mobile'); await sleep(400); return 'true';`);
  const ph = qs(`const el = d.querySelector('.fe-block[data-block-id="one"]'), Q = el.getBoundingClientRect(), r = (s) => { const q = el.querySelector(s).getBoundingClientRect(); return [q.left - Q.left, q.top - Q.top, q.width, q.height]; }; return JSON.stringify({ boxes: ['fieldset', '.first-name', '.last-name', '.form-item.email', '.submit-wrapper', '.newsletter-form-footnote p'].map(r), font: getComputedStyle(el.querySelector('.newsletter-form-footnote p')).fontSize });`);
  qs(`fe.setBp('desktop'); await sleep(200); return 'true';`);
  const PH = NLP.phone.names.boxes;
  // CAP-T12READS-D.json: Stack with names, and an empty line in Description. Boxes from the block, as read.
  const ND = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12READS-D.json', import.meta.url))).newsletter;
  const TAGS = ['H2', 'P', 'FIELDSET', 'INPUT', 'BUTTON'];
  const readBoxes = (tree) => tree.map((l) => l.trim().split(' | ')).filter((c) => TAGS.includes(c[0])).map((c) => [c[0], c[5].split(',').map(Number)]);
  const ourBoxes = () => qs(`const b = fe.model.sections[1].blocks[0], el = d.querySelector('.fe-block[data-block-id="one"]'), Q = el.getBoundingClientRect(); return JSON.stringify({ rows: b.layout.desktop.area[2] - b.layout.desktop.area[0], boxes: [...el.querySelectorAll('${TAGS.join(', ').toLowerCase()}')].map((e) => { const q = e.getBoundingClientRect(); return [e.tagName, [q.left - Q.left, q.top - Q.top, q.width, q.height]]; }) });`);
  const sameBoxes = (k, want) => k.boxes.length === want.length && k.boxes.every(([t, q], i) => t === want[i][0] && near(q, want[i][1], 0.6));
  const fresh = (extra) => qs(`const next = JSON.parse(JSON.stringify(fe.model)), b = next.sections[1].blocks[0]; for (const k of Object.keys(b)) if (k.startsWith('nl') || k === 'post') delete b[k]; Object.assign(b, ${JSON.stringify(extra)}); b.layout.desktop.area = [b.layout.desktop.area[0], b.layout.desktop.area[1], b.layout.desktop.area[0] + ${extra.rows}, b.layout.desktop.area[3]]; delete b.rows; fe.load(next); await sleep(350); fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
  fresh({ nlName: true, rows: ND.stackNames.names.rows });
  await press('[data-btab="Design"]'); await press('button[aria-label="Stack"]');
  const sn = ourBoxes();
  add('Newsletter: Stack with names, the boxes as read', sameBoxes(sn, readBoxes(ND.stackNames.stack.tree)), JSON.stringify(sn));
  add('Newsletter: Stack with names, rows as read', sn.rows === ND.stackNames.stack.rows, `${sn.rows}/${ND.stackNames.stack.rows}`);
  fresh({ rows: 7 });
  await press('[data-btab="Content"]'); await press('[data-content][aria-label="Description"]', 150);
  // The caret to the text's end: headless Chrome runs no Cmd+Down in a rich text box, so by the selection.
  qs(`const s = getSelection(); s.selectAllChildren(document.activeElement); s.collapseToEnd(); return '1';`);
  for (const c of ['Enter', 'Enter', 'Z', 'q']) await key(c);
  await key('Tab', 400);
  const el = ourBoxes();
  add('Newsletter: an empty line in Description is one line tall, rows as read', sameBoxes(el, readBoxes(ND.emptyLine.read.tree)) && el.rows === ND.emptyLine.read.rows, JSON.stringify(el));
  add('Newsletter, phone: the names stack, the button below, the disclaimer at 14.92px, as read', near(ph.boxes.flat(), [PH.fieldset, PH.first, PH.last, PH.email, PH.button, PH.disclaimer].flat(), 0.6) && ph.font === '14.92px', JSON.stringify(ph));

  // CAP-T12PHONERISE: compare both areas throughout the first run. From 8, the first
  // run and CAP-T12NLPOST give the majority result (11 in 3 of 5). Run two kept 8.
  const rise = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12PHONERISE.json', import.meta.url))).reads;
  const areas = () => qs(`const l = fe.model.sections[1].blocks[0].layout; return JSON.stringify([l.desktop.area.join('/'), l.mobile.area.join('/')]);`);
  const names = 'input[data-nl-set="nlName"]';
  fresh({ rows: 8 });
  await press('[data-btab="Content"]');
  await press(names);
  qs(`fe.setBp('mobile'); await sleep(500); return 'true';`);
  const start = areas();
  add('Newsletter, phone: desktop names on leaves 8 rows', start.join() === rise['1 phone names'].areas[0].join(), start);
  await press(names);
  const off8 = areas();
  add('Newsletter, phone: names off from 8 takes 11 rows (3 of 5 reads)',
    off8.join() === rise['1 c1 names off'].areas[0].join() && off8[1] === NLP.phone.noNames.area, off8);
  await press(names);
  const on = areas();
  add('Newsletter, phone: names back on takes 16 rows', on.join() === rise['1 c2 names on'].areas[0].join(), on);
  await press(names);
  const off16 = areas();
  add('Newsletter, phone: names off from 16 takes 11 rows, desktop unchanged',
    [1, 2].every(n => off16.join() === rise[`${n} c3 names off`].areas[0].join()), off16);
  qs(`fe.setBp('desktop'); await sleep(300); return 'true';`);
}
// The plain stand-ins' panels: what the panel rows below press and read with. A function, so --fonts can run the label rows
// before the rest of the check has run (and with it, the rows above).
function panelKit() {
  const PANELS = Object.assign({}, ...['A', 'B', 'C'].map((l) => JSON.parse(readFileSync(new URL(`../parity/findings/CAP-T12PANELS-${l}.json`, import.meta.url))).blocks));
  const qs = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const p = document.getElementById('block-panel'); ${body} })()`);
  const at = (sel) => qs(`const e = p.querySelector(${JSON.stringify(sel)}) || document.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'center' }); await sleep(50); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  const press = async (sel, w = 300) => { const c = at(sel); mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(w); };
  const key = async (k, w = 120) => { browser(S, 'press', k); await pause(w); };
  const state = () => qs(`const b = fe.model.sections[1].blocks[0]; return JSON.stringify({ sp: b.sp || {}, area: b.layout.desktop.area });`);
  const labels = () => qs(`p.querySelector('.sp-body').scrollTop = 0; await sleep(50); const P0 = p.getBoundingClientRect(); return JSON.stringify([...p.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); }).map((e) => { const r = e.getBoundingClientRect(); return [(e.tagName === 'TEXTAREA' ? e.value : e.innerText).replace(/\\s+/g, ' ').trim(), r.left - P0.left, r.top - P0.top + r.height / 2]; }));`); // a text box by its value
  return { PANELS, qs, at, press, key, state, labels };
}
// Every label of each tab at the read's place, for every panel, or those named in only (--fonts: Search Field alone).
async function panelLabels({ PANELS, qs, press, labels }, only) {
  const all = [['Zola', 8, 16], ['Search Field', 8, 8], ['Donation', 6, 15], ['Audio', 6, 3], ['Pricing Plan', 8, 11], ['Product', 6, 10], ['Menu', 12, 28], ['Summary', 18, 11], ['Archive', 8, 21], ['OpenTable', 8, 8], ['Scheduling', 8, 17], ['Tock', 18, 2]];
  for (const [name, span, rows] of all.filter(([n]) => !only || only.includes(n))) {
    const R0 = PANELS[name];
    qs(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'one', type: 'shape', fill: '#d9d4ca', radius: '0', label: ${JSON.stringify(name)}, layout: { desktop: { area: [1, 2, ${1 + rows}, ${2 + span}], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, ${1 + rows}, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(next); await sleep(350); fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
    const first = qs(`return JSON.stringify([...p.querySelectorAll('[data-btab]')].map((t) => [t.textContent, t.classList.contains('is-on')]));`);
    // Tock's panel has no tab row: the read names its one view (only).
    if (name === 'Tock') add('Tock panel: no tab row, as read', !first.length && !!qs(`return JSON.stringify(!!p.querySelector('.bp-sp-promo.is-tock'));`), JSON.stringify(first));
    else add(`${name} panel: tabs as read, opens on Content`, JSON.stringify(first.map(([t]) => t)) === JSON.stringify(R0.tabs) && first[0][1], JSON.stringify(first));
    for (const tab of R0.tabs.filter((t) => t !== 'Animation')) {
      if (tab !== '(only)') await press(`[data-btab="${tab}"]`);
      // Centres: the read's boxes and ours differ in height. x only for left-set labels: centred and right-set words move
      // with the panel font. Tab names are the shared tab row's. Donation's Design rows are out (0005): only its note.
      const ours = labels(), want = R0.panel[tab][0].text.map((t) => { const m = t.match(/^([\s\S]*) @(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/); return [m[1].replace(/\s+/g, ' ').trim(), +m[2], +m[3] + +m[5] / 2, +m[4], +m[5]]; })
        .filter(([t, , , w, h]) => w > 1 && h > 0 && !R0.tabs.includes(t) && (name !== 'Donation' || tab !== 'Design' || t.startsWith('Form style'))); // a 1px or 0-high label is hidden
      const same = (o, t) => o.toLowerCase() === t.toLowerCase() || (t.length > 60 && o.startsWith(t));
      const placed = ([t, x, y], room) => ours.some(([o, ox, oy]) => same(o, t) && (x > 60 || Math.abs(ox - x) <= room) && Math.abs(oy - y) <= 1.5);
      const missed = want.filter((w) => !placed(w, 1.5)), miss = missed.map(([t, x, y]) => `${t.slice(0, 24)}@${x},${y} ours ${JSON.stringify(ours.filter(([o]) => same(o, t)).map(([, ox, oy]) => [+ox.toFixed(1), +oy.toFixed(1)]))}`);
      const what = `${name} panel, ${tab}: every label at its read place`;
      // A font row: every miss is a label at its height whose x alone is off (fontRow).
      if (FONT_LABELS.includes(what)) fontRow(what, missed.every(([t, , y]) => ours.some(([o, , oy]) => same(o, t) && Math.abs(oy - y) <= 1.5)), !missed.length, missed.every((w) => placed(w, FONT_ROOM)), miss.join(' | '));
      else add(what, !miss.length, miss.join(' | '));
    }
  }
}
// The plain stand-ins' panels (standin-panels.js) against CAP-T12PANELS-A.json to -C.json: every label of each tab at
// the read's place, from the tab row (the read's panel box sits 2px lower); then each in-scope row by a real press
// keeps its value, is one undo step, and leaves the tile's rows alone (CAP-T12PRESS-D.json: none changed the rows).
{
  const { PANELS, qs, at, press, key, state, labels } = panelKit();
  await panelLabels({ PANELS, qs, press, labels });
  // Presses, on the last block placed and then the others.
  const placeAndEdit = (name, span, rows) => qs(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = [{ id: 'one', type: 'shape', fill: '#d9d4ca', radius: '0', label: ${JSON.stringify(name)}, layout: { desktop: { area: [1, 2, ${1 + rows}, ${2 + span}], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, ${1 + rows}, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(next); await sleep(350); fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
  const undoOnce = async () => { await press('#undo', 300); };
  placeAndEdit('Zola', 8, 16);
  await press('input[data-sp-field="zolaItems"]', 150); await key('Meta+a'); await key('7'); await key('Tab', 400);
  let z = state(); await undoOnce(); const zu = state();
  await press('input[data-sp-field="zolaItems"]', 150); await key('Meta+a'); await key('4'); await key('0'); await key('Tab', 400);
  const zmax = state();
  await press('[data-btab="Design"]'); await press('input[data-sp-set="zolaPad"]');
  const zp = state();
  add('Zola: Items to Display keeps 7, one undo step, up to 12; Add Padding keeps on; rows stay', z.sp.zolaItems === 7 && zu.sp.zolaItems === undefined && zmax.sp.zolaItems === 12 && zp.sp.zolaPad === true && zp.area[2] === 17, JSON.stringify({ z, zu, zmax, zp }));
  // Registry Name is a Content row, and the panel draws only the open tab: back to Content, and the field must be there.
  await press('[data-btab="Content"]');
  const reg = qs(`return JSON.stringify((() => { const e = [...p.querySelectorAll('input')].find((i) => i.getAttribute('aria-label') === 'Registry Name'); return e ? { disabled: e.disabled } : null; })());`);
  add('Zola: Registry Name is faded and takes nothing', reg?.disabled === true, JSON.stringify(reg));
  placeAndEdit('Search Field', 8, 8);
  await press('input[data-sp-set="sfPage"]');
  await press('[data-btab="Design"]'); await press('button[data-sp-set="sfTheme"][data-v="light"]'); await press('input[data-sp-set="sfPreview"]');
  const sf = state(), on = qs(`return JSON.stringify(p.querySelector('button[data-sp-set="sfTheme"].is-on')?.textContent);`);
  await undoOnce(); const sfu = state();
  add('Search Field: Search specific page, Theme Light, Quick preview off keep their values; one undo each; rows stay', sf.sp.sfPage === true && sf.sp.sfTheme === 'light' && on === 'Light' && sf.sp.sfPreview === false && sfu.sp.sfPreview === undefined && sfu.sp.sfTheme === 'light' && sf.area[2] === 9, JSON.stringify({ sf, on, sfu }));
  placeAndEdit('Donation', 6, 15);
  await press('input[data-sp-field="donButton"]', 150); await key('Meta+a'); await key('G'); await key('o'); await key('Tab', 400);
  const dn = state();
  // The payment card and the Funds row, both faded; an empty list is faded too, so the count is part of the row.
  const dnFaded = qs(`return JSON.stringify([...p.querySelectorAll('.bp-sp-card, .bp-sp-nav')].map((e) => e.disabled));`);
  add('Donation: Button Text keeps Go; payment and Funds rows are faded; rows stay', dn.sp.donButton === 'Go' && dn.area[2] === 16 && JSON.stringify(dnFaded) === '[true,true]', JSON.stringify({ dn, dnFaded }));
  // Audio: every press keeps 3 rows (CAP-T12PRESS-D.json); Classic hides the Color row.
  placeAndEdit('Audio', 6, 3);
  await press('input[data-sp-field="auTitle"]', 150); await key('S'); await key('o'); await key('Tab', 400);
  await press('input[data-sp-set="auDownload"]'); await press('button[data-sp-set="auSource"][data-v="external"]');
  await press('[data-btab="Design"]'); await press('button[data-sp-set="auStyle"][data-v="legacy"]');
  const au = state(), color = qs(`return JSON.stringify(!!p.querySelector('[data-sp-set="auColor"]'));`);
  add('Audio: Title, Download Link, Add File Link and Classic keep their values; Classic hides Color; rows stay 3', au.sp.auTitle === 'So' && au.sp.auDownload === true && au.sp.auSource === 'external' && au.sp.auStyle === 'legacy' && !color && au.area[2] === 4, JSON.stringify({ au, color }));
  // Pricing Plan's Elements at 8 and 6 columns: the rows as read (CAP-T12PRESS-A.json, -E.json), each switch one undo step.
  const rowsOf = () => { const a = state().area; return a[2] - a[0]; };
  const flip = async (k) => { await press(`input[data-sp-set="${k}"]`, 400); return rowsOf(); };
  placeAndEdit('Pricing Plan', 8, 11); await press('[data-btab="Design"]');
  const p8 = [];
  for (const k of ['ppTitle', 'ppDesc', 'ppPrice', 'ppBenefits', 'ppButtonOn']) p8.push(await flip(k), await flip(k));
  await press('input[data-sp-set="ppDesc"]', 400); await undoOnce(); const pu = state();
  add('Pricing Plan at 8 columns: Elements off and on give 9 11 8 11 8 11 8 11 8 11 rows; one undo step', JSON.stringify(p8) === '[9,11,8,11,8,11,8,11,8,11]' && pu.sp.ppDesc !== false && pu.area[2] === 12, JSON.stringify({ p8, pu }));
  await press('button[data-sp-set="ppAlign"][data-v="center"]'); await press('input[data-sp-field="ppButton"]', 150); await key('Meta+a'); await key('G'); await key('o'); await key('Tab', 400);
  const pa = state();
  add('Pricing Plan: Alignment and Button Text keep their values, rows stay', pa.sp.ppAlign === 'center' && pa.sp.ppButton === 'Go' && pa.area[2] === 12, JSON.stringify(pa));
  // Two parts off at once (CAP-T12READS-H.json, f78 at 8 columns): a shrink takes off the content lost, rounded up.
  const pp2 = [];
  for (const k of ['ppTitle', 'ppPrice', 'ppTitle', 'ppPrice', 'ppDesc', 'ppButtonOn', 'ppDesc', 'ppButtonOn']) pp2.push(await flip(k));
  add('Pricing Plan at 8 columns: two parts off at once give 9 6 9 11 8 5 9 11 rows', JSON.stringify(pp2) === '[9,6,9,11,8,5,9,11]', JSON.stringify(pp2));
  // Benefits off from 5 rows (CAP-T12SUMMARYSKEL.json, CAP-T12READS-H.json, 3 of 3): the content left needs 4.015 rows, so 5 stay.
  const ppb = [];
  for (const k of ['ppButtonOn', 'ppPrice', 'ppBenefits', 'ppBenefits', 'ppPrice', 'ppButtonOn']) ppb.push(await flip(k));
  add('Pricing Plan: Benefits off from 5 keeps 5; Button, Price, Benefits off and on give 8 5 5 7 9 11 rows', JSON.stringify(ppb) === '[8,5,5,7,9,11]', JSON.stringify(ppb));
  // Pulled from 8 to 6 columns, it takes 12 rows; the switches there as read.
  placeAndEdit('Pricing Plan', 8, 11); await key('Escape', 300);
  const pulled = await pull('e', -2, 0);
  placeAndEdit('Pricing Plan', 6, 12); await press('[data-btab="Design"]');
  const p6 = [];
  for (const k of ['ppTitle', 'ppDesc', 'ppPrice', 'ppBenefits', 'ppButtonOn']) p6.push(await flip(k), await flip(k));
  add('Pricing Plan pulled 8 to 6 columns takes 12 rows; Elements there give 10 12 8 12 9 12 9 12 9 12', JSON.stringify(pulled) === '[1,2,13,8]' && JSON.stringify(p6) === '[10,12,8,12,9,12,9,12,9,12]', JSON.stringify({ pulled, p6 }));
  // On the phone (CAP-T12PPPHONE.json, -2.json, unscored): a switch refits only the view it is pressed in, and the content
  // follows the switches in both views (the phone's rows back to 24 after Benefits off on desktop; 6 rows at 30.2 after Description off there).
  const ppView = () => qs(`const d = document.getElementById('site-frame').contentDocument, s = fe.model.sections[1], b = s.blocks[0], g = getComputedStyle(d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine')).gridTemplateRows.split(' ').map((v) => Math.round(parseFloat(v) * 10) / 10); return JSON.stringify([b.layout.desktop.area.join('/'), b.layout.mobile.area.join('/'), s.rows.desktop, s.rows.mobile, Math.max(...g)]);`);
  const ppEdit = (view) => qs(`fe.select(null); fe.setBp(${JSON.stringify(view)}); await sleep(500); const s = fe.model.sections[1]; fe.select(s.id, s.blocks[0].id); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
  qs(`const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks = []; next.sections[1].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await sleep(300); fe.addBlock(fe.model.sections[1].id, 'Pricing Plan'); await sleep(300); return 'true';`);
  ppEdit('desktop'); await press('[data-btab="Design"]'); await press('input[data-sp-set="ppBenefits"]', 600);
  ppEdit('mobile'); const ph1 = ppView();
  await press('[data-btab="Design"]'); await press('input[data-sp-set="ppDesc"]', 600); const ph2 = ppView();
  qs(`fe.select(null); fe.setBp('desktop'); await sleep(400); return 'true';`); const ph3 = ppView().slice(0, 4);
  add('Pricing Plan on the phone: Benefits off on desktop leaves the phone at 10 rows of 24; Description off there gives 6 rows at 30.2, desktop keeps 8', JSON.stringify([ph1, ph2, ph3]) === JSON.stringify([['1/2/9/10', '1/2/11/10', 8, 10, 24], ['1/2/9/10', '1/2/7/10', 8, 6, 30.2], ['1/2/9/10', '1/2/7/10', 8, 6]]), JSON.stringify([ph1, ph2, ph3]));
  // Inferred, not read: from a new plan's stretched phone rows a switch takes the same rows off and puts them back (10, 6, 10);
  // pulled narrower on the phone with Description off it asks for its smaller content (333.1 at 6 columns: 10 rows, not 14).
  qs(`const next = JSON.parse(JSON.stringify(fe.model)); next.sections[1].blocks = []; next.sections[1].rows = { desktop: 8, mobile: 8 }; fe.setBp('desktop'); fe.load(next); await sleep(300); fe.addBlock(fe.model.sections[1].id, 'Pricing Plan'); await sleep(300); return 'true';`);
  ppEdit('mobile'); await press('[data-btab="Design"]'); await press('input[data-sp-set="ppDesc"]', 600); const pi1 = ppView();
  await press('input[data-sp-set="ppDesc"]', 600); const pi2 = ppView(); await press('input[data-sp-set="ppDesc"]', 600);
  const hp = qs(`fe.select(null); await sleep(100); const s = fe.model.sections[1]; fe.select(s.id, s.blocks[0].id); await sleep(200); const f = document.getElementById('site-frame'), o = f.getBoundingClientRect(), d = f.contentDocument, r = d.querySelector('.fe-handle[data-dir="e"]').getBoundingClientRect(), g = d.defaultView.getComputedStyle(d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine')), cols = g.gridTemplateColumns.split(' ').map(parseFloat); return JSON.stringify({ x: o.left + r.left + r.width / 2, y: o.top + r.top + r.height / 2, col: cols[3] + parseFloat(g.columnGap) });`);
  drag(S, [hp.x, hp.y], [hp.x - 2 * hp.col, hp.y]); await pause(400); const pi3 = ppView();
  add('Pricing Plan on the phone, inferred: a new plan\'s Description off and on give 10 6 10 rows; pulled to 6 columns with it off, 10 rows', JSON.stringify([pi1.slice(1, 4), pi2.slice(1, 4), pi3.slice(1, 2)]) === JSON.stringify([['1/2/7/10', 11, 6], ['1/2/11/10', 11, 10], ['1/2/11/8']]), JSON.stringify([pi1, pi2, pi3]));
  // Product: each row keeps its value, one undo step each. Its rows are not modelled (CAP-T12PRESS-E.json): not checked here.
  placeAndEdit('Product', 6, 10);
  await press('input[data-sp-set="pdImage"]'); await press('input[data-sp-set="pdDesc"]');
  const faded = qs(`return JSON.stringify(!!p.querySelector('.bp-sp-new')?.disabled);`);
  await press('[data-btab="Design"]'); await press('button[data-sp-set="pdCorner"][data-v="each"]'); await press('button[data-sp-set="pdAlign"][data-v="right"]');
  qs(`const s = p.querySelector('select[data-sp-set="pdRatio"]'); s.value = '1:1'; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return 'true';`);
  const pd = state(), shown = qs(`return JSON.stringify(p.querySelector('.bp-sp-selv').textContent);`);
  await undoOnce(); const pdu = state();
  add('Product: Elements, Corner, Ratio and Block Alignment keep their values; one undo step each; Create new product is faded', pd.sp.pdImage === false && pd.sp.pdDesc === true && pd.sp.pdCorner === 'each' && pd.sp.pdAlign === 'right' && pd.sp.pdRatio === '1:1' && shown === '1:1' && pdu.sp.pdRatio === undefined && pdu.sp.pdAlign === 'right' && faded, JSON.stringify({ pd, pdu, shown, faded }));
  // Product's image shape picker and Individual corner radii, as read (CAP-T12READS-E.json).
  const E = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12READS-E.json', import.meta.url))).blocks;
  placeAndEdit('Product', 6, 10); await press('[data-btab="Design"]'); await press('[data-sp-pick]');
  const tiles = qs(`const l = p.querySelector('.bp-sp-shapes'), L0 = l.getBoundingClientRect(), P0 = p.getBoundingClientRect(); return JSON.stringify({ hidden: l.hidden, box: [L0.left - P0.left, L0.width, L0.height].map(Math.round), names: [...l.querySelectorAll('[role=option]')].map((o) => o.getAttribute('aria-label')), on: l.querySelector('.is-on')?.getAttribute('aria-label') });`);
  const want = E['Product (picker names)'].steps[0].names.map((n) => n.name);
  await press('.bp-sp-shape[aria-label="Circle"]');
  const ps = state(), closed = qs(`return JSON.stringify(p.querySelector('.bp-sp-shapes').hidden);`);
  add("Product's image shape picker: 21 tiles in the read's order, Rectangle on; a pick keeps its value and closes them", !tiles.hidden && JSON.stringify(tiles.names) === JSON.stringify(want) && tiles.on === 'Rectangle' && tiles.box[1] === 276 && tiles.box[2] === 567 && ps.sp.pdShape === 'circle' && closed, JSON.stringify({ tiles, ps, closed }));
  // A pick other than Rectangle takes the Corner row away: Ratio 56 higher; the block and its rows stay (CAP-T12READS-F.json).
  const RF = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12READS-F.json', import.meta.url))).block.steps[1];
  const ratioAt = () => qs(`const P0 = p.getBoundingClientRect(), e = p.querySelector('.bp-sp-sel .sp-label').getBoundingClientRect(); return JSON.stringify(e.top + e.height / 2 - P0.top);`);
  const rc = ratioAt(), corner = qs(`return JSON.stringify(!!p.querySelector('.bp-sp-corner'));`), rr = RF.note.view.text.find((t) => t.startsWith('Ratio @')).match(/@[\d.]+,([\d.]+),[\d.]+,([\d.]+)/);
  add('Product: Circle takes the Corner row away, Ratio as read; the rows stay', !corner && Math.abs(rc - (+rr[1] + +rr[2] / 2)) <= 1.5 && ps.area[2] - ps.area[0] === 10, JSON.stringify({ rc, corner, area: ps.area }));
  await press('[data-sp-pick]'); await press('.bp-sp-shape[aria-label="Rectangle"]');
  await press('button[data-sp-set="pdCorner"][data-v="each"]');
  const R = E['Product (radii)'].steps[1].note.fields.filter((f) => /corner radius/.test(f.aria || '')), four = qs(`const P0 = p.getBoundingClientRect(); return JSON.stringify([...p.querySelectorAll('.bp-sp-four input')].map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('aria-label'), e.value, r.left - P0.left, r.top - P0.top + p.querySelector('.sp-body').scrollTop - 0, r.width, r.height].map((v) => typeof v === 'number' ? Math.round(v * 10) / 10 : v); }));`);
  const ratioY = ratioAt();
  const fourOk = four.length === 4 && four.every((f, i) => f[0] === R[i].aria && f[1] === R[i].value && Math.abs(f[2] - R[i].box[0]) <= 1.5 && Math.abs(f[3] + f[5] / 2 - (R[i].box[1] + R[i].box[3] / 2)) <= 1.5 && Math.abs(f[4] - R[i].box[2]) <= 1.5);
  add('Product: Individual corner radii shows four fields as read, the rows below 51 lower', fourOk && Math.abs(ratioY - 347) <= 1.5, JSON.stringify({ four, ratioY }));
  // The image takes the picked Shape: clipped by the 1:1 tab's path; a Rectangle takes its Corner radius; no pick, no clip.
  const pdTile = (sp) => tileHtml({ id: 'pd', type: 'shape', label: 'Product', sp }), circleD = imageShapesOf('1:1').find((x) => x.id === 'circle').d;
  const pdCircle = pdTile({ pdShape: 'circle', pdRatio: '1:1' }), pdRound = pdTile({ pdShape: 'rectangle', pdCorner: 'uniform', pdRadius: '24px' }), pdPlain = pdTile({});
  const imgStyle = (h) => /class="product-image" style="([^"]*)"/.exec(h)?.[1] ?? '';
  add('Product: the image takes its Shape and Corner', /clip-path:url\(#fe-product-clip-pd\)/.test(imgStyle(pdCircle)) && /aspect-ratio:1 \/ 1/.test(imgStyle(pdCircle)) && pdCircle.includes(`<clipPath id="fe-product-clip-pd" clipPathUnits="objectBoundingBox"><path d="${circleD}"/>`) && /border-radius:24px/.test(imgStyle(pdRound)) && !/clip-path|border-radius/.test(imgStyle(pdPlain)) && !pdPlain.includes('<clipPath'), JSON.stringify({ circle: imgStyle(pdCircle), round: imgStyle(pdRound), plain: imgStyle(pdPlain) }));
  // Menu: the text, Layout and Currency Symbol keep their values, one undo step each.
  placeAndEdit('Menu', 12, 28);
  await press('textarea[data-sp-field="mnText"]', 150); await key('Meta+a'); await key('S'); await key('o'); await key('Tab', 400);
  await press('[data-btab="Design"]');
  for (const [k, v] of [['mnLayout', 'Centered'], ['mnCurrency', '€ Euro']]) qs(`const s = p.querySelector('select[data-sp-set="${k}"]'); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return 'true';`);
  const mn = state(); await undoOnce(); const mnu = state();
  add("Menu: its text, Layout and Currency Symbol keep their values; one undo step each", mn.sp.mnText === 'So' && mn.sp.mnLayout === 'Centered' && mn.sp.mnCurrency === '€ Euro' && mnu.sp.mnCurrency === undefined && mnu.sp.mnLayout === 'Centered', JSON.stringify({ mn, mnu }));
  // Menu's Add buttons under its text (ours): Add Item at the text's end writes the pattern after a blank line, selects
  // its name, and the count line says one more item; one undo gives the default text; Add Section adds a section.
  const mnAdd = async (kind) => { qs(`const t = p.querySelector('textarea[data-sp-field="mnText"]'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return 'true';`); await press(`[data-mn-add="${kind}"]`); };
  const mnNow = () => qs(`const t = p.querySelector('textarea[data-sp-field="mnText"]'); return JSON.stringify({ text: fe.model.sections[1].blocks[0].sp?.mnText, picked: t.value.slice(t.selectionStart, t.selectionEnd), focused: document.activeElement === t, count: p.querySelector('.bp-sp-mcount')?.textContent });`);
  const items = (t) => menuParse(t).flatMap((m) => m.sections).reduce((n, s) => n + s.items.length, 0), sections = (t) => menuParse(t).flatMap((m) => m.sections);
  placeAndEdit('Menu', 12, 28);
  const mn0 = mnNow(); await mnAdd('item'); const mnI = mnNow();
  qs('fe.undo(); await sleep(300); return "true";'); const mnU = mnNow();
  await mnAdd('section'); const mnS = mnNow();
  add('Menu: Add Item writes an item at the end, selected and counted; one undo; Add Section adds a section',
    mn0.count === '2 pages, 3 sections, 8 items' && mnI.text === `${MENU_TEXT}\n\nNEW ITEM\nDescription\n$0` && mnI.picked === 'NEW ITEM' && mnI.focused && items(mnI.text) === items(MENU_TEXT) + 1 && mnI.count === '2 pages, 3 sections, 9 items'
    && (mnU.text ?? MENU_TEXT) === MENU_TEXT && mnU.count === mn0.count
    && sections(mnS.text).length === sections(MENU_TEXT).length + 1 && sections(mnS.text).at(-1).title === 'New Section' && mnS.picked === 'New Section' && mnS.count === '2 pages, 4 sections, 8 items', JSON.stringify({ mn0, mnI, mnU, mnS }));
  const pick = (k, v) => qs(`const s = p.querySelector('select[data-sp-set="${k}"]'); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return 'true';`);
  // The views a row opens, against CAP-T12READS-G.json: every label at its read place (Back is the shared view head's),
  // each field keeping its value as one undo step, and Back returning to the tab.
  const G = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12READS-G.json', import.meta.url)));
  for (const [name, span, rows, tab, label, read] of [['Audio', 6, 3, 'Content', 'Podcast', G.podcast.dump.view0], ['Summary', 18, 11, 'Design', 'Size and Spacing', G.sizeSpacing.dump.view0]]) {
    placeAndEdit(name, span, rows); await press(`[data-btab="${tab}"]`); await press(`[data-sp-view="${label}"]`);
    qs('p.scrollTop = 0; await sleep(50); return "1";');
    const ours = labels(), want = read.text.map((t) => { const m = t.match(/^([\s\S]*) @(-?[\d.]+),(-?[\d.]+),(-?[\d.]+),(-?[\d.]+)/); return [m[1].trim(), +m[2], +m[3] + +m[5] / 2]; }).filter(([t]) => t !== 'Back');
    const miss = want.filter(([t, x, y]) => !ours.some(([o, ox, oy]) => o === t && (x > 60 || Math.abs(ox - x) <= 1.5) && Math.abs(oy - y) <= 1.5)).map(([t, x, y]) => `${t}@${x},${y} ours ${JSON.stringify(ours.filter(([o]) => o === t).map(([, ox, oy]) => [+ox.toFixed(1), +oy.toFixed(1)]))}`);
    add(`${name}'s ${label} view: every label at its read place`, !miss.length, miss.join(' | '));
  }
  // Size and Spacing is open: Column Width typed, Gutter Width by its range; then Back.
  await press('input[data-sp-field="smColumn"]', 150); await key('Meta+a'); for (const c of '320') await key(c); await key('Tab', 400);
  qs(`const r = p.querySelector('input[data-sp-range="smGutter"]'); r.value = 25; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); await sleep(200); return '1';`);
  const ss = state(); await undoOnce(); const ssu = state(); await press('[data-sp-view="back"]');
  const backTo = qs(`return JSON.stringify(!!p.querySelector('[data-sp-view="Size and Spacing"]') && p.querySelector('[data-btab].is-on')?.textContent);`);
  add('Summary: Size and Spacing keeps Column Width and Gutter Width; one undo step each; Back returns to Design', ss.sp.smColumn === 320 && ss.sp.smGutter === 25 && ssu.sp.smGutter === undefined && ssu.sp.smColumn === 320 && backTo === 'Design', JSON.stringify({ ss, ssu, backTo }));
  // A typed Column Width keeps its value while the range steps by 10; under 50 it goes to 50 (CAP-T12READS-H.json).
  await press('[data-sp-view="Size and Spacing"]');
  const colw = [];
  for (const v of ['275', '45']) { await press('input[data-sp-field="smColumn"]', 150); await key('Meta+a'); for (const c of v) await key(c); await key('Tab', 400); colw.push(qs(`return JSON.stringify([p.querySelector('input[data-sp-field="smColumn"]').value, p.querySelector('input[data-sp-range="smColumn"]').value]);`)); }
  await press('[data-sp-view="back"]');
  add('Summary: Column Width typed 275 reads 275 over a range at 280; typed 45 reads 50', JSON.stringify(colw) === '[["275","280"],["50","50"]]', JSON.stringify(colw));
  placeAndEdit('Audio', 6, 3); await press('[data-sp-view="Podcast"]');
  await press('input[data-sp-field="pcTitle"]', 150); await key('S'); await key('o'); await key('Tab', 400);
  pick('pcType', 'Bonus'); await press('input[data-sp-set="pcExplicit"]');
  const pc = state(); await undoOnce(); const pcu = state();
  add("Audio: Podcast's Title, Episode type and Explicit content keep their values; one undo step each; rows stay 3", pc.sp.pcTitle === 'So' && pc.sp.pcType === 'Bonus' && pc.sp.pcExplicit === true && pcu.sp.pcExplicit === undefined && pcu.sp.pcType === 'Bonus' && pc.area[2] === 4, JSON.stringify({ pc, pcu }));
  // Episode notes: rich text on the short bar without Underline or the line before Clear Formatting (CAP-T12READS-I.json).
  await press('.bp-rt[aria-label="Episode notes"]', 400);
  const nb = qs(`const a = p.querySelector('.bp-rt[aria-label="Episode notes"]'), w = a.closest('.bp-rt-wrap').getBoundingClientRect(), row = document.querySelector('#msg-bar .tx-row'), B = row.getBoundingClientRect(); return JSON.stringify({ ph: getComputedStyle(a, '::before').content, bar: [B.left - w.left, B.top - w.top, B.width, B.height].map(Math.round), c: [...row.children].map((c) => [c.getAttribute('aria-label') || 'sep', Math.round(c.getBoundingClientRect().left - B.left)]) });`);
  await key('H'); await key('i'); await key('Meta+a', 200); await press('#msg-bar [data-fmt="italic"]', 400);
  const notes = state().sp.pcNotes;
  qs(`document.activeElement.blur(); await sleep(300); return '1';`);
  add('Audio: Episode notes on the short bar without Underline, 54 above; Italic keeps', nb.ph === '"Write here..."' && JSON.stringify(nb.bar) === '[0,-54,209,44]' && JSON.stringify(nb.c) === '[["Squarespace AI",4],["sep",44],["Bold",49],["Italic",89],["Link",129],["Clear Formatting",169]]' && /<em>Hi<\/em>/.test(notes || ''), JSON.stringify({ nb, notes }));
  const mimeOther = () => qs(`return JSON.stringify(!!p.querySelector('input[data-sp-field="pcMimeOther"]'));`);
  const m0 = mimeOther(); pick('pcMime', 'audio/mpeg (.mp3)'); const m1 = mimeOther();
  add('Audio: Mime type audio/mpeg (.mp3) takes away the free field under it', m0 && !m1, JSON.stringify({ m0, m1 }));
  // Summary and Archive: values only. Their rows move with presses on the oracle with no rule found (named, CAP-T12PRESS-B.json).
  placeAndEdit('Summary', 18, 11);
  const smFaded = qs(`return JSON.stringify([...p.querySelectorAll('.bp-sp-dsel:not(.bp-sp-vsel)')].map((e) => e.disabled));`);
  await press('[data-btab="Design"]');
  pick('smLayout', 'List');
  await press('input[data-sp-field="smItems"]', 150); await key('Meta+a'); await key('7'); await key('Tab', 400);
  await press('button[data-sp-set="smAlign"][data-v="center"]'); await press('input[data-sp-set="smTitle"]');
  pick('smMeta', 'Above Title');
  const sm = state(); await undoOnce(); const smu = state();
  add('Summary: Layout, Number of Items, Text, Title and Metadata Position keep their values; one undo step each; its collection menus are faded', sm.sp.smLayout === 'List' && sm.sp.smItems === 7 && sm.sp.smAlign === 'center' && sm.sp.smTitle === false && sm.sp.smMeta === 'Above Title' && smu.sp.smMeta === undefined && smu.sp.smTitle === false && JSON.stringify(smFaded) === '[true,true,true]', JSON.stringify({ sm, smu, smFaded }));
  placeAndEdit('Archive', 8, 21);
  pick('arGroup', 'Year'); await press('input[data-sp-set="arDate"]'); await press('input[data-sp-set="arCount"]');
  const off = qs(`return JSON.stringify([...p.querySelectorAll('input')].find((i) => i.getAttribute('aria-label') === 'Dates ascending').disabled);`);
  await press('[data-btab="Design"]');
  pick('arLayout', 'List'); await press('button[data-sp-set="arColumns"][data-v="false"]'); await press('button[data-sp-set="arAlign"][data-v="center"]');
  const ar = state(); await undoOnce(); const aru = state();
  add('Archive: Group by, Item date, Group count, Layout, Columns and Alignment keep their values; one undo step each; Dates ascending is off', ar.sp.arGroup === 'Year' && ar.sp.arDate === false && ar.sp.arCount === true && ar.sp.arLayout === 'List' && ar.sp.arColumns === 'false' && ar.sp.arAlign === 'center' && aru.sp.arAlign === undefined && aru.sp.arColumns === 'false' && off, JSON.stringify({ ar, aru, off }));
  if (process.env.SP_SHOT) screenshot(S, process.env.SP_SHOT);
}
// A published Map's zoom buttons (ours): in Preview, Zoom in moves one step along MAP_ZOOMS and the map group's scale doubles per
// two steps, as render.js draws it; the block's saved zoom stays; at the ladder's end the button is aria-disabled.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const mz = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const d = document.getElementById('site-frame').contentDocument, pm = () => d.querySelector('#block-map1 .page-map'), scale = () => Number(pm().querySelector('.fe-map > g').getAttribute('transform').match(/scale\\(([^)]+)\\)/)[1]), btn = (l) => pm().querySelector('[aria-label="' + l + '"]'), saved = () => fe.model.sections[1].blocks.find((b) => b.id === 'map1').mapZoom; ${body} })()`);
  const loadMap = (zoom) => mz(`const next = JSON.parse(JSON.stringify(fe.model)); const s = next.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'map1', type: 'map', mapControls: true, mapZoom: ${zoom}, layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(next); await sleep(400); if (!document.body.classList.contains('is-preview')) document.getElementById('preview').click(); await sleep(350); return 'true';`);
  loadMap(12);
  const zin = mz(`const a = scale(); btn('Zoom in').click(); await sleep(50); const b = scale(); btn('Zoom in').click(); await sleep(50); return JSON.stringify({ a, b, c: scale(), saved: saved(), preview: d.body.classList.contains('is-preview') });`);
  add('Map: Zoom in in Preview doubles per two steps; saved zoom stays', zin.preview && zin.a === 1 && Math.abs(zin.b - Math.SQRT2) < 1e-9 && zin.c === 2 && zin.saved === 12, JSON.stringify(zin));
  loadMap(1);
  const zout = mz(`const a = scale(), was = btn('Zoom out').getAttribute('aria-disabled'); btn('Zoom out').click(); await sleep(50); const b = scale(); btn('Zoom out').click(); await sleep(50); return JSON.stringify({ a, b, c: scale(), was, now: btn('Zoom out').getAttribute('aria-disabled'), inOn: btn('Zoom in').getAttribute('aria-disabled'), saved: saved() });`);
  add('Map: Zoom out stops at the ladder\'s end, greyed there', Math.abs(zout.a - 2 ** (-11 / 2)) < 1e-9 && zout.b === 2 ** -6 && zout.c === 2 ** -6 && zout.was === null && zout.now === 'true' && zout.inOn === null && zout.saved === 1, JSON.stringify(zout));
  mz(`if (document.body.classList.contains('is-preview')) document.getElementById('preview').click(); await sleep(300); return 'true';`);
}
// A published Map pans (ours, inferred; map-pan.js): on page.html a drag from its centre 60px left moves the drawing 60px left
// and the pin with it; Zoom in then scales about the view's centre, so the map point there stays; with the map focused,
// ArrowUp moves the drawing 40px down. The saved block keeps its zoom and has no pan.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'map1', type: 'map', mapControls: true, mapZoom: 12, layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const mp = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const pm = document.querySelector('#block-map1 .page-map'), g = pm.querySelector('.fe-map > g'), R = pm.getBoundingClientRect(), c = [R.left + R.width / 2, R.top + R.height / 2], view = () => { const m = g.getScreenCTM(), i = m.inverse(), pin = pm.querySelector('.fe-map-pin').getBoundingClientRect(); return { a: m.a, e: m.e, f: m.f, at: [i.a * c[0] + i.c * c[1] + i.e, i.b * c[0] + i.d * c[1] + i.f], place: [m.a * 200 + m.e, m.d * 200 + m.f], pin: [pin.left + 12, pin.top + 32] }; }; ${body} })()`);
  // Instant, here and in the Map rows below: the published page scrolls smoothly (site.css), and a scroll still going
  // moves the map under a drag or a press (on Linux the page is laid out a little taller, so its scroll runs longer).
  const c0 = mp(`pm.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(200); const r = pm.getBoundingClientRect(); return JSON.stringify({ c: [r.left + r.width / 2, r.top + r.height / 2], tab: pm.tabIndex });`);
  const v0 = mp(`return JSON.stringify(view());`);
  drag(S, c0.c, [c0.c[0] - 60, c0.c[1]], { steps: 12, holdMs: 60 }); await pause(200);
  const v1 = mp(`return JSON.stringify(view());`);
  const v2 = mp(`pm.querySelector('[aria-label="Zoom in"]').click(); await sleep(50); return JSON.stringify(view());`);
  mp(`pm.focus(); return 'true';`);
  browser(S, 'press', 'ArrowUp'); await pause(100);
  const v3 = mp(`return JSON.stringify({ ...view(), focus: document.activeElement === pm, y: scrollY });`);
  const near = (a, b, t) => Math.abs(a - b) <= t, onPin = (v) => near(v.pin[0], v.place[0], 1) && near(v.pin[1], v.place[1], 1);
  add('Map, published: a drag pans it, the pin with it; Zoom in keeps the view; ArrowUp moves it 40px',
    c0.tab === 0 && near(v1.e - v0.e, -60, 1) && near(v1.f, v0.f, 0.5) && onPin(v0) && onPin(v1)
    && near(v2.a / v1.a, Math.SQRT2, 1e-6) && near(v2.at[0], v1.at[0], 0.5) && near(v2.at[1], v1.at[1], 0.5) && onPin(v2)
    && v3.focus && near(v3.f - v2.f, 40, 1) && near(v3.e, v2.e, 0.5) && onPin(v3), JSON.stringify({ c0, v0, v1, v2, v3 }));
}
// A published Map's place (ours; map-place.js): with Business Name, Address, City and Country the map is named by them,
// a press on the pin shows a card with the name and a Get directions link to a new tab, and Escape folds it; a map with
// no fields keeps the name 'Map' and has no card.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; const at = (r) => ({ desktop: { area: [r, 2, r + 8, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [r, 2, r + 8, 10], z: 1, justify: 'flex-start', align: 'flex-start' } }); s.blocks = [{ id: 'map1', type: 'map', mapZoom: 12, mapName: 'Harbor Cafe', mapAddress: '1 Pier Rd', mapCity: 'Oslo', mapCountry: 'Norway', layout: at(1) }, { id: 'map2', type: 'map', mapZoom: 12, layout: at(20) }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const mc = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const pm = document.querySelector('#block-map1 .page-map'), card = () => pm.querySelector('.fe-map-card'), shown = () => !!card() && !card().hidden && card().getBoundingClientRect().height > 0; ${body} })()`);
  const p0 = mc(`pm.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(200); return JSON.stringify({ label: pm.getAttribute('aria-label'), pin: pm.querySelector('button.fe-map-pin')?.getAttribute('aria-label') ?? null, shown: shown() });`);
  browser(S, 'click', '#block-map1 button.fe-map-pin'); await pause(200);
  const p1 = mc(`const a = card()?.querySelector('.fe-map-dir-menu a'); return JSON.stringify({ shown: shown(), text: card()?.textContent ?? '', href: a?.getAttribute('href') ?? '', target: a?.getAttribute('target') ?? '', link: card()?.querySelector('.fe-map-dir')?.textContent ?? '' });`);
  browser(S, 'press', 'Escape'); await pause(100);
  const p2 = mc(`const other = document.querySelector('#block-map2 .page-map'); return JSON.stringify({ shown: shown(), plain: other.getAttribute('aria-label'), plainCard: !!other.querySelector('.fe-map-card') });`);
  add('Map, published: its place names it; a press on the pin shows the card with Get directions; Escape folds it; an empty map keeps "Map"',
    p0.label === 'Map: Harbor Cafe, 1 Pier Rd, Oslo, Norway' && p0.pin === 'Harbor Cafe' && !p0.shown
    && p1.shown && p1.text.includes('Harbor Cafe') && p1.link === 'Get directions' && p1.href.includes('1%20Pier%20Rd') && p1.target === '_blank'
    && !p2.shown && p2.plain === 'Map' && !p2.plainCard, JSON.stringify({ p0, p1, p2 }));
}
// A published Map card's Copy address and directions menu (ours; map-place.js): Kafe at 1 Main St, Oslo; Copy address puts
// the three lines on a stubbed clipboard and reads Copied; Get directions lists Google Maps, Apple Maps and OpenStreetMap
// directions links, ArrowDown walks them and Escape goes back to its button with the card open; after picking Apple Maps
// the menu opens with Apple Maps first on reload. Each link opens a new tab, so its text ends with the hidden words
// (opens in a new tab) that new-tab-links.js gives every such published link (12d77adb).
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'map1', type: 'map', mapZoom: 12, mapName: 'Kafe', mapAddress: '1 Main St', mapCity: 'Oslo', layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); localStorage.removeItem('fluid-editor:map-directions'); return 'true'; })()`);
  const open = () => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.feCopied = t; return Promise.resolve(); } } }); addEventListener('click', (e) => { if (e.target.closest?.('a[target]')) e.preventDefault(); }, true); const pm = document.querySelector('#block-map1 .page-map'); pm.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(200); pm.querySelector('button.fe-map-pin').click(); await sleep(50); return 'true'; })()`);
  const dc = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const card = document.querySelector('#block-map1 .fe-map-card'), list = card.querySelector('.fe-map-dir-menu'), btn = card.querySelector('.fe-map-dir'), items = () => [...list.querySelectorAll('a')].map((a) => ({ name: a.textContent, href: a.getAttribute('href'), target: a.getAttribute('target') })), at = () => document.activeElement?.textContent ?? ''; ${body} })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500); open();
  const d0 = dc(`const c = card.querySelector('.fe-map-copy'); c.click(); await sleep(50); const a = { copied: window.feCopied ?? null, label: c.textContent }; await sleep(2100); return JSON.stringify({ ...a, after: c.textContent, open: !list.hidden });`);
  const d1 = dc(`btn.focus(); return JSON.stringify({ focus: document.activeElement === btn });`);
  browser(S, 'press', 'ArrowDown'); await pause(80);
  const d2 = dc(`return JSON.stringify({ open: !list.hidden, expanded: btn.getAttribute('aria-expanded'), items: items(), at: at() });`);
  browser(S, 'press', 'ArrowDown'); await pause(80);
  const d3 = dc(`return JSON.stringify({ at: at() });`);
  browser(S, 'press', 'Escape'); await pause(80);
  const d4 = dc(`const r = { open: !list.hidden, back: document.activeElement === btn, card: !card.hidden }; btn.click(); await sleep(50); list.querySelector('a[data-svc="apple"]').click(); await sleep(50); return JSON.stringify({ ...r, closed: list.hidden });`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500); open();
  const d5 = dc(`btn.click(); await sleep(50); return JSON.stringify({ first: items()[0]?.name ?? '', n: items().length });`);
  const hrefs = d2.items?.map((i) => i.href) ?? [];
  add('Map card: Copy address, the directions menu and its last pick first',
    d0.copied === 'Kafe\n1 Main St\nOslo' && d0.label === 'Copied' && d0.after === 'Copy address' && !d0.open && d1.focus
    && d2.open && d2.expanded === 'true' && d2.items.map((i) => i.name).join() === 'Google Maps (opens in a new tab),Apple Maps (opens in a new tab),OpenStreetMap (opens in a new tab)' && d2.items.every((i) => i.target === '_blank')
    && hrefs[0].startsWith('https://www.google.com/maps/dir/') && hrefs[1].startsWith('https://maps.apple.com/?daddr=') && hrefs[2].startsWith('https://www.openstreetmap.org/directions')
    && d2.at === 'Google Maps (opens in a new tab)' && d3.at === 'Apple Maps (opens in a new tab)' && !d4.open && d4.back && d4.card && d4.closed
    && d5.first === 'Apple Maps (opens in a new tab)' && d5.n === 3, JSON.stringify({ d0, d1, d2, d3, d4, d5 }));
}
// A published Map card's Save contact (ours; map-place.js, contact-card.js): Kafé; Ørken at 1 Main St, Oslo, 0150, with
// the site's phone and email in Social Links; the button sits beside Get directions and saves 'Kafé; Ørken.vcf', a vCard
// 3.0 with the name escaped, the address in its slots, the phone and the email.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); m.socialLinks = [{ url: 'http://instagram.com/x' }, { url: 'tel:+4712345678' }, { url: 'mailto:a@b.co' }]; const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'map1', type: 'map', mapZoom: 12, mapName: 'Kafé; Ørken', mapAddress: '1 Main St', mapCity: 'Oslo, 0150', mapCountry: 'Norway', layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sv = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const pm = document.querySelector('#block-map1 .page-map'); pm.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(200); pm.querySelector('button.fe-map-pin').click(); await sleep(50);
    const card = pm.querySelector('.fe-map-card'), btn = card.querySelector('.fe-map-save'), acts = [...card.querySelectorAll('.fe-map-card-acts button')].map((b) => b.textContent);
    const made = URL.createObjectURL, click = HTMLAnchorElement.prototype.click, got = []; URL.createObjectURL = (x) => { got.push({ blob: x }); return made.call(URL, x); }; HTMLAnchorElement.prototype.click = function () { if (got.length) got[got.length - 1].name = this.download; };
    try { btn?.click(); for (let i = 0; i < 20 && !got.length; i++) await sleep(50); } finally { URL.createObjectURL = made; HTMLAnchorElement.prototype.click = click; }
    return JSON.stringify({ shown: !card.hidden, acts, name: got[0]?.name ?? null, type: got[0]?.blob.type ?? '', text: got[0] ? await got[0].blob.text() : '' }); })()`);
  add('Map card: Save contact saves <Business Name>.vcf with the name, address, phone and email',
    sv.shown && sv.acts.join() === 'Copy address,Get directions,Save contact' && sv.name === 'Kafé; Ørken.vcf' && sv.type.startsWith('text/vcard')
    && sv.text.startsWith('BEGIN:VCARD\r\nVERSION:3.0') && sv.text.includes('FN:Kafé\\; Ørken') && sv.text.includes('ADR:;;1 Main St;Oslo;;0150;Norway')
    && sv.text.includes('TEL:+4712345678') && sv.text.includes('EMAIL:a@b.co'), JSON.stringify(sv));
}
// A published Map zooms about a point (ours, inferred; map-zoom.js): with it focused, + is one step (scale √2) and the saved
// zoom stays 12; a Ctrl wheel of -100 at 100px right of the centre is one more (scale 2) and the map point under that pointer
// stays within 1px; 0 goes back to scale 1 about 200 200; a plain wheel over it scrolls the page, not the map, and shows the note.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'map1', type: 'map', mapControls: true, mapZoom: 12, layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const mq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const pm = document.querySelector('#block-map1 .page-map'), g = pm.querySelector('.fe-map > g'), scale = () => parseFloat(g.getAttribute('transform').split('scale(')[1]), mapAt = (x, y) => { const i = g.getScreenCTM().inverse(); return [i.a * x + i.c * y + i.e, i.b * x + i.d * y + i.f]; }, onScreen = (p) => { const m = g.getScreenCTM(); return [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]; }, saved = () => JSON.parse(localStorage.getItem('fluid-editor:model:v2')).sections[1].blocks.find((b) => b.id === 'map1').mapZoom, mid = () => { const r = pm.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; ${body} })()`);
  const z0 = mq(`pm.scrollIntoView({ block: 'center', behavior: 'instant' }); await sleep(200); pm.focus(); return JSON.stringify({ c: mid(), s: scale(), focus: document.activeElement === pm });`);
  browser(S, 'press', '+'); await pause(100);
  const z1 = mq(`return JSON.stringify({ s: scale(), saved: saved() });`);
  const z2 = mq(`const p = [${z0.c[0] + 100}, ${z0.c[1]}], was = mapAt(...p), ev = new WheelEvent('wheel', { deltaY: -100, ctrlKey: true, clientX: p[0], clientY: p[1], bubbles: true, cancelable: true }); pm.dispatchEvent(ev); await sleep(50); const now = onScreen(was); return JSON.stringify({ s: scale(), kept: ev.defaultPrevented, moved: Math.hypot(now[0] - p[0], now[1] - p[1]) });`);
  browser(S, 'press', '0'); await pause(100);
  const z3 = mq(`return JSON.stringify({ s: scale(), at: mapAt(...mid()), saved: saved(), y: scrollY });`);
  wheel(S, z0.c[0], z0.c[1], z3.y > 0 ? -100 : 100); await pause(400);
  const z4 = mq(`return JSON.stringify({ s: scale(), y: scrollY, note: !!pm.querySelector('.fe-map-note.is-shown') });`);
  add('Map, published: + zooms a step; Ctrl+wheel zooms about the pointer; 0 goes back; a plain wheel scrolls the page',
    z0.focus && z0.s === 1 && Math.abs(z1.s - Math.SQRT2) < 1e-9 && z1.saved === 12 && z2.kept && Math.abs(z2.s - 2) < 1e-9 && z2.moved < 1
    && z3.s === 1 && near(z3.at, [200, 200], 0.5) && z3.saved === 12 && z4.s === 1 && z4.y !== z3.y && z4.note, JSON.stringify({ z0, z1, z2, z3, z4 }));
}
// A published two-series Bar Chart's legend (ours, inferred): a press on the second item hides that series' bars and greys the
// item (aria-pressed false), the first series' bars still show; a second press shows them again.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'chart1', type: 'shape', standin: 'chart', label: 'Chart', chartLegend: true, chartData: [['', 'A', 'B'], ['One', '100', '200'], ['Two', '150', '50']], layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const lg = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const lis = [...document.querySelectorAll('.chart-block-legend li')], gone = (e) => { const c = getComputedStyle(e); return c.display === 'none' || c.opacity === '0'; }, state = (k) => [...document.querySelectorAll('.fe-chart-bar[data-series="' + k + '"]')].map(gone); const a = { pressed: lis.map((l) => l.getAttribute('aria-pressed')), role: lis[1]?.getAttribute('role'), s0: state(0), s1: state(1) }; lis[1].click(); await sleep(50); const b = { pressed: lis[1].getAttribute('aria-pressed'), s0: state(0), s1: state(1) }; lis[1].click(); await sleep(50); const c = { pressed: lis[1].getAttribute('aria-pressed'), s0: state(0), s1: state(1) }; return JSON.stringify({ n: lis.length, a, b, c }); })()`);
  const all = (xs, v) => xs.length === 2 && xs.every((x) => x === v);
  add('Chart: a legend press hides its series; again shows it', lg.n === 2 && lg.a.role === 'button' && lg.a.pressed.join() === 'true,true' && all(lg.a.s0, false) && all(lg.a.s1, false)
    && lg.b.pressed === 'false' && all(lg.b.s0, false) && all(lg.b.s1, true) && lg.c.pressed === 'true' && all(lg.c.s0, false) && all(lg.c.s1, false), JSON.stringify(lg));
}
// A published default Pie Chart's legend (ours, inferred): a press on Las Vegas hides its slice and the two left close the
// disc, New York's path ending at the bottom (229.5 214.5, half the disc) with the words 'New York: 150 (50%)'; a second
// press brings three slices back, New York at 27% again.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'chart1', type: 'shape', standin: 'chart', label: 'Chart', chartType: 'Pie Chart', chartLegend: true, layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pl = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const lis = [...document.querySelectorAll('#block-chart1 .chart-block-legend li')], plot = document.querySelector('#block-chart1 .fe-chart-plot'), ny = () => plot.querySelector('svg [data-series="0"]'), words = (m) => m.dataset.tip ?? m.querySelector(':scope > title')?.textContent, end = () => ny().getAttribute('d').trim().split(/[\\s,A-Za-z]+/).filter(Boolean).slice(-2).map(Number), state = () => ({ shown: [...plot.querySelectorAll('svg [data-series]')].filter((m) => getComputedStyle(m).display !== 'none').length, end: end(), ny: words(ny()), name: plot.getAttribute('aria-label') }); const a = state(); lis[1].click(); await sleep(50); const b = state(); lis[1].click(); await sleep(50); const c = state(); return JSON.stringify({ n: lis.length, a, b, c }); })()`);
  const near = (p, q) => Math.abs(p[0] - q[0]) <= 0.01 && Math.abs(p[1] - q[1]) <= 0.01;
  add('Chart: a Pie legend press closes the disc and says the shares left; again brings the slice back',
    pl.n === 3 && pl.a.shown === 3 && pl.a.ny === 'New York: 150 (27%)'
    && pl.b.shown === 2 && near(pl.b.end, [229.5, 214.5]) && pl.b.ny === 'New York: 150 (50%)' && pl.b.name === 'Pie Chart: New York 150 (50%), San Francisco 150 (50%)'
    && pl.c.shown === 3 && !near(pl.c.end, [229.5, 214.5]) && pl.c.ny === 'New York: 150 (27%)', JSON.stringify(pl));
}
// A published three-row Bar Chart from the keyboard (ours, inferred): with its plot focused, ArrowRight shows a label over the
// first bar whose text is that bar's words (its data-tip, lifted off its <title>) and puts it in the live region; ArrowRight again the second's; End the last's.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'chart2', type: 'shape', standin: 'chart', label: 'Chart', chartData: [['', 'A'], ['One', '100'], ['Two', '150'], ['Three', '50']], layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const ck = (body) => evalJs(S, `(async () => { const p = document.querySelector('#block-chart2 .fe-chart-plot'), tip = () => p.querySelector('.fe-chart-tip'), live = () => document.querySelector('#block-chart2 .fe-chart-live'), shown = (e) => !!e && e.getClientRects().length > 0; ${body} })()`);
  const titles = ck(`p.focus(); return JSON.stringify({ focus: document.activeElement === p, tab: p.getAttribute('tabindex'), t: [...p.querySelectorAll('.fe-chart-bar')].map((t) => t.dataset.tip) });`);
  const step = async (key) => { browser(S, 'press', key); await pause(80); return ck(`return JSON.stringify({ tip: shown(tip()) ? tip().textContent : null, live: live() ? live().textContent : null });`); };
  const r1 = await step('ArrowRight'), r2 = await step('ArrowRight'), rEnd = await step('End');
  const same = (r, t) => !!t && r.tip === t && r.live === t;
  add('Chart, published: arrows and End read each bar', titles.focus && titles.tab === '0' && titles.t.length === 3 && titles.t[0] === 'One: 100'
    && same(r1, titles.t[0]) && same(r2, titles.t[1]) && same(rEnd, titles.t[2]), JSON.stringify({ titles, r1, r2, rEnd }));
}
// A published chart's Show data (chart-table.js, ours, inferred): on the three-row Bar Chart one button named Show data, folded
// (aria-expanded false), no table shown; a press opens a table of the rows under the series' names and the button reads Hide
// data; a second press folds it. On the editor canvas the chart has no such button.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const chart = `{ id: 'chart2', type: 'shape', standin: 'chart', label: 'Chart', chartData: [['', 'A'], ['One', '100'], ['Two', '150'], ['Three', '50']], layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }`;
  const canvas = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [${chart}]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); fe.load(m); await new Promise((r) => setTimeout(r, 400)); const blk = document.getElementById('site-frame').contentDocument.querySelector('#block-chart2'); return JSON.stringify({ block: !!blk, buttons: blk ? [...blk.querySelectorAll('button')].filter((b) => /data/i.test(b.textContent)).length : -1, tables: blk ? blk.querySelectorAll('table').length : -1 }); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sd = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const blk = document.querySelector('#block-chart2'), btns = [...blk.querySelectorAll('button')].filter((b) => /data/i.test(b.textContent)), btn = btns[0], shown = (e) => !!e && !e.hidden && e.getClientRects().length > 0, table = () => btn && document.getElementById(btn.getAttribute('aria-controls')), read = () => { const t = table(); return { text: btn.textContent.trim(), expanded: btn.getAttribute('aria-expanded'), shown: shown(t), inBlock: !!t && blk.contains(t), head: t ? [...t.querySelectorAll('thead th')].map((c) => c.textContent) : null, rows: t ? [...t.querySelectorAll('tbody tr')].map((r) => [...r.cells].map((c) => c.textContent)) : null }; }; if (!btn) return JSON.stringify({ n: 0 }); const a = read(); btn.click(); await sleep(50); const b = read(); btn.click(); await sleep(50); const c = read(); return JSON.stringify({ n: btns.length, a, b, c }); })()`);
  add('Chart, published: Show data opens a table of its rows; again folds it; the canvas has no such button',
    canvas.block && canvas.buttons === 0 && canvas.tables === 0 && sd.n === 1
    && sd.a.text === 'Show data' && sd.a.expanded === 'false' && !sd.a.shown
    && sd.b.text === 'Hide data' && sd.b.expanded === 'true' && sd.b.shown && sd.b.inBlock && JSON.stringify(sd.b.head) === JSON.stringify(['', 'A'])
    && JSON.stringify(sd.b.rows) === JSON.stringify([['One', '100'], ['Two', '150'], ['Three', '50']])
    && sd.c.text === 'Show data' && sd.c.expanded === 'false' && !sd.c.shown, JSON.stringify({ canvas, sd }));
}
// The open Show data table's three buttons (chart-table.js, ours): on a Bar Chart with a cell holding a comma, Show data shows
// Download CSV, Copy table and Save as picture. Copy puts the rows tab-separated on a stubbed clipboard and reads Copied; the
// CSV quotes the comma cell; the picture is a .png blob. Each says so in the status line.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'chart5', type: 'shape', standin: 'chart', label: 'Chart', chartType: 'Bar Chart', chartData: [['', 'A'], ['Q1', 3], ['Q2', '1,5']], layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const tb = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const blk = document.querySelector('#block-chart5'), toggle = blk && blk.querySelector('.fe-chart-data-toggle'); if (!toggle) return JSON.stringify({ toggle: false });
    toggle.click(); await sleep(50);
    const shown = (e) => !!e && e.getClientRects().length > 0, tools = [...blk.querySelectorAll('[data-chart-act]')], by = (t) => tools.find((b) => b.textContent.trim() === t), note = () => blk.querySelector('.fe-chart-data-note')?.textContent || '';
    const names = tools.filter(shown).map((b) => b.textContent.trim());
    let copied = null; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { copied = t; } } });
    const cp = by('Copy table'); cp.click(); await sleep(50); const copy = { copied, label: cp.textContent, note: note() };
    const made = URL.createObjectURL, click = HTMLAnchorElement.prototype.click; let got = []; URL.createObjectURL = (x) => { got.push({ blob: x }); return made.call(URL, x); }; HTMLAnchorElement.prototype.click = function () { got[got.length - 1].name = this.download; };
    try { by('Download CSV').click(); await sleep(50); by('Save as picture').click(); for (let i = 0; i < 40 && got.length < 2; i++) await sleep(100); } finally { URL.createObjectURL = made; HTMLAnchorElement.prototype.click = click; }
    const csv = got[0] ? { text: await got[0].blob.text(), name: got[0].name } : null, png = got[1] ? { type: got[1].blob.type, name: got[1].name, size: got[1].blob.size } : null;
    return JSON.stringify({ toggle: true, names, copy, csv, png, note: note() }); })()`);
  add('Chart, published: Show data\'s Download CSV, Copy table and Save as picture', tb.toggle
    && JSON.stringify(tb.names) === JSON.stringify(['Download CSV', 'Copy table', 'Save as picture'])
    && tb.copy.copied === '\tA\nQ1\t3\nQ2\t1,5' && tb.copy.label === 'Copied' && /Copied/.test(tb.copy.note)
    && !!tb.csv && tb.csv.text.split('\n').includes('Q2,"1,5"') && tb.csv.name === 'chart.csv'
    && !!tb.png && /\.png$/.test(tb.png.name) && tb.png.type === 'image/png' && tb.png.size > 0 && /Saved .*\.png/.test(tb.note), JSON.stringify(tb));
}
// A published chart under the pointer (chart-hover.js, ours, inferred): on the same three-row Bar Chart the pointer at the
// second bar's centre shows 'Two: 150' and no mark keeps a <title>; on a two-series Line Chart the pointer at the second
// column's x, 20px above the axis, draws the guide at that column and reads 'Two: A 150 (+50, +50%), B 50 (-150, -75%)', each
// series with its change since the column before (#1221); out of the plot the label hides.
{
  const hover = async (id, data, type) => {
    goto(S, `${BASE}/index.html`); await pause(1800);
    evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: '${id}', type: 'shape', standin: 'chart', label: 'Chart', chartType: '${type}', chartData: ${JSON.stringify(data)}, layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    const q = (body) => evalJs(S, `(async () => { const p = document.querySelector('#block-${id} .fe-chart-plot'), svg = p.querySelector('svg'), tip = () => p.querySelector('.fe-chart-tip'), shown = (e) => !!e && e.getClientRects().length > 0 && !e.hidden, label = () => (shown(tip()) ? tip().textContent : null); ${body} })()`);
    q(`p.scrollIntoView({ block: 'center', behavior: 'instant' }); return 'true';`); await pause(1000);
    return q;
  };
  const qb = await hover('chart2', [['', 'A'], ['One', '100'], ['Two', '150'], ['Three', '50']], 'Bar Chart');
  const b0 = qb(`const r = p.querySelectorAll('.fe-chart-bar')[1].getBoundingClientRect(); return JSON.stringify({ at: [r.left + r.width / 2, r.top + r.height / 2], titles: p.querySelectorAll('title').length });`);
  mouse(S, 'move', ...b0.at); await pause(100);
  const b1 = qb(`return JSON.stringify({ label: label() });`);
  const ql = await hover('chart4', [['', 'A', 'B'], ['One', '100', '200'], ['Two', '150', '50']], 'Line Chart');
  const l0 = ql(`const m = svg.getScreenCTM(), c = p.querySelectorAll('.fe-chart-point')[1], r = c.getBoundingClientRect(), x = r.left + r.width / 2; return JSON.stringify({ at: [x, m.d * 200.5 + m.f - 20], x });`);
  mouse(S, 'move', ...l0.at); await pause(100);
  const l1 = ql(`const g = svg.querySelector('.fe-chart-guide'), r = g && g.getClientRects().length ? g.getBoundingClientRect() : null; return JSON.stringify({ label: label(), guide: r && r.left + r.width / 2 });`);
  mouse(S, 'move', 2, 2); await pause(100);
  const l2 = ql(`return JSON.stringify({ label: label() });`);
  add('Chart, published: the pointer reads a bar; on a Line Chart a column with its guide; leaving hides it', b0.titles === 0 && b1.label === 'Two: 150'
    && l1.label === 'Two: A 150 (+50, +50%), B 50 (-150, -75%)' && l1.guide !== null && Math.abs(l1.guide - l0.x) <= 1 && l2.label === null, JSON.stringify({ b0, b1, l0, l1, l2 }));
}
// A published Line Chart of 10 columns zoomed by a drag (chart-zoom.js, ours, inferred): dragged from the 3rd column's x to the
// 6th's, 4 column labels show and a Reset zoom button; ArrowRight on the focused plot steps through those 4 points only; a
// double-click shows the 10 labels again and takes the button away. A drag across a Pie Chart changes none of its slices.
{
  const ten = [['', 'A'], ...Array.from({ length: 10 }, (_, n) => [`C${n + 1}`, String(10 + n * 7)])];
  const load = async (id, type) => {
    goto(S, `${BASE}/index.html`); await pause(1800);
    evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: '${id}', type: 'shape', standin: 'chart', label: 'Chart', chartType: '${type}', chartData: ${JSON.stringify(ten)}, layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    const q = (body) => evalJs(S, `(async () => { const p = document.querySelector('#block-${id} .fe-chart-plot'), svg = p.querySelector('svg'), tip = () => p.querySelector('.fe-chart-tip'), labels = () => [...svg.querySelectorAll('text.fe-chart-text[text-anchor="middle"]')].filter((t) => getComputedStyle(t).display !== 'none').map((t) => t.textContent), reset = () => [...document.querySelectorAll('#block-${id} button')].filter((b) => b.textContent.trim() === 'Reset zoom' && b.getClientRects().length > 0).length; ${body} })()`);
    q(`p.scrollIntoView({ block: 'center', behavior: 'instant' }); return 'true';`); await pause(1000);
    return q;
  };
  const sweep = async (from, to, y) => {
    mouse(S, 'move', from, y); await pause(60); mouse(S, 'down', from, y, { buttons: 1 }); await pause(40);
    for (let i = 1; i <= 4; i++) { mouse(S, 'move', from + ((to - from) * i) / 4, y, { buttons: 1 }); await pause(30); }
    mouse(S, 'up', to, y); await pause(200);
  };
  const ql = await load('chart6', 'Line Chart');
  const l0 = ql(`const s = svg.getBoundingClientRect(), x = (n) => { const r = p.querySelectorAll('.fe-chart-point')[n].getBoundingClientRect(); return r.left + r.width / 2; }; return JSON.stringify({ from: x(2), to: x(5), y: s.top + s.height / 2, labels: labels(), reset: reset() });`);
  await sweep(l0.from, l0.to, l0.y);
  const l1 = ql(`return JSON.stringify({ labels: labels(), reset: reset() });`);
  ql(`p.focus(); return 'true';`);
  const steps = [];
  for (let i = 0; i < 6; i++) { browser(S, 'press', 'ArrowRight'); await pause(80); steps.push(ql(`return JSON.stringify(tip() && !tip().hidden ? tip().textContent : null);`)); }
  const l2 = ql(`p.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, cancelable: true })); await new Promise((r) => setTimeout(r, 50)); return JSON.stringify({ labels: labels(), reset: reset() });`);
  const qp = await load('chart7', 'Pie Chart');
  const p0 = qp(`const s = svg.getBoundingClientRect(); return JSON.stringify({ from: s.left + s.width * 0.3, to: s.left + s.width * 0.7, y: s.top + s.height / 2, d: [...svg.querySelectorAll('[data-series]')].map((m) => m.getAttribute('d')) });`);
  await sweep(p0.from, p0.to, p0.y);
  const p1 = qp(`return JSON.stringify({ d: [...svg.querySelectorAll('[data-series]')].map((m) => m.getAttribute('d')), shown: [...svg.querySelectorAll('[data-series]')].filter((m) => getComputedStyle(m).display !== 'none').length, reset: reset() });`);
  add('Chart, published: a drag zooms a Line Chart into its columns; a double-click shows all; a Pie is left alone',
    l0.labels.length === 10 && l0.reset === 0 && JSON.stringify(l1.labels) === JSON.stringify(['C3', 'C4', 'C5', 'C6']) && l1.reset === 1
    && JSON.stringify(steps) === JSON.stringify(['C3: 24', 'C4: 31', 'C5: 38', 'C6: 45', 'C6: 45', 'C6: 45'])
    && l2.labels.length === 10 && l2.reset === 0
    && p0.d.length === 10 && JSON.stringify(p1.d) === JSON.stringify(p0.d) && p1.shown === 10 && p1.reset === 0, JSON.stringify({ l0, l1, steps, l2, p0, p1 }));
}
// A published Bar Chart's switches (chart-tools.js, ours): on groups A 3, B 9, C 6, D 2 (a second series T hidden from the
// legend first), Sort bars makes the column labels read B, C, A, D, the first bar the keys reach is B's and the plot's name says
// 'sorted, highest first'; a second press reads A, B, C, D again. Average draws one line, labelled 'Avg 5'; hiding S from the
// legend takes it away.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'chart8', type: 'shape', standin: 'chart', label: 'Chart', chartType: 'Bar Chart', chartLegend: true, chartData: [['', 'S', 'T'], ['A', '3', '1'], ['B', '9', '1'], ['C', '6', '1'], ['D', '2', '1']], layout: { desktop: { area: [1, 2, 21, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 21, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const tl = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const blk = document.querySelector('#block-chart8'), p = blk && blk.querySelector('.fe-chart-plot'); if (!p) return JSON.stringify({ plot: false });
    const tool = (t) => [...blk.querySelectorAll('button')].find((b) => b.textContent.trim() === t), lis = [...blk.querySelectorAll('.chart-block-legend li')];
    const labels = () => [...p.querySelectorAll('svg text.fe-chart-text[text-anchor="middle"]')].sort((a, b) => +a.getAttribute('x') - +b.getAttribute('x')).map((t) => t.textContent).join(',');
    const firstBar = () => { const m = [...p.querySelectorAll('svg .fe-chart-bar')].find((b) => getComputedStyle(b).display !== 'none'); return m ? m.dataset.tip ?? m.querySelector('title')?.textContent : null; };
    const avg = () => [...p.querySelectorAll('svg .fe-chart-avg')].filter((g) => getComputedStyle(g).display !== 'none').map((g) => g.textContent.trim());
    const sort = tool('Sort bars'), average = tool('Average');
    if (!sort || !average || lis.length !== 2) return JSON.stringify({ sort: !!sort, average: !!average, lis: lis.length });
    lis[1].click(); await sleep(100);
    const a = { labels: labels(), pressed: sort.getAttribute('aria-pressed') };
    sort.click(); await sleep(600);
    const b = { labels: labels(), pressed: sort.getAttribute('aria-pressed'), first: firstBar(), name: p.getAttribute('aria-label') };
    sort.click(); await sleep(600);
    const c = { labels: labels(), pressed: sort.getAttribute('aria-pressed'), first: firstBar(), name: p.getAttribute('aria-label') };
    const d0 = avg(); average.click(); await sleep(100);
    const d = { before: d0, after: avg(), pressed: average.getAttribute('aria-pressed') };
    lis[0].click(); await sleep(100);
    return JSON.stringify({ a, b, c, d, e: avg() }); })()`);
  add('Chart, published: Sort bars orders bars high to low; Average draws a mean line',
    tl.a?.labels === 'A,B,C,D' && tl.a.pressed === 'false'
    && tl.b.labels === 'B,C,A,D' && tl.b.pressed === 'true' && /^B\b/.test(tl.b.first || '') && /sorted, highest first/.test(tl.b.name || '')
    && tl.c.labels === 'A,B,C,D' && tl.c.pressed === 'false' && /^A\b/.test(tl.c.first || '') && !/sorted/.test(tl.c.name || '')
    && tl.d.before.length === 0 && JSON.stringify(tl.d.after) === JSON.stringify(['Avg 5']) && tl.d.pressed === 'true'
    && Array.isArray(tl.e) && tl.e.length === 0, JSON.stringify(tl));
}
// A published Bar Chart below the fold draws itself once it comes into view (chart-motion.js, ours, inferred): before any
// scroll its first bar is scaled down (scaleY under 1); scrolled into view, a second later it stands at full height (none or
// scale 1). Under emulated reduced motion it is at full height before any scroll (headless Chrome only, required here).
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 120, mobile: 120 }; s.blocks = [{ id: 'chart3', type: 'shape', standin: 'chart', label: 'Chart', chartData: [['', 'A'], ['One', '100'], ['Two', '150'], ['Three', '50']], layout: { desktop: { area: [101, 2, 121, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [101, 2, 121, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  const read = `(() => { const p = document.querySelector('#block-chart3 .fe-chart-plot'), bar = p && p.querySelector('.fe-chart-bar'); if (!bar) return JSON.stringify(null); const t = getComputedStyle(bar).transform, m = /^matrix\\((.*)\\)$/.exec(t); return JSON.stringify({ top: p.getBoundingClientRect().top, h: innerHeight, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, t, sy: t === 'none' ? 1 : m ? +m[1].split(',')[3] : null }); })()`;
  // The page opens under an emulated media feature each time, so the row reads the same on a Mac whose system asks for
  // reduced motion (the macOS runners do: every read there gave reduced true) as on one that does not.
  const media = (value, js) => (String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value }], url: `${BASE}/page.html?saved`, js })) : null);
  const moved = media('no-preference', `(async () => { await new Promise((res) => setTimeout(res, 1500)); const before = JSON.parse(${read}); document.querySelector('#block-chart3 .fe-chart-plot').scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((res) => setTimeout(res, 1000)); return JSON.stringify({ before, after: JSON.parse(${read}) }); })()`);
  const before = moved?.before, after = moved?.after;
  const calm = media('reduce', `(async () => { await new Promise((res) => setTimeout(res, 1500)); return ${read}; })()`);
  add('Chart, published: bars rise once scrolled into view', !!before && !!after && before.top > before.h && !before.reduced && before.sy !== null && before.sy < 1
    && after.top < after.h && after.sy === 1 && !!calm?.reduced && calm.sy === 1, JSON.stringify({ before, calm, after }));
}
// A published Quote's Effects > Appear (quote-appear.js, ours, inferred): in the third section, below the fold, a Slide Up
// quote's figure waits at opacity 0; scrolled into view, 1.5 s later it is at opacity 1 and transform none. A None quote is at
// opacity 1 before any scroll. Under emulated reduced motion the Slide Up quote is at opacity 1 before any scroll.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  // The third section is put back after the row: its quotes say 'story', which the Search Field rows below look for elsewhere.
  const third = evalJs(S, `(() => JSON.stringify(fe.model.sections[2]))()`);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); m.sections[1].rows = { desktop: 120, mobile: 120 }; const s = m.sections[2]; s.rows = { desktop: 12, mobile: 24 }; const q = (id, appear, c) => ({ id, type: 'shape', standin: 'quote', label: 'Quote', appear, layout: { desktop: { area: [1, c, 9, c + 6], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 9, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }); s.blocks = [q('qslide', 'Slide Up', 2), q('qnone', 'None', 8)]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  const read = `(() => { const f = (id) => document.querySelector('#block-' + id + ' figure'), a = f('qslide'), n = f('qnone'); if (!a || !n) return JSON.stringify(null); const s = getComputedStyle(a); return JSON.stringify({ top: a.getBoundingClientRect().top, h: innerHeight, reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, mark: a.dataset.appear, op: +s.opacity, t: s.transform, none: +getComputedStyle(n).opacity, noneMark: n.hasAttribute('data-appear') }); })()`;
  // The page opens under an emulated media feature each time, so the row reads the same on a Mac whose system asks for
  // reduced motion (the macOS runners do: every read there gave reduced true) as on one that does not.
  const media = (value, js) => (String(S).startsWith('cdp:') ? JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-reduced-motion', value }], url: `${BASE}/page.html?saved`, js })) : null);
  const moved = media('no-preference', `(async () => { await new Promise((res) => setTimeout(res, 1500)); const before = JSON.parse(${read}); document.querySelector('#block-qslide figure').scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise((res) => setTimeout(res, 1500)); return JSON.stringify({ before, after: JSON.parse(${read}) }); })()`);
  const before = moved?.before, after = moved?.after;
  const calm = media('reduce', `(async () => { await new Promise((res) => setTimeout(res, 1500)); return ${read}; })()`);
  add('Quote, published: Slide Up plays once scrolled into view; None at once', !!before && !!after && before.top > before.h && !before.reduced
    && before.mark === 'Slide Up' && before.op === 0 && before.none === 1 && !before.noneMark
    && after.top < after.h && after.op === 1 && after.t === 'none' && !!calm?.reduced && calm.op === 1, JSON.stringify({ before, calm, after }));
  evalJs(S, `(() => { const m = JSON.parse(localStorage.getItem('fluid-editor:model:v2')); m.sections[2] = ${JSON.stringify(third)}; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
}
// A published Menu with the default text (ours, inferred: the oracle's second menu was not read): its names are tabs; a press
// on DRINKS shows the wine in place of the meals and marks DRINKS aria-selected. The canvas shows the first menu alone.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const canvasMenus = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', layout: { desktop: { area: [1, 2, 29, 14], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 29, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return JSON.stringify(document.getElementById('site-frame').contentDocument.querySelectorAll('#block-menu1 .menus > .menu:not([hidden])').length); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const mt = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b = document.getElementById('block-menu1'), tabs = [...b.querySelectorAll('.menu-select-labels')], seen = () => [...b.querySelectorAll('.menu-item-title')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent); const a = { names: tabs.map((t) => t.textContent), role: tabs[1]?.getAttribute('role'), sel: tabs.map((t) => t.getAttribute('aria-selected')), items: seen() }; tabs[1].click(); await sleep(50); return JSON.stringify({ a, sel: tabs.map((t) => t.getAttribute('aria-selected')), on: tabs[1].classList.contains('is-on'), items: seen() }); })()`);
  add('Menu, published: DRINKS shows the wine in place of the meals', canvasMenus === 1 && mt.a.names.join() === 'MEALS,DRINKS' && mt.a.role === 'tab' && mt.a.sel.join() === 'true,false' && mt.a.items.includes('LE PAYSAN')
    && mt.sel.join() === 'false,true' && mt.on && mt.items.some((t) => t.startsWith('Sauvignon Blanc')) && !mt.items.includes('LE PAYSAN'), JSON.stringify({ canvasMenus, mt }));
}
// The shown menu goes in the address (menu-tabs.js): on page.html pressing Happy Hour writes #block-menu1-happy-hour with no
// new history entry; a fresh load at that address (another query, so no same-page jump) shows Happy Hour, and a hashchange
// to Dinner's address shows Dinner.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', sp: { mnText: 'Dinner\\n======\\nSoup\\n$5\\n\\nHappy Hour\\n==========\\nSpritz\\n$7' }, layout: { desktop: { area: [1, 2, 29, 14], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 29, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  const read = `const b = document.getElementById('block-menu1'), tabs = [...b.querySelectorAll('.menu-select-labels')], now = () => ({ hash: location.hash, sel: tabs.map((t) => t.getAttribute('aria-selected')), items: [...b.querySelectorAll('.menu-item-title')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent) });`;
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const press = evalJs(S, `(async () => { ${read} const a = now(), h0 = history.length; tabs[1].click(); await new Promise((res) => setTimeout(res, 50)); return JSON.stringify({ a, b: now(), same: history.length === h0 }); })()`);
  goto(S, `${BASE}/page.html?saved&again#block-menu1-happy-hour`); await pause(1500);
  const opened = evalJs(S, `(async () => { ${read} const a = now(); location.hash = '#block-menu1-dinner'; await new Promise((res) => setTimeout(res, 200)); return JSON.stringify({ a, b: now() }); })()`);
  add('Menu, published: the shown menu goes in the address and an address opens its menu', !!press && press.a.items.join() === 'Soup' && press.b.hash === '#block-menu1-happy-hour' && press.same && press.b.items.join() === 'Spritz'
    && !!opened && opened.a.sel.join() === 'false,true' && opened.a.items.join() === 'Spritz' && opened.b.sel.join() === 'true,false' && opened.b.items.join() === 'Soup', JSON.stringify({ press, opened }));
}
// Filter chips (menu-filter.js): on page.html a Menu with 'Soup (V)', 'Steak' and 'Salad (V) (GF)' shows Vegetarian and
// Gluten free; Vegetarian leaves 2 shown, 'Showing 2 of 3'; Gluten free too leaves 1; Clear shows 3. No marks, no row.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; const at = (a) => ({ desktop: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' } }); s.blocks = [{ id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', sp: { mnText: 'Soup (V)\\n$5\\n\\nSteak\\n$20\\n\\nSalad (V) (GF)\\n$9' }, layout: at([1, 2, 29, 14]) }, { id: 'menu2', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', sp: { mnText: 'Tea\\n$2' }, layout: at([1, 16, 29, 28]) }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const mf = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b = document.getElementById('block-menu1'), chips = b ? [...b.querySelectorAll('.menu-filter-chip')] : [], clear = b && b.querySelector('.menu-filter-clear'), now = () => ({ items: [...b.querySelectorAll('.menu-item-title')].filter((e) => e.getClientRects().length > 0).length, count: b.querySelector('.menu-filter-count')?.textContent, pressed: chips.map((c) => c.getAttribute('aria-pressed')) }); if (!chips.length || !clear) return JSON.stringify({ chips: chips.length }); const a = { names: chips.map((c) => c.textContent), live: b.querySelector('.menu-filter-count').getAttribute('aria-live'), tag: chips[0].tagName, ...now() }; chips[0].click(); await sleep(50); const veg = now(); chips[1].click(); await sleep(50); const both = now(); clear.click(); await sleep(50); return JSON.stringify({ a, veg, both, cleared: now(), none: document.querySelectorAll('#block-menu2 .menu-filter').length }); })()`);
  add('Menu, published: filter chips Vegetarian and Gluten free show the items carrying them', !!mf && !!mf.a && mf.a.names.join() === 'Vegetarian,Gluten free' && mf.a.live === 'polite' && mf.a.tag === 'BUTTON' && mf.a.items === 3 && mf.a.pressed.join() === 'false,false'
    && mf.veg.items === 2 && mf.veg.count === 'Showing 2 of 3' && mf.veg.pressed.join() === 'true,false' && mf.both.items === 1 && mf.both.count === 'Showing 1 of 3'
    && mf.cleared.items === 3 && mf.cleared.pressed.join() === 'false,false' && mf.none === 0, JSON.stringify(mf));
}
// Find a dish (menu-find.js): on page.html a Menu of 14 items in Starters and Mains; typing 'saffron', which only the
// Mains' Saffron Risotto holds, leaves that one item shown, folds Starters away and reads 'Showing 1 of 14'.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const fdText = ['Starters\\n--------', ...['Soup', 'Bread', 'Olives', 'Salad', 'Toast', 'Pate', 'Oysters'].map((n) => `${n}\\n$5`)].join('\\n\\n')
    + '\\n\\n\\n' + ['Mains\\n--------', ...['Steak', 'Saffron Risotto', 'Fish', 'Duck', 'Lamb', 'Pie', 'Curry'].map((n) => `${n}\\n$20`)].join('\\n\\n');
  evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 60, mobile: 60 }; s.blocks = [{ id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', sp: { mnText: '${fdText}' }, layout: { desktop: { area: [1, 2, 29, 50], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 29, 50], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const fd = evalJs(S, `(async () => { const b = document.getElementById('block-menu1'), input = b && b.querySelector('.menu-find-input'), vis = (sel) => [...b.querySelectorAll(sel)].filter((e) => e.getClientRects().length > 0); if (!input) return JSON.stringify({ input: false }); const a = vis('.menu-item').length; input.focus(); input.value = 'saffron'; input.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((res) => setTimeout(res, 100)); return JSON.stringify({ a, items: vis('.menu-item-title').map((e) => e.textContent), sections: vis('.menu-section').length, count: b.querySelector('.menu-find-count').textContent }); })()`);
  add('Menu, published: Find a dish hides the items the typed word leaves out', !!fd && fd.a === 14 && fd.items?.join() === 'Saffron Risotto' && fd.sections === 1 && fd.count === 'Showing 1 of 14', JSON.stringify(fd));
}
// menu leaders (menu-leaders.js): a Menu with 'Soup' at 8, Price Leaders on and Dots, draws a .menu-leader whose bottom border
// is dotted and whose right edge meets the price's left, on the canvas and on the published page; off, none.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const mlRead = `const b = d.getElementById('block-menu1'), ls = b ? [...b.querySelectorAll('.menu-leader')] : [], l = ls[0], p = b && b.querySelector('.menu-item-price-bottom'), r = l && l.getBoundingClientRect(); return JSON.stringify({ n: ls.length, style: l ? d.defaultView.getComputedStyle(l).borderBottomStyle : '', gap: r && p ? Math.abs(r.right - p.getBoundingClientRect().left) : 99, w: r ? r.width : 0 });`;
  const ml = (sp, save) => evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', sp: ${JSON.stringify(sp)}, layout: { desktop: { area: [1, 2, 29, 14], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 29, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); ${save ? "localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m));" : ''} const d = document.getElementById('site-frame').contentDocument; ${mlRead} })()`);
  const off = ml({ mnText: 'Soup\n$8', mnLeaders: false }, false), on = ml({ mnText: 'Soup\n$8', mnLeaders: true, mnLeaderStyle: 'dots' }, true);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pub = evalJs(S, `(() => { const d = document; ${mlRead} })()`);
  const lit = (x) => !!x && x.n === 1 && x.style === 'dotted' && x.gap <= 4 && x.w > 20;
  add('menu leaders: Dots draws a dotted leader to the price; off, none', !!off && off.n === 0 && lit(on) && lit(pub), JSON.stringify({ off, on, pub }));
}
// Preview runs the published page's scripts too (preview-scripts.js): a press on the canvas Menu's DRINKS in Preview shows the
// wine, as page.html does above; out of Preview the same press selects the block and switches nothing. At the Mobile view the
// header's button opens the phone menu in Preview, leaving Preview closes it, and while editing the button does nothing.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const pv = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.getElementById('site-frame'), d = f.contentDocument, isPv = () => document.body.classList.contains('is-preview'), tabs = () => [...d.querySelectorAll('#block-menu1 .menu-select-labels')], seen = () => [...d.querySelectorAll('#block-menu1 .menu-item-title')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent), at = (e) => { e.scrollIntoView({ block: 'center', behavior: 'instant' }); const o = f.getBoundingClientRect(), r = e.getBoundingClientRect(); return [o.left + r.left + r.width / 2, o.top + r.top + r.height / 2]; }, preview = async (on) => { if (isPv() !== on) document.getElementById('preview').click(); await sleep(400); }; ${body} })()`);
  const press = async ([x, y]) => { mouse(S, 'move', x, y); await pause(60); mouse(S, 'down', x, y, { buttons: 1 }); await pause(40); mouse(S, 'up', x, y); await pause(300); };
  pv(`const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', layout: { desktop: { area: [1, 2, 29, 14], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 29, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await sleep(400); await preview(true); return 'true';`);
  await press(pv(`return JSON.stringify(at(tabs()[1]));`));
  const inPv = pv(`return JSON.stringify({ preview: isPv(), sel: tabs().map((t) => t.getAttribute('aria-selected')), items: seen() });`);
  pv(`await preview(false); return 'true';`);
  await press(pv(`return JSON.stringify(at(tabs()[1]));`));
  const edit = pv(`return JSON.stringify({ preview: isPv(), role: tabs()[1].getAttribute('role'), on: tabs()[1].classList.contains('is-on'), items: seen(), sel: d.querySelector('.fe-block[data-is-selected="true"]')?.dataset.blockId ?? null });`);
  const phone = pv(`fe.select(null); fe.setBp('mobile'); await sleep(600); await preview(true); const h = d.getElementById('header'), b = h && h.querySelector('.header-burger'); if (!b) return JSON.stringify(null); const shown = b.getClientRects().length > 0; b.click(); await sleep(400); const open = { menu: h.classList.contains('is-menu-open'), expanded: b.getAttribute('aria-expanded'), nav: h.querySelector('.header-nav').getClientRects().length > 0 }; await preview(false); const left = h.classList.contains('is-menu-open'); b.click(); await sleep(300); const editing = h.classList.contains('is-menu-open'); fe.setBp('desktop'); await sleep(400); return JSON.stringify({ shown, open, left, editing });`);
  add('Menu in Preview: DRINKS shows the wine; editing, a press selects; phone menu opens', inPv.preview && inPv.sel.join() === 'false,true' && inPv.items.some((t) => t.startsWith('Sauvignon Blanc')) && !inPv.items.includes('LE PAYSAN')
    && !edit.preview && edit.role === null && !edit.on && edit.items.includes('LE PAYSAN') && !edit.items.some((t) => t.startsWith('Sauvignon Blanc')) && edit.sel === 'menu1'
    && !!phone && phone.shown && phone.open.menu && phone.open.expanded === 'true' && phone.open.nav && !phone.left && !phone.editing, JSON.stringify({ inPv, edit, phone }));
}
// Preview runs Quick preview and the Archive picker too (preview-scripts.js): with a Search Field (Quick preview on) and a Text
// reading 'Quokka alpha', 'quok' typed in Preview lists one option; out of Preview the same typing lists none. A Drop down
// Archive grouped by Author shows Pablo's posts alone in Preview once he is picked, and none while editing. PREVIEW_SCRIPTS
// holds the Quick preview, Archive picker, video Seek and Image Effect Pause scripts.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const pv = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const d = document.getElementById('site-frame').contentDocument, isPv = () => document.body.classList.contains('is-preview'), preview = async (on) => { if (isPv() !== on) document.getElementById('preview').click(); await sleep(400); }, type = async (q) => { const i = d.querySelector('#block-sf1 .search-input'); i.value = q; i.dispatchEvent(new d.defaultView.Event('input', { bubbles: true })); await sleep(300); const l = d.querySelector('#block-sf1 [role="listbox"]'); return { readonly: i.readOnly, n: l ? l.querySelectorAll('[role="option"]').length : 0 }; }, pick = async () => { const b = d.getElementById('block-ar1'), group = b.querySelectorAll('details button')[1]; b.querySelector('summary').click(); group.click(); await sleep(100); return { picked: group.textContent, seen: [...b.querySelectorAll('.archive-item-link')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent) }; }; ${body} })()`);
  pv(`const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; const at = (a) => ({ desktop: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' } }); s.blocks = [{ id: 'sf1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Search Field', layout: at([1, 2, 9, 10]) }, { id: 'sft', type: 'text', html: '<p>Quokka alpha</p>', layout: at([12, 2, 18, 10]) }, { id: 'ar1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Archive', sp: { arGroup: 'Author', arLayout: 'Drop down' }, layout: at([20, 2, 38, 10]) }]; fe.load(m); await sleep(400); return 'true';`);
  const listed = pv(`const src = (f) => import(new URL('src/' + f, location.href).href), { PREVIEW_SCRIPTS } = await src('preview-scripts.js'); return JSON.stringify([[(await src('search-preview.js')).SEARCH_PREVIEW_SCRIPT, (await src('archive-tile.js')).ARCHIVE_PICKER_SCRIPT, (await src('video-seek.js')).VIDEO_SEEK_SCRIPT, (await src('image-effect-pause.js')).IMAGE_EFFECT_PAUSE_SCRIPT].map((x) => !!x && PREVIEW_SCRIPTS.includes(x))]);`);
  const inPv = pv(`await preview(true); const typed = await type('quok'), picked = await pick(); return JSON.stringify({ preview: isPv(), typed, picked });`);
  const edit = pv(`await preview(false); const typed = await type('quok'), picked = await pick(); return JSON.stringify({ preview: isPv(), typed, picked });`);
  add('Preview: Quick preview lists a match and a Drop down Archive shows the picked group; editing, neither',
    !!inPv && inPv.preview && !inPv.typed.readonly && inPv.typed.n === 1 && inPv.picked.picked === 'Pablo' && inPv.picked.seen.join() === 'Cursus Amet,Etiam Ultricies'
    && !!edit && !edit.preview && edit.typed.n === 0 && edit.picked.seen.length === 0
    && !!listed && listed[0].length === 4 && listed[0].every(Boolean), JSON.stringify({ listed, inPv, edit }));
}
// CAP-T12ARCHIVEFMT2: the same seven posts under three authors. Preview and page.html keep the local post picker.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const arDraw = (sp) => evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'ar1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Archive', sp: ${JSON.stringify(sp)}, layout: { desktop: { area: [1, 2, 22, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 22, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); const b = document.getElementById('site-frame').contentDocument.getElementById('block-ar1'); return JSON.stringify({ names: [...b.querySelectorAll('.archive-group-name-link')].map((e) => e.firstChild.textContent.trim()), posts: b.querySelectorAll('.archive-item').length, prompt: b.querySelector('details:not([open]) summary')?.textContent }); })()`);
  const month = arDraw({}), author = arDraw({ arGroup: 'Author' }), drop = arDraw({ arGroup: 'Author', arLayout: 'Drop down' });
  const months = /^(January|February|March|April|May|June|July|August|September|October|November|December) \d{4}$/;
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pub = evalJs(S, `(async () => { const b = document.getElementById('block-ar1'), group = b.querySelectorAll('details button')[1], seen = () => [...b.querySelectorAll('.archive-item-link')].filter((e) => e.getClientRects().length > 0).map((e) => e.textContent); const before = seen(); b.querySelector('summary').click(); group.click(); await new Promise((res) => setTimeout(res, 50)); return JSON.stringify({ before, picked: group.textContent, after: seen() }); })()`);
  const authors = ['Jonathan L.', 'Pablo', 'Hope K.'];
  add('Archive: Author groups by author; Drop down picks a group and shows its posts alone',
    month.names.length > 1 && month.names.every((n) => months.test(n)) && month.posts > 0
    && author.names.join() === authors.join() && author.posts === month.posts
    && drop.prompt === 'Archive' && drop.posts === 0 && drop.names.join() === authors.join()
    && pub.before.length === 0 && pub.picked === 'Pablo' && pub.after.join() === 'Cursus Amet,Etiam Ultricies', JSON.stringify({ month, author, drop, pub }));
}
// A published Newsletter (ours, inferred): on page.html the email takes typing and Tab reaches it; Sign Up with it empty
// leaves the form, the browser's own check refusing it; with a@b.co the fields go and 'Thank you!' shows in a status line
// that has the focus. The editor canvas's field stays readonly.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const canvasRo = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'nl1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Newsletter', standin: 'newsletter', layout: { desktop: { area: [1, 2, 13, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.removeItem('fe-newsletter-signed:nl1'); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); const i = document.getElementById('site-frame').contentDocument.querySelector('.newsletter-form input[type=email]'); return JSON.stringify(i ? i.readOnly : null); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const nq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.querySelector('.newsletter-form'), em = f && f.querySelector('input[type=email]'), st = f && f.querySelector('.newsletter-form-submission-text'), shown = (e) => !!e && e.getClientRects().length > 0; ${body} })()`);
  nq(`document.activeElement && document.activeElement.blur(); window.focus(); return 'true';`);
  let tabbed = false;
  for (let k = 0; k < 40 && !tabbed; k++) { browser(S, 'press', 'Tab'); await pause(60); tabbed = nq(`return JSON.stringify(!!em && document.activeElement === em);`); }
  const empty = nq(`em.value = ''; f.querySelector('.newsletter-form-button').click(); await sleep(100); return JSON.stringify({ readonly: em.readOnly, fields: shown(em), status: shown(st), submitted: f.classList.contains('is-submitted') });`);
  const done = nq(`em.value = 'a@b.co'; em.dispatchEvent(new Event('input', { bubbles: true })); f.querySelector('.newsletter-form-button').click(); await sleep(700); return JSON.stringify({ fields: shown(em), status: shown(st), text: st && st.textContent.trim(), role: st && st.getAttribute('role'), focus: !!st && document.activeElement === st });`);
  add('Newsletter, published: Tab reaches the email; Sign Up checks it, then shows its thank-you with the focus; the canvas stays readonly',
    canvasRo === true && tabbed && empty.readonly === false && empty.fields && !empty.status && !empty.submitted
    && !done.fields && done.status && done.text === 'Thank you!' && done.role === 'status' && done.focus, JSON.stringify({ canvasRo, tabbed, empty, done }));
}
// A published Newsletter's Post-Submit (ours, inferred; newsletter-post.js): a message '<p>Welcome aboard</p>' aligned right
// shows, 700 ms after Sign Up with a@b.co, in the status line, which has the focus; the email field focused by Tab draws a
// ring. With a redirect to /about, Sign Up lands on page.html?page=about.
{
  const nlPost = async (post) => {
    goto(S, `${BASE}/index.html`); await pause(1800);
    evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'nl1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Newsletter', standin: 'newsletter', post: ${JSON.stringify(post)}, layout: { desktop: { area: [1, 2, 13, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.removeItem('fe-newsletter-signed:nl1'); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
    return (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.querySelector('#block-nl1 .newsletter-form'), em = f && f.querySelector('input[type=email]'), st = f && f.querySelector('.newsletter-form-submission-text'); ${body} })()`);
  };
  const pq = await nlPost({ message: '<p>Welcome aboard</p>', align: 'right' });
  pq(`document.activeElement && document.activeElement.blur(); window.focus(); return 'true';`);
  let tabbed = false;
  for (let k = 0; k < 40 && !tabbed; k++) { browser(S, 'press', 'Tab'); await pause(60); tabbed = pq(`return JSON.stringify(!!em && document.activeElement === em);`); }
  const ring = pq(`const c = getComputedStyle(em); return JSON.stringify({ outline: c.outlineStyle, width: c.outlineWidth, shadow: c.boxShadow });`);
  const msg = pq(`em.value = 'a@b.co'; f.querySelector('.newsletter-form-button').click(); await sleep(700); return JSON.stringify({ text: st && st.textContent.trim(), focus: !!st && document.activeElement === st, align: st && getComputedStyle(st).textAlign });`);
  const rq = await nlPost({ redirect: true, href: '/about' });
  rq(`em.value = 'a@b.co'; f.querySelector('.newsletter-form-button').click(); return 'true';`);
  await pause(1500);
  const landed = evalJs(S, `(() => JSON.stringify({ path: location.pathname, q: location.search }))()`);
  add('Newsletter, published: Post-Submit message and alignment, or its redirect; the email shows a focus ring',
    tabbed && ((ring.outline !== 'none' && ring.width !== '0px') || ring.shadow !== 'none') && msg.text === 'Welcome aboard' && msg.focus && msg.align === 'right'
    && /page\.html$/.test(landed.path) && /^\?page=about(&|$)/.test(landed.q),JSON.stringify({ tabbed, ring, msg, landed }));
}
// A published Newsletter remembers a sign-up (ours, inferred; newsletter-post.js): after Sign Up with a@b.co shows 'Thank you!',
// a reload shows 'Thank you!' and a 'Sign up again' link in place of the email field; the link brings the field back.
// A Newsletter with a redirect keeps nothing: after its Sign Up, a reload shows its fields.
{
  const nlAt = async (post) => {
    goto(S, `${BASE}/index.html`); await pause(1800);
    evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'nl1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Newsletter', standin: 'newsletter', ${post ? `post: ${JSON.stringify(post)}, ` : ''}layout: { desktop: { area: [1, 2, 13, 12], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.removeItem('fe-newsletter-signed:nl1'); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
    goto(S, `${BASE}/page.html?saved`); await pause(1500);
  };
  const kq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const f = document.querySelector('#block-nl1 .newsletter-form'), em = f && f.querySelector('input[type=email]'), st = f && f.querySelector('.newsletter-form-submission-text'), a = f && f.querySelector('.newsletter-form-again a'), shown = (e) => !!e && e.getClientRects().length > 0; ${body} })()`);
  const signUp = `em.value = 'a@b.co'; f.querySelector('.newsletter-form-button').click(); await sleep(700); return JSON.stringify({ text: shown(st) ? st.textContent.trim() : null });`;
  await nlAt(null);
  const sent = kq(signUp);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const back = kq(`return JSON.stringify({ text: shown(st) ? st.textContent.trim() : null, link: shown(a) ? a.textContent.trim() : null, email: shown(em) });`);
  const again = kq(`a && a.click(); await sleep(100); return JSON.stringify({ email: shown(em), status: shown(st), link: !!f.querySelector('.newsletter-form-again') });`);
  await nlAt({ redirect: true, href: '/about' });
  kq(`em.value = 'a@b.co'; f.querySelector('.newsletter-form-button').click(); return 'true';`);
  await pause(1500);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const redir = kq(`return JSON.stringify({ email: shown(em), status: shown(st), link: !!a });`);
  add('Newsletter, published: a sign-up shows its thank-you and Sign up again on later visits; the link brings the form back; a redirect keeps nothing',
    sent.text === 'Thank you!' && back.text === 'Thank you!' && back.link === 'Sign up again' && !back.email
    && again.email && !again.status && !again.link && redir.email && !redir.status && !redir.link, JSON.stringify({ sent, back, again, redir }));
}
// A published Search Field (ours: the oracle's search opens a results page, out of scope): on page.html a word that is on the
// page twice, typed and Enter, is marked twice, the status line reads '2 results' and the first mark is in view; Escape takes
// the marks away. The editor canvas's box stays readonly.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const canvasRo = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'sf1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Search Field', layout: { desktop: { area: [1, 2, 9, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 9, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }, { id: 'sft', type: 'text', html: '<p>A zebrafish swims here, and a second zebrafish swims there.</p>', layout: { desktop: { area: [12, 2, 18, 20], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [12, 2, 18, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((res) => setTimeout(res, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); const i = document.getElementById('site-frame').contentDocument.querySelector('#block-sf1 .search-input'); return JSON.stringify(i ? i.readOnly : null); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b = document.getElementById('block-sf1'), i = b && b.querySelector('.search-input'), st = b && b.querySelector('.search-status'), marks = () => [...document.querySelectorAll('mark.fe-find')]; ${body} })()`);
  sq(`scrollTo(0, 0); i.focus(); return 'true';`);
  browser(S, 'fill', '#block-sf1 .search-input', 'zebrafish'); await pause(80);
  sq(`i.focus(); return 'true';`);
  browser(S, 'press', 'Enter'); await pause(300);
  const found = sq(`const m = marks(), r = m[0] && m[0].getBoundingClientRect(); return JSON.stringify({ readonly: i.readOnly, n: m.length, words: m.map((e) => e.textContent), status: st && st.textContent, role: st && st.getAttribute('role'), live: st && st.getAttribute('aria-live'), inView: !!r && r.bottom > 0 && r.top < innerHeight && r.height > 0 });`);
  browser(S, 'press', 'Escape'); await pause(150);
  const gone = sq(`return JSON.stringify({ n: marks().length, status: st && st.textContent, text: document.querySelector('#block-sft').textContent.includes('a second zebrafish swims') });`);
  add("Search Field, published: a word on the page twice is marked twice, '2 results', the first in view; Escape clears",
    canvasRo === true && found.readonly === false && found.n === 2 && found.words.every((w) => w.toLowerCase() === 'zebrafish') && found.status === '2 results' && found.role === 'status' && found.live === 'polite' && found.inView
    && gone.n === 0 && gone.status === '' && gone.text, JSON.stringify({ canvasRo, found, gone }));
}
// A published Search Field also looks through the site's other pages (ours, search-pages.js): on the same zebrafish page
// 'story' is not on the demo, so the status reads 'No results', and an 'Also on' list links About and Services, each with
// page= and find=story in its address. The About link opens About with as many mark.fe-find as its count, the first in view.
{
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sq = (body) => evalJs(S, `(async () => { const b = document.getElementById('block-sf1'), i = b && b.querySelector('.search-input'), st = b && b.querySelector('.search-status'); ${body} })()`);
  sq(`scrollTo(0, 0); i.focus(); return 'true';`);
  browser(S, 'fill', '#block-sf1 .search-input', 'story'); await pause(80);
  sq(`i.focus(); return 'true';`);
  browser(S, 'press', 'Enter'); await pause(1200);
  const also = sq(`const l = b.querySelector('.search-pages'), links = l ? [...l.querySelectorAll('a')].map((a) => ({ text: a.textContent, href: a.getAttribute('href'), n: +a.dataset.count })) : []; return JSON.stringify({ status: st && st.textContent, text: l ? l.textContent : null, links });`);
  const link = (name) => also.links.find((a) => a.text.startsWith(name + ' ('));
  const hrefOk = (a, page) => !!a && new URLSearchParams(a.href.split('?')[1] || '').get('page') === page && new URLSearchParams(a.href.split('?')[1] || '').get('find') === 'story';
  const about = link('About');
  if (about) { goto(S, `${BASE}/${about.href}`); await pause(1500); }
  const opened = about ? evalJs(S, `(() => { const m = [...document.querySelectorAll('mark.fe-find')], r = m[0] && m[0].getBoundingClientRect(); return JSON.stringify({ page: new URLSearchParams(location.search).get('page'), n: m.length, words: m.map((e) => e.textContent.toLowerCase()), inView: !!r && r.bottom > 0 && r.top < innerHeight && r.height > 0 }); })()`) : null;
  add("Search Field, published: 'Also on' lists the other pages holding the words; a link opens that page with them marked",
    also.status === 'No results' && /^Also on: /.test(also.text || '') && hrefOk(about, 'about') && hrefOk(link('Services'), 'services')
    && !!opened && opened.page === 'about' && opened.n === about.n && opened.n > 0 && opened.words.every((w) => w === 'story') && opened.inView, JSON.stringify({ also, opened }));
}
// A published Search Field steps through its matches (ours): on the same zebrafish page, Enter says '2 results' and marks
// the first; Enter again says '2 of 2' on the second; Shift+Enter '1 of 2'; Next result '2 of 2', Previous result '1 of 2';
// Escape takes the marks, the buttons and the status away.
{
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b = document.getElementById('block-sf1'), i = b && b.querySelector('.search-input'), st = b && b.querySelector('.search-status'), marks = () => [...document.querySelectorAll('mark.fe-find')], btn = (n) => b && b.querySelector('button[aria-label="' + n + '"]'); ${body} })()`);
  const at = `const m = marks(); return JSON.stringify({ status: st && st.textContent, cur: m.map((e, k) => e.classList.contains('is-current') ? k : -1).filter((k) => k >= 0), n: m.length, prev: !!btn('Previous result'), next: !!btn('Next result') });`;
  sq(`scrollTo(0, 0); i.focus(); return 'true';`);
  browser(S, 'fill', '#block-sf1 .search-input', 'zebrafish'); await pause(80);
  sq(`i.focus(); return 'true';`);
  browser(S, 'press', 'Enter'); await pause(250);
  const first = sq(at);
  browser(S, 'press', 'Enter'); await pause(250);
  const second = sq(at);
  browser(S, 'press', 'Shift+Enter'); await pause(250);
  const back = sq(at);
  const next = sq(`btn('Next result').click(); await sleep(150); ${at}`);
  const prev = sq(`btn('Previous result').click(); await sleep(150); i.focus(); ${at}`);
  browser(S, 'press', 'Escape'); await pause(150);
  const gone = sq(at);
  add("Search Field, published: Enter, Shift+Enter, Next result and Previous result step through the matches, '2 of 2', '1 of 2'",
    first.status === '2 results' && first.cur.join() === '0' && first.prev && first.next
    && second.status === '2 of 2' && second.cur.join() === '1' && back.status === '1 of 2' && back.cur.join() === '0'
    && next.status === '2 of 2' && next.cur.join() === '1' && prev.status === '1 of 2' && prev.cur.join() === '0'
    && gone.n === 0 && !gone.prev && !gone.next && gone.status === '', JSON.stringify({ first, second, back, next, prev, gone }));
}
// A published Search Field's Quick preview (ours, search-preview.js): on the same zebrafish page, 'zebr' typed shows within
// 400 ms a listbox under the box of 2 options, each with a <b> reading 'zebr'; ArrowDown twice makes the second option
// aria-selected and the box's aria-activedescendant; Enter marks the matches with the second is-current and in view. The same
// page with Quick preview off (sfPreview false) shows no listbox while typing.
{
  const pq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b = document.getElementById('block-sf1'), i = b && b.querySelector('.search-input'), lb = () => document.querySelector('[role="listbox"]'), marks = () => [...document.querySelectorAll('mark.fe-find')]; ${body} })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  pq(`scrollTo(0, 0); i.focus(); return 'true';`);
  browser(S, 'fill', '#block-sf1 .search-input', 'zebr'); await pause(400);
  const listed = pq(`const l = lb(), ir = i.getBoundingClientRect(), lr = l && l.getBoundingClientRect(), opts = l ? [...l.querySelectorAll('[role="option"]')] : []; return JSON.stringify({ preview: b.querySelector('.search-block').dataset.preview, under: !!lr && lr.height > 0 && lr.top >= ir.bottom - 1 && Math.abs(lr.left - ir.left) < 2, controls: !!l && i.getAttribute('aria-controls') === l.id, expanded: i.getAttribute('aria-expanded'), n: opts.length, bold: opts.map((o) => o.querySelector('b')?.textContent) });`);
  pq(`i.focus(); return 'true';`);
  browser(S, 'press', 'ArrowDown'); await pause(80);
  browser(S, 'press', 'ArrowDown'); await pause(80);
  const moved = pq(`const opts = [...(lb()?.querySelectorAll('[role="option"]') || [])]; return JSON.stringify({ sel: opts.map((o) => o.getAttribute('aria-selected')), active: !!opts[1] && i.getAttribute('aria-activedescendant') === opts[1].id });`);
  browser(S, 'press', 'Enter'); await pause(300);
  const went = pq(`const m = marks(), r = m[1] && m[1].getBoundingClientRect(); return JSON.stringify({ n: m.length, cur: m.map((e, k) => e.classList.contains('is-current') ? k : -1).filter((k) => k >= 0), inView: !!r && r.bottom > 0 && r.top < innerHeight && r.height > 0, list: !!lb() });`);
  browser(S, 'press', 'Escape'); await pause(150);
  pq(`const m = JSON.parse(localStorage.getItem('fluid-editor:model:v2')); m.sections[1].blocks.find((x) => x.id === 'sf1').sp = { sfPreview: false }; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true';`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  pq(`scrollTo(0, 0); i.focus(); return 'true';`);
  browser(S, 'fill', '#block-sf1 .search-input', 'zebr'); await pause(400);
  const off = pq(`return JSON.stringify({ preview: b.querySelector('.search-block').dataset.preview, list: !!lb(), value: i.value });`);
  add("Search Field, published: Quick preview lists 'zebr' twice under the box; ArrowDown twice and Enter go to the second; off, no list",
    listed.preview === 'true' && listed.under && listed.controls && listed.expanded === 'true' && listed.n === 2 && listed.bold.every((t) => t === 'zebr')
    && moved.sel.join() === 'false,true' && moved.active
    && went.n === 2 && went.cur.join() === '1' && went.inView && !went.list
    && off.preview === 'false' && !off.list && off.value === 'zebr', JSON.stringify({ listed, moved, went, off }));
}
// A published Search Field's recent searches (ours, search-recent.js): on a page with 'alpha' and 'beta', / focuses the box;
// 'alpha' then 'beta' searched and the box emptied lists ['beta', 'alpha']; ArrowDown and Enter mark 'beta', '1 of 1'; after
// a reload the list still reads ['beta', 'alpha']; Clear empties it and the stored list.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const at = (area) => `{ desktop: { area: ${JSON.stringify(area)}, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: ${JSON.stringify(area)}, z: 1, justify: 'flex-start', align: 'flex-start' } }`;
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'sf1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Search Field', layout: ${at([1, 2, 9, 10])} }, { id: 'sft', type: 'text', html: '<p>The alpha word comes first and the beta word comes next.</p>', layout: ${at([12, 2, 18, 20])} }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); localStorage.removeItem('fluid-editor:search-recent'); return 'true'; })()`);
  const rq = (body) => evalJs(S, `(async () => { const b = document.getElementById('block-sf1'), i = b && b.querySelector('.search-input'), st = b && b.querySelector('.search-status'), marks = () => [...document.querySelectorAll('mark.fe-find')], lb = () => document.querySelector('.search-recent[role="listbox"]'), items = () => [...document.querySelectorAll('.search-recent .search-recent-item')].map((o) => o.textContent); ${body} })()`);
  const slash = async () => { rq(`scrollTo(0, 0); document.activeElement && document.activeElement.blur(); return 'true';`); browser(S, 'press', '/'); await pause(150); };
  const search = async (word) => { browser(S, 'fill', '#block-sf1 .search-input', word); await pause(80); rq(`i.focus(); return 'true';`); browser(S, 'press', 'Enter'); await pause(250); };
  const empty = async () => { rq(`i.focus(); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); return 'true';`); await pause(150); };
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  await slash();
  const focused = rq(`return JSON.stringify({ focused: document.activeElement === i, list: !!lb() });`);
  await search('alpha');
  await search('beta');
  await empty();
  const listed = rq(`const l = lb(); return JSON.stringify({ items: items(), expanded: i.getAttribute('aria-expanded'), controls: !!l && i.getAttribute('aria-controls') === l.id, clear: !!(l && l.querySelector('.search-recent-clear')) });`);
  browser(S, 'press', 'ArrowDown'); await pause(80);
  browser(S, 'press', 'Enter'); await pause(300);
  const ran = rq(`return JSON.stringify({ value: i.value, words: marks().map((e) => e.textContent.toLowerCase()), status: st && st.textContent, list: !!lb() });`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  await slash();
  const kept = rq(`return JSON.stringify({ focused: document.activeElement === i, items: items() });`);
  const cleared = rq(`const c = document.querySelector('.search-recent-clear'); if (c) c.click(); await new Promise((res) => setTimeout(res, 150)); return JSON.stringify({ items: items(), list: !!lb(), stored: localStorage.getItem('fluid-editor:search-recent') });`);
  add("Search Field, published: / focuses the box; empty, it lists the recent searches newest first; ArrowDown and Enter run one; Clear empties it",
    focused.focused && listed.items.join() === 'beta,alpha' && listed.expanded === 'true' && listed.controls && listed.clear
    && ran.value === 'beta' && ran.words.join() === 'beta' && ran.status === '1 of 1' && !ran.list
    && kept.focused && kept.items.join() === 'beta,alpha' && cleared.items.length === 0 && !cleared.list && cleared.stored === null, JSON.stringify({ focused, listed, ran, kept, cleared }));
}
// A published Search Field reads text one press away (ours, search-find.js): with an accordion whose second, closed item's
// description holds 'refund', refund and Enter say '1 result', open that item and show its mark; Escape closes it again. On
// the default two-menu Menu block, sauvignon picks the DRINKS tab; Escape puts MEALS back.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const at = (area) => `{ desktop: { area: ${JSON.stringify(area)}, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: ${JSON.stringify(area)}, z: 1, justify: 'flex-start', align: 'flex-start' } }`;
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'sf1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Search Field', layout: ${at([1, 2, 9, 10])} }, { id: 'acc1', type: 'accordion', items: [{ title: 'Shipping', description: 'We ship within two days.' }, { title: 'Returns', description: 'A refund is paid within a week.' }], layout: ${at([12, 2, 24, 14])} }, { id: 'menu1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', layout: ${at([1, 16, 29, 30])} }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sq = (body) => evalJs(S, `(async () => { const b = document.getElementById('block-sf1'), i = b && b.querySelector('.search-input'), st = b && b.querySelector('.search-status'), marks = () => [...document.querySelectorAll('mark.fe-find')], lis = [...document.querySelectorAll('#block-acc1 .accordion-item')], tabs = [...document.querySelectorAll('#block-menu1 .menu-select-labels')], menus = [...document.querySelectorAll('#block-menu1 .menus > .menu')], inView = (e) => { const r = e && e.getBoundingClientRect(); return !!r && r.height > 0 && r.bottom > 0 && r.top < innerHeight; }; ${body} })()`);
  const look = `return JSON.stringify({ status: st && st.textContent, n: marks().length, words: marks().map((e) => e.textContent.toLowerCase()), open: lis.map((l) => l.hasAttribute('data-is-open')), expanded: lis.map((l) => l.querySelector('.accordion-item__click-target').getAttribute('aria-expanded')), sel: tabs.map((t) => t.getAttribute('aria-selected')), hidden: menus.map((e) => e.hidden), inView: inView(marks()[0]) });`;
  const search = async (word) => { sq(`scrollTo(0, 0); i.focus(); return 'true';`); browser(S, 'fill', '#block-sf1 .search-input', word); await pause(80); sq(`i.focus(); return 'true';`); browser(S, 'press', 'Enter'); await pause(300); return sq(look); };
  const before = sq(look);
  const refund = await search('refund');
  browser(S, 'press', 'Escape'); await pause(150);
  const refundGone = sq(look);
  const wine = await search('sauvignon');
  browser(S, 'press', 'Escape'); await pause(150);
  const wineGone = sq(look);
  add("Search Field, published: a match in a closed accordion item or another Menu tab is counted and shown; Escape puts them back",
    before.open.join() === 'false,false' && before.sel.join() === 'true,false'
    && refund.status === '1 result' && refund.n === 1 && refund.words[0] === 'refund' && refund.open.join() === 'false,true' && refund.expanded.join() === 'false,true' && refund.inView
    && refundGone.n === 0 && refundGone.open.join() === 'false,false' && refundGone.expanded.join() === 'false,false'
    && wine.status === '1 result' && wine.n === 1 && wine.sel.join() === 'false,true' && wine.hidden.join() === 'true,false' && wine.inView
    && wineGone.n === 0 && wineGone.sel.join() === 'true,false' && wineGone.hidden.join() === 'false,true', JSON.stringify({ before, refund, refundGone, wine, wineGone }));
}
// An Audio block's Upload File (ours; audio-block.js): a short .wav is read into the block, nothing uploaded. The canvas tile
// holds an <audio> whose src starts data:audio, the Title Song and a Download link; one fe.undo() takes the file back out; a
// 30 MB file shows the note and stores nothing; Style Classic adds the classic class; the published page's player has a Play
// button named Play Song.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const aq = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const p = document.getElementById('block-panel'), d = document.getElementById('site-frame').contentDocument, au = () => fe.model.sections[1].blocks[0]; const give = async (file) => { const i = p.querySelector('input[data-au-file]'); const dt = new DataTransfer(); dt.items.add(file); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(2600); }; ${body} })()`);
  const place = (sp) => `const m = JSON.parse(JSON.stringify(fe.model)), s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'au1', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Audio', sp: ${JSON.stringify(sp)}, layout: { desktop: { area: [1, 2, 4, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 4, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await sleep(350); fe.select(m.sections[1].id, 'au1'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300);`;
  // A quarter second of 8 kHz 8-bit silence.
  const wav = `const n = 2000, buf = new ArrayBuffer(44 + n), dv = new DataView(buf), str = (o, t) => [...t].forEach((c, k) => dv.setUint8(o + k, c.charCodeAt(0))); str(0, 'RIFF'); dv.setUint32(4, 36 + n, true); str(8, 'WAVE'); str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 8000, true); dv.setUint16(32, 1, true); dv.setUint16(34, 8, true); str(36, 'data'); dv.setUint32(40, n, true); new Uint8Array(buf, 44).fill(128); const file = new File([buf], 'song.wav', { type: 'audio/wav' });`;
  const added = aq(`${place({ auTitle: 'Song', auDownload: true })} const depth = fe.undoDepth; ${wav} await give(file); const t = d.querySelector('#block-au1'), a = t && t.querySelector('audio'), dl = t && t.querySelector('a.audio-download'); const got = { src: a ? a.getAttribute('src').slice(0, 10) : null, song: !!t && t.textContent.includes('Song'), download: dl ? dl.textContent : null, steps: fe.undoDepth - depth, name: au().sp.auName }; const keep = JSON.parse(JSON.stringify(fe.model)); fe.undo(); await sleep(300); got.undone = !au().sp.auSrc && !d.querySelector('#block-au1 audio'); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(keep)); return JSON.stringify(got);`);
  const big = aq(`${place({ auTitle: 'Song' })} const depth = fe.undoDepth; await give(new File([new Uint8Array(30 * 1024 * 1024)], 'big.wav', { type: 'audio/wav' })); const e = p.querySelector('.bp-au-err'); return JSON.stringify({ note: e ? e.textContent : null, stored: !!au().sp.auSrc, steps: fe.undoDepth - depth });`);
  const classic = aq(`${place({ auTitle: 'Song', auStyle: 'legacy' })} const t = d.querySelector('#block-au1 .audio-player'); return JSON.stringify({ classic: !!t && t.classList.contains('audio-classic'), minimal: !!t && t.classList.contains('audio-minimal') });`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const pub = evalJs(S, `(() => { const b = document.getElementById('block-au1'), play = b && b.querySelector('button.audio-play'), a = b && b.querySelector('audio'); return JSON.stringify({ play: play ? play.getAttribute('aria-label') : null, src: a ? a.getAttribute('src').slice(0, 10) : null }); })()`);
  add('Audio: a .wav plays from the block with Song and Download; one undo; 30 MB refused; Classic; published Play Song',
    added.src === 'data:audio' && added.song && added.download === 'Download' && added.steps === 1 && added.name === 'song.wav' && added.undone
    && big.note === 'That sound file is over 20 MB' && !big.stored && big.steps === 0 && classic.classic && !classic.minimal
    && pub.play === 'Play Song' && pub.src === 'data:audio', JSON.stringify({ added, big, classic, pub }));
}
// A press on a published player's Play is a visitor's gesture, and Chrome lets a page play() only after one: the macOS
// runner refused every play() from an eval (NotAllowedError). These rows run their presses as a gesture.
const asVisitor = (js) => JSON.parse(cdp(S, { op: 'eval', gesture: true, js }));
// A published Audio block fills the system's now-playing controls (ours; media-session.js): its play button sets the
// title, artist and 'playing'; the registered pause action pauses its <audio>; a second Audio started after takes the title.
{
  const n = 8000, w = Buffer.alloc(44 + n, 128);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22);
  w.writeUInt32LE(8000, 24); w.writeUInt32LE(8000, 28); w.writeUInt16LE(1, 32); w.writeUInt16LE(8, 34); w.write('data', 36); w.writeUInt32LE(n, 40);
  const src = `data:audio/wav;base64,${w.toString('base64')}`;
  const block = (id, sp, row) => ({ id, type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Audio', sp: { ...sp, auSrc: src, auLength: 1 }, layout: { desktop: { area: [row, 2, row + 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [row, 2, row + 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
  const blocks = [block('ms1', { auTitle: 'Night Song', auArtist: 'Ana' }, 1), block('ms2', { auTitle: 'Day Song', auArtist: 'Bo' }, 6)];
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = ${JSON.stringify(blocks)}; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const ms = asVisitor(`(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const s = navigator.mediaSession, a1 = document.querySelector('#block-ms1 audio'), a2 = document.querySelector('#block-ms2 audio'); if (!s || !a1 || !a2) return JSON.stringify({ session: !!s, a1: !!a1, a2: !!a2 }); a1.muted = a2.muted = true; const look = () => ({ title: s.metadata && s.metadata.title, artist: s.metadata && s.metadata.artist, state: s.playbackState }); const said = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { const r = play.call(this); r.catch((e) => said.push(e.name + ': ' + e.message)); return r; }; document.querySelector('#block-ms1 button.audio-play').click(); await sleep(400); HTMLMediaElement.prototype.play = play; const one = { ...look(), playing: !a1.paused, ready: a1.readyState, net: a1.networkState, error: a1.error && a1.error.code, said }; window.__mediaActions.pause(); await sleep(200); const paused = { ...look(), paused: a1.paused }; document.querySelector('#block-ms2 button.audio-play').click(); await sleep(400); const two = { ...look(), playing: !a2.paused }; a2.pause(); return JSON.stringify({ one, paused, two }); })()`);
  add('Audio, published: now-playing title, artist, Pause action, follows the next',
    ms.one && ms.one.title === 'Night Song' && ms.one.artist === 'Ana' && ms.one.state === 'playing' && ms.one.playing
    && ms.paused.paused && ms.paused.state === 'paused' && ms.two.title === 'Day Song' && ms.two.artist === 'Bo' && ms.two.state === 'playing' && ms.two.playing, JSON.stringify(ms));
}
// A published Audio player's Speed menu (ours; audio-block.js, the video's Speed list): the button reads 1x; picking 1.5x
// sets the <audio>'s playbackRate and the button; with the player focused > steps to 1.75, < twice to 1.25; Escape in the
// menu goes back to the button; a second Audio played after starts at 1.25 (kept in this browser).
{
  const n = 16000, w = Buffer.alloc(44 + n, 128);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22);
  w.writeUInt32LE(8000, 24); w.writeUInt32LE(8000, 28); w.writeUInt16LE(1, 32); w.writeUInt16LE(8, 34); w.write('data', 36); w.writeUInt32LE(n, 40);
  const src = `data:audio/wav;base64,${w.toString('base64')}`;
  const block = (id, row) => ({ id, type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Audio', sp: { auTitle: id, auSrc: src, auLength: 2 }, layout: { desktop: { area: [row, 2, row + 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [row, 2, row + 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = ${JSON.stringify([block('sp1', 1), block('sp2', 6)])}; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); localStorage.removeItem('fluid-editor:audio-rate'); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const sp = asVisitor(`(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b1 = document.querySelector('#block-sp1 .audio-player'), b2 = document.querySelector('#block-sp2 .audio-player'), a1 = b1 && b1.querySelector('audio'), a2 = b2 && b2.querySelector('audio'), btn = b1 && b1.querySelector('button.audio-speed'); if (!a1 || !a2 || !btn) return JSON.stringify({ a1: !!a1, a2: !!a2, btn: !!btn }); a1.muted = a2.muted = true; const menu = b1.querySelector('.audio-speeds'); const got = { first: btn.textContent }; btn.click(); await sleep(50); got.open = !menu.hidden && btn.getAttribute('aria-expanded') === 'true'; got.rows = [...menu.querySelectorAll('[role=menuitemradio]')].map((x) => x.textContent).join(); got.focusChecked = document.activeElement && document.activeElement.textContent; [...menu.querySelectorAll('[role=menuitemradio]')].find((x) => x.textContent === '1.5x').click(); await sleep(50); got.picked = { rate: a1.playbackRate, btn: btn.textContent, closed: menu.hidden, back: document.activeElement === btn, checked: menu.querySelector('[aria-checked=true]').textContent }; btn.click(); await sleep(50); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(50); got.esc = { closed: menu.hidden, back: document.activeElement === btn }; const key = (k) => b1.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); b1.focus(); key('>'); await sleep(50); got.up = { rate: a1.playbackRate, btn: btn.textContent }; key('<'); key('<'); await sleep(50); got.down = { rate: a1.playbackRate, btn: btn.textContent }; b2.querySelector('button.audio-play').click(); await sleep(400); got.next = { rate: a2.playbackRate, btn: b2.querySelector('button.audio-speed').textContent, playing: !a2.paused }; a2.pause(); return JSON.stringify(got); })()`);
  add('Audio, published: Speed menu picks 1.5x; > and < step it; the next Audio starts at the kept speed',
    sp.first === '1x' && sp.open && sp.rows === '0.5x,0.75x,1x,1.25x,1.5x,1.75x,2x' && sp.focusChecked === '1x'
    && sp.picked.rate === 1.5 && sp.picked.btn === '1.5x' && sp.picked.closed && sp.picked.back && sp.picked.checked === '1.5x'
    && sp.esc.closed && sp.esc.back && sp.up.rate === 1.75 && sp.up.btn === '1.75x' && sp.down.rate === 1.25 && sp.down.btn === '1.25x'
    && sp.next.rate === 1.25 && sp.next.btn === '1.25x' && sp.next.playing, JSON.stringify(sp));
}
// Published Audio blocks play one after another (ours; audio-next.js): pressing One's Play shows 'Up next: Two'; when One
// ends, Two plays within 1 s; Autoplay next turned off in One's player turns both switches off and, after a reload, One
// playing to its end leaves Two paused.
{
  const n = 4000, w = Buffer.alloc(44 + n, 128);
  w.write('RIFF', 0); w.writeUInt32LE(36 + n, 4); w.write('WAVEfmt ', 8); w.writeUInt32LE(16, 16); w.writeUInt16LE(1, 20); w.writeUInt16LE(1, 22);
  w.writeUInt32LE(8000, 24); w.writeUInt32LE(8000, 28); w.writeUInt16LE(1, 32); w.writeUInt16LE(8, 34); w.write('data', 36); w.writeUInt32LE(n, 40);
  const src = `data:audio/wav;base64,${w.toString('base64')}`;
  const block = (id, title, row) => ({ id, type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Audio', sp: { auTitle: title, auSrc: src, auLength: 0.5 }, layout: { desktop: { area: [row, 2, row + 3, 8], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [row, 2, row + 3, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } });
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = ${JSON.stringify([block('an1', 'One', 1), block('an2', 'Two', 6)])}; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); localStorage.removeItem('fluid-editor:audio-next'); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const parts = `const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const b1 = document.querySelector('#block-an1 .audio-player'), b2 = document.querySelector('#block-an2 .audio-player'), a1 = b1 && b1.querySelector('audio'), a2 = b2 && b2.querySelector('audio'), sw1 = b1 && b1.querySelector('button.audio-autonext'), sw2 = b2 && b2.querySelector('button.audio-autonext'); if (!a1 || !a2 || !sw1 || !sw2) return JSON.stringify({ a1: !!a1, a2: !!a2, sw1: !!sw1, sw2: !!sw2 }); a1.muted = a2.muted = true; const toEnd = async () => { for (let i = 0; i < 40 && !a1.ended; i++) await sleep(50); return a1.ended; };`;
  const on = asVisitor(`(async () => { ${parts} const got = { pressed: sw1.getAttribute('aria-pressed') }; b1.querySelector('button.audio-play').click(); await sleep(150); const up = b1.querySelector('.audio-upnext'); got.upnext = up && !up.hidden ? up.textContent : null; got.ended = await toEnd(); let played = false; for (let i = 0; i < 20 && !played; i++) { await sleep(50); played = !a2.paused; } got.twoPlays = played; a2.pause(); sw1.click(); await sleep(50); got.off = [sw1.getAttribute('aria-pressed'), sw2.getAttribute('aria-pressed')].join(); return JSON.stringify(got); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const off = asVisitor(`(async () => { ${parts} const got = { pressed: sw2.getAttribute('aria-pressed') }; b1.querySelector('button.audio-play').click(); got.ended = await toEnd(); await sleep(1000); got.twoPaused = a2.paused; return JSON.stringify(got); })()`);
  evalJs(S, `(() => { localStorage.removeItem('fluid-editor:audio-next'); return 'true'; })()`);
  add('Audio, published: One plays into Two with Up next; Autoplay next off is kept and stops at the end',
    on.pressed === 'true' && on.upnext === 'Up next: Two' && on.ended && on.twoPlays && on.off === 'false,false'
    && off.pressed === 'false' && off.ended && off.twoPaused, JSON.stringify({ on, off }));
}
// A published Markdown table sorts by a press on a header (ours, inferred; md-table-sort.js): Price's '3', '12', '1,5' sort as
// numbers, Jam first; a second press turns them down, a third gives the written order back with no aria-sort.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'md1', type: 'markdown', text: '| Item | Price |\\n| --- | --- |\\n| Tea | 3 |\\n| Cake | 12 |\\n| Jam | 1,5 |\\n', layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const ts = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const t = document.querySelector('#block-md1 table'), ths = t ? [...t.querySelectorAll('thead th')] : [], btns = ths.map((h) => h.querySelector('button')), status = document.querySelector('#block-md1 .md-sort-status'), look = () => ({ items: [...t.querySelectorAll('tbody tr')].map((r) => r.cells[0].textContent.trim()), sort: ths[1].getAttribute('aria-sort'), status: status && status.textContent, live: status && status.getAttribute('aria-live') }); if (!t || btns.some((b) => !b)) return JSON.stringify({ buttons: btns.filter(Boolean).length }); const a = look(); btns[1].click(); await sleep(50); const b = look(); btns[1].click(); await sleep(50); const c = look(); btns[1].click(); await sleep(50); const d = look(); return JSON.stringify({ buttons: btns.length, names: btns.map((x) => x.textContent.trim()), a, b, c, d }); })()`);
  add('Markdown table, published: a header press sorts up, down, then back',
    ts.buttons === 2 && ts.names.join() === 'Item,Price' && ts.a.items.join() === 'Tea,Cake,Jam' && ts.a.sort === null
    && ts.b.items.join() === 'Jam,Tea,Cake' && ts.b.sort === 'ascending' && ts.b.status === 'Sorted by Price, up' && ts.b.live === 'polite'
    && ts.c.items.join() === 'Cake,Tea,Jam' && ts.c.sort === 'descending' && ts.c.status === 'Sorted by Price, down'
    && ts.d.items.join() === 'Tea,Cake,Jam' && ts.d.sort === null && ts.d.status === '', JSON.stringify(ts));
}
// A long published Markdown table gets a Filter box (ours, inferred; table-filter.js): of 10 rows, 3 hold Oslo (one as
// 'OSLO'); 'oslo' leaves those 3 and 'Showing 3 of 10 rows'; Name pressed twice sorts the 3 shown down; 'tromso' finds
// Tromsø; 'zzz' shows 'No rows match'; Escape shows all 10. A table of 5 rows has no box.
{
  const cities = ['Oslo', 'Bergen', 'OSLO', 'Tromsø', 'Bodø', 'Oslo S', 'Ålesund', 'Molde', 'Hamar', 'Skien'];
  const md = (list) => `| Name | City |\n| --- | --- |\n${list.map((c, k) => `| P${k + 1} | ${c} |`).join('\n')}\n`;
  const place = { justify: 'flex-start', align: 'flex-start', z: 1 };
  const block = (id, list, row) => ({ id, type: 'markdown', text: md(list), layout: { desktop: { area: [row, 2, row + 14, 10], ...place }, mobile: { area: [row, 2, row + 14, 10], ...place } } });
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 60, mobile: 60 }; s.blocks = ${JSON.stringify([block('mdf1', cities, 1), block('mdf2', cities.slice(0, 5), 20)])}; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const tf = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const t = document.querySelector('#block-mdf1 table'), box = document.querySelector('#block-mdf1 .table-filter'), input = box && box.querySelector('input'), count = document.querySelector('#block-mdf1 .table-filter-count'); if (!t || !input || !count) return JSON.stringify({ box: !!box, count: !!count }); const shown = () => [...t.tBodies[0].rows].filter((r) => getComputedStyle(r).display !== 'none').map((r) => r.cells[0].textContent.trim()).join(); const type = async (w) => { input.value = w; input.dispatchEvent(new Event('input', { bubbles: true })); await sleep(50); return { rows: shown(), count: count.textContent }; }; const got = { label: input.labels[0] && input.labels[0].textContent, live: count.getAttribute('aria-live'), small: !!document.querySelector('#block-mdf2 .table-filter'), all: shown() }; got.oslo = await type('oslo'); const name = t.querySelector('thead th button'); name.click(); await sleep(50); name.click(); await sleep(50); got.sorted = shown(); got.accent = await type('tromso'); got.none = await type('zzz'); const stand = t.querySelector('.table-filter-none'); got.stand = stand ? stand.textContent : null; input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(50); got.esc = { n: shown().split(',').length, count: count.textContent, value: input.value, stand: !!t.querySelector('.table-filter-none') }; return JSON.stringify(got); })()`);
  add('Markdown table, published: a long table filters by typed words, with the sort; Escape shows all; short has no box',
    tf.label === 'Filter rows' && tf.live === 'polite' && tf.small === false && tf.all === 'P1,P2,P3,P4,P5,P6,P7,P8,P9,P10'
    && tf.oslo.rows === 'P1,P3,P6' && tf.oslo.count === 'Showing 3 of 10 rows' && tf.sorted === 'P6,P3,P1'
    && tf.accent.rows === 'P4' && tf.accent.count === 'Showing 1 of 10 rows'
    && tf.none.rows === '' && tf.none.count === 'Showing 0 of 10 rows' && tf.stand === 'No rows match'
    && tf.esc.n === 10 && tf.esc.count === '' && tf.esc.value === '' && !tf.esc.stand, JSON.stringify(tf));
}
// A published table gets a Copy button (ours, inferred; table-copy.js): shown on hover, a press puts the cells on the
// clipboard tab-separated as text/plain and as a table in text/html, and the button reads Copied. The clipboard is a stub.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'mdc1', type: 'markdown', text: '| A | B |\\n| --- | --- |\\n| 1 | 2 |\\n| 3 | 4 |\\n', layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const before = evalJs(S, `(() => { const b = document.querySelector('#block-mdc1 .table-copy-button'); return JSON.stringify(b ? { opacity: getComputedStyle(b).opacity, text: b.textContent } : null); })()`);
  browser(S, 'hover', '#block-mdc1 table'); await pause(300);
  const tc = evalJs(S, `(async () => { const b = document.querySelector('#block-mdc1 .table-copy-button'); if (!b) return JSON.stringify({ button: false }); const shown = getComputedStyle(b).opacity; const got = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: async (items) => { got.push(...items); }, writeText: async () => {} } }); b.click(); await new Promise((r) => setTimeout(r, 200)); const item = got[0]; const text = item ? await (await item.getType('text/plain')).text() : null, html = item ? await (await item.getType('text/html')).text() : null; return JSON.stringify({ button: true, shown, text, html, label: b.textContent }); })()`);
  add('Markdown table, published: Copy on hover puts its cells on the clipboard tab-separated and as HTML',
    before && before.opacity === '0' && before.text === 'Copy' && tc.button && tc.shown === '1'
    && tc.text === 'A\tB\n1\t2\n3\t4' && typeof tc.html === 'string' && tc.html.includes('<table') && tc.label === 'Copied', JSON.stringify({ before, tc }));
}
// A long published table pins its header and a wide one its first column (ours, inferred; table-sticky.js): a table of 60
// rows (taller than the 1400 px window; 40 were not) scrolled so its 20th row is at the window's top has its thead at the window's top; a 12-column table in a narrow
// block, scrolled sideways 200 px, keeps its first column at the scroll box's left and the box reads has-more-left; a
// 3-row table's thead is not sticky.
{
  const md = (cols, rows) => `| ${cols.join(' | ')} |\n| ${cols.map(() => '---').join(' | ')} |\n${Array.from({ length: rows }, (_, r) => `| ${cols.map((c, k) => (k ? `${c} ${r + 1}` : `Row ${r + 1}`)).join(' | ')} |`).join('\n')}\n`;
  const place = { justify: 'flex-start', align: 'flex-start', z: 1 };
  const block = (id, text, area) => ({ id, type: 'markdown', text, layout: { desktop: { area, ...place }, mobile: { area, ...place } } });
  const twelve = Array.from({ length: 12 }, (_, k) => `Column${k + 1}`);
  const blocks = [block('mds1', md(['Name', 'City'], 60), [1, 2, 15, 10]), block('mds2', md(twelve, 3), [17, 2, 22, 6]), block('mds3', md(['A', 'B'], 3), [24, 2, 28, 10])];
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 60, mobile: 60 }; s.blocks = ${JSON.stringify(blocks)}; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const st = evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const long = document.querySelector('#block-mds1 table'), wide = document.querySelector('#block-mds2 table'), short = document.querySelector('#block-mds3 table'); if (!long || !wide || !short) return JSON.stringify({ long: !!long, wide: !!wide, short: !!short }); const got = { tall: long.offsetHeight > innerHeight, sizes: { long: long.offsetHeight, window: innerHeight, box: wide.parentElement.clientWidth, first: wide.tHead.rows[0].cells[0].offsetWidth }, longPos: getComputedStyle(long.tHead).position, shortPos: getComputedStyle(short.tHead).position }; const row = long.tBodies[0].rows[19]; scrollTo({ top: scrollY + row.getBoundingClientRect().top, behavior: 'instant' }); await sleep(200); got.rowTop = row.getBoundingClientRect().top; got.headTop = long.tHead.getBoundingClientRect().top; scrollTo({ top: 0, behavior: 'instant' }); await sleep(100); const box = wide.parentElement; got.before = box.className; box.scrollLeft = 200; await sleep(200); got.scrolled = box.scrollLeft; got.after = box.className; const left = box.getBoundingClientRect().left + box.clientLeft; got.headLeft = wide.tHead.rows[0].cells[0].getBoundingClientRect().left - left; got.cellLeft = wide.tBodies[0].rows[0].cells[0].getBoundingClientRect().left - left; got.secondLeft = wide.tBodies[0].rows[0].cells[1].getBoundingClientRect().left - left; return JSON.stringify(got); })()`);
  add('Markdown table, published: a long table pins its header, a wide one its first column with a left shadow; short is plain',
    st.tall && st.longPos === 'sticky' && Math.abs(st.rowTop) <= 1 && Math.abs(st.headTop) <= 1 && st.shortPos !== 'sticky'
    && /\bfe-scrollbox\b/.test(st.before) && !/\bhas-more-left\b/.test(st.before) && /\bhas-more-right\b/.test(st.before)
    && st.scrolled === 200 && /\bhas-more-left\b/.test(st.after) && Math.abs(st.headLeft) <= 1 && Math.abs(st.cellLeft) <= 1
    && st.secondLeft < 0, JSON.stringify(st));
}
// A published Markdown checklist can be ticked by a visitor (ours, inferred; md-checklist.js): '1 of 3 done' and three enabled
// boxes; a press on the first ticks it, strikes it and reads '2 of 3 done'; a reload keeps it; Reset ticks leaves only 'b'
// ticked. The editor canvas keeps its boxes disabled.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  const canvas = evalJs(S, `(async () => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'mdt1', type: 'markdown', text: '- [ ] a\\n- [x] b\\n- [ ] c\\n', layout: { desktop: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, 13, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(m); await new Promise((r) => setTimeout(r, 400)); localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); const boxes = [...document.getElementById('site-frame').contentDocument.querySelectorAll('[data-block-id="mdt1"] input[type=checkbox], #block-mdt1 input[type=checkbox]')]; return JSON.stringify({ n: boxes.length, disabled: boxes.every((b) => b.disabled) }); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const look = `const boxes = [...document.querySelectorAll('#block-mdt1 input[type=checkbox]')], c = document.querySelector('#block-mdt1 .md-check-count'); const look = () => ({ n: boxes.length, enabled: boxes.every((b) => !b.disabled), on: boxes.map((b) => b.checked ? b.closest('li').textContent.trim() : '').filter(Boolean).join(), done: boxes.map((b) => b.closest('li').classList.contains('md-check-done')).join(), count: c && c.textContent });`;
  const first = evalJs(S, `(async () => { ${look} const a = look(); if (!boxes.length) return JSON.stringify({ a }); boxes[0].click(); await new Promise((r) => setTimeout(r, 50)); return JSON.stringify({ a, b: look() }); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const again = evalJs(S, `(async () => { ${look} const a = look(); const r = document.querySelector('#block-mdt1 .md-check-reset'); if (r) r.click(); await new Promise((res) => setTimeout(res, 50)); return JSON.stringify({ a, b: look(), reset: r && r.textContent }); })()`);
  add('Markdown checklist, published: ticks, keeps them on reload, Reset ticks; canvas stays disabled',
    canvas.n === 3 && canvas.disabled
    && first.a.n === 3 && first.a.enabled && first.a.on === 'b' && first.a.count === '1 of 3 done'
    && first.b.on === 'a,b' && first.b.done === 'true,true,false' && first.b.count === '2 of 3 done'
    && again.a.on === 'a,b' && again.a.count === '2 of 3 done' && again.reset === 'Reset ticks'
    && again.b.on === 'b' && again.b.count === '1 of 3 done', JSON.stringify({ canvas, first, again }));
}
// A Code block in Markdown mode draws the same task boxes and gets the same ticks (md-checklist.js): '1 of 2 done' and two
// enabled boxes; a press on the first reads '2 of 2 done' and a reload keeps it. A Code block in HTML mode with its own
// checkbox in a list item gets no count line and its box is left as written.
{
  goto(S, `${BASE}/index.html`); await pause(1800);
  evalJs(S, `(() => { const m = JSON.parse(JSON.stringify(fe.model)); const s = m.sections[1]; s.rows = { desktop: 40, mobile: 40 }; const at = (a) => ({ desktop: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: a, z: 1, justify: 'flex-start', align: 'flex-start' } }); s.blocks = [{ id: 'cdt1', type: 'code', html: '- [ ] a\\n- [x] b', codeMode: 'markdown', layout: at([1, 2, 13, 10]) }, { id: 'cdt2', type: 'code', html: '<ul><li><input type="checkbox"> x</li></ul>', codeMode: 'html', layout: at([1, 12, 13, 18]) }]; localStorage.setItem('fluid-editor:model:v2', JSON.stringify(m)); return 'true'; })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const look = `const boxes = [...document.querySelectorAll('#block-cdt1 input[type=checkbox]')], c = document.querySelector('#block-cdt1 .md-check-count'); const look = () => ({ n: boxes.length, enabled: boxes.every((b) => !b.disabled), on: boxes.map((b) => b.checked ? b.closest('li').textContent.trim() : '').filter(Boolean).join(), count: c && c.textContent, html: { boxes: document.querySelectorAll('#block-cdt2 input[type=checkbox]').length, count: !!document.querySelector('#block-cdt2 .md-check-count') } });`;
  const first = evalJs(S, `(async () => { ${look} const a = look(); if (!boxes.length) return JSON.stringify({ a }); boxes[0].click(); await new Promise((r) => setTimeout(r, 50)); return JSON.stringify({ a, b: look() }); })()`);
  goto(S, `${BASE}/page.html?saved`); await pause(1500);
  const again = evalJs(S, `(() => { ${look} return JSON.stringify(look()); })()`);
  add('Code block checklist, Markdown mode: ticks and keeps them on reload; HTML mode gets no count line',
    first.a.n === 2 && first.a.enabled && first.a.on === 'b' && first.a.count === '1 of 2 done'
    && first.a.html.boxes === 1 && !first.a.html.count
    && first.b && first.b.on === 'a,b' && first.b.count === '2 of 2 done'
    && again.on === 'a,b' && again.count === '2 of 2 done' && !again.html.count, JSON.stringify({ first, again }));
}
// Scout 9: an Audio with no file publishes no player and no Tab stop, at 1440 and 390 (scripts/lib/scout9-visitors.mjs).
await emptyAudioRows({ S, add });
// A published 6-column Audio fits its block at 1440, 390 and 320 (scout 9, slice 3; scripts/lib/scout9-audio-rows.mjs).
await audioFitRows({ S, evalJs, goto, viewport, pause, add, BASE });
// A new published Menu fits a phone at 390 and 320, its names whole (scout 14, slice 1; scripts/lib/scout14-menu-phone.mjs).
await menuPhoneRows({ S, evalJs, goto, viewport, pause, add, BASE });
save('standin-check.json', 'content that follows the width');
console.log(`Stand-ins: ${pass} of ${total} checks match${known.length ? `, ${known.length} named known miss (Linux font)` : ''}`);
process.exit(total && pass + known.length === total ? 0 : 1);
