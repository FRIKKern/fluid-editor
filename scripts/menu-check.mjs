// The block menu by tile, against parity/findings/CAP-MENUS.json: each of the 37 tiles alone in a section has
// Copy Properties and Paste Properties or not, as read, and a grey Arrange; with a second block Arrange opens, and
// on the top block Move forward and Move to front are grey, and Arrange's row stays lit while its submenu is open
// (CAP-U11LIT.json). Alt+ArrowUp on a focused Layers row moves its block to the front (J08 with J14), and Add Block takes
// Enter and the arrows, and the block menu Home, End and a typed letter (J14). Writes parity/menu-check.json.
// FLUID_SURFACE=cdp:<port> npm run menu-check.
import { readFileSync, writeFileSync } from 'node:fs';
import { browser, cleanStart, evalJs, goto, mouse, viewport, pause, ensureVisible, waitFor } from './lib/cmux.mjs';
import { BASE } from './lib/base.mjs';
import { runCaseFiles } from './lib/case-files.mjs';
const CASES = 68; // the rows menu-check runs: scripts/lib/cases-count.mjs

const S = process.env.FLUID_SURFACE || 'surface:59';
const F = JSON.parse(readFileSync(new URL('../parity/findings/CAP-MENUS.json', import.meta.url)));
let pass = 0, total = 0;
const results = [];
const add = (what, ok, detail = '') => { total++; if (ok) pass++; results.push({ what, ok: !!ok }); console.log(`${what.padEnd(64)} ${ok ? 'match' : `DIFF ${detail}`}`); };

ensureVisible(S);
viewport(S, 1600, 1000);
goto(S, `${BASE}/index.html`); await pause(1200);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1600);
// The page as loaded: the J08 rows below each cut it to its section 1, so the next one starts from this, not from what is left.
evalJs(S, `(() => { window.__page = JSON.stringify(fe.model); return 'true'; })()`);

// One section 1 holding the named tiles, added in order (the last on top), then the block menu on block n:
// its rows with grey ones marked, and Arrange's rows after a hover if it opens.
const menuOn = (tiles, n) => evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(200);
  for (const t of ${JSON.stringify(tiles)}) { fe.addBlock(s.id, t); await sleep(60); }
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, b = fe.model.sections[1].blocks[${n}];
  const e = d.querySelector('.fe-block[data-block-id="' + b.id + '"]'); e.scrollIntoView(); await sleep(60); const q = e.getBoundingClientRect();
  e.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(60);
  const rows = (m) => [...m.querySelectorAll('button[data-cm]')].map((x) => x.getAttribute('aria-label') + (x.disabled ? ' (grey)' : ''));
  const cm = document.getElementById('context-menu'), menu = rows(cm), h = Math.round((cm.getBoundingClientRect().height - [...cm.querySelectorAll('[data-ours]')].reduce((t, x) => t + x.offsetHeight + parseFloat(getComputedStyle(x).marginTop) + parseFloat(getComputedStyle(x).marginBottom), 0)) * 10) / 10, arr = cm.querySelector('[data-cm="arrange"]');
  arr.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(60);
  const am = document.getElementById('arrange-menu'), arrange = !am.hidden && am.getAttribute('aria-label') === 'Arrange' ? rows(am) : null;
  const bg = () => getComputedStyle(arr).backgroundColor, lit = bg();
  cm.querySelector('[data-cm="duplicate"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(60);
  const after = bg();
  cm.hidden = true; am.hidden = true;
  return JSON.stringify({ menu, arrange, h, lit, after });
})()`);

// 83 and 84: every tile alone in its section.
const tiles = Object.keys(F.types);
const none = new Set(F.answer.noProperties);
const alone = { props: 0, arrange: 0, h: 0, misses: [] };
for (const t of tiles) {
  const r = menuOn([t], 0);
  const has = r.menu.includes('Copy Properties') && r.menu.includes('Paste Properties'), want = !none.has(t);
  if (has === want) alone.props++; else alone.misses.push(`${t} properties ${has}`);
  if (Math.abs(r.h - F.types[t].menu.box[3]) <= 1) alone.h++; else alone.misses.push(`${t} height ${r.h}, oracle ${F.types[t].menu.box[3]}`);
  if (r.menu.includes('Arrange (grey)') && !r.arrange) alone.arrange++; else alone.misses.push(`${t} arrange ${JSON.stringify(r.menu.find((m) => m.startsWith('Arrange')))}`);
}
add(`83: Copy and Paste Properties on ${tiles.length - none.size} tiles, none on ${none.size}`, alone.props === tiles.length, `${alone.props} of ${tiles.length}; ${alone.misses.filter((m) => m.includes('properties')).join('; ')}`);
add(`83: each tile's menu as tall as read (314 or 399)`, alone.h === tiles.length, `${alone.h} of ${tiles.length}; ${alone.misses.filter((m) => m.includes('height')).slice(0, 4).join('; ')}`);
add(`84: Arrange grey on each of ${tiles.length} tiles alone in its section`, alone.arrange === tiles.length, `${alone.arrange} of ${tiles.length}; ${alone.misses.filter((m) => m.includes('arrange')).slice(0, 4).join('; ')}`);

// 84 and 85: with a second block Arrange opens; on the newest (top) block the forward rows are grey (the read),
// on the bottom block the backward rows are (inferred).
const top = menuOn(['Text', 'Image'], 1), bottom = menuOn(['Text', 'Image'], 0);
add('84: Arrange opens on a block that shares its section', top.menu.includes('Arrange') && !!top.arrange, JSON.stringify(top.menu));
const read = F.types.Image.menu.rows.find((r) => r.name === 'Arrange').rows.map((r) => r.name + (r.greyed ? ' (grey)' : ''));
add('85: on the newest block Move forward and Move to front grey', JSON.stringify(top.arrange) === JSON.stringify(read), `${JSON.stringify(top.arrange)}, oracle ${JSON.stringify(read)}`);
add('U11: Arrange stays lit while its submenu is open, then not on Duplicate', top.lit === 'rgb(242, 242, 242)' && top.after === 'rgba(0, 0, 0, 0)', `${top.lit}, then ${top.after} (CAP-U11LIT.json)`);
add('85 inferred: on the bottom block Move backward and Move to back grey', JSON.stringify(bottom.arrange) === JSON.stringify(['Move forward', 'Move to front', 'Move backward (grey)', 'Move to back (grey)']), JSON.stringify(bottom.arrange));

// J14 (ours, not read on the oracle): Shapes a, b and c on 2/2/6/10 with z 1, 2 and 3. With a and b selected, the block menu
// on a, Arrange, Move to front: both go above c, b still above a, in one undo step; the group at the front greys Move to front.
const ga = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (z) => ({ desktop: { area: [2, 2, 6, 10], z }, mobile: { area: [2, 2, 6, 10], z } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = ['a', 'b', 'c'].map((id, k) => ({ id, type: 'shape', layout: L(k + 1) }));
  fe.load(next); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, cm = document.getElementById('context-menu'), am = document.getElementById('arrange-menu');
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  const block = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"]');
  const zs = () => Object.fromEntries(fe.model.sections[1].blocks.map((b) => [b.id, b.layout.desktop.z]));
  const group = async () => {
    fe.select(s.id, 'a'); await sleep(60);
    const r = block('b').getBoundingClientRect(), c = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, shiftKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    block('b').dispatchEvent(new W.PointerEvent('pointerdown', { ...c, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...c, buttons: 0 })); await sleep(100);
    const q = block('a').getBoundingClientRect();
    block('a').dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80);
    cm.querySelector('[data-cm="arrange"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(60);
    return am.querySelector('[data-cm="z-front"]');
  };
  const depth = fe.undoDepth, row = await group(), off = !!row?.disabled;
  row?.click(); await sleep(150);
  const moved = { z: zs(), steps: fe.undoDepth - depth, closed: cm.hidden && am.hidden };
  const again = await group(), front = { off: !!again?.disabled, back: !!am.querySelector('[data-cm="z-back"]')?.disabled };
  cm.hidden = true; am.hidden = true;
  fe.undo(); await sleep(150);
  return JSON.stringify({ off, moved, front, undone: zs() });
})()`);
add('J14: Arrange > Move to front on a group of two puts both above the third, keeping their order, in one undo step', !ga.off && ga.moved.z.c < ga.moved.z.a && ga.moved.z.a < ga.moved.z.b && ga.moved.steps === 1 && ga.moved.closed, JSON.stringify({ off: ga.off, moved: ga.moved }));
add('J14: with the group at the front Move to front is grey and Move to back is not; one undo gives 1, 2 and 3', ga.front.off && !ga.front.back && JSON.stringify(ga.undone) === '{"a":1,"b":2,"c":3}', JSON.stringify({ front: ga.front, undone: ga.undone }));

// J14 (ours, block-cut.js): Shapes a on 2/2/4/6 and b on 2/10/4/14, both selected. The block menu's Delete on a takes both
// off through the Delete key's path: the Removed note with its Undo, a step named 'Removed 2 blocks'; the note's Undo
// brings both back. The group toolbar's Remove on both again shows the note too.
const gd = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'a', type: 'shape', layout: L([2, 2, 4, 6]) }, { id: 'b', type: 'shape', layout: L([2, 10, 4, 14]) }];
  fe.load(next); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, cm = document.getElementById('context-menu');
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  const block = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"]');
  const ids = () => fe.model.sections[1].blocks.map((b) => b.id).join();
  const toast = () => { const t = document.querySelector('#stage .undo-toast'); return t && !t.hidden ? { text: t.querySelector('span').textContent, undo: t.querySelector('button')?.textContent || null } : null; };
  const step = () => (document.querySelector('#panel pre.log')?.textContent || '').split('\\n')[0];
  const group = async () => {
    fe.select(s.id, 'a'); await sleep(60);
    const r = block('b').getBoundingClientRect(), c = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, shiftKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    block('b').dispatchEvent(new W.PointerEvent('pointerdown', { ...c, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...c, buttons: 0 })); await sleep(100);
    return fe.selIds.join();
  };
  const grouped = await group(), depth = fe.undoDepth;
  const q = block('a').getBoundingClientRect();
  block('a').dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80);
  cm.querySelector('[data-cm="delete"]')?.click(); await sleep(150);
  const menu = { ids: ids(), toast: toast(), step: step(), steps: fe.undoDepth - depth, closed: cm.hidden };
  document.querySelector('#stage .undo-toast button')?.click(); await sleep(150);
  const back = { ids: ids(), toast: toast(), depth: fe.undoDepth === depth };
  const again = await group();
  document.querySelector('#block-toolbar [data-tb="gremove"]')?.click(); await sleep(150);
  const bar = { grouped: again, ids: ids(), toast: toast(), step: step() };
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ grouped, menu, back, bar });
})()`);
add('J14: the block menu\'s Delete on a group of two shows the Removed note with Undo, a step named Removed 2 blocks', gd.grouped === 'a,b' && gd.menu.ids === '' && gd.menu.toast?.text === 'Removed 2 blocks' && gd.menu.toast?.undo === 'Undo' && gd.menu.step === 'Removed 2 blocks' && gd.menu.steps === 1 && gd.menu.closed, JSON.stringify({ grouped: gd.grouped, menu: gd.menu }));
add('J14: the note\'s Undo brings both blocks back and hides the note', gd.back.ids === 'a,b' && gd.back.toast === null && gd.back.depth, JSON.stringify(gd.back));
add('J14: the group toolbar\'s Remove shows the Removed note too', gd.bar.grouped === 'a,b' && gd.bar.ids === '' && gd.bar.toast?.text === 'Removed 2 blocks' && gd.bar.step === 'Removed 2 blocks', JSON.stringify(gd.bar));

// J08 with J14 (ours, not read on the oracle): two blocks on one area, Layers open, the second (back) row focused, Alt+ArrowUp.
// The rows swap, the block that was behind paints on top, the focus stays on its row, one undo step, and one Cmd+Z puts
// both back. ArrowDown, Home and End then move the focus through the rows.
const keys = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(200);
  for (const t of ['Text', 'Image']) { fe.addBlock(s.id, t); await sleep(60); }
  const both = JSON.parse(JSON.stringify(fe.model)), bs = both.sections[1].blocks; bs[1].layout.desktop.area = [...bs[0].layout.desktop.area];
  fe.load(both); await sleep(200);
  const f = document.getElementById('site-frame'), d = f.contentDocument, ids = bs.map((b) => b.id);
  const el = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"]');
  el(ids[0]).scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, ids[0]); await sleep(60);
  document.querySelector('button[data-sc="layers"]').click(); await sleep(100);
  const panel = document.getElementById('layers-panel');
  const rows = () => [...panel.querySelectorAll('li[data-layer]')].map((r) => ids.indexOf(r.dataset.layer));
  const onTop = () => { const q = el(ids[0]).getBoundingClientRect(); const hit = d.elementsFromPoint(q.left + q.width / 2, q.top + q.height / 2).find((e) => e.matches('.fe-block')); return hit ? ids.indexOf(hit.dataset.blockId) : -1; };
  const focused = () => ids.indexOf(document.activeElement?.closest?.('#layers-panel li[data-layer]')?.dataset.layer);
  const key = (key, o = {}) => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...o })); return sleep(80); };
  const was = { rows: rows(), top: onTop(), depth: fe.undoDepth };
  panel.querySelectorAll('li[data-layer]')[1].focus(); await key('ArrowUp', { altKey: true });
  const moved = { rows: rows(), top: onTop(), depth: fe.undoDepth, focus: focused(), z: fe.model.sections[1].blocks.map((b) => b.layout.desktop.z) };
  await key('z', { code: 'KeyZ', metaKey: true });
  const back = { rows: rows(), top: onTop(), depth: fe.undoDepth };
  panel.querySelectorAll('li[data-layer]')[0].focus(); await key('ArrowDown'); const down = focused();
  await key('Home'); const home = focused(); await key('End'); const end = focused();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ was, moved, back, down, home, end });
})()`);
add('J08: Alt+ArrowUp on the back row moves its block to the front', JSON.stringify(keys.was.rows) === '[1,0]' && keys.was.top === 1 && JSON.stringify(keys.moved.rows) === '[0,1]' && keys.moved.top === 0 && JSON.stringify(keys.moved.z) === '[2,1]', JSON.stringify({ was: keys.was, moved: keys.moved }));
add('J14: the moved row keeps the focus, and the move is one undo step', keys.moved.focus === 0 && keys.moved.depth === keys.was.depth + 1, `focus ${keys.moved.focus}, undo steps ${keys.was.depth} then ${keys.moved.depth}`);
add('J08: one Cmd+Z puts the rows and the stacking back', JSON.stringify(keys.back.rows) === '[1,0]' && keys.back.top === 1 && keys.back.depth === keys.was.depth, JSON.stringify(keys.back));
add('J14: ArrowDown, Home and End move the focus through the Layers rows', keys.down === 0 && keys.home === 1 && keys.end === 0, JSON.stringify({ down: keys.down, home: keys.home, end: keys.end }));

// J08 (ours, not read on the oracle): a focused Layers row rings its block on the canvas; a hidden block's row shows a dashed
// ghost on its area. Escape closes Layers and leaves neither, and no undo step is made.
const point = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a, hidden) => ({ desktop: { area: a, z: 1, ...(hidden ? { hidden: true } : {}) }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'a', type: 'shape', layout: L([2, 3, 5, 9]) }, { id: 'b', type: 'shape', layout: L([6, 3, 9, 9], true) }];
  fe.load(next); await sleep(200);
  const f = document.getElementById('site-frame'), d = f.contentDocument;
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  // Layers opens on the selected block's section; then nothing is selected, so a's ring is the hover's, not the selection's.
  fe.select(s.id, 'a'); await sleep(60);
  document.querySelector('button[data-sc="layers"]').click(); await sleep(100);
  fe.select(null); await sleep(60);
  const panel = document.getElementById('layers-panel');
  const row = (id) => panel.querySelector('li[data-layer="' + id + '"]');
  const marks = () => ({ rings: [...d.querySelectorAll('.fe-indicator.is-hover')].map((e) => e.style.gridArea), ghosts: [...d.querySelectorAll('.fe-layer-ghost')].map((e) => e.style.gridArea) });
  const open = !panel.hidden && !!row('a') && !!row('b');
  row('a').focus(); await sleep(80); const onA = marks();
  row('b').focus(); await sleep(80); const onB = marks();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(80);
  return JSON.stringify({ open, onA, onB, after: marks(), closed: panel.hidden, depth: fe.undoDepth });
})()`);
add('J08: a focused Layers row rings its block on the canvas', point.open && JSON.stringify(point.onA) === '{"rings":["2 / 3 / 5 / 9"],"ghosts":[]}', JSON.stringify({ open: point.open, onA: point.onA }));
add('J08: a hidden block\'s focused row shows a dashed ghost on its area', JSON.stringify(point.onB) === '{"rings":[],"ghosts":["6 / 3 / 9 / 9"]}', JSON.stringify(point.onB));
add('J08: Escape closes Layers and leaves no ring or ghost, and no undo step', point.closed && JSON.stringify(point.after) === '{"rings":[],"ghosts":[]}' && point.depth === 0, JSON.stringify({ closed: point.closed, after: point.after, depth: point.depth }));

// J08 (ours, not read on the oracle): Layers' Removed list. Shape a deleted, then b moved one column: Layers shows
// 'Removed (1)'; opened, a's Put Back brings a back on its old cells, selected, b stays moved and the Removed row goes.
// It is one undo step: one fe.undo() takes a away again.
const trash = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(window.__page); next.sections = [next.sections[1]]; const s = next.sections[0]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'a', type: 'shape', layout: L([2, 2, 4, 6]) }, { id: 'b', type: 'shape', layout: L([2, 10, 4, 14]) }];
  fe.load(next); await sleep(200);
  const d = document.getElementById('site-frame').contentDocument;
  const key = (key) => { d.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true })); return sleep(100); };
  const area = (id) => fe.model.sections[0].blocks.find((b) => b.id === id)?.layout.desktop.area.join('/') || null;
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, 'a'); await sleep(60); await key('Backspace');
  fe.select(s.id, 'b'); await sleep(60); await key('ArrowRight');
  document.querySelector('button[data-sc="layers"]').click(); await sleep(150);
  const panel = document.getElementById('layers-panel');
  const toggle = () => panel.querySelector('[data-trash-toggle]');
  const shut = { hidden: panel.hidden, row: toggle()?.textContent || null, a: area('a') };
  toggle()?.click(); await sleep(100);
  const opened = [...panel.querySelectorAll('.lp-trash-row .lp-name')].map((e) => e.textContent);
  const depth = fe.undoDepth;
  panel.querySelector('[data-put-back="a"]')?.click(); await sleep(150);
  const back = { a: area('a'), b: area('b'), sel: fe.sel?.bid || null, row: !!toggle(), depth: fe.undoDepth };
  fe.undo(); await sleep(150);
  const undone = { a: area('a'), b: area('b') };
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ shut, opened, depth, back, undone });
})()`);
add('J08: Layers shows Removed (1) after a block is deleted and another moved', !trash.shut.hidden && trash.shut.row === 'Removed (1)' && trash.shut.a === null && JSON.stringify(trash.opened) === '["Shape"]', JSON.stringify({ shut: trash.shut, opened: trash.opened }));
add('J08: Put Back returns the block to its old cells, selected; the other stays moved', trash.back.a === '2/2/4/6' && trash.back.sel === 'a' && trash.back.b === '2/11/4/15' && !trash.back.row, JSON.stringify(trash.back));
add('J08: Put Back is one undo step: one undo takes the block away again', trash.back.depth === trash.depth + 1 && trash.undone.a === null && trash.undone.b === '2/11/4/15', JSON.stringify({ depth: trash.depth, back: trash.back.depth, undone: trash.undone }));

// J08 (ours): a stack's child deleted from its focused Layers row joins Removed; Put Back returns it into its stack at its
// old place, selected, as one undo step. Column stack st holds Texts k1, k2, k3; k2's row and Delete; Removed (1); Put Back.
const kid = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const text = (id, r) => ({ id, type: 'text', html: '<p>' + id + ' words</p>', layout: L([r, 16, r + 2, 24]) });
  const next = JSON.parse(window.__page); next.sections = [next.sections[1]]; const s = next.sections[0]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'st', type: 'stack', direction: 'column', gap: 20, children: [text('k1', 2), text('k2', 4), text('k3', 6)], layout: L([2, 16, 10, 24]) }];
  fe.load(next); await sleep(200);
  const d = document.getElementById('site-frame').contentDocument;
  const kids = () => fe.model.sections[0].blocks.find((b) => b.id === 'st')?.children.map((c) => c.id).join(',') || null;
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, 'st'); await sleep(60);
  document.querySelector('button[data-sc="layers"]').click(); await sleep(150);
  const panel = document.getElementById('layers-panel');
  const toggle = () => panel.querySelector('[data-trash-toggle]');
  const row = panel.querySelector('li[data-layer="k2"]'); row?.focus();
  row?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true })); await sleep(150);
  const gone = { kids: kids(), row: toggle()?.textContent || null };
  toggle()?.click(); await sleep(100);
  const depth = fe.undoDepth;
  panel.querySelector('[data-put-back="k2"]')?.click(); await sleep(150);
  const back = { kids: kids(), sel: fe.sel?.bid || null, depth: fe.undoDepth };
  fe.undo(); await sleep(150);
  const undone = kids();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ gone, depth, back, undone });
})()`);
add('J08: a Text deleted from a stack in Layers shows in Removed (1)', kid.gone.kids === 'k1,k3' && kid.gone.row === 'Removed (1)', JSON.stringify(kid.gone));
add('J08: Put Back returns the stack\'s child into its stack at its old place, selected', kid.back.kids === 'k1,k2,k3' && kid.back.sel === 'k2', JSON.stringify(kid.back));
add('J08: that Put Back is one undo step: one undo takes k2 out again', kid.back.depth === kid.depth + 1 && kid.undone === 'k1,k3', JSON.stringify({ depth: kid.depth, back: kid.back.depth, undone: kid.undone }));

// Put Back lands on free rows: Shape a (2/2/4/6) deleted, then Shape c of another size (4/3/6/9) moved one row up onto
// part of a's old cells; Put Back brings a back below, on its old columns, overlapping no block.
const over = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(window.__page); next.sections = [next.sections[1]]; const s = next.sections[0]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'a', type: 'shape', layout: L([2, 2, 4, 6]) }, { id: 'c', type: 'shape', layout: L([4, 3, 6, 9]) }];
  fe.load(next); await sleep(200);
  const d = document.getElementById('site-frame').contentDocument;
  const key = (key) => { d.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true })); return sleep(100); };
  const area = (id) => fe.model.sections[0].blocks.find((b) => b.id === id)?.layout.desktop.area || null;
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, 'a'); await sleep(60); await key('Backspace');
  fe.select(s.id, 'c'); await sleep(60); await key('ArrowUp');
  document.querySelector('button[data-sc="layers"]').click(); await sleep(150);
  const panel = document.getElementById('layers-panel');
  panel.querySelector('[data-trash-toggle]')?.click(); await sleep(100);
  panel.querySelector('[data-put-back="a"]')?.click(); await sleep(150);
  const a = area('a'), c = area('c');
  const hit = (x, y) => x[0] < y[2] && y[0] < x[2] && x[1] < y[3] && y[1] < x[3];
  const others = fe.model.sections[0].blocks.filter((b) => b.id !== 'a').map((b) => b.layout.desktop.area);
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ a: a && a.join('/'), c: c && c.join('/'), overlaps: !!a && others.some((o) => hit(a, o)) });
})()`);
add('J08: Put Back next to a moved block of another size on part of its cells lands below it, overlapping nothing', over.c === '3/3/5/9' && !!over.a && !over.overlaps && over.a.split('/')[1] === '2' && over.a.split('/')[3] === '6' && +over.a.split('/')[0] >= 5, JSON.stringify(over));
evalJs(S, `(async () => { fe.select(null); fe.load(JSON.parse(window.__page)); await new Promise((r) => setTimeout(r, 200)); return 'true'; })()`); // the whole page again for the rows below

// J08 (ours, not read on the oracle): F2 on a focused Layers row opens a box for the block's own name. 'Hero' and Enter name
// Image a: its row and its canvas pill read 'Hero', one undo step. F2 then Escape keeps 'Hero'; one undo takes it away.
const named = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'a', type: 'image', alt: '', layout: L([2, 3, 8, 9]) }, { id: 'b', type: 'image', alt: '', layout: L([2, 10, 8, 16]) }];
  fe.load(next); await sleep(200);
  const d = document.getElementById('site-frame').contentDocument;
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, 'a'); await sleep(60);
  document.querySelector('button[data-sc="layers"]').click(); await sleep(100);
  const panel = document.getElementById('layers-panel');
  const row = (id) => panel.querySelector('li[data-layer="' + id + '"]');
  const key = (key) => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); return sleep(80); };
  const pill = (id) => d.querySelector('.fe-label[data-for="' + id + '"] .fe-label-tag')?.textContent;
  const depth0 = fe.undoDepth;
  row('a').focus(); await key('F2');
  const box = document.activeElement?.matches?.('#layers-panel .lp-name-box');
  document.activeElement.value = 'Hero'; await key('Enter');
  const kept = { name: fe.model.sections[1].blocks.find((b) => b.id === 'a').layerName, aria: row('a')?.getAttribute('aria-label'), pill: pill('a'), other: pill('b'), depth: fe.undoDepth - depth0, focus: document.activeElement === row('a') };
  await key('F2'); document.activeElement.value = 'Gone'; await key('Escape');
  const esc = { name: fe.model.sections[1].blocks.find((b) => b.id === 'a').layerName, aria: row('a')?.getAttribute('aria-label'), depth: fe.undoDepth - depth0 };
  fe.undo(); await sleep(200);
  const undone = { name: fe.model.sections[1].blocks.find((b) => b.id === 'a').layerName ?? null, row: row('a')?.querySelector('.lp-name')?.textContent, pill: pill('a') };
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ box, kept, esc, undone });
})()`);
add('J08: F2 on a Layers row names its block: the row and the canvas pill read the name, one undo step', named.box && named.kept.name === 'Hero' && named.kept.aria === 'Hero' && named.kept.pill === 'Hero' && named.kept.other === 'Image' && named.kept.depth === 1 && named.kept.focus, JSON.stringify({ box: named.box, kept: named.kept }));
add('J08: F2 then Escape keeps the name', named.esc.name === 'Hero' && named.esc.aria === 'Hero' && named.esc.depth === 1, JSON.stringify(named.esc));
add('J08: one undo takes the name away and the row reads Image again', named.undone.name === null && named.undone.row === 'Image' && named.undone.pill === 'Image', JSON.stringify(named.undone));

// J08 (ours, not read on the oracle): the Filter blocks box under the Layers title narrows the rows to the blocks whose
// name or kind holds the typed words. 'price' leaves the second Text, 'image' the Image, 'zzz' none; Escape empties the box
// and all 3 rows show; Enter on 'hello' picks the first Text.
const filtered = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'h', type: 'text', html: '<p>Hello world</p>', layout: L([2, 2, 4, 10]) }, { id: 'p', type: 'text', html: '<p>Price list</p>', layout: L([5, 2, 7, 10]) }, { id: 'i', type: 'image', alt: '', layout: L([2, 12, 8, 20]) }];
  fe.load(next); await sleep(200);
  const d = document.getElementById('site-frame').contentDocument;
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, 'i'); await sleep(60);
  document.querySelector('button[data-sc="layers"]').click(); await sleep(100);
  fe.select(null); await sleep(60);
  const panel = document.getElementById('layers-panel'), box = panel.querySelector('.lp-filter');
  const shown = () => [...panel.querySelectorAll('li[data-layer]')].filter((r) => r.offsetParent).map((r) => r.dataset.layer).sort().join(',');
  const none = () => !!panel.querySelector('.lp-none') && !!panel.querySelector('.lp-none').offsetParent;
  const type = async (q) => { box.focus(); box.value = q; box.dispatchEvent(new Event('input', { bubbles: true })); await sleep(60); return { rows: shown(), none: none() }; };
  const key = (key) => { box.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); return sleep(80); };
  if (!box) return JSON.stringify({ box: false });
  const price = await type('price'), image = await type('image'), zzz = await type('zzz');
  await key('Escape');
  const emptied = { value: box.value, rows: shown(), none: none(), open: !panel.hidden };
  await type('hello'); await key('Enter');
  const picked = fe.sel && fe.sel.bid;
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ box: true, price, image, zzz, emptied, picked });
})()`);
add('J08: typing price in the Layers Filter box leaves the Price list row', filtered.box && filtered.price.rows === 'p' && !filtered.price.none, JSON.stringify(filtered.price));
add('J08: typing image leaves only the Image row', filtered.box && filtered.image?.rows === 'i', JSON.stringify(filtered.image));
add('J08: with nothing matching the list reads No blocks match', filtered.box && filtered.zzz?.rows === '' && filtered.zzz.none, JSON.stringify(filtered.zzz));
add('J08: Escape in the Filter box empties it and all 3 rows show, Layers stays open', filtered.box && filtered.emptied?.value === '' && filtered.emptied.rows === 'h,i,p' && !filtered.emptied.none && filtered.emptied.open, JSON.stringify(filtered.emptied));
add('J08: Enter on hello picks the first Text', filtered.picked === 'h', JSON.stringify({ picked: filtered.picked }));

// J08 (ours, not read on the oracle): Layers' Next section arrow shows the second section's blocks in the open panel, the
// title counts 'Section 2 of N' and the focus is on its first row; PageUp brings the first section's rows back, where
// Previous section is off. The walk does not pick, but its scroll takes the 30-row first section wholly out of the canvas,
// and a scroll lets a block out of view go (U9): nothing is selected on the second section.
const walked = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a, z) => ({ desktop: { area: a, z }, mobile: { area: [a[0], 2, a[2], 10], z } });
  const next = JSON.parse(JSON.stringify(fe.model)), [s0, s1] = next.sections;
  s0.rows = s1.rows = { desktop: 30, mobile: 30 };
  s0.blocks = [{ id: 'w1', type: 'shape', layout: L([2, 3, 5, 9], 1) }];
  s1.blocks = [{ id: 'w2', type: 'shape', layout: L([2, 3, 5, 9], 2) }, { id: 'w3', type: 'shape', layout: L([6, 3, 9, 9], 1) }];
  fe.load(next); await sleep(200);
  const d = document.getElementById('site-frame').contentDocument;
  d.querySelector('section[data-section-id="' + s0.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s0.id, 'w1'); await sleep(60);
  document.querySelector('button[data-sc="layers"]').click(); await sleep(100);
  const panel = document.getElementById('layers-panel'), n = fe.model.sections.length;
  const read = () => ({ sid: panel.dataset.sid, rows: [...panel.querySelectorAll('li[data-layer]')].map((r) => r.dataset.layer).join(','), title: panel.querySelector('.lp-title')?.textContent, focus: document.activeElement?.closest?.('#layers-panel li[data-layer]')?.dataset.layer || null, prevOff: panel.querySelector('[data-walk="-1"]')?.getAttribute('aria-disabled'), sel: fe.sel && fe.sel.bid });
  const first = read();
  panel.querySelector('[data-walk="1"]')?.click(); await sleep(100);
  const second = read();
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, cancelable: true })); await sleep(100);
  const back = read();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  return JSON.stringify({ s0: s0.id, s1: s1.id, n, first, second, back });
})()`);
add('J08: Layers Next section shows the second section\'s rows, Section 2 of N, focus on its first row', walked.first?.sid === walked.s0 && walked.second?.sid === walked.s1 && walked.second.rows === 'w2,w3' && walked.second.title === `Layers · Section 2 of ${walked.n}` && walked.second.focus === 'w2' && walked.first.sel === 'w1' && walked.second.sel === null, JSON.stringify({ first: walked.first, second: walked.second }));
add('J08: PageUp in Layers brings the first section\'s rows back; Previous section is off there', walked.back?.sid === walked.s0 && walked.back.rows === 'w1' && walked.back.prevOff === 'true' && walked.back.focus === 'w1', JSON.stringify(walked.back));

// J14 (ours, not read on the oracle): Add Block from the keyboard. 'butt' typed in Search, then Enter, adds a Button and
// closes the menu; opened again, ArrowDown from Search focuses the first tile and ArrowRight the second. A 'v' typed on a
// tile goes back to Search holding 'v', and Backspace on a tile goes back and empties it.
const am = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(200);
  fe.addBlock(s.id, 'Text'); await sleep(60);
  const f = document.getElementById('site-frame'), d = f.contentDocument, tid = fe.model.sections[1].blocks[0].id;
  d.querySelector('.fe-block[data-block-id="' + tid + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, tid); await sleep(60);
  const menu = document.getElementById('add-block-menu');
  const key = (key) => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); return sleep(80); };
  const types = () => fe.model.sections[1].blocks.map((b) => b.type);
  // Add Block as a person reaches it: the Text let go and the pointer over its section (a selected block takes it off, U9).
  const openAdd = async () => { fe.select(null); await sleep(60); d.querySelector('section[data-section-id="' + s.id + '"]').dispatchEvent(new f.contentWindow.PointerEvent('pointermove', { bubbles: true })); await sleep(60); document.querySelector('button[data-sc="add-block"]').click(); await sleep(100); };
  await openAdd();
  const opened = !menu.hidden && document.activeElement?.matches('[data-am="search"]');
  const input = document.activeElement; input.value = 'butt'; input.dispatchEvent(new Event('input', { bubbles: true })); await sleep(80);
  const shown = [...menu.querySelectorAll('button[data-add]')].map((b) => b.dataset.add);
  await key('Enter');
  const added = { types: types(), closed: menu.hidden };
  await openAdd();
  const tiles = [...menu.querySelectorAll('button[data-add]')].map((b) => b.dataset.add);
  const at = () => document.activeElement?.closest?.('#add-block-menu button[data-add]')?.dataset.add || null;
  await key('ArrowDown'); const down = at();
  await key('ArrowRight'); const right = at();
  await key('End'); const end = at();
  await key('Home'); const home = at();
  const search = () => menu.querySelector('[data-am="search"]');
  await key('v');
  const typed = { focus: document.activeElement === search(), value: search().value, shown: [...menu.querySelectorAll('button[data-add]')].map((b) => b.dataset.add) };
  await key('ArrowDown'); const onTile = at();
  await key('Backspace');
  const erased = { focus: document.activeElement === search(), value: search().value };
  const after = types();
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await sleep(60);
  return JSON.stringify({ opened, shown, added, tiles, down, right, end, home, typed, onTile, erased, after, closed: menu.hidden });
})()`);
add('J14: Enter in Add Block\'s Search adds the first match (butt: Button)', am.opened && am.shown[0] === 'Button' && JSON.stringify([...am.added.types].sort()) === '["button","text"]' && am.added.closed, JSON.stringify({ opened: am.opened, shown: am.shown, added: am.added }));
add('J14: v typed on a tile goes back to Search with v (Video shown); Backspace on a tile empties it', am.typed.focus && am.typed.value === 'v' && am.typed.shown.includes('Video') && am.onTile != null && am.erased.focus && am.erased.value === '' && am.after.length === 2, JSON.stringify({ typed: am.typed, onTile: am.onTile, erased: am.erased }));
add('J14: ArrowDown from Search, then ArrowRight, focuses the second tile', am.down === am.tiles[0] && am.right === am.tiles[1] && am.end === am.tiles.at(-1) && am.home === am.tiles[0] && am.after.length === 2, JSON.stringify({ down: am.down, right: am.right, end: am.end, home: am.home, tiles: am.tiles.slice(0, 2), after: am.after }));

// J14 (ours, not read on the oracle): the block menu from the keyboard. Shift+F10 on a selected Text block opens it on Copy;
// End focuses Save Blocks as Section (the last row, ours), d Duplicate, d again Delete, and Home Copy.
const bm = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(200);
  fe.addBlock(s.id, 'Text'); await sleep(60);
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, tid = fe.model.sections[1].blocks[0].id;
  const e = d.querySelector('.fe-block[data-block-id="' + tid + '"]'); e.scrollIntoView({ block: 'center' }); await sleep(100);
  fe.select(s.id, tid); await sleep(60);
  const blk = d.querySelector('.fe-block[data-block-id="' + tid + '"]'); if (!blk.hasAttribute('tabindex')) blk.tabIndex = -1; blk.focus();
  blk.dispatchEvent(new W.KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true })); await sleep(100);
  blk.dispatchEvent(new W.KeyboardEvent('keyup', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }));
  const at = () => document.activeElement?.closest?.('#context-menu [role="menuitem"]')?.getAttribute('aria-label') || null;
  const key = (key) => { document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); return sleep(80); };
  const open = at();
  await key('End'); const end = at();
  await key('d'); const d1 = at();
  await key('d'); const d2 = at();
  await key('Home'); const home = at();
  await key('Escape');
  return JSON.stringify({ open, end, d1, d2, home, closed: document.getElementById('context-menu').hidden });
})()`);
add('J14: in the block menu End, d, d and Home focus Save Blocks as Section, Duplicate, Delete, Copy', bm.open === 'Copy' && bm.end === 'Save Blocks as Section' && bm.d1 === 'Duplicate' && bm.d2 === 'Delete' && bm.home === 'Copy' && bm.closed, JSON.stringify(bm));

// J14 (ours, convert-block.js): a Text t on 2/2/5/10 holding a link 'Read more' to /about. Right press on t, Convert to >
// Button: one block, a Button labelled Read more linking /about on 2/2/5/10, selected, one undo step 'Converted to Button'.
// Convert to > Text on it: a Text whose words are Read more. One fe.undo() takes each back: the Button, then t.
const cv = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 't', type: 'text', html: '<p><a href="/about">Read more</a></p>', layout: L([2, 2, 5, 10]) }];
  fe.load(next); await sleep(200);
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  const cm = document.getElementById('context-menu'), am = document.getElementById('arrange-menu');
  const blocks = () => fe.model.sections[1].blocks;
  const to = async (kind) => {
    const e = d.querySelector('.fe-block[data-block-id="' + blocks()[0].id + '"]'); e.scrollIntoView({ block: 'center' }); await sleep(100);
    const q = e.getBoundingClientRect();
    e.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80);
    const row = cm.querySelector('[data-cm="convert"]');
    if (!row) return false;
    row.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(60);
    const pick = !am.hidden && am.getAttribute('aria-label') === 'Convert to' ? am.querySelector('[data-cm="convert-' + kind + '"]') : null;
    if (!pick) { cm.hidden = true; am.hidden = true; return false; }
    pick.click(); await sleep(150);
    return true;
  };
  const depth0 = fe.undoDepth;
  const okB = await to('Button');
  const b = blocks().map((x) => ({ type: x.type, label: x.label, href: x.href, area: x.layout.desktop.area.join('/'), sel: fe.sel?.bid === x.id }));
  const depthB = fe.undoDepth;
  const okT = await to('Text');
  const words = blocks().map((x) => ({ type: x.type, words: x.type === 'text' ? new DOMParser().parseFromString(x.html, 'text/html').body.textContent.trim() : null, area: x.layout.desktop.area.join('/'), sel: fe.sel?.bid === x.id }));
  const depthT = fe.undoDepth;
  fe.undo(); await sleep(150); const back1 = blocks().map((x) => x.type).join();
  fe.undo(); await sleep(150); const back2 = blocks().map((x) => x.id + ':' + x.type).join();
  return JSON.stringify({ okB, b, okT, words, depths: [depth0, depthB, depthT], back1, back2 });
})()`);
add('J14: Convert to > Button turns Text t into a Button labelled Read more to /about on its area, selected, one undo step', cv.okB && cv.b.length === 1 && cv.b[0].type === 'button' && cv.b[0].label === 'Read more' && cv.b[0].href === '/about' && cv.b[0].area === '2/2/5/10' && cv.b[0].sel && cv.depths[1] === cv.depths[0] + 1, JSON.stringify({ okB: cv.okB, b: cv.b, depths: cv.depths }));
add('J14: Convert to > Text turns the Button back into a Text reading Read more; one fe.undo() takes back each', cv.okT && cv.words.length === 1 && cv.words[0].type === 'text' && cv.words[0].words === 'Read more' && cv.words[0].area === '2/2/5/10' && cv.words[0].sel && cv.depths[2] === cv.depths[1] + 1 && cv.back1 === 'button' && cv.back2 === 't:text', JSON.stringify({ okT: cv.okT, words: cv.words, depths: cv.depths, back1: cv.back1, back2: cv.back2 }));

// J14 (ours, select-kind.js): one section with Texts t1 on 2/2/4/8 and t2 on 6/2/8/8, an Image on 2/12/8/20 and a Text t3
// hidden on desktop. The block menu on t1 has Select All Text Blocks; pressed, t1 leads a group with t2 and the group
// toolbar shows (t3 and the Image stay out). On the Image, alone of its kind, Select All Images is grey.
const sk = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a, hidden) => ({ desktop: { area: a, z: 1, ...(hidden ? { hidden: true } : {}) }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 't1', type: 'text', html: '<p>One</p>', layout: L([2, 2, 4, 8]) }, { id: 't2', type: 'text', html: '<p>Two</p>', layout: L([6, 2, 8, 8]) }, { id: 'i', type: 'image', alt: '', layout: L([2, 12, 8, 20]) }, { id: 't3', type: 'text', html: '<p>Three</p>', layout: L([10, 2, 12, 8], true) }];
  fe.load(next); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, cm = document.getElementById('context-menu');
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  const menuOn = async (id) => { const e = d.querySelector('.fe-block[data-block-id="' + id + '"]'), q = e.getBoundingClientRect(); e.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80); const r = cm.querySelector('[data-cm="select-kind"]'); return r ? { label: r.getAttribute('aria-label'), off: r.disabled, row: r } : null; };
  const onText = await menuOn('t1'), depth = fe.undoDepth;
  onText?.row.click(); await sleep(150);
  const bar = document.getElementById('block-toolbar');
  const picked = { lead: fe.sel?.bid || null, all: [...d.querySelectorAll('[data-is-selected="true"]')].map((e) => e.dataset.blockId || e.dataset.kid).sort(), group: !!d.querySelector('.fe-indicator.is-group') && bar.classList.contains('is-group') && !bar.hidden, steps: fe.undoDepth - depth, closed: cm.hidden };
  const onImage = await menuOn('i');
  cm.hidden = true;
  return JSON.stringify({ text: onText && { label: onText.label, off: onText.off }, picked, image: onImage && { label: onImage.label, off: onImage.off } });
})()`);
add('J14: the block menu on a Text has Select All Text Blocks', sk.text?.label === 'Select All Text Blocks' && !sk.text.off, JSON.stringify(sk.text));
add('J14: Select All Text Blocks picks t1 with t2 as a group, the group toolbar shows, no undo step', sk.picked.lead === 't1' && sk.picked.all.join() === 't1,t2' && sk.picked.group && sk.picked.steps === 0 && sk.picked.closed, JSON.stringify(sk.picked));
add('J14: on the only Image, Select All Images is grey', sk.image?.label === 'Select All Images' && sk.image.off, JSON.stringify(sk.image));

// J14 (ours, block-position.js): one 10-row section with a Shape s on 2/3/5/9. The block menu's Position and Size reads Row 2,
// Column 3, Width 6, Height 3; Column 10 and Height 4 then Enter place s on 2/10/6/16. Width 30 marks the Width field and s
// stays; one undo gives 2/3/5/9.
const ps = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 10, mobile: 10 }; fe.load(next); await sleep(200);
  fe.addBlock(s.id, 'Shape'); await sleep(60);
  const two = JSON.parse(JSON.stringify(fe.model)), b = two.sections[1].blocks[0]; b.id = 's'; b.layout.desktop.area = [2, 3, 5, 9]; two.sections[1].rows.desktop = 10; fe.load(two); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  const area = () => fe.model.sections[1].blocks.find((o) => o.id === 's').layout.desktop.area.join('/');
  const open = async () => {
    const e = d.querySelector('.fe-block[data-block-id="s"]'); e.scrollIntoView({ block: 'center' }); await sleep(100); const q = e.getBoundingClientRect();
    e.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80);
    const row = document.querySelector('#context-menu [data-cm="position"]'); if (!row) return null;
    row.click(); await sleep(100);
    return document.querySelector('[role="dialog"][aria-label="Position and Size"]');
  };
  const field = (box, k) => box.querySelector('input[data-pos="' + k + '"]');
  const enter = async (box, k) => { field(box, k).dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(150); };
  const depth0 = fe.undoDepth;
  let box = await open(); if (!box) return JSON.stringify({ row: false });
  const read = ['row', 'column', 'width', 'height'].map((k) => field(box, k).value).join('/');
  field(box, 'column').value = '10'; field(box, 'height').value = '4'; await enter(box, 'height');
  const placed = { area: area(), closed: !box.isConnected, steps: fe.undoDepth - depth0 };
  box = await open(); field(box, 'width').value = '30'; await enter(box, 'width');
  const wide = { area: area(), marked: field(box, 'width').getAttribute('aria-invalid') === 'true', why: box.querySelector('#pos-err-width')?.textContent || '', open: box.isConnected, steps: fe.undoDepth - depth0 };
  box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(80);
  wide.closed = !box.isConnected;
  fe.undo(); await sleep(200);
  return JSON.stringify({ row: true, read, placed, wide, undone: area() });
})()`);
add('J14: the block menu\'s Position and Size reads Row 2, Column 3, Width 6, Height 3', ps.row && ps.read === '2/3/6/3', JSON.stringify(ps));
add('J14: Column 10 and Height 4, Enter: the Shape on 2/10/6/16 in one undo step', ps.row && ps.placed?.area === '2/10/6/16' && ps.placed.closed && ps.placed.steps === 1, JSON.stringify(ps.placed));
add('J14: Width 30 marks the Width field and the Shape stays; one undo gives 2/3/5/9', ps.row && ps.wide?.area === '2/10/6/16' && ps.wide.marked && ps.wide.why !== '' && ps.wide.open && ps.wide.steps === 1 && ps.wide.closed && ps.undone === '2/3/5/9', JSON.stringify({ wide: ps.wide, undone: ps.undone }));

// The block menu's Schedule box (ours, block-schedule.js): two Shapes, s on 2/3/5/9 and r on 2/12/5/18. Schedule… on s opens
// the box; a press in the canvas frame on r closes it, as a press elsewhere in the editor does.
const sb = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 10, mobile: 10 }; fe.load(next); await sleep(200);
  fe.addBlock(s.id, 'Shape'); await sleep(60); fe.addBlock(s.id, 'Shape'); await sleep(60);
  const two = JSON.parse(JSON.stringify(fe.model)), bs = two.sections[1].blocks; if (bs.length !== 2) return JSON.stringify({ blocks: bs.length });
  bs[0].id = 's'; bs[0].layout.desktop.area = [2, 3, 5, 9]; bs[1].id = 'r'; bs[1].layout.desktop.area = [2, 12, 5, 18]; two.sections[1].rows.desktop = 10; fe.load(two); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  const e = d.querySelector('.fe-block[data-block-id="s"]'); e.scrollIntoView({ block: 'center' }); await sleep(100); const q = e.getBoundingClientRect();
  e.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80);
  const row = document.querySelector('#context-menu [data-cm="schedule"]'); if (!row) return JSON.stringify({ row: false });
  row.click(); await sleep(100);
  const opened = !!document.querySelector('.fe-schedule-box');
  const o = d.querySelector('.fe-block[data-block-id="r"]'), p = o.getBoundingClientRect();
  o.dispatchEvent(new W.PointerEvent('pointerdown', { bubbles: true, cancelable: true, composed: true, clientX: p.left + 5, clientY: p.top + 5, button: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true }));
  o.dispatchEvent(new W.PointerEvent('pointerup', { bubbles: true, cancelable: true, composed: true, clientX: p.left + 5, clientY: p.top + 5, button: 0, pointerId: 1, pointerType: 'mouse', isPrimary: true })); await sleep(100);
  const closed = document.querySelector('.fe-schedule-box') === null;
  document.querySelector('.fe-schedule-box')?.remove();
  return JSON.stringify({ row: true, opened, closed });
})()`);
add('Schedule…: a press on another block in the canvas closes the Schedule box', sb.row && sb.opened && sb.closed, JSON.stringify(sb));

// J14 (ours, block-position.js): the same Shape s on 2/3/5/9. In Position and Size, Half then Centre read Column 8, Width 12, and
// Keep shape (on for a Shape) makes Height 6; Enter puts s on 2/8/8/20. Open again, Full reads Column 2, Width 24, and typing 12 in
// Width fills Height 6 before Apply. On the phone, Third is off.
const pp = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  fe.setBp('desktop'); await sleep(300);
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 10, mobile: 10 }; fe.load(next); await sleep(200);
  fe.addBlock(s.id, 'Shape'); await sleep(60);
  const two = JSON.parse(JSON.stringify(fe.model)), b = two.sections[1].blocks[0]; b.id = 's'; b.layout.desktop.area = [2, 3, 5, 9]; two.sections[1].rows.desktop = 10; fe.load(two); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  const area = () => fe.model.sections[1].blocks.find((o) => o.id === 's').layout.desktop.area.join('/');
  const open = async () => {
    const e = d.querySelector('.fe-block[data-block-id="s"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); await sleep(100); const q = e.getBoundingClientRect();
    e.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 5, clientY: q.top + 5, button: 2 })); await sleep(80);
    const row = document.querySelector('#context-menu [data-cm="position"]'); if (!row) return null;
    row.click(); await sleep(100);
    return document.querySelector('[role="dialog"][aria-label="Position and Size"]');
  };
  const field = (box, k) => box.querySelector('input[data-pos="' + k + '"]');
  const press = async (box, k) => { const p = box.querySelector('[data-pos-preset="' + k + '"]'); if (!p) return false; p.click(); await sleep(50); return true; };
  const cw = (box) => field(box, 'column').value + '/' + field(box, 'width').value;
  let box = await open(); if (!box) return JSON.stringify({ box: false });
  const pressed = (await press(box, 'half')) && (await press(box, 'centre'));
  const centred = cw(box);
  field(box, 'width').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); await sleep(150);
  const placed = area(), closed = !box.isConnected;
  box = await open(); const full = box && (await press(box, 'full')) ? cw(box) : null;
  if (box) { field(box, 'width').value = '12'; field(box, 'width').dispatchEvent(new Event('input', { bubbles: true })); }
  const kept = box ? field(box, 'height').value : null;
  if (box) { box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(80); }
  fe.setBp('mobile'); await sleep(400);
  box = await open(); const third = box?.querySelector('[data-pos-preset="third"]'), halfM = box?.querySelector('[data-pos-preset="half"]');
  const phone = { box: !!box, thirdOff: !!third && third.disabled, halfOn: !!halfM && !halfM.disabled };
  if (box) { box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); await sleep(80); }
  fe.setBp('desktop'); await sleep(300);
  return JSON.stringify({ box: true, pressed, centred, placed, closed, full, kept, phone });
})()`);
add('J14: Position and Size, Half then Centre read Column 8, Width 12; Keep shape gives Height 6 and Enter puts the Shape on 2/8/8/20', pp.box && pp.pressed && pp.centred === '8/12' && pp.placed === '2/8/8/20' && pp.closed, JSON.stringify(pp));
add('J14: Position and Size, Keep shape on a 24 by 12 Shape: typing 12 in Width fills Height 6 before Apply', pp.box && pp.kept === '6', JSON.stringify({ kept: pp.kept }));
add('J14: Position and Size, Full reads Column 2, Width 24; on the phone Third is off and Half on', pp.box && pp.full === '2/24' && pp.phone?.box && pp.phone.thirdOff && pp.phone.halfOn, JSON.stringify({ full: pp.full, phone: pp.phone }));

// The section menu (ours, not read on the oracle): one 12-row section with a Text t on 2/3/5/9, selected and copied with Cmd+C;
// a right press on the empty cell at row 7, line 15 opens the section menu with Paste here first and on; it puts the copy at 7/15/10/21,
// and one undo takes it back.
const sm = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 12, mobile: 12 }; fe.load(next); await sleep(200);
  fe.addBlock(s.id, 'Text'); await sleep(60);
  const two = JSON.parse(JSON.stringify(fe.model)), b = two.sections[1].blocks[0]; b.id = 't'; b.layout.desktop.area = [2, 3, 5, 9]; two.sections[1].rows.desktop = 12; fe.load(two); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  fe.select(s.id, 't'); await sleep(60);
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  d.querySelector('.fe-block[data-block-id="t"]').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'c', code: 'KeyC', metaKey: true, bubbles: true, cancelable: true })); await sleep(60);
  const g = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine');
  g.scrollIntoView({ block: 'start' }); W.scrollBy(0, -400); await sleep(150); // clear of a fixed header
  const cs = W.getComputedStyle(g), r = g.getBoundingClientRect(), cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat), cg = parseFloat(cs.columnGap) || 0, rg = parseFloat(cs.rowGap) || 0;
  const x = r.left + cols.slice(0, 14).reduce((a, w) => a + w + cg, 0) + cols[14] / 2, y = r.top + rows.slice(0, 6).reduce((a, h) => a + h + rg, 0) + rows[6] / 2;
  const at = d.elementFromPoint(x, y);
  at.dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 })); await sleep(100);
  const menu = [...document.querySelectorAll('[role="menu"]')].find((m) => !m.hidden);
  const items = menu ? [...menu.querySelectorAll('[role="menuitem"]')] : [], paste = items.find((i) => i.getAttribute('aria-label') === 'Paste here');
  const out = { onBlock: !!at.closest('.fe-block'), items: items.map((i) => i.getAttribute('aria-label')), pasteOn: !!paste && !paste.disabled };
  if (out.pasteOn) { paste.click(); await sleep(200); }
  const blocks = fe.model.sections[1].blocks, copy = blocks.find((o) => o.id !== 't');
  Object.assign(out, { count: blocks.length, area: copy ? copy.layout.desktop.area.join('/') : null, closed: !menu || menu.hidden });
  fe.undo(); await sleep(200);
  out.undone = fe.model.sections[1].blocks.length;
  return JSON.stringify(out);
})()`);
add('Section menu: a right press on an empty cell, Paste here at 7/15, undone', !sm.onBlock && sm.items[0] === 'Paste here' && sm.pasteOn && sm.count === 2 && sm.area === '7/15/10/21' && sm.closed && sm.undone === 1, JSON.stringify(sm));

// The Properties keys (ours, not on the oracle: its menu shows no keys for these rows, CAP-COPYANIM.json): two Shapes a and b,
// a with a Rotate of 30. Cmd+Alt+C on a, Cmd+Alt+V on b: b turns 30 in one undo step; Cmd+Alt+H hides b on mobile.
const pk = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.blocks = []; s.rows = { desktop: 30, mobile: 30 }; fe.load(next); await sleep(200);
  for (let n = 0; n < 2; n++) { fe.addBlock(s.id, 'Shape'); await sleep(60); }
  const two = JSON.parse(JSON.stringify(fe.model)), bs = two.sections[1].blocks; bs[0].id = 'a'; bs[1].id = 'b'; bs[0].design = { ...(bs[0].design || {}), rotate: 30 }; fe.load(two); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow;
  const press = async (id, key) => { d.querySelector('.fe-block[data-block-id="' + id + '"]').dispatchEvent(new W.KeyboardEvent('keydown', { key, code: 'Key' + key.toUpperCase(), metaKey: true, altKey: true, bubbles: true, cancelable: true })); await sleep(100); };
  fe.select(s.id, 'a'); await sleep(60); await press('a', 'c');
  fe.select(s.id, 'b'); await sleep(60); const depth = fe.undoDepth; await press('b', 'v');
  const B = () => fe.model.sections[1].blocks.find((o) => o.id === 'b');
  const out = { rotate: B().design?.rotate ?? null, steps: fe.undoDepth - depth };
  await press('b', 'h');
  out.hidden = B().layout.mobile.hidden === true;
  return JSON.stringify(out);
})()`);
add('Properties keys: Cmd+Alt+C on a, Cmd+Alt+V on b turns b 30 in one step, Cmd+Alt+H hides b on mobile', pk.rotate === 30 && pk.steps === 1 && pk.hidden, JSON.stringify(pk));

// Copy Properties > Design (ours, design-clip.js): Shape a red with a 2px solid stroke and 12px corners, plain Shapes b and c.
// The block menu on a, Copy Properties > Design; on b, Paste Properties > Design: b takes them in one undo step. With b and c
// selected Cmd+Alt+Shift+V gives c them too, in one step; one undo each puts them back.
const dz = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const L = (a) => ({ desktop: { area: a, z: 1 }, mobile: { area: [a[0], 2, a[2], 10], z: 1 } });
  const next = JSON.parse(JSON.stringify(fe.model)), s = next.sections[1]; s.rows = { desktop: 30, mobile: 30 };
  s.blocks = [{ id: 'a', type: 'shape', color: 'rgb(255, 0, 0)', radius: '12px', design: { stroke: 'solid', strokeSize: 'custom', strokePx: 2 }, layout: L([2, 2, 4, 6]) },
    { id: 'b', type: 'shape', layout: L([2, 10, 4, 14]) }, { id: 'c', type: 'shape', layout: L([6, 2, 8, 6]) }];
  fe.load(next); await sleep(200);
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, cm = document.getElementById('context-menu'), am = document.getElementById('arrange-menu');
  d.querySelector('section[data-section-id="' + s.id + '"]').scrollIntoView({ block: 'center' }); await sleep(100);
  const block = (id) => d.querySelector('.fe-block[data-block-id="' + id + '"]');
  const look = (id) => { const b = fe.model.sections[1].blocks.find((o) => o.id === id); return [b.color ?? null, b.radius ?? null, b.design?.stroke ?? null, b.design?.strokePx ?? null].join(' '); };
  const row = async (id, menu, label) => {
    const r = block(id).getBoundingClientRect();
    block(id).dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 5, clientY: r.top + 5, button: 2 })); await sleep(80);
    cm.querySelector('[aria-label="' + menu + '"]').dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); await sleep(60);
    const it = am.querySelector('[data-cm][aria-label="' + label + '"]'), on = !!it && !it.disabled;
    it?.click(); await sleep(150);
    return on;
  };
  const want = look('a'), out = { want, copyOn: await row('a', 'Copy Properties', 'Design') };
  let depth = fe.undoDepth;
  out.pasteOn = await row('b', 'Paste Properties', 'Design');
  Object.assign(out, { b: look('b'), bSteps: fe.undoDepth - depth });
  fe.select(s.id, 'b'); await sleep(60);
  const r = block('c').getBoundingClientRect(), c = { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: 0, shiftKey: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
  block('c').dispatchEvent(new W.PointerEvent('pointerdown', { ...c, buttons: 1 })); d.dispatchEvent(new W.PointerEvent('pointerup', { ...c, buttons: 0 })); await sleep(100);
  depth = fe.undoDepth;
  block('b').dispatchEvent(new W.KeyboardEvent('keydown', { key: 'V', code: 'KeyV', metaKey: true, altKey: true, shiftKey: true, bubbles: true, cancelable: true })); await sleep(150);
  Object.assign(out, { c: look('c'), cSteps: fe.undoDepth - depth });
  fe.undo(); await sleep(150); out.cUndone = look('c');
  fe.undo(); await sleep(150); out.bUndone = look('b');
  return JSON.stringify(out);
})()`);
add('Copy Properties > Design on a, Paste Properties > Design on b: b takes a\'s background, stroke and corners in one step', dz.copyOn && dz.pasteOn && dz.want === 'rgb(255, 0, 0) 12px solid 2' && dz.b === dz.want && dz.bSteps === 1, JSON.stringify(dz));
add('Design: Cmd+Alt+Shift+V on b and c gives c them too in one step; one undo each puts c and b back', dz.c === dz.want && dz.cSteps === 1 && dz.cUndone === '   ' && dz.bUndone === '   ', JSON.stringify(dz));

// Copy to Page and Move to Page (ours, section-menu.js): on the fresh demo a right press on an empty spot of the first section,
// Copy to Page > About adds a copy with new ids at the end of About's kept model and leaves the demo as it was; then Move to
// Page > Contact takes the section off the demo, and one undo brings it back.
goto(S, `${BASE}/index.html`); await pause(400);
evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
goto(S, `${BASE}/index.html`); await pause(1600);
const tp = evalJs(S, `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (const id of ['context-menu', 'arrange-menu']) document.getElementById(id).hidden = true;
  const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, s = fe.model.sections[0];
  const g = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine');
  g.scrollIntoView({ block: 'center' }); await sleep(150);
  const r = g.getBoundingClientRect();
  let spot = null;
  for (let y = r.top + 6; y < r.bottom - 4 && !spot; y += 12) for (let x = r.left + 6; x < r.right - 4 && !spot; x += 12) {
    const el = d.elementFromPoint(x, y);
    if (el && !el.closest('.fe-block') && el.closest('section[data-section-id="' + s.id + '"]')) spot = [x, y, el];
  }
  if (!spot) return JSON.stringify({ spot: false });
  const cm = document.getElementById('context-menu'), am = document.getElementById('arrange-menu');
  const open = async (row) => {
    spot[2].dispatchEvent(new W.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: spot[0], clientY: spot[1], button: 2 })); await sleep(100);
    const it = cm.hidden ? null : cm.querySelector('[aria-label="' + row + '"]');
    if (it) { it.click(); await sleep(60); }
    return !am.hidden && am.getAttribute('aria-label') === row ? [...am.querySelectorAll('[role="menuitem"]')] : [];
  };
  const demo = JSON.stringify(fe.model), n = fe.model.sections.length, blocks = s.blocks.length, ids = new Set(s.blocks.map((b) => b.id));
  const copyRows = await open('Copy to Page');
  const out = { spot: true, pages: copyRows.map((x) => x.getAttribute('aria-label')) };
  copyRows.find((x) => x.getAttribute('aria-label') === 'About')?.click(); await sleep(500);
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const last = read('fluid-editor:model:v2:about')?.sections?.at(-1);
  Object.assign(out, { aboutBlocks: last?.blocks?.length ?? null, newIds: !!last && last.id !== s.id && last.blocks.every((b) => !ids.has(b.id)), demoSame: JSON.stringify(fe.model) === demo, closed: cm.hidden && am.hidden });
  const moveRows = await open('Move to Page');
  moveRows.find((x) => x.getAttribute('aria-label') === 'Contact')?.click(); await sleep(500);
  out.contactBlocks = read('fluid-editor:model:v2:contact')?.sections?.at(-1)?.blocks?.length ?? null;
  out.moved = fe.model.sections.length === n - 1 && !fe.model.sections.some((x) => x.id === s.id);
  fe.undo(); await sleep(200);
  out.back = fe.model.sections.length === n && fe.model.sections[0].id === s.id;
  out.blocks = blocks;
  return JSON.stringify(out);
})()`);
add('Section menu: Copy to Page > About adds a copy with new ids, Move to Page > Contact moves it, one undo', tp.spot && !tp.pages.includes('How Fluid Engine works') && tp.pages.includes('About') && tp.aboutBlocks === tp.blocks && tp.newIds && tp.demoSame && tp.closed && tp.contactBlocks === tp.blocks && tp.moved && tp.back, JSON.stringify(tp));

await runCaseFiles('menu-check', { S, evalJs, goto, waitFor, mouse, browser, cleanStart, add });

writeFileSync(new URL('../parity/menu-check.json', import.meta.url), `${JSON.stringify({ pass, total, results }, null, 1)}\n`);
console.log(`\n${pass} of ${total}`);
process.exit(total && pass === total ? 0 : 1);
