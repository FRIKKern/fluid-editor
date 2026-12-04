// J14 add and type (J11, J06; ours, not read on the oracle): Add Block and writing by the keyboard alone. On the demo
// page with a blank section across the canvas middle and nothing selected: Alt+Shift+E shows the section's chrome, Tab
// reaches Add Block, Enter opens the menu, 'Text' typed and Enter adds a Text, focused and selected; Enter opens its
// text; words typed until they wrap grow its end row as the same words typed after a real double-click do; Escape closes
// the edit with the block selected; Cmd+Z takes the typing back in one step and a second the block. Then every other
// tile is added by its name and Enter, each landing as a real press on that tile does. A pointerdown while the keys run
// fails the rows. Real key presses; called by chrome-check beside the F6 regions case.
import { evalJs, browser, cdp, mouse, pause } from './lib/cmux.mjs';

const SID = 'j14-blank';
const WORDS = 'we bake bread every morning from flour and water and salt and a little time and we sell it warm at the corner shop until it is gone and then we sweep the floor and start again for the next day with the same care and the same old oven that our grandmother lit each winter morning before the town woke up and the snow was still blue on the roofs of the long street down to the harbour';
const keys = (text) => [...text].map((c) => (c === ' ' ? 'Space' : c));

// The pointerdown watcher, on the editor and on the canvas's document (attached again after a load draws a new one).
const ARM = `if (window.__j14pd == null) { window.__j14pd = 0; window.__j14bump = () => { window.__j14pd = (window.__j14pd || 0) + 1; }; addEventListener('pointerdown', window.__j14bump, true); }
  { const fd = document.getElementById('site-frame').contentDocument; if (!fd.__j14) { fd.__j14 = true; fd.addEventListener('pointerdown', window.__j14bump, true); } }`;
const LOAD = `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); fe.setBp('desktop'); fe.load(JSON.parse(window.__j14start)); await sleep(250); fe.select(null); await sleep(80);
  const f = document.getElementById('site-frame'), W = f.contentWindow, q = f.contentDocument.querySelector('section[data-section-id="${SID}"]').getBoundingClientRect();
  W.scrollTo(0, W.scrollY + q.top + q.height / 2 - W.innerHeight / 2); await sleep(250); f.focus(); ${ARM} return 1; })()`;
const READ = `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, a = document.activeElement, c = document.getElementById('section-chrome'), m = document.getElementById('add-block-menu'), tb = document.getElementById('text-bar');
  const s = fe.model.sections.find((x) => x.id === '${SID}'), nb = s?.blocks[0], el = nb && d.querySelector('.fe-block[data-block-id="' + nb.id + '"]'), ce = el?.querySelector('.sqs-html-content');
  // Lines: the distinct tops of the text's own line boxes, read from its text nodes (not the paragraph's box).
  const tops = new Set(); if (ce) { const w = d.createTreeWalker(ce, 4); for (let n = w.nextNode(); n; n = w.nextNode()) { const r = d.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) if (q.width > 1) tops.add(Math.round(q.top)); } }
  const lines = tops.size;
  const da = d.activeElement, q = d.querySelector('section[data-section-id="${SID}"]')?.getBoundingClientRect();
  return JSON.stringify({ focus: c.contains(a) ? 'sc:' + (a.dataset.sc || a.className) : m.contains(a) ? 'menu:' + (a.dataset.am || a.dataset.add || a.tagName) : a === f ? 'frame:' + (da?.dataset?.blockId || da?.tagName) : a?.tagName,
    mid: !!q && q.top <= W.innerHeight / 2 && q.bottom > W.innerHeight / 2, chrome: !c.hidden && c.dataset.key?.split('|')[0] === '${SID}' && !!c.querySelector('[data-sc-part="card"]'),
    menu: !m.hidden, search: m.hidden ? null : m.querySelector('[data-am="search"]')?.value ?? null, first: m.hidden ? null : m.querySelector('button[data-add]')?.dataset.add ?? null,
    count: s ? s.blocks.length : -1, block: nb ? { type: nb.type, label: nb.label || '', d: nb.layout.desktop.area, m: nb.layout.mobile.area, id: nb.id } : null, text: (ce?.textContent || '').trim().length,
    selected: !!el && el.dataset.isSelected === 'true', anySelected: !!d.querySelector('.fe-block[data-is-selected="true"]'), editing: !!el?.classList.contains('is-text-editing'), bar: !!tb && !tb.hidden, lines,
    rows: s ? [s.rows.desktop, s.rows.mobile] : null, others: JSON.stringify(fe.model.sections.flatMap((x) => x.blocks.filter((b) => b !== nb).map((b) => [b.id, b.layout.desktop.area, b.layout.mobile.area]))),
    pd: window.__j14pd || 0 }); })()`;

export async function run({ S, add }) {
  const read = () => evalJs(S, READ);
  const press = async (k, ms = 150) => { browser(S, 'press', k); await pause(ms); return read(); };
  const type = async (text, ms = 250) => { cdp(S, { op: 'presses', keys: keys(text) }); await pause(ms); return read(); };
  const load = async () => { evalJs(S, LOAD); await pause(100); };
  // The demo page, a blank section put in as its second; the stars and recent tiles of the menu kept to give back after.
  evalJs(S, `(async () => { const { demoModel } = await import('./src/demo.js'), m = demoModel();
    m.sections.splice(1, 0, { id: '${SID}', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks: [] });
    window.__j14start = JSON.stringify(m); window.__j14store = JSON.stringify(Object.entries(localStorage)); return 1; })()`);
  // The pointer goes to the top bar before any key, off every section, and stays there until the pointer rows.
  const barAt = evalJs(S, `(() => { const r = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([r.left + 40, r.top + r.height / 2]); })()`);
  mouse(S, 'move', barAt[0], barAt[1]); await pause(150);
  await load();
  const start = read();
  const row = (name, ok, detail) => add(name, !!ok, detail);

  // The Text's journey, keys only.
  const shown = await press('Alt+Shift+e', 250);
  let tabs = 0, at = shown;
  while (at.focus !== 'sc:add-block' && tabs < 16) { at = await press('Tab', 80); tabs++; }
  const opened = await press('Enter', 250);
  const typedName = await type('Text');
  const added = await press('Enter', 400);
  const open = await press('Enter', 250);
  cdp(S, { op: 'presses', keys: keys(WORDS) }); await pause(900);
  const typed = read();
  const esc = await press('Escape', 350);
  const undo1 = await press('Meta+z', 400);
  const undo2 = await press('Meta+z', 400);
  const id = added.block?.id;
  row('the demo with a blank section across the canvas middle, nothing selected, no chrome', start.mid && start.count === 0 && !start.anySelected && !start.chrome, JSON.stringify(start));
  row('Alt+Shift+E shows its chrome, Edit Section focused', shown.chrome && shown.focus === 'sc:edit', JSON.stringify(shown));
  row('Tab reaches Add Block', at.focus === 'sc:add-block' && at.chrome, `no key path from Edit Section to Add Block in ${tabs} Tabs: ${JSON.stringify(at)}`);
  row('Enter opens Add Block, Search focused', opened.menu && opened.focus === 'menu:search', JSON.stringify(opened));
  row("'Text' typed in Search: the Text tile first", typedName.search === 'Text' && typedName.first === 'Text', JSON.stringify(typedName));
  row('Enter adds a Text, the menu closed, the new block focused and selected', added.count === 1 && added.block?.type === 'text' && !added.menu && added.selected && added.focus === 'frame:' + id, JSON.stringify(added));
  row('Enter opens its text', open.editing && open.bar && open.selected, `no key path into the new Text: ${JSON.stringify(open)}`);
  row('the typed words wrap twice and the end row grows', typed.lines >= 3 && typed.text > 0 && typed.block && typed.block.d[2] > added.block.d[2] && typed.block.d[0] === added.block.d[0], JSON.stringify({ added: added.block, typed: typed.block, lines: typed.lines }));
  row("no other block's area changes", typed.others === start.others && esc.others === start.others, 'other blocks moved');
  row('Escape closes the edit, the block selected', !esc.editing && !esc.bar && esc.selected && esc.text === typed.text, JSON.stringify(esc));
  row('Cmd+Z takes the typing back in one step, the block kept', undo1.count === 1 && undo1.text === 0 && undo1.block?.id === id, JSON.stringify(undo1));
  row('a second Cmd+Z takes the block back', undo2.count === 0 && undo2.others === start.others && JSON.stringify(undo2.rows) === JSON.stringify(start.rows), JSON.stringify(undo2));

  // Every other tile by its name and Enter, from the menu opened by the same keys.
  const keyed = {};
  // The tiles as the menu draws them with no search: opened once by the keys, read, and closed with Escape.
  await load();
  browser(S, 'press', 'Alt+Shift+e'); await pause(250);
  cdp(S, { op: 'presses', keys: Array(tabs).fill('Tab') }); await pause(120);
  browser(S, 'press', 'Enter'); await pause(250);
  const tiles = evalJs(S, `(() => JSON.stringify([...new Set([...document.querySelectorAll('#add-block-menu button[data-add]')].map((b) => b.dataset.add))]))()`).filter((n) => n !== 'Text');
  browser(S, 'press', 'Escape'); await pause(200);
  row('Add Block shows at least 30 tiles besides Text', tiles.length >= 30, JSON.stringify(tiles));
  const openByKeys = async () => {
    await load();
    browser(S, 'press', 'Alt+Shift+e'); await pause(250);
    cdp(S, { op: 'presses', keys: Array(tabs).fill('Tab') }); await pause(100);
    browser(S, 'press', 'Enter'); await pause(250);
  };
  for (const name of tiles) {
    await openByKeys();
    const menu = read();
    cdp(S, { op: 'presses', keys: keys(name) }); await pause(200);
    keyed[name] = { menu, got: await press('Enter', 350) };
  }
  const keysEnd = read().pd;
  row('no pointer press while the keys ran', keysEnd === 0, `pointerdowns: ${keysEnd}`);

  // The pointer paths, after the keys: the same words typed after a real double-click on a Text added the same way.
  await openByKeys();
  await type('Text', 150);
  const padded = await press('Enter', 400);
  evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, s = fe.model.sections.find((x) => x.id === '${SID}'); d.querySelectorAll('#j14-dbl').forEach((x) => x.removeAttribute('id')); const el = s?.blocks[0] && d.querySelector('.fe-block[data-block-id="' + s.blocks[0].id + '"]'); if (el) el.id = 'j14-dbl'; return 1; })()`);
  browser(S, 'frame', '#site-frame'); browser(S, 'dblclick', '#j14-dbl'); browser(S, 'frame', 'main'); await pause(400);
  const pOpen = read();
  cdp(S, { op: 'presses', keys: keys(WORDS) }); await pause(900);
  const pTyped = read();
  const pEsc = await press('Escape', 350);
  browser(S, 'press', 'Escape'); await pause(200);
  row('the pointer path: a double-click opens the same new Text', padded.block?.type === 'text' && pOpen.editing, JSON.stringify(pOpen));
  const same = (k, p) => !!k?.block && !!p?.block && JSON.stringify([k.block.d, k.block.m, k.rows]) === JSON.stringify([p.block.d, p.block.m, p.rows]);
  row('typed by the keys, the Text has the area and section rows the double-click path gives, open and after Escape', same(typed, pTyped) && same(esc, pEsc) && typed.lines === pTyped.lines,
    JSON.stringify({ keys: [typed.block, typed.rows, typed.text, typed.lines, esc.block, esc.rows], pointer: [pTyped.block, pTyped.rows, pTyped.text, pTyped.lines, pTyped.focus, pEsc.block, pEsc.rows] }));

  // Each tile pressed with the pointer, from the menu opened by the same keys: where a real press lands it.
  let presses = 0;
  for (const name of tiles) {
    await openByKeys();
    const c = evalJs(S, `(() => { const b = [...document.querySelectorAll('#add-block-menu button[data-add="${name}"]')].pop(); if (!b) return JSON.stringify(null); b.scrollIntoView({ block: 'center' });
      const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, hit = document.elementFromPoint(x, y); return JSON.stringify(hit && b.contains(hit) ? [x, y] : null); })()`);
    let got = null;
    if (c) { mouse(S, 'move', c[0], c[1]); await pause(40); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(30); mouse(S, 'up', c[0], c[1]); await pause(350); presses++; got = read(); }
    const k = keyed[name]?.got, kMenu = keyed[name]?.menu;
    const ok = !!got?.block && !!k?.block && kMenu?.menu && kMenu.focus === 'menu:search' && !k.menu && k.count === 1 && k.selected && k.focus === 'frame:' + k.block.id
      && k.block.type === got.block.type && k.block.label === got.block.label && JSON.stringify([k.block.d, k.block.m, k.rows]) === JSON.stringify([got.block.d, got.block.m, got.rows]) && k.others === start.others;
    row(`${name}: added by its name and Enter, landing as a press on its tile does`, ok, `${c ? '' : 'no tile to press; '}${k?.block ? '' : 'no key path: nothing added by its name and Enter; '}${JSON.stringify({ keys: k && { block: k.block, rows: k.rows, focus: k.focus, menu: k.menu }, press: got && { block: got.block, rows: got.rows } })}`);
  }
  // The watcher saw the presses: a run with a pointerdown in the key rows would have been caught.
  const end = read().pd;
  row('the watcher counted every tile press and the double-click', presses === tiles.length && end - keysEnd >= presses + 2, `presses ${presses} of ${tiles.length}, pointerdowns after the keys: ${end - keysEnd}`);
  evalJs(S, `(() => { fe.select(null); removeEventListener('pointerdown', window.__j14bump, true); window.__j14pd = null; localStorage.clear(); for (const [k, v] of JSON.parse(window.__j14store || '[]')) localStorage.setItem(k, v); return 1; })()`);
}
