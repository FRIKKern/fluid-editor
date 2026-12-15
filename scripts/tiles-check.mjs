// T12: what the plain stand-in tiles draw inside (app/src/standin-tiles.js). Each run of the oracle's press reads is played
// again by real presses on the tile's panel, and the tile's boxes are compared with the leaf boxes read after each press
// (parity/findings/CAP-T12PRESS-A.json to -E.json). Writes parity/tiles-check.json. FLUID_SURFACE=cdp:<port> npm run tiles-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { evalJs, goto, viewport, pause, ensureVisible, mouse, drag, cdp, browser } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
const CASES = 91; // the rows tiles-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const read = (f) => JSON.parse(readFileSync(new URL(`../parity/findings/${f}.json`, import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; results.push({ what, ok: !!ok }); console.log(`${what.padEnd(60)} ${ok ? 'match' : `DIFF ${detail}`}`); };

ensureVisible(S);
viewport(S, 1600, 1400);
goto(S, `${BASE}/index.html`); await pause(1000);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1800);
const sid = evalJs(S, `(() => JSON.stringify(fe.model.sections[1].id))()`);
const qs = (body) => evalJs(S, `(async () => { const sleep = (ms) => new Promise((res) => setTimeout(res, ms)); const p = document.getElementById('block-panel'); ${body} })()`);
const press = async (sel, w = 300) => {
  const c = qs(`const e = p.querySelector(${JSON.stringify(sel)}); e.scrollIntoView({ block: 'center' }); await sleep(50); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
  mouse(S, 'move', c[0], c[1]); await pause(60); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(40); mouse(S, 'up', c[0], c[1]); await pause(w);
};
const pick = (key, v) => qs(`const s = p.querySelector('select[data-sp-set="${key}"]'); s.value = ${JSON.stringify(v)}; s.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return 'true';`);
// A new tile of the type at a span and rows, its panel open on Content.
const placeAndEdit = (name, span, rows) => qs(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 'one', type: 'shape', fill: '#d9d4ca', radius: '0', label: ${JSON.stringify(name)}, layout: { desktop: { area: [1, 2, ${1 + rows}, ${2 + span}], z: 1, justify: 'flex-start', align: 'flex-start' }, mobile: { area: [1, 2, ${1 + rows}, 10], z: 1, justify: 'flex-start', align: 'flex-start' } } }]; fe.load(next); await sleep(350); fe.select(${JSON.stringify(sid)}, 'one'); await sleep(200); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
// Our boxes, from the block's top left, for each selector the map names.
const ours = (sels) => qs(`const d = document.getElementById('site-frame').contentDocument, b = d.getElementById('block-one').closest('.fe-block'), q = b.getBoundingClientRect(); return JSON.stringify(Object.fromEntries(${JSON.stringify(sels)}.map((s) => [s, [...b.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return [r.left - q.left, r.top - q.top, r.width, r.height]; }).filter((r) => r[2] || r[3])])));`);
// A read leaf: "TAG | class | text | ... | x,y,w,h | font | color | background".
const leaf = (l) => { const f = l.split(' | '); return { tag: f[0].trim(), cls: f[1].trim(), text: f[2], box: f[4].split(',').map(Number) }; };
// Fields compared: a box (x, y, w, h), or a centre where the box is the font's (cx, cy), within 1.5px.
// wb: the width, left out only where both boxes are a word's (100 or under, they follow the font).
const FIELDS = { x: (b) => b[0], y: (b) => b[1], w: (b) => b[2], wb: (b) => b[2], h: (b) => b[3], cx: (b) => b[0] + b[2] / 2, cy: (b) => b[1] + b[3] / 2 };
const compare = (map, leaves, got) => {
  const miss = [];
  for (const [test, sel, fields] of map) {
    const want = leaves.map(leaf).filter(test), have = got[sel];
    if (want.length !== have.length) { miss.push(`${sel}: ${have.length} for ${want.length}`); continue; }
    want.forEach((w, i) => { const bad = fields.filter((k) => !(k === 'wb' && w.box[2] <= 100 && have[i][2] <= 100) && Math.abs(FIELDS[k](w.box) - FIELDS[k](have[i])) > 1.5); if (bad.length) miss.push(`${sel}[${i}] ${bad.join('')}: ${have[i].map((v) => v.toFixed(1))} read ${w.box}`); });
  }
  return miss;
};
const by = (cls, tag) => (l) => (cls == null || l.cls.startsWith(cls)) && (!tag || l.tag === tag);

// Product (CAP-T12PRESS-A.json at 6 columns, -E.json pulled to 3): the title's width and the description's height follow
// the font and the description's unread text, so they are left out; the words are compared by their centres. Not compared:
// the paths inside the icon and buttons (ours are our own), the quantity's 4px highlight (clear) and the editor's overlays.
const PRODUCT = [
  [by('product-block-action-menu', 'svg'), '.product-add-icon', ['x', 'y', 'w', 'h']],
  [by('fs-unmask', 'SPAN'), '.product-add-text', ['cx', 'cy']],
  [by('product-title'), '.product-title', ['x', 'y', 'h']],
  [by('product-price'), '.product-price', ['x', 'y', 'w', 'h']],
  [by('', 'P'), '.product-excerpt p', ['x', 'y', 'w']],
  [by('form-input-effects-border'), '.product-quantity', ['x', 'y', 'w', 'h']],
  [by('decrease-button'), '.decrease-button', ['x', 'y', 'w', 'h']],
  [by('', 'INPUT'), '.product-quantity input', ['x', 'y', 'w', 'h']],
  [by('increase-button'), '.increase-button', ['x', 'y', 'w', 'h']],
  [by('sqs-add-to-cart-button'), '.sqs-add-to-cart-button', ['x', 'y', 'w', 'h']],
  [by('add-to-cart-text'), '.add-to-cart-text', ['cx', 'cy']],
];
const PRODUCT_KEYS = { Image: 'pdImage', Title: 'pdTitle', Price: 'pdPrice', Description: 'pdDesc', 'Add to Cart Button': 'pdCart', 'Product Quick View': 'pdQuick' };
// Menu (CAP-T12PRESS-C.json at 12 columns; the default's boxes the same in CAP-T12PANELS-B.json and CAP-T12READS-E.json): the
// menu names' widths follow the font, so only their line is compared. The price's number is a text node, not a leaf.
const MENU = [
  [by('menu-select-labels', 'LABEL'), '.menu-select-labels', ['y', 'h']],
  [by('menu-section-title'), '.menu-section-title', ['x', 'y', 'w', 'h']],
  [by('menu-item-title'), '.menu-item-title', ['x', 'y', 'w', 'h']],
  [by('menu-item-description'), '.menu-item-description', ['x', 'y', 'w', 'h']],
  [by('currency-sign'), '.currency-sign', ['x', 'y', 'w', 'h']],
];
// Archive (CAP-T12PRESS-B.json at 8 columns): a name with its count is no leaf in the read, so ours is taken without one; the
// count is compared by its line. Not drawn: the status box (its title is a leaf in the read, its look is not read).
const ARCHIVE_MAP = [
  [by('archive-group-name-link', 'A'), '.archive-group-name-link:not(:has(.archive-group-count))', ['x', 'y', 'wb', 'h']],
  [by('archive-group-count'), '.archive-group-count', ['y', 'h']],
  [by('archive-item-link'), '.archive-item-link', ['x', 'y', 'w', 'h']],
  [by('archive-item-date-after'), '.archive-item-date-after', ['x', 'y', 'w', 'h']],
];
const RUNS = [
  { name: 'Product at 6 columns', file: 'CAP-T12PRESS-A', block: 'Product', span: 6, rows: 10, map: PRODUCT },
  { name: 'Product at 3 columns', file: 'CAP-T12PRESS-E', block: 'Product', span: 3, rows: 10, map: PRODUCT },
  { name: 'Menu at 12 columns', file: 'CAP-T12PRESS-C', block: 'Menu', span: 12, rows: 28, map: MENU },
  { name: 'Archive at 8 columns', file: 'CAP-T12PRESS-B', block: 'Archive', span: 8, rows: 21, map: ARCHIVE_MAP },
];
// A step of the read, pressed on our panel: a switch by its key, a menu by its value.
const act = async (block, step, tab) => {
  if (step.tab !== tab.now) { await press(`[data-btab="${step.tab}"]`); tab.now = step.tab; }
  if (block === 'Product' && step.sw) return press(`input[data-sp-set="${PRODUCT_KEYS[step.sw]}"]`);
  if (block === 'Product' && step.menu) return pick('pdRatio', step.pick);
  // The menu's text as typed and left (one change); Layout and Currency Symbol by their menus.
  if (block === 'Menu' && step.type) return qs(`const t = p.querySelector('textarea[data-sp-field="mnText"]'); t.focus(); t.value = ${JSON.stringify(step.value)}; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); t.blur(); await sleep(300); return 'true';`);
  if (block === 'Menu' && step.menu) return pick(step.menu === 'Multi-Column' ? 'mnLayout' : 'mnCurrency', step.pick);
  if (block === 'Archive' && step.sw) return press(step.sw === 'Dates ascending' ? 'input[aria-label="Dates ascending"]' : `input[data-sp-set="${step.sw === 'Item date' ? 'arDate' : 'arCount'}"]`);
  if (block === 'Archive' && step.radio) return press(`button[data-sp-set="${step.radio === 'Columns' ? 'arColumns' : 'arAlign'}"][data-v="${step.value}"]`);
  if (block === 'Archive' && step.menu) return pick(step.menu === 'Month' ? 'arGroup' : 'arLayout', step.pick);
  throw new Error(`no press for ${JSON.stringify(step)}`);
};

// Include the area and the full painted content. The old absolute box reported the right leaf
// positions while cutting the last items off.
const tileFit = () => qs(`const b = document.getElementById('site-frame').contentDocument.getElementById('block-one'), c = b.querySelector('.sqs-block-content');
  const r = b.getBoundingClientRect(), q = c.firstElementChild.getBoundingClientRect();
  return JSON.stringify({ area: fe.model.sections[1].blocks[0].layout.desktop.area.join('/'), height: q.height,
    fits: q.height > 0 && q.top >= r.top - 1 && q.bottom <= r.bottom + 1 && c.scrollHeight <= c.clientHeight + 1 });`);
for (const run of RUNS) {
  const R = read(run.file).blocks[run.block], sels = run.map.map(([, s]) => s);
  placeAndEdit(run.block, run.span, run.rows);
  const tab = { now: 'Content' }, fits = [];
  let miss = compare(run.map, R.start.leaves, ours(sels));
  add(`${run.name}: as added`, !miss.length, miss.join(' | '));
  for (const [i, s] of R.steps.entries()) {
    await act(run.block, { ...s.step, pick: s.note?.pick }, tab);
    miss = compare(run.map, s.after.leaves, ours(sels));
    if (run.block !== 'Product') fits.push({ ...tileFit(), want: s.after.area.replaceAll(' ', '') });
    const what = s.step.sw ? `${s.step.sw} ${s.note.now ? 'on' : 'off'}` : s.step.type ? `${s.step.type} typed` : s.step.radio ? `${s.step.radio} ${s.step.value}` : `${s.step.menu} ${s.note.pick}`;
    add(`${run.name}, step ${i + 1}: ${what}`, !miss.length, miss.join(' | '));
  }
  if (run.block !== 'Product') add(`${run.name}: area after every press, no clipped content`,
    fits.length === (run.block === 'Menu' ? 3 : 13) && fits.every(f => f.area === f.want && f.fits), JSON.stringify(fits));
}

// Summary (CAP-T12SUMMARYSKEL.json, four new blocks at 18 columns): its Wall skeleton, 3 image boxes 309 wide, each left from
// the first's as read (0, 369, 738) and tops level. The pictures' heights and the posts vary from block to block: not compared.
placeAndEdit('Summary', 18, 11);
const cards = ours(['.summary-thumbnail-image'])['.summary-thumbnail-image'];
for (const [key, r] of Object.entries(read('CAP-T12SUMMARYSKEL').reads).filter(([k]) => / summary \d cards$/.test(k))) {
  const want = r.sel.map((e) => e.box), miss = want.length !== cards.length ? [`${cards.length} cards for ${want.length}`]
    : want.flatMap((w, i) => [['left', w[0] - want[0][0], cards[i][0] - cards[0][0]], ['top', w[1] - want[0][1], cards[i][1] - cards[0][1]], ['width', w[2], cards[i][2]]].filter(([, a, b]) => Math.abs(a - b) > 1.5).map(([k, a, b]) => `${i} ${k} ${b.toFixed(1)} read ${a.toFixed(1)}`));
  add(`Summary skeleton (${key}): count, left, top, width`, !miss.length, miss.join(' | '));
}

// Summary's press run (CAP-T12PRESS-B). Its posts vary, so compare the card count, column geometry,
// selected elements and alignment. A count change stretches the area before a later press fits the rows.
const summary = () => qs(`const d = document.getElementById('site-frame').contentDocument, b = d.getElementById('block-one'), r = b.getBoundingClientRect();
  const a = fe.model.sections[1].blocks[0].layout.desktop.area, cards = [...b.querySelectorAll('.summary-item')];
  const boxes = cards.map(e => { const q = e.getBoundingClientRect(); return [q.left-r.left, q.top-r.top, q.width, q.bottom-r.top].map(Math.round); });
  return JSON.stringify({ boxes, area: a.join('/'), rows: a[2]-a[0], phone: fe.model.sections[1].blocks[0].layout.mobile.area,
    visible: cards.length > 0 && boxes.every(([x,y,w,end]) => w > 0 && end > y && y >= 0 && end <= r.height + 1),
    align: cards.length && d.defaultView.getComputedStyle(cards[0]).textAlign,
    counts: ['.summary-title','.summary-thumbnail-image','.summary-excerpt'].map(s => b.querySelectorAll(s).length),
    painted: !!b.querySelector('.summary-thumbnail-image') && d.defaultView.getComputedStyle(b.querySelector('.summary-thumbnail-image')).backgroundImage.includes('gradient'),
    scroll: b.querySelector('.summary-carousel')?.scrollWidth || 0 });`);
const field = (key, value) => qs(`const t = p.querySelector('input[data-sp-field="${key}"]'); t.value = '${value}'; t.dispatchEvent(new Event('change', {bubbles:true})); await sleep(200); return '1';`);
await press('[data-btab="Design"]');
const initial = summary();
field('smItems', 5);
const five = summary();
add('Summary Wall: five illustrated posts, fourth below the shortest column, all inside the stretched area',
  initial.counts.join() === '3,3,3' && five.counts.join() === '5,5,5' && five.painted && five.visible && five.rows === 11
  && five.boxes[3][0] === 738 && Math.abs(five.boxes[3][1] - five.boxes[2][3] - 60) <= 1 && five.boxes[4][0] === 369, JSON.stringify(five));
await press('[data-sp-set="smAlign"][data-v="center"]');
const center = summary();
add('Summary: Center aligns the cards and fits the desktop rows, leaving the phone alone',
  center.visible && center.align === 'center' && center.rows > initial.rows && center.phone.join() === initial.phone.join(), JSON.stringify(center));
await press('[data-sp-set="smAlign"][data-v="right"]'); const right = summary();
await press('[data-sp-set="smAlign"][data-v="left"]'); const left = summary();
const switches = [];
for (const [i, key] of ['smTitle', 'smImage', 'smExcerpt'].entries()) {
  await press('input[data-sp-set="' + key + '"]'); const off = summary();
  await press('input[data-sp-set="' + key + '"]'); const on = summary();
  switches.push(off, on);
  add(`Summary: ${key} off and on changes the cards and fits their rows`,
    off.counts.join() === [0,1,2].map(n => n === i ? 0 : 5).join() && on.counts.join() === '5,5,5'
    && off.visible && on.visible && off.rows < on.rows && on.rows === center.rows, JSON.stringify({off,on}));
}
const trace = read('CAP-T12PRESS-B').blocks.Summary;
pick('smMeta', 'Above Title');
const beforeRail = summary();
pick('smLayout', 'Carousel');
const rail = summary(), end = trace.steps.at(-1).after, railRead = end.leaves.map(leaf).filter(by('summary-thumbnail-image'));
add('Summary Carousel: five cards on a scrollable rail, first three across at the read width and spacing',
  railRead.length === 5 && rail.boxes.length === 5 && rail.scroll > 1700 && rail.visible && railRead.every(({box}, i) =>
    [0,1,2].every(k => Math.abs(rail.boxes[i][k] - box[k]) < 1.5)), JSON.stringify(rail));

// Compare stored grid areas separately from the block's box. Five rows stretch to nearly 397px.
// Use this particular run's samples for the row comparison, not as a rule for new collections.
const presses = [five, center, right, left, ...switches, beforeRail, rail];
add('Summary: all 12 press areas, Wall 20 rows to Carousel 5, phone unchanged',
  presses.length === 12 && trace.steps.length === 12 && right.align === 'right' && left.align === 'left'
  && beforeRail.rows === 20 && rail.rows === 5 && presses.every((r, i) =>
    r.area === trace.steps[i].after.area.replaceAll(' ', '') && r.phone.join() === initial.phone.join()),
  JSON.stringify(presses.map(r => [r.area, r.phone, r.align])));
const geometry = ours(['#block-one', '.summary-thumbnail-image', '.summary-title', '.summary-excerpt']);
const block = geometry['#block-one'][0], fit = tileFit();
const misses = compare([
  [by('summary-thumbnail-image'), '.summary-thumbnail-image', ['x','y','w','h']],
  [by('summary-title-link'), '.summary-title', ['x','cy']],
  [by('', 'P'), '.summary-excerpt', ['x','y','w']],
], end.leaves, geometry);
add('Summary Carousel: stretched block, five full thumbnails, title centres and excerpt starts',
  fit.fits && block && end.size.every((n,i) => Math.abs(n - block[i+2]) <= 1.5) && !misses.length
  && rail.counts.join() === '5,5,5', JSON.stringify({ fit, block, misses }));

const panel = qs(`const q = s => p.querySelector(s), top = q('[data-sp-range="smItems"]').getBoundingClientRect().top;
  const fields = ['[data-sp-range="smAcross"]', '[data-sp-set="smAspect"]', ...['S','M','L','XL'].map(v => '[data-sp-set="smSize"][data-v="'+v+'"]'),
    '[data-sp-field="smHeader"]'];
  return JSON.stringify({ spacing: !!q('[data-sp-view="Size and Spacing"]'), fields: fields.map(s => {
    const e = q(s); if (!e) return null;
    // The read locates the header's text line inside the field.
    const inset = e.tagName === 'TEXTAREA' ? parseFloat(getComputedStyle(e).paddingTop) : 0;
    return [e.value || e.textContent, e.getBoundingClientRect().top - top + inset];
  }) });`);
const panelY = row => Number(row.split('|').at(-1).split(',')[1]);
const countY = panelY(trace.panelAtEnd.c.find(r => r.startsWith('INPUT|range|Number of Items|')));
const panelRows = trace.panelAtEnd.c.filter(r => /^(INPUT\|range\|Items per Row|DIV\|.*3:2 Standard|BUTTON\|submit\|\||TEXTAREA\|textarea\|Header Text)/.test(r));
add('Summary Carousel: Design shows Items per Row, Aspect Ratio, four text sizes and Header Text at the read offsets',
  !panel.spacing && panelRows.length === 7 && panel.fields.length === 7 && panel.fields.every((f,i) =>
    f && f[0] === ['3','3:2 Standard','S','M','L','XL',''][i] && Math.abs(f[1] + countY - panelY(panelRows[i])) <= 1.5),
  JSON.stringify(panel));

qs('fe.undo(); await sleep(300); return "1";'); const restoredWall = summary();
qs('document.getElementById("redo").click(); await sleep(300); return "1";'); const restoredRail = summary();
add('Summary Carousel: one Undo restores the packed Wall, Redo restores the rail and both areas',
  restoredWall.scroll === 0 && restoredRail.scroll > 1700 && JSON.stringify(restoredWall) === JSON.stringify(beforeRail)
  && JSON.stringify(restoredRail) === JSON.stringify(rail), JSON.stringify({ restoredWall, restoredRail }));

// Local controls beyond the captured defaults. A header is plain text, including angle brackets.
field('smAcross', 2); pick('smAspect', '1:1 Square'); await press('[data-sp-set="smSize"][data-v="L"]');
const changed = qs(`const t = p.querySelector('[data-sp-field="smHeader"]');
  t.value = '<b>News & views</b>'; t.dispatchEvent(new Event('change', {bubbles:true})); await sleep(250);
  const d = document.getElementById('site-frame').contentDocument, b = d.getElementById('block-one'), h = b.querySelector('.summary-header');
  const images = [...b.querySelectorAll('.summary-thumbnail-image')].map(e => e.getBoundingClientRect());
  return JSON.stringify({ text: h.textContent, plain: !h.childElementCount, size: d.defaultView.getComputedStyle(b.querySelector('.summary-title')).fontSize,
    square: images.length === 5 && images.every(r => r.width > 0 && Math.abs(r.width - r.height) < 1),
    across: images[1].right - b.getBoundingClientRect().right, top: images[0].top - h.getBoundingClientRect().bottom });`);
add('Summary Carousel: two square cards across, larger titles and a plain text header above the rail',
  changed.text === '<b>News & views</b>' && changed.plain && changed.size === '24px' && changed.square
  && Math.abs(changed.across) < 1 && changed.top >= 14 && tileFit().fits, JSON.stringify(changed));
pick('smLayout', 'List'); const list = summary();
pick('smLayout', 'Grid'); const grid = summary();
add('Summary List stacks all five, Grid starts a new row under the first card',
  list.visible && list.boxes.length === 5 && list.boxes.every(([x,y],i) => x === 0 && (!i || y > list.boxes[i-1][3]))
  && grid.visible && grid.boxes.length === 5 && grid.boxes[3][0] === 0 && grid.boxes[3][1] > grid.boxes[0][3], JSON.stringify({list,grid}));
await press('[data-sp-view="Size and Spacing"]');
field('smColumn', 450); field('smGutter', 25); const spaced = summary();
qs('fe.undo(); await sleep(250); return "1";'); const undone = summary();
add('Summary Grid: two columns 25px apart, one Undo restores the 60px gutter',
  spaced.visible && spaced.boxes.length === 5 && spaced.boxes[1][0] - spaced.boxes[0][2] === 25 && spaced.boxes[2][0] === 0
  && undone.visible && undone.boxes.length === 5 && Math.abs(undone.boxes[1][0] - undone.boxes[0][2] - 60) <= 1, JSON.stringify({spaced,undone}));

// Drag the east handle across both breakpoints without releasing. Stale grid areas can create
// implicit tracks, even when the Wall itself fits the held block.
placeAndEdit('Summary', 18, 11);
const handle = qs(`fe.select(null); fe.select(fe.model.sections[1].id, 'one');
  const f = document.getElementById('site-frame'), d = f.contentDocument, h = d.querySelector('.fe-handle[data-dir="e"]');
  h.scrollIntoView({ block: 'center' }); await sleep(150);
  const o = f.getBoundingClientRect(), r = h.getBoundingClientRect();
  return JSON.stringify([o.left + r.left + r.width / 2, o.top + r.top + r.height / 2]);`);
const wallSize = () => qs(`const d = document.getElementById('site-frame').contentDocument, w = d.querySelector('#block-one .summary-wall');
  const columns = d.defaultView.getComputedStyle(w).gridTemplateColumns.split(' ').map(parseFloat);
  return JSON.stringify({ width: w.clientWidth, columns, overflow: w.scrollWidth - w.clientWidth,
    places: [...w.children].map(c => Number(c.style.gridColumnStart)) });`);
const live = [wallSize()];
mouse(S, 'move', ...handle);
mouse(S, 'down', ...handle, { buttons: 1 });
mouse(S, 'move', handle[0] - 20, handle[1], { buttons: 1 }); // cross the 10px threshold to arm the resize
for (const dx of [-250, -520, 0]) {
  mouse(S, 'move', handle[0] + dx, handle[1], { buttons: 1 }); await pause(100);
  live.push(wallSize());
}
mouse(S, 'up', ...handle);
add('Summary Wall: held resize from three columns to two, one and back without implicit tracks',
  [3,2,1,3].every((n,i) => live[i].columns.length === n && live[i].columns.every(w => w >= 270)
    && live[i].overflow === 0 && live[i].places.length === 3 && new Set(live[i].places).size === n
    && live[i].places.every(col => col >= 1 && col <= n)), JSON.stringify(live));

// With three posts, empty tracks still need room for their gutters.
placeAndEdit('Summary', 18, 11);
await press('[data-btab="Design"]');
await press('[data-sp-view="Size and Spacing"]');
field('smColumn', 50); field('smGutter', 49);
const sparse = wallSize();
add('Summary Wall: eleven columns at least 50px wide with 49px gutters',
  sparse.width === 1047 && sparse.columns.length === 11 && sparse.columns.every(w => w >= 50 && w < 51)
  && sparse.places.join() === '1,2,3' && sparse.overflow === 0, JSON.stringify(sparse));

// A second run (CAP-ROWSMENU.json, the default text): the first section's items 276.8 high in two columns, 395.2 when Centered.
placeAndEdit('Menu', 12, 28);
const items = () => qs(`const e = document.getElementById('site-frame').contentDocument.querySelector('#block-one .menu-items'); return JSON.stringify(e && Math.round(e.getBoundingClientRect().height * 10) / 10);`);
const cols = items(); await press('[data-btab="Design"]'); pick('mnLayout', 'Centered'); const centred = items();
add('Menu: the first section 276.8 high in two columns, 395.2 Centered', cols != null && Math.abs(cols - 276.8) <= 1.5 && centred != null && Math.abs(centred - 395.2) <= 1.5, JSON.stringify({ cols, centred }));

// Formatting Help in CAP-T12READS-E. CAP-T12MENUFMT3-PREDICTED supplies inputs, not measured output.
const menuText = 'MAINS\n=====\nServed all day\n\nSoup\n----\nMade each morning\n\nTOMATO\nBasil and cream\n$6\n+ Bread $2\n+ Cheese $1\n\nBREAD\nSourdough\n$3';
placeAndEdit('Menu', 12, 28);
await act('Menu', { tab: 'Content', type: 'Menu text', value: menuText }, { now: 'Content' });
const menuParts = () => qs(`const b = document.getElementById('site-frame').contentDocument.getElementById('block-one');
  const texts = sel => [...b.querySelectorAll(sel)].map(e => e.textContent);
  return JSON.stringify({ pages: texts('.menu-description'), sections: texts('.menu-section-description'), names: texts('.menu-item-title'),
    count: p.querySelector('.bp-sp-mcount')?.textContent, desc: texts('.menu-item-description'), options: texts('.menu-item-option'),
    prices: texts('.menu-item-price-bottom'), signs: texts('.currency-sign'), tabs: texts('.menu-select-labels') });`);
const format = menuParts();
add('Menu: page and section descriptions stay out of the item count', format.pages.join() === 'Served all day'
  && format.sections.join() === 'Made each morning' && format.names.join() === 'TOMATO,BREAD'
  && format.count === '1 page, 1 section, 2 items' && !format.tabs.length, JSON.stringify(format));
add('Menu: two + options under the first item, separate from the description and price',
  format.desc.join() === 'Basil and cream,Sourdough' && format.options.join() === '+ Bread $2,+ Cheese $1'
  && format.prices.join() === '$6,$3' && tileFit().fits, JSON.stringify(format));
await press('[data-btab="Design"]'); pick('mnCurrency', '€ Euro'); pick('mnLayout', 'Centered');
const euros = menuParts(), optionBoxes = ours(['.menu-item-option', '.menu-item-price-bottom']);
const opts = optionBoxes['.menu-item-option'], prices = optionBoxes['.menu-item-price-bottom'];
add('Menu: Centered keeps both options below the price and uses the selected currency',
  euros.signs.join('') === '€€€€' && euros.options.join() === '+ Bread €2,+ Cheese €1' && opts.length === 2 && prices.length === 2
  && opts[0][1] >= prices[0][1] + prices[0][3] && opts[1][1] >= opts[0][1] + opts[0][3] && opts[1][1] < prices[1][1]
  && tileFit().fits, JSON.stringify({ euros, optionBoxes }));

// The two CAP-T12ARCHIVEFMT2 runs agree on every group, title and date. Compare positions relative to the first name.
const archiveReads = read('CAP-T12ARCHIVEFMT2').reads;
placeAndEdit('Archive', 8, 21);
for (const group of ['Author', 'Category', 'Tag']) {
  pick('arGroup', group);
  const actual = qs(`const b = document.getElementById('site-frame').contentDocument.getElementById('block-one'), r = b.getBoundingClientRect();
    return JSON.stringify([...b.querySelectorAll('.archive-group-name-link, .archive-item-link, .archive-item-date-after')].map(e => {
      const q = e.getBoundingClientRect();
      return { label: e.textContent, opacity: getComputedStyle(e).opacity, box: [q.left-r.left, q.top-r.top, q.width, q.height] };
    }));`);
  const matches = ['A', 'B'].every(run => {
    const rows = archiveReads[run + ' ' + group.toLowerCase()].frameEls;
    return rows.length > 14 && rows.length === actual.length && rows.every(({ label, opacity, box }, i) =>
      actual[i].label === label && actual[i].opacity === opacity && box.every((v, k) =>
        Math.abs(v - (k < 2 ? rows[0].box[k] : 0) - actual[i].box[k]) <= 1.5));
  });
  add(`Archive by ${group}: group order, all seven titles, dates, opacity and boxes`, matches && tileFit().fits, JSON.stringify(actual));
}
pick('arGroup', 'Month'); await press('[data-btab="Design"]'); pick('arLayout', 'Drop down');
const drop = qs(`const b = document.getElementById('site-frame').contentDocument.getElementById('block-one'), d = b.querySelector('details');
  if (!d) return 'null';
  const closed = !d.open && !b.querySelector('select, .archive-item, .archive-group-count');
  const names = [...d.querySelectorAll('.archive-group-name-link')].map(e => e.textContent);
  const summary = d.querySelector('summary'), size = summary.getBoundingClientRect();
  // The editor repositions the block as it grows. Measure all open boxes from the same origin.
  d.open = true;
  const r = summary.getBoundingClientRect();
  const boxes = [summary, ...d.querySelectorAll('summary span, ul, li')].map(e => {
    const q = e.getBoundingClientRect(); return [q.left-r.left, q.top-r.top, q.width, q.height];
  });
  d.open = false;
  return JSON.stringify({ closed, size: [size.width, size.height], prompt: summary.textContent, names, boxes });`);
const wanted = archiveReads['A drop down'].frameEls.filter(e => !['details', 'a'].includes(e.tag));
add('Archive Drop down: closed Archive disclosure, icon and five month rows without posts',
  drop?.closed && drop.size.every((v, k) => Math.abs(v - wanted[0].box[k + 2]) <= 1.5)
  && drop.prompt === 'Archive' && drop.names.length === 5 && drop.names.join() === wanted.slice(4).map(e => e.label).join()
  && drop.boxes.length === wanted.length && wanted.every(({ box }, i) => box.every((v, k) =>
    Math.abs(v - (k < 2 ? wanted[0].box[k] : 0) - drop.boxes[i][k]) <= 1.5)), JSON.stringify(drop));

// A second run (CAP-ROWSARCHIVE.json, by Year, List): Alignment centre puts each name at its column's middle (99.8 of 199.6);
// Columns off makes one column, the groups 459.3 wide.
placeAndEdit('Archive', 8, 21);
pick('arGroup', 'Year'); await press('[data-btab="Design"]'); pick('arLayout', 'List'); await press('button[data-sp-set="arAlign"][data-v="center"]');
const arBox = (sel) => qs(`const d = document.getElementById('site-frame').contentDocument, b = d.getElementById('block-one'), e = b && b.querySelector(${JSON.stringify(sel)}); if (!e) return 'null'; const q = b.getBoundingClientRect(), r = e.getBoundingClientRect(); return JSON.stringify([r.left - q.left, r.width]);`);
const named = arBox('.archive-group-name-link'); await press('button[data-sp-set="arColumns"][data-v="false"]'); const one = arBox('.archive-group');
add('Archive by Year in List: a name centred in its column; Columns off, one column', named != null && Math.abs(named[0] + named[1] / 2 - 99.8) <= 1.5 && one != null && Math.abs(one[1] - 459.3) <= 1.5, JSON.stringify({ named, one }));

// Undo and Redo take the drawing back and forth with the value.
placeAndEdit('Product', 6, 10);
await press('input[data-sp-set="pdImage"]');
const image = () => qs(`return JSON.stringify(!!document.getElementById('site-frame').contentDocument.querySelector('#block-one .product-image'));`);
const off = image(); qs(`document.getElementById('undo').click(); await sleep(400); return '1';`); const back = image(); qs(`document.getElementById('redo').click(); await sleep(400); return '1';`);
add('Product: Image off, Undo draws it again, Redo takes it away', !off && back && !image(), JSON.stringify({ off, back }));

// A tile in a Stack is a Shape child (S3.json): a Product stacked with a Text by Shift+S, then H typed Hug is 150 tall and
// W typed Hug 300 wide, as the plain stand-in was before it drew its content (#609 took the Shape class off it: 20 by 20).
qs(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1], at = (a) => ({ area: a, z: 1, justify: 'flex-start', align: 'flex-start' }); s.rows = { desktop: 40, mobile: 40 }; s.blocks = [{ id: 't', type: 'text', html: '<p>one</p>', layout: { desktop: at([1, 2, 3, 8]), mobile: at([1, 2, 3, 10]) } }, { id: 'one', type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Product', layout: { desktop: at([4, 2, 12, 8]), mobile: at([4, 2, 12, 10]) } }]; fe.load(next); await sleep(350);
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, e = d.querySelector('.fe-block[data-block-id="one"]'), r = e.getBoundingClientRect(), o = { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2, button: 0, pointerId: 1, isPrimary: true, shiftKey: true };
  fe.select(null); await sleep(40); fe.select(${JSON.stringify(sid)}, 't'); await sleep(60); e.dispatchEvent(new W.PointerEvent('pointerdown', { ...o, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...o, buttons: 0 })); await sleep(80);
  d.dispatchEvent(new KeyboardEvent('keydown', { key: 'S', code: 'KeyS', shiftKey: true, bubbles: true, cancelable: true })); await sleep(300);
  fe.select(${JSON.stringify(sid)}, 'one'); await sleep(150); document.querySelector('#block-toolbar [data-tb="edit"]').click(); await sleep(300); return 'true';`);
const kidBox = () => qs(`const st = fe.model.sections[1].blocks.find((b) => b.type === 'stack'), e = st && document.getElementById('site-frame').contentDocument.getElementById('block-' + st.id + '-one'), c = e && e.closest('.stack-child-container'); if (!c) return 'null'; const r = c.getBoundingClientRect(); return JSON.stringify({ kids: st.children.map((k) => k.id), cls: e.className, size: st.children.find((k) => k.id === 'one').size, w: Math.round(r.width), h: Math.round(r.height) });`);
await press('[data-btab="Design"]');
const typeSize = (axis) => qs(`const i = p.querySelector('input[data-stack-field="k${axis}"]'); if (!i) return 'false'; i.value = 'Hug'; i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); return 'true';`);
const hTyped = typeSize('h'), hHug = kidBox(), wTyped = typeSize('w'), both = kidBox();
add('Product stacked with a Text: H Hug 150 tall, then W Hug 300 wide', hTyped && wTyped && hHug?.kids.join() === 't,one' && /\bfe-drawn-tile\b/.test(hHug.cls) && hHug.size?.h === 'Hug' && hHug.h === 150 && both?.h === 150 && both.w === 300 && JSON.stringify(both.size) === '{"h":"Hug","w":"Hug"}', JSON.stringify({ hHug, both }));

// Recent in Add Block (ours, not read on the oracle): with the stored list cleared, a Button then a Text added from the menu
// open it again with Essentials still the first group and a Recent group right after it, its tiles Text then Button; 'but'
// typed in Search shows no Recent head.
// Add Block is opened as a person does: nothing selected and the pointer over the section, since a selected block takes
// it off the chrome (U9, section-chrome.js), and each tile added leaves its new block selected.
const recent = qs(`localStorage.removeItem('fe-recent-blocks'); const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(300);
  fe.addBlock(s.id, 'Text'); await sleep(80); fe.select(s.id, fe.model.sections[1].blocks[0].id); await sleep(80);
  const menu = document.getElementById('add-block-menu'), open = async () => { fe.select(null); await sleep(80); const f = document.getElementById('site-frame'); f.contentDocument.querySelector('section[data-section-id="' + s.id + '"]').dispatchEvent(new f.contentWindow.PointerEvent('pointermove', { bubbles: true })); await sleep(80); document.querySelector('button[data-sc="add-block"]').click(); await sleep(150); };
  for (const t of ['Button', 'Text']) { await open(); menu.querySelector('button[data-add="' + t + '"]').click(); await sleep(300); }
  await open();
  const hs = [...menu.querySelectorAll('.am-head')], head = hs.slice(0, 2).map((h) => h.textContent).join(), rh = hs.find((h) => h.textContent === 'Recent');
  const tiles = [...(rh?.nextElementSibling?.querySelectorAll('button[data-add]') || [])].map((b) => b.dataset.add);
  const i = menu.querySelector('[data-am="search"]'); i.value = 'but'; i.dispatchEvent(new Event('input', { bubbles: true })); await sleep(150);
  const searched = [...menu.querySelectorAll('.am-head')].map((h) => h.textContent);
  menu.hidden = true; return JSON.stringify({ head, tiles, searched });`);
add('Add Block: Essentials first, then Recent, Text then Button; Search hides it', recent?.head === 'Essentials,Recent' && recent.tiles.join() === 'Text,Button' && !recent.searched.includes('Recent'), JSON.stringify(recent));

// A double-click on an empty spot (ours, not read on the oracle): on a blank section, a double-click in the middle of
// row 4, column line 6 opens Add Block; the Text tile picked lands with its desktop area at row 4, column 6; one undo removes it.
const spotAdd = qs(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(300); fe.select(null); await sleep(80);
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, g = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine');
  g.scrollIntoView({ block: 'start' }); W.scrollBy(0, -400); await sleep(150); // clear of a fixed header
  const cs = W.getComputedStyle(g), r = g.getBoundingClientRect(), cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat), cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
  const x = r.left + cols.slice(0, 5).reduce((a, w) => a + w + cg, 0) + cols[5] / 2, y = r.top + rows.slice(0, 3).reduce((a, h) => a + h + rg, 0) + rows[3] / 2;
  const at = d.elementFromPoint(x, y), o = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, detail: 2 };
  at.dispatchEvent(new W.MouseEvent('dblclick', o)); await sleep(200);
  const menu = document.getElementById('add-block-menu'), opened = !menu.hidden && menu.dataset.sid === s.id;
  const count = () => fe.model.sections[1].blocks.length;
  if (opened) { menu.querySelector('button[data-add="Text"]').click(); await sleep(300); }
  const b = fe.model.sections[1].blocks[0], area = b && b.layout.desktop.area, added = count();
  fe.undo(); await sleep(300);
  return JSON.stringify({ opened, onBlock: !!at.closest('.fe-block'), type: b && b.type, area, added, after: count() });`);
add('Double-click on an empty spot: Add Block there, Text at row 4 column 6, undone', spotAdd?.opened && !spotAdd.onBlock && spotAdd.type === 'text' && spotAdd.area?.[0] === 4 && spotAdd.area[1] === 6 && spotAdd.added === 1 && spotAdd.after === 0, JSON.stringify(spotAdd));

// A tile dragged onto a section (ours, not read on the oracle, add-block-drag.js): one blank 12-row section, its Add Block
// open; the Button tile dragged with the real mouse to the cell at row 5, line 9 and let go adds a Button there, selected;
// one undo leaves the section empty.
const dragAt = qs(`const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 12, mobile: 12 }; next.sections = [s]; fe.load(next); await sleep(300); fe.select(null); await sleep(80);
  const f = document.getElementById('site-frame'), W = f.contentWindow, g = f.contentDocument.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine');
  g.scrollIntoView({ block: 'center' }); await sleep(150);
  const fr = f.getBoundingClientRect(), ox = fr.left + f.clientLeft, oy = fr.top + f.clientTop;
  const cs = W.getComputedStyle(g), r = g.getBoundingClientRect(), cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat), cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
  const to = [ox + r.left + cols.slice(0, 8).reduce((a, w) => a + w + cg, 0) + cols[8] / 2, oy + r.top + rows.slice(0, 4).reduce((a, h) => a + h + rg, 0) + rows[4] / 2];
  return JSON.stringify({ sid: s.id, to, over: [ox + r.left + 20, oy + r.top + 20] });`);
mouse(S, 'move', dragAt.over[0], dragAt.over[1]); await pause(250);
const tile = qs(`document.querySelector('button[data-sc="add-block"]').click(); await sleep(200); const menu = document.getElementById('add-block-menu'), t = menu.querySelector('button[data-add="Button"]');
  if (menu.hidden || menu.dataset.sid !== ${JSON.stringify(dragAt.sid)} || !t) return 'null'; const r = t.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]);`);
if (tile) { drag(S, tile, dragAt.to, { steps: 16 }); await pause(400); }
const dropped = qs(`const s = fe.model.sections[0], b = s.blocks[0], one = { count: s.blocks.length, type: b && b.type, area: b && b.layout.desktop.area, selected: !!b && document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-is-selected="true"]')?.dataset.blockId === b.id, menuHidden: document.getElementById('add-block-menu').hidden };
  fe.undo(); await sleep(300); return JSON.stringify({ ...one, after: fe.model.sections[0].blocks.length });`);
add('Add Block: Button tile dragged to row 5 line 9 lands there, undone', tile && dropped?.count === 1 && dropped.type === 'button' && dropped.area?.[0] === 5 && dropped.area[1] === 9 && dropped.selected && dropped.after === 0, JSON.stringify({ tile, dropped }));

// Published, deliberately short: a one-row area must make room for the last item, including after
// resizing a packed Wall from three columns to one. Also exercise the empty and malformed settings paths.
qs(`const model = JSON.parse(JSON.stringify(fe.model)), section = model.sections[0];
  const at = (end) => ({ area: [1,2,2,end], z: 1, justify: 'flex-start', align: 'flex-start' });
  const sample = (id, label, end, sp, theme) => ({ ...section, id, theme, rows: { desktop: 1, mobile: 1 },
    blocks: [{ id, type: 'shape', label, sp, layout: { desktop: at(end), mobile: at(10) } }] });
  model.sections = ['theme-white','theme-black'].flatMap((t,i) => [
    sample('ar'+i,'Archive',10,{},t), sample('mn'+i,'Menu',14,{},t), sample('sm'+i,'Summary',20,{smItems:5},t),
    sample('rail'+i,'Summary',20,{smItems:5,smLayout:'Carousel'},t)]);
  model.sections.push(sample('empty','Summary',20,{smTitle:false,smImage:false,smExcerpt:false},'theme-white'),
    sample('bad','Summary',20,{smItems:'bad',smColumn:-1,smGutter:0,smLayout:'missing'},'theme-white'));
  for (const [i, theme] of ['theme-white', 'theme-black'].entries()) {
    model.sections.push(sample('picker'+i, 'Archive', 10, { arLayout: 'Drop down', arGroup: 'Author' }, theme),
      sample('format'+i, 'Menu', 14, { mnText: ${JSON.stringify(menuText + '\n\nDINNER\n======\n\nWine\n----\n\nHOUSE RED\nGlass or bottle\n$9 glass / $32 bottle\n\nFISH\nCatch of the day\nMarket price')}, mnCurrency: '€ Euro' }, theme));
  }
  model.sections.push(sample('emptyrail','Summary',20,{smLayout:'Carousel',smTitle:false,smImage:false,smExcerpt:false},'theme-black'),
    sample('badrail','Summary',20,{smLayout:'Carousel',smAcross:'bad',smAspect:'bad',smSize:'bad',smHeader:42},'theme-white'));
  model.sections.push(sample('blankmenu', 'Menu', 14, { mnText: '' }, 'theme-white'),
    sample('badarchive', 'Archive', 10, { arGroup: 'constructor', arLayout: 'bad' }, 'theme-black'));
  localStorage.setItem('fluid-editor:model:v2', JSON.stringify(model)); return '1';`);
goto(S, `${BASE}/page.html?saved`); await pause(1500);
add('Published Summary Carousel: empty elements remove the rail, invalid settings give three 3:2 thumbnails and no header text',
  evalJs(S, `(() => { const empty = document.getElementById('block-emptyrail'), bad = document.getElementById('block-badrail');
    const rail = bad.querySelector('.summary-carousel'), images = [...bad.querySelectorAll('.summary-thumbnail-image')];
    return JSON.stringify(!!empty && !empty.querySelector('.summary-slider') && bad.querySelector('.summary-header')?.textContent === ''
      && images.length === 3 && images.every(e => { const r = e.getBoundingClientRect();
        return r.width > 0 && Math.abs(r.width - rail.clientWidth * .32) < 1 && Math.abs(r.width - r.height * 1.5) < 1; })
      && getComputedStyle(bad.querySelector('.summary-title')).fontSize === '20px'); })()`));
add('Published: an empty Menu has no items or tabs, invalid Archive settings fall back to Month Index',
  evalJs(S, `(() => { const b = document.querySelector('#block-badarchive .archive-layout-index');
    return JSON.stringify(!!document.getElementById('block-blankmenu') && !document.querySelector('#block-blankmenu :is(.menu-item, .menu-selects)')
      && b?.querySelector('.archive-group-name-link')?.textContent === 'January 2026' && b.querySelectorAll('.archive-item').length === 7); })()`));
for (const width of [1600, 390]) {
  viewport(S, width, 900); await pause(400);
  if (width === 1600) {
    // Give the printed grid room for two columns while keeping the inline placement for three.
    const readWall = `(() => {
      const w = document.querySelector('#block-sm0 .summary-wall'), print = matchMedia('print').matches;
      if (print) w.style.width = '800px';
      const css = getComputedStyle(w), cards = [...w.children];
      const result = { print, rows: css.gridAutoRows, gap: css.gap, columns: css.gridTemplateColumns,
        areas: cards.map(c => getComputedStyle(c).gridArea), overflow: w.scrollWidth - w.clientWidth,
        tops: cards.map(c => Math.round(c.getBoundingClientRect().top - w.getBoundingClientRect().top)) };
      if (print) w.style.removeProperty('width');
      return JSON.stringify(result);
    })()`;
    const screen = evalJs(S, readWall), paper = JSON.parse(cdp(S, { op: 'print', js: readWall })), back = evalJs(S, readWall);
    add('Published Summary Wall: print ignores packed areas and uses automatic rows with both gutters',
      screen.rows === '1px' && screen.columns.split(' ').length === 3 && screen.areas.every(a => a !== 'auto')
      && paper.print && paper.areas.length === 5 && paper.areas.every(a => a === 'auto') && paper.rows === 'auto'
      && paper.gap === '60px' && paper.columns.split(' ').length === 2 && paper.overflow === 0
      && paper.tops[0] === paper.tops[1] && paper.tops[2] > paper.tops[1] && paper.tops[2] === paper.tops[3]
      && paper.tops[4] > paper.tops[2] && JSON.stringify(back) === JSON.stringify(screen),
      JSON.stringify({ screen, paper, back }));
  }
  const drawn = evalJs(S, `(async () => { await document.fonts.ready;
    const read = (id, sel, count, ink) => {
      const b = document.getElementById('block-'+id), r = b.getBoundingClientRect(), items = [...b.querySelectorAll(sel)];
      const fits = items.length === count && items.every(e => { const q = e.getBoundingClientRect();
        return q.width > 0 && q.height > 0 && q.left >= r.left-1 && q.right <= r.right+1 && q.top >= r.top-1 && q.bottom <= r.bottom+1 && getComputedStyle(e).color === ink; });
      return { id, fits, count: items.length, columns: new Set(items.map(e => Math.round(e.getBoundingClientRect().left))).size };
    };
    const tiles = ['rgb(0, 0, 0)','rgb(255, 255, 255)'].flatMap((ink,i) => [read('ar'+i,'.archive-item',7,ink),
      read('mn'+i,'.menu:not([hidden]) .menu-item',6,ink), read('sm'+i,'.summary-item',5,ink)]);
    return JSON.stringify({ tiles, width: innerWidth, page: document.documentElement.scrollWidth,
      empty: !document.getElementById('block-empty').querySelector('.summary-item'),
      fallback: document.querySelectorAll('#block-bad .summary-wall .summary-item').length }); })()`);
  add(`Published Archive, Menu and Summary at ${width}px: one-row areas hold their content on white and black; empty and invalid Summary`,
    drawn.width === width && drawn.page <= width && drawn.tiles.length === 6 && drawn.tiles.every(t => t.fits && (!t.id.startsWith('sm') || t.columns === (width === 390 ? 1 : 3)))
    && drawn.empty && drawn.fallback === 3, JSON.stringify(drawn));
  const rails = [];
  for (const [i, ink] of ['rgb(0, 0, 0)', 'rgb(255, 255, 255)'].entries()) {
    const selector = '#block-rail' + i + ' .summary-carousel';
    const start = evalJs(S, `(() => { const rail = document.querySelector('${selector}');
      rail.scrollTo({ left: 0, behavior: 'instant' }); rail.focus(); return JSON.stringify(rail.scrollLeft); })()`);
    browser(S, 'press', 'ArrowRight'); await pause(500);
    rails.push(evalJs(S, `(() => {
      const rail = document.querySelector('${selector}'), b = rail.closest('.sqs-block'), r = b.getBoundingClientRect();
      const cards = [...rail.children], q = rail.getBoundingClientRect();
      const boxes = cards.map(c => c.getBoundingClientRect());
      return JSON.stringify({ count: cards.length, focus: rail === document.activeElement, moved: ${start} === 0 && rail.scrollLeft > 0,
        across: boxes.filter(c => c.left >= q.left - 1 && c.right <= q.right + 1).length,
        fits: q.left >= r.left - 1 && q.right <= r.right + 1 && q.bottom <= r.bottom + 1 && rail.scrollHeight <= rail.clientHeight + 1
          && cards.every(c => { const t = c.querySelector('.summary-excerpt');
            return t && getComputedStyle(t).color === '${ink}' && t.getBoundingClientRect().bottom <= q.bottom + 1; }) });
    })()`));
  }
  add(`Published Summary Carousel at ${width}px: light and dark, ArrowRight scrolls, focus stays and excerpts fit`,
    rails.length === 2 && rails.every(r => r.count === 5 && r.focus && r.moved && r.across === (width === 390 ? 1 : 3) && r.fits),
    JSON.stringify(rails));
  // The sample posts after a pick, the tab underline and the place of long prices are local behavior.
  const checks = [];
  for (const [i, ink] of ['rgb(0, 0, 0)', 'rgb(255, 255, 255)'].entries()) {
    const ar = '#block-picker' + i, mn = '#block-format' + i;
    evalJs(S, `document.querySelector('${ar} summary').focus(); '1'`);
    browser(S, 'press', 'Enter'); browser(S, 'press', 'Tab');
    const open = evalJs(S, `(() => { const b = document.querySelector('${ar}'), first = b.querySelector('button');
      return JSON.stringify(!!b.querySelector('details[open]') && first === document.activeElement && first.textContent === 'Jonathan L.'
        && getComputedStyle(first).color === '${ink}' && b.scrollWidth <= b.clientWidth + 1); })()`);
    browser(S, 'press', 'Enter');
    const picked = evalJs(S, `(() => { const b = document.querySelector('${ar}');
      return JSON.stringify(document.activeElement === b.querySelector('summary') && !b.querySelector('details[open]')
        && [...b.querySelectorAll('.archive-item-link')].map(e => e.textContent).join() === 'Pellentesque Risus Ridiculus,Vulputate Commodo Ligula'); })()`);
    evalJs(S, `document.querySelector('${mn} [role=tab]').focus(); '1'`);
    browser(S, 'press', 'ArrowRight');
    const menu = evalJs(S, `(() => { const b = document.querySelector('${mn}'), tab = b.querySelector('[aria-selected=true]'),
      pane = b.querySelector('.menu:not([hidden])'), price = pane.querySelector('.menu-item-price-bottom');
      return JSON.stringify({ selected: tab === document.activeElement && tab.textContent === 'DINNER' && getComputedStyle(tab).textDecorationLine === 'underline',
        titles: [...pane.querySelectorAll('.menu-item-title')].map(e => e.textContent), price: price?.textContent,
        desc: [...pane.querySelectorAll('.menu-item-description')].map(e => e.innerText),
        fits: !!price && getComputedStyle(price).color === '${ink}' && b.scrollWidth <= b.clientWidth + 1
          && price.getBoundingClientRect().top >= pane.querySelector('.menu-item-description').getBoundingClientRect().bottom - 1 }); })()`);
    checks.push({ open, picked, menu });
    browser(S, 'press', 'ArrowLeft');
  }
  add(`Archive at ${width}px on white and black: Enter opens, Tab reaches the group, picking restores focus`,
    checks.every(c => c.open && c.picked), JSON.stringify(checks));
  add(`Menu at ${width}px on white and black: ArrowRight shows Dinner, both amounts fit, Market price stays text`,
    checks.every(({ menu }) => menu.selected && menu.fits && menu.price === '€9 glass / €32 bottle'
      && menu.titles.join() === 'HOUSE RED,FISH' && menu.desc.join() === 'Glass or bottle,Catch of the day\nMarket price'), JSON.stringify(checks));
}
evalJs(S, "localStorage.removeItem('fluid-editor:model:v2'); 'true'");

writeFileSync(new URL('../parity/tiles-check.json', import.meta.url), `${JSON.stringify({ check: 'what the plain stand-in tiles draw', pass, total, results }, null, 1)}\n`);
console.log(`Tiles: ${pass} of ${total} checks match`);
process.exit(total === CASES && pass === total ? 0 : 1);
