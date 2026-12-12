// Scout 7 (2026-12-11, main 8488a534) found three key faults in the reopen bar, Page Settings and the block menu. Each row
// below failed on train 4 (74f788ee) before the fix; ours, not read on the oracle. Real key presses (and a real right
// press) at 1440 by 900 and at 390 by 844, where the editor opens in Mobile View (view-fit.js).
//   slice 1   Restore or Discard on the reopened-draft bar, by Tab and Enter, leaves the focus on Save when Save is shown
//             and can be pressed (after Restore), else on the Pages button (after Discard), never on <body> (draft-keep.js).
//   slice 4   Page Settings refuses a Title another listed page has ("About"), with Rename Page's words under Title, the
//             dialog kept open with the focus in Title and the page's name unchanged; emptied, train 4's "A page needs a
//             name" still comes; a free Title then saves
//             (page-settings.js close, nameTaken and takenNote in page-list.js).
//   slice 12  With the block menu opened by a right press, ArrowDown (ArrowUp) moves the focus to its first (last) item and
//             moves no block; ArrowLeft and ArrowRight with the focus outside the open menu move no block; Escape then gives
//             the focus back to the block (menu-keys.js watch).
// Scout 10 (2026-12-12, main 5ed44bc3) found two more in Pages; each row failed on that main:
//   slice 5   Delete on a made page's row asks "Remove <title>?" with the focus on Cancel; Tab, Shift+Tab and the side
//             arrows go between Cancel and Remove and never close the menu, Escape goes back to the row with the menu
//             open and the page kept, and the question says the removal can't be undone. Tab to Remove and Enter
//             remove it (page-list.js).
//   slice 12  Removing the page being edited, by keys, opens the demo with the focus on the Pages button (a ring) and a line
//             saying "Removed <title>. The demo page is open." (page-list.js sayRemoved), not on <body> with no words.
// shot(name), when a local runner hands one, takes a screenshot at that step; chrome-check hands none.
import { BASE } from '../../lib/base.mjs';

const J = JSON.stringify;
const DRAFT_PAGE = 'menus-scout7';
const DRAFT_KEY = `fluid-editor:model:v2:${DRAFT_PAGE}`;
// Where the focus is in the shell, and what Save looks like now.
const FOCUS = `(() => { const a = document.activeElement, f = document.getElementById('site-frame'), save = document.getElementById('save');
  return JSON.stringify({ id: a?.id || '', tag: a?.tagName || '', body: !a || a === document.body, canvas: a === f, text: (a?.textContent || '').trim().slice(0, 40),
    saveShown: !!save && !save.disabled && save.getClientRects().length > 0, bar: !!document.querySelector('.draft-bar'), draft: localStorage.getItem(${J(`${DRAFT_KEY}:draft`)}) !== null }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, add, shot }) => {
  const act = (...a) => { try { browser(S, ...a); } catch {} }; // a missing control is a red row, not a stopped check
  const key = async (k, ms = 150) => { act('press', k); await pause(ms); };
  const read = () => evalJs(S, FOCUS);
  const snap = (name) => { try { shot?.(name); } catch {} };
  const fresh = () => evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return 1; })()`);

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `menus scout 7 ${w}`;
    viewport(S, w, h);

    // Slice 1: a page kept with a draft beside it; the bar offers it on open. Tab to the bar's button, then Enter.
    const draftOpen = async () => {
      goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe)()', 20); fresh();
      evalJs(S, `(() => {
        const layout = (area) => ({ area, z: 1, justify: 'flex-start', align: 'flex-start' });
        const shape = { id: 'kept', type: 'shape', fill: '#ddd', layout: { desktop: layout([2, 4, 5, 12]), mobile: layout([2, 2, 5, 10]) } };
        const model = { version: 1, title: 'Menus scout 7', header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 10, mobile: 10 }, blocks: [shape] }] };
        localStorage.setItem(${J(DRAFT_KEY)}, JSON.stringify(model));
        shape.fill = '#acf';
        localStorage.setItem(${J(`${DRAFT_KEY}:draft`)}, JSON.stringify({ model }));
        return 1; })()`);
      goto(S, `${BASE}/index.html?replay&page=${DRAFT_PAGE}`);
      waitFor(S, '(() => !!window.fe && !!document.querySelector(".draft-bar button"))()', 20); await pause(500);
    };
    const tabTo = async (label) => {
      evalJs(S, `(() => { document.activeElement?.blur?.(); window.scrollTo(0, 0); return 1; })()`);
      let at = read(), n = 0;
      for (; n < 60 && !(at.tag === 'BUTTON' && at.text === label && !at.id); n++) { await key('Tab', 50); at = read(); }
      return { tabs: n, on: at.text === label && !at.id };
    };
    await draftOpen();
    const toRestore = await tabTo('Restore');
    snap(`s1-${w}-bar`);
    await key('Enter', 500);
    const restored = read();
    snap(`s1-${w}-after-restore`);
    add(`${N}: slice 1, Restore by Tab and Enter leaves the focus on Save (shown, unsaved changes), else on the Pages button, not on <body>`,
      toRestore.on && !restored.bar && !restored.body && restored.id === (restored.saveShown ? 'save' : 'pages-toggle'), J({ toRestore, restored }));

    await draftOpen();
    const toDiscard = await tabTo('Discard');
    await key('Enter', 500);
    const discarded = read();
    snap(`s1-${w}-after-discard`);
    add(`${N}: slice 1, Discard by Tab and Enter leaves the focus on the Pages button (Save is not on), not on <body>, and drops the draft`,
      toDiscard.on && !discarded.bar && !discarded.draft && !discarded.saveShown && discarded.id === 'pages-toggle', J({ toDiscard, discarded }));

    // Slice 4: the demo page; Pages, ArrowDown to Page Settings, Enter, type About over the Title, Enter.
    goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.querySelector(".fe-block"))()', 20); fresh();
    goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.querySelector(".fe-block"))()', 20); await pause(800);
    const before = evalJs(S, `(() => fe.model.title || '')()`);
    evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`);
    await key('Enter', 300);
    for (let i = 0; i < 40 && !evalJs(S, `(() => !!document.activeElement?.hasAttribute?.('data-settings'))()`); i++) await key('ArrowDown', 50);
    await key('Enter', 400);
    const DIALOG = `(() => { const host = document.querySelector('.page-settings'), t = host?.querySelector('.ps-title'), a = document.activeElement;
      return JSON.stringify({ open: !!host, inTitle: !!t && a === t, value: t?.value ?? null, invalid: t?.getAttribute('aria-invalid') || '', note: host?.querySelector('.ps-title-note')?.textContent || '',
        title: fe.model.title || '', name: document.querySelector('#pages-toggle .page-name-text')?.textContent || '', focus: a?.id || a?.className || '' }); })()`;
    const opened = evalJs(S, DIALOG);
    for (const k of ['Shift+A', 'b', 'o', 'u', 't']) await key(k, 40);
    await key('Enter', 400);
    const refused = evalJs(S, DIALOG);
    snap(`s4-${w}-refused`);
    // Emptied, train 4's own words still come; then a free Title saves, with the focus back on the Pages button.
    evalJs(S, `(() => { document.querySelector('.page-settings .ps-title')?.select(); return 1; })()`);
    await key('Backspace', 60); await key('Enter', 300);
    const emptied = evalJs(S, DIALOG);
    snap(`s4-${w}-emptied`);
    evalJs(S, `(() => { document.querySelector('.page-settings .ps-title')?.select(); return 1; })()`);
    for (const k of ['Shift+O', 'u', 'r', 'Space', 's', 't', 'o', 'r', 'y']) await key(k, 40);
    await key('Enter', 400);
    const saved = evalJs(S, DIALOG);
    add(`${N}: slice 4, Page Settings refuses a Title another page has ("About") with "There is already a page called About", the dialog open, the focus in Title, the name unchanged; emptied it says "A page needs a name"; a free Title then saves`,
      opened.open && opened.inTitle && refused.open && refused.inTitle && refused.value === 'About' && refused.invalid === 'true' && refused.note === 'There is already a page called About'
        && refused.title === before && emptied.open && emptied.inTitle && emptied.value === '' && emptied.note === 'A page needs a name' && emptied.title === before && !saved.open && saved.title === 'Our story' && saved.focus === 'pages-toggle', J({ before, opened, refused, emptied, saved }));

    // Slice 12: a real right press on a block of the first section; then the arrows.
    goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.querySelector(".fe-block"))()', 20); fresh();
    goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.querySelector(".fe-block"))()', 20); await pause(800);
    const MENU = (bid) => `(() => { const m = document.getElementById('context-menu'), a = document.activeElement, items = [...m.querySelectorAll('[role="menuitem"]')].filter((b) => !b.disabled);
      const f = document.getElementById('site-frame'), d = f.contentDocument, view = fe.bp, b = fe.model.sections.flatMap((s) => s.blocks).find((x) => x.id === ${J(bid)});
      return JSON.stringify({ open: !m.hidden, at: items.indexOf(a), n: items.length, inMenu: m.contains(a), area: JSON.stringify(b?.layout?.[view]?.area), block: a === f && d.activeElement?.dataset?.blockId || null, sel: fe.sel?.bid ?? null }); })()`;
    const target = evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, view = fe.bp, s = fe.model.sections.find((x) => d.querySelector('section[data-section-id="' + x.id + '"]')?.getClientRects().length && x.blocks.some((b) => b.layout?.[view]?.area && !b.layout[view].hidden));
      const b = s && (s.blocks.find((x) => x.type === 'button' && x.layout?.[view]?.area && !x.layout[view].hidden) || s.blocks.find((x) => x.layout?.[view]?.area && !x.layout[view].hidden));
      const el = b && d.querySelector('.fe-block[data-block-id="' + b.id + '"]');
      if (!el) return JSON.stringify(null);
      el.scrollIntoView({ block: 'center', behavior: 'instant' });
      const fr = f.getBoundingClientRect(), r = el.getBoundingClientRect();
      return JSON.stringify({ sid: s.id, bid: b.id, type: b.type, x: Math.round(fr.left + r.left + r.width / 2), y: Math.round(fr.top + r.top + Math.min(r.height / 2, 12)) }); })()`);
    let first = null, round = null, sides = null, last = null, esc = null, start = null;
    const rightPress = async () => {
      mouse(S, 'move', target.x, target.y); await pause(40);
      mouse(S, 'down', target.x, target.y, { button: 'right', buttons: 2 }); await pause(40);
      mouse(S, 'up', target.x, target.y, { button: 'right' }); await pause(300);
    };
    if (target) {
      await pause(300);
      await rightPress();
      start = evalJs(S, MENU(target.bid));
      // Each side key read on its own: on train 4 ArrowRight then ArrowLeft moved the block there and back.
      await key('ArrowRight', 120);
      const right = evalJs(S, MENU(target.bid));
      await key('ArrowLeft', 120); await key('ArrowLeft', 120);
      sides = { ...evalJs(S, MENU(target.bid)), afterRight: right.area, rightOpen: right.open, rightInMenu: right.inMenu };
      await key('ArrowDown', 200);
      first = evalJs(S, MENU(target.bid));
      snap(`s12-${w}-arrowdown`);
      for (let i = 0; i < 5; i++) await key('ArrowDown', 60);
      round = evalJs(S, MENU(target.bid));
      await key('Escape', 300);
      esc = evalJs(S, MENU(target.bid));
      await rightPress();
      await key('ArrowUp', 200);
      last = evalJs(S, MENU(target.bid));
      await key('Escape', 300);
    }
    add(`${N}: slice 12, after a right press on a block, ArrowDown moves the focus to the menu's first item and moves no block; five more stay in the menu`,
      !!target && start.open && !start.inMenu && first.open && first.inMenu && first.at === 0 && first.area === start.area && round.open && round.inMenu && round.at === 5 % round.n && round.area === start.area,
      J({ target, start, first, round }));
    add(`${N}: slice 12, ArrowLeft and ArrowRight with the block menu open and the focus outside it move no block, and the menu stays open`,
      !!target && start.open && sides.rightOpen && !sides.rightInMenu && sides.afterRight === start.area && sides.open && !sides.inMenu && sides.area === start.area, J({ target, start, sides }));
    add(`${N}: slice 12, after a right press, ArrowUp moves the focus to the menu's last item; Escape after the arrows gives the focus back to the block`,
      !!target && last.open && last.inMenu && last.at === last.n - 1 && last.area === start.area && !esc.open && esc.block === target.bid, J({ target, last, esc }));

    // Scout 10's slices 5 and 12: two made pages kept in this browser, the editor on the demo, Pages opened by keys.
    const MADE = [{ name: 'scout-ten-a', title: 'Scout ten A' }, { name: 'scout-ten-b', title: 'Scout ten B' }];
    const madeOpen = async (page = '') => {
      goto(S, `${BASE}/index.html?replay`); waitFor(S, '(() => !!window.fe)()', 20); fresh();
      evalJs(S, `(() => {
        const model = { version: 1, title: '', header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 4, mobile: 4 }, blocks: [] }] };
        for (const p of ${J(MADE)}) localStorage.setItem('fluid-editor:model:v2:' + p.name, JSON.stringify({ ...model, title: p.title }));
        localStorage.setItem('fluid-editor:pages:v1', ${J(J(MADE))});
        return 1; })()`);
      goto(S, `${BASE}/index.html${page ? `?page=${page}` : ''}`);
      waitFor(S, `(() => !!window.fe && !!document.querySelector('.page-name') && location.search === ${J(page ? `?page=${page}` : '')})()`, 20); await pause(600);
      evalJs(S, `(() => { document.getElementById('pages-toggle').focus(); return 1; })()`);
      await key('Enter', 300);
    };
    const PAGES = `(() => { const l = document.getElementById('page-list'), a = document.activeElement, row = a?.closest?.('.pl-page');
      const q = l.querySelector('[data-remove-no]')?.closest('.pl-page'), words = q?.querySelector('.pl-title');
      return JSON.stringify({ open: !l.hidden, row: row?.dataset?.page ?? null, on: a?.hasAttribute?.('data-remove-yes') ? 'remove' : a?.hasAttribute?.('data-remove-no') ? 'cancel' : a?.id || a?.className || a?.tagName || '',
        body: !a || a === document.body, ring: !!a && a !== document.body && (a.matches(':focus-visible') || getComputedStyle(a, '::after').borderTopWidth === '2px'), asking: q?.dataset?.page ?? null, words: words?.textContent || '', described: document.getElementById(a?.getAttribute?.('aria-describedby') || '')?.textContent || '',
        made: JSON.parse(localStorage.getItem('fluid-editor:pages:v1') || '[]').map((p) => p.name), search: location.search,
        note: document.querySelector('.pl-removed-note')?.textContent || '', noteRole: document.querySelector('.pl-removed-note')?.getAttribute('role') || '',
        noteBox: (() => { const r = document.querySelector('.pl-removed-note')?.getBoundingClientRect(); return r ? [Math.round(r.left), Math.round(r.right), innerWidth] : null; })() }); })()`;
    const pages = () => evalJs(S, PAGES);
    const toRow = async (name) => { for (let i = 0; i < 30 && pages().row !== name; i++) await key('ArrowDown', 50); };

    // Slice 5: Delete asks; Tab, Shift+Tab, ArrowRight, ArrowLeft stay in the question; Escape goes back to the row.
    await madeOpen();
    await toRow('scout-ten-a');
    await key('Delete', 250);
    const asked = pages();
    snap(`s10-5-${w}-asked`);
    await key('Tab', 120); const tab1 = pages();
    await key('Tab', 120); const tab2 = pages();
    await key('Shift+Tab', 120); const back1 = pages();
    await key('ArrowRight', 120); const right1 = pages();
    await key('ArrowLeft', 120); const left1 = pages();
    add(`${N}: scout 10 slice 5, Delete on a made page asks with the focus on Cancel; Tab, Shift+Tab and the side arrows go between Cancel and Remove and keep Pages open`,
      asked.open && asked.asking === 'scout-ten-a' && asked.on === 'cancel' && [tab1, tab2, back1, right1, left1].map((r) => r.open && r.asking === 'scout-ten-a' && r.on).join() === 'remove,cancel,remove,cancel,remove',
      J({ asked, tab1, tab2, back1, right1, left1 }));
    add(`${N}: scout 10 slice 5, the remove question says the page can't be undone, and both its buttons are described by it`,
      /^Remove Scout ten A\?/.test(asked.words) && asked.words.includes("This can't be undone.") && asked.described === asked.words && left1.described === asked.words, J({ asked, left1 }));
    await key('Escape', 250);
    const escaped = pages();
    snap(`s10-5-${w}-escaped`);
    add(`${N}: scout 10 slice 5, Escape in the remove question goes back to the page's row, Pages still open and the page kept`,
      escaped.open && escaped.asking === null && escaped.row === 'scout-ten-a' && escaped.made.join() === 'scout-ten-a,scout-ten-b', J({ escaped }));
    // Delete again, Tab to Remove, Enter: the page goes, Pages stays open with the focus on a row.
    await key('Delete', 250); await key('Tab', 120);
    const onRemove = pages();
    await key('Enter', 400);
    const gone = pages();
    snap(`s10-5-${w}-removed`);
    add(`${N}: scout 10 slice 5, Delete, Tab to Remove and Enter remove the made page by keys; Pages stays open with the focus on a row`,
      onRemove.on === 'remove' && gone.open && !gone.body && gone.row !== null && gone.made.join() === 'scout-ten-b', J({ onRemove, gone }));

    // Slice 12: the page being edited, removed by keys; the demo opens with the focus on Pages and a line saying so.
    await madeOpen('scout-ten-b');
    const onOpen = pages();
    await key('Delete', 250); await key('Tab', 120); await key('Enter', 300);
    try { waitFor(S, `(() => !!window.fe && !!document.querySelector('.page-name') && location.search === '' && !!document.querySelector('.pl-removed-note')?.textContent)()`, 20); } catch {}
    await pause(400);
    const after = pages();
    snap(`s10-12-${w}-after`);
    add(`${N}: scout 10 slice 12, removing the page being edited by keys opens the demo with the focus on the Pages button, with a ring, and a status line "Removed Scout ten B. The demo page is open." inside the window`,
      onOpen.row === 'scout-ten-b' && after.search === '' && after.on === 'pages-toggle' && after.ring && after.note === 'Removed Scout ten B. The demo page is open.' && after.noteRole === 'status'
        && !!after.noteBox && after.noteBox[0] >= 0 && after.noteBox[1] <= after.noteBox[2] && after.made.join() === 'scout-ten-a', J({ onOpen, after }));

    fresh();
  }
  viewport(S, 1600, 1000);
};
