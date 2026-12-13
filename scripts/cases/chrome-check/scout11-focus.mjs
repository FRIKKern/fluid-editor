// Scout 11 (2026-12-12, main 58ce356a) found the focus lost, or a block misnamed, after real key presses and a removal.
// Each row below failed on main before the fix; ours, none read on the oracle. Real keys at 1440 by 900, 390 by 844 and
// 320 by 640 (the editor opens in Mobile View under 768, view-fit.js).
//   slice 2  Escape from a field in Edit Section (Row Count, Fill Screen, Anchor Link), reached by Tab, closes the panel
//            with the focus on the section's Edit Section (or Save, once the section's top is scrolled away), as from a
//            button in it, also after Row Count refused a typed 0; before, it fell to <body> and the next Tab started at the
//            top bar (section-escape.js).
//   slice 4  Removing a made page that isn't open, by keys and by mouse, keeps Pages open with the focus on the row that
//            took its place (the next made page, or New Page) and says "Removed <title>." in a polite status line, inside
//            the window and drawn over the open list; before, it said nothing and the focus went to the list's first row
//            (page-list.js).
//   slice 5  A stand-in block (Quote, Chart, Menu, Newsletter, Summary) is named by its kind when focused, as its pill
//            says; before, a screen reader read "Shape" (block-kind.js, grid-aria.js). At 1440 added by keys from Add
//            Block's search; under 768 Mobile View has no Add Block (scout 11's slice 9), so added by fe.addBlock.
//   slice 6  Enter on Undo for the last step, which disables Undo, gives the focus to Redo (now on), as Redo's last step
//            gives it to Undo; before, it fell to <body> (editor.js).
import { BASE } from '../../lib/base.mjs';

const J = JSON.stringify;
// Where the focus is: <body>, a block in the canvas, or the shell's own control.
const FOCUS = `(() => { const f = document.getElementById('site-frame'), a = document.activeElement, inFrame = a === f, e = inFrame ? f.contentDocument.activeElement : null;
  const block = e?.closest?.('.fe-block');
  return { where: !a || a === document.body ? 'body' : inFrame ? (block ? 'block' : 'canvas') : a.closest('#section-panel') ? 'panel' : a.closest('#section-chrome') ? 'chrome' : a.closest('#page-list') ? 'pages' : a.id || a.tagName,
    sc: a?.dataset?.sc || null, id: a?.id || null, act: a?.dataset?.act || null, block: block?.dataset.blockId || null, label: (inFrame ? e : a)?.getAttribute?.('aria-label') || '',
    panel: !document.getElementById('section-panel').hidden, undo: fe.undoDepth, undoOff: document.getElementById('undo').disabled, redoOff: document.getElementById('redo').disabled, view: fe.bp }; })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const focus = () => read(FOCUS);
  const act = (...a) => { try { browser(S, ...a); } catch {} }; // a missing control is a red row, not a stopped check
  const key = async (k, ms = 150) => { act('press', k); await pause(ms); };
  const start = async () => {
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, `!!window.fe && !!document.getElementById('site-frame').contentDocument.querySelector('.fe-block')`, 20);
    if (read('!!document.querySelector(".draft-bar")')) act('click', '.draft-bar button:last-of-type');
    await pause(400);
  };
  // The first block of the first section focused, no block selected, as Tab into the canvas leaves it.
  const firstBlock = () => read(`(() => { const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[tabindex="0"]');
    fe.select(null); f.contentWindow.scrollTo(0, 0); f.focus(); el.focus({ preventScroll: true }); return { sid: el.closest('section').dataset.sectionId, bid: el.dataset.blockId }; })()`);

  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    const N = `scout11 focus ${w}`;
    viewport(S, w, h);

    // Slice 2: Alt+Shift+E, Enter opens Edit Section; Tab to the field; Escape.
    await start();
    const esc = {};
    for (const field of ['rows', 'fill', 'anchor']) {
      firstBlock(); await pause(150);
      await key('Alt+Shift+e', 200);
      const onEdit = focus();
      await key('Enter', 350);
      let at = focus();
      for (let i = 0; i < 60 && at.act !== field && at.panel; i++) { await key('Tab', 40); at = focus(); }
      await key('Escape', 350);
      const after = focus();
      esc[field] = { onEdit: onEdit.sc, reached: at.act === field, after };
      if (field === 'rows') capture(`s11-2-escape-rows-${w}`);
      if (after.panel) await key('Escape', 250); // never leave the panel open for the next field
    }
    // The same after a refused value: 0 typed in Row Count and Enter say the box keeps its least rows; Escape then.
    firstBlock(); await pause(150);
    await key('Alt+Shift+e', 200); await key('Enter', 350);
    let atRows = focus();
    for (let i = 0; i < 60 && atRows.act !== 'rows' && atRows.panel; i++) { await key('Tab', 40); atRows = focus(); }
    act('fill', '#section-panel input[data-act="rows"]', '0'); await pause(150);
    await key('Enter', 400);
    const refused = { ...focus(), said: read(`document.querySelector('#section-panel .typed-say')?.textContent || ''`) };
    capture(`s11-2-refused-rows-${w}`);
    await key('Escape', 350);
    const afterRefused = focus();
    if (afterRefused.panel) await key('Escape', 250);
    add(`${N}: slice 2, after Row Count refuses 0 (it says so under the box), Escape closes Edit Section with the focus on Edit Section (or Save), not <body>`,
      atRows.act === 'rows' && refused.act === 'rows' && /^Row Count is at least \d+; it stays \d+\.$/.test(refused.said) && !afterRefused.panel && (afterRefused.sc === 'edit' || afterRefused.id === 'save'), J({ refused, afterRefused }));
    add(`${N}: slice 2, Escape from Row Count, Fill Screen and Anchor Link in Edit Section, each reached by Tab, closes it with the focus on Edit Section (or Save), not <body>`,
      Object.values(esc).every((r) => r.onEdit === 'edit' && r.reached && !r.after.panel && (r.after.sc === 'edit' || r.after.id === 'save')), J(esc));

    // Slice 6: one step (a block added with none selected), Undo focused, Enter: Undo greys and the focus goes to Redo.
    await start();
    const added = read(`(() => { fe.load(fe.model); fe.select(null); const sid = fe.model.sections[0].id; fe.addBlock(sid, 'Text', true); return { sid, undo: fe.undoDepth }; })()`);
    await pause(250);
    read(`document.getElementById('undo').focus()`);
    const onUndo = focus();
    await key('Enter', 300);
    const undone = focus();
    capture(`s11-6-last-undo-${w}`);
    add(`${N}: slice 6, Enter on Undo for the last step greys Undo and gives the focus to Redo, not <body>`,
      added.undo === 1 && onUndo.id === 'undo' && undone.undo === 0 && undone.undoOff && !undone.redoOff && undone.id === 'redo', J({ added, onUndo, undone }));

    // Slice 5: stand-ins named by their kind when focused.
    await start();
    const kinds = ['Quote', 'Chart', 'Menu', 'Newsletter', 'Summary'], named = {};
    for (const kind of kinds) {
      let got;
      if (w >= 768) {
        firstBlock(); await pause(150);
        await key('Alt+Shift+e', 200);
        let at = focus();
        for (let i = 0; i < 8 && at.sc !== 'add-block'; i++) { await key('Shift+Tab', 60); at = focus(); }
        await key('Enter', 350);
        act('fill', '#add-block-menu input', kind); await pause(250);
        await key('Enter', 450);
        got = { ...focus(), byKeys: at.sc === 'add-block' };
      } else {
        const bid = read(`(() => { fe.select(null); fe.addBlock(fe.model.sections[0].id, ${J(kind)}, true); return fe.sel?.bid || null; })()`);
        await pause(250);
        read(`(() => { const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="' + ${J(bid)} + '"]'); f.focus(); el?.focus({ preventScroll: true }); return !!el; })()`);
        await pause(150);
        got = focus();
      }
      got.pill = got.block ? read(`document.getElementById('site-frame').contentDocument.querySelector('.fe-label[data-for="' + ${J(got.block)} + '"] .fe-label-tag')?.textContent || ''`) : '';
      got.kind = got.block ? read(`(() => { for (const s of fe.model.sections) for (const b of s.blocks) if (b.id === ${J(got.block)}) return b.type + ':' + (b.label || ''); return ''; })()`) : '';
      named[kind] = got;
    }
    capture(`s11-5-standins-${w}`);
    add(`${N}: slice 5, Quote, Chart, Menu, Newsletter and Summary${w >= 768 ? ' added by keys' : ''} take the focus named by their kind (as their pill), not "Shape"`,
      kinds.every((k) => { const g = named[k]; return g.where === 'block' && g.kind === `shape:${k}` && g.label === k && (w < 768 || (g.byKeys && g.pill === k)); }), J(named));

    // Slice 4: three made pages kept in this browser, the editor on the demo, Pages opened by keys.
    const MADE = [{ name: 's11-a', title: 'Scout eleven A' }, { name: 's11-b', title: 'Scout eleven B' }, { name: 's11-c', title: 'Scout eleven C' }];
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`); waitFor(S, '!!window.fe', 20);
    read(`(() => {
      const model = { version: 1, title: '', header: null, sections: [{ id: 's', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 4, mobile: 4 }, blocks: [] }] };
      for (const p of ${J(MADE)}) localStorage.setItem('fluid-editor:model:v2:' + p.name, JSON.stringify({ ...model, title: p.title }));
      localStorage.setItem('fluid-editor:pages:v1', ${J(J(MADE))}); return 1; })()`);
    goto(S, `${BASE}/index.html`);
    waitFor(S, `!!window.fe && !!document.querySelector('.page-name') && location.search === ''`, 20); await pause(600);
    read(`document.getElementById('pages-toggle').focus()`);
    await key('Enter', 300);
    const PAGES = `(() => { const l = document.getElementById('page-list'), a = document.activeElement, row = a?.closest?.('.pl-page'), n = document.querySelector('.pl-removed-note'), r = n?.getBoundingClientRect();
      return { open: !l.hidden, row: row ? (row.dataset.page || (row.hasAttribute('data-new') ? 'new' : row.className)) : null, on: a?.hasAttribute?.('data-remove-yes') ? 'remove' : a?.hasAttribute?.('data-remove-no') ? 'cancel' : a?.id || a?.tagName || '',
        body: !a || a === document.body, made: JSON.parse(localStorage.getItem('fluid-editor:pages:v1') || '[]').map((p) => p.name), search: location.search,
        asked: l.querySelector('[data-remove-no]')?.closest('.pl-page')?.querySelector('.pl-title')?.textContent || '',
        note: n?.textContent || '', noteRole: n?.getAttribute('role') || '', noteBox: r ? [Math.round(r.left), Math.round(r.right), Math.round(r.bottom), innerWidth, innerHeight] : null,
        noteSeen: !!r && !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.pl-removed-note'),
        noteStyle: n ? (({ maxWidth, marginTop, borderTopWidth }) => [maxWidth, marginTop, borderTopWidth])(getComputedStyle(n)) : null }; })()`;
    const pages = () => read(PAGES);
    let p = pages();
    for (let i = 0; i < 30 && p.row !== 's11-b'; i++) { await key('ArrowDown', 50); p = pages(); }
    await key('Delete', 250);
    const asked = pages();
    await key('Tab', 120);
    const onRemove = pages();
    await key('Enter', 450);
    const byKeys = pages();
    capture(`s11-4-removed-by-keys-${w}`);
    const inside = (q) => !!q.noteBox && q.noteBox[0] >= 0 && q.noteBox[1] <= q.noteBox[3] && q.noteBox[2] <= q.noteBox[4] && q.noteSeen
      && q.noteStyle[0] !== 'none' && q.noteStyle[1] === '0px' && q.noteStyle[2] === '1px'; // inside the window, on top, its whole style read (a border to set it off the list)
    add(`${N}: slice 4, removing a made page that isn't open by keys keeps Pages open with the focus on the row that took its place, and says "Removed Scout eleven B." in a status line inside the window, over the list`,
      asked.asked.includes("This can't be undone.") && onRemove.on === 'remove' && byKeys.open && byKeys.row === 's11-c' && byKeys.search === '' && byKeys.made.join() === 's11-a,s11-c'
        && byKeys.note === 'Removed Scout eleven B.' && byKeys.noteRole === 'status' && inside(byKeys), J({ asked, onRemove, byKeys }));
    // The last made page by mouse: its Remove, then the question's Remove; New Page takes its place.
    act('click', '.pl-page[data-page="s11-c"] [data-remove]'); await pause(250);
    const askedMouse = pages();
    act('click', '.pl-page[data-page="s11-c"] [data-remove-yes]'); await pause(450);
    const byMouse = pages();
    capture(`s11-4-removed-by-mouse-${w}`);
    add(`${N}: slice 4, removing the last made page by mouse keeps Pages open with the focus on New Page, and says "Removed Scout eleven C." in a status line inside the window, over the list`,
      askedMouse.asked.includes("This can't be undone.") && byMouse.open && byMouse.row === 'new' && byMouse.made.join() === 's11-a'
        && byMouse.note === 'Removed Scout eleven C.' && byMouse.noteRole === 'status' && inside(byMouse), J({ askedMouse, byMouse }));
    await key('ArrowDown', 150);
    const moved = pages();
    add(`${N}: slice 4, the removed line goes on the list's next key, so it never covers the row the focus moves to`,
      moved.open && !moved.note && moved.row !== null, J({ moved }));
    read(`(() => { localStorage.removeItem('fluid-editor:pages:v1'); for (const p of ${J(MADE)}) localStorage.removeItem('fluid-editor:model:v2:' + p.name); return 1; })()`);
  }

  // Scout 16 slice 3 (main 8a7a9bc5): the stand-in panels' text boxes (Donation, Pricing Plan, Product, Audio, Menu) set
  // outline: none and showed nothing when focused. At 1440, each kind in a section of its own, Edit, every tab: each text
  // box is reached by a real Tab from the stop before it, and then it (or the grey box it sits in) has a ring of 2 px or
  // more, 3:1 or more against the ground outside it and the box's own (editor-shell.css, after .bp-sp-lf's placeholder).
  viewport(S, 1440, 900);
  await start();
  const KINDS16 = ['Donation', 'Pricing Plan', 'Product', 'Audio', 'Menu'];
  const ids16 = read(`(() => { const o = {}; for (const k of ${J(KINDS16)}) { const sid = fe.addSection(); fe.addBlock(sid, k, true); const s = fe.model.sections.find((x) => x.id === sid); o[k] = [sid, s.blocks.at(-1).id]; } return JSON.stringify(o); })()`);
  const BOXES = '.bp-sp-in, .bp-sp-side input, .bp-sp-corner input, .bp-sp-each input, .bp-sp-code textarea, .bp-sp-lfbox input, .bp-sp-lfbox textarea';
  // The ring on the box or the grey box round it; its colour against the first ground outside it and the box's own.
  const RING = `(() => { const a = document.activeElement, rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number), lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const ratio = (x, y) => { const [p, q] = [lum(x), lum(y)].sort((m, n) => n - m); return Math.round((p + 0.05) / (q + 0.05) * 100) / 100; };
    const ground = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0) return c.slice(0, 3); } return [255, 255, 255]; };
    let best = null;
    for (const e of [a, a.closest('.bp-sp-lfbox, .bp-sp-code, .bp-sp-each')].filter(Boolean)) {
      const c = getComputedStyle(e), w = c.outlineStyle === 'none' ? 0 : parseFloat(c.outlineWidth), sh = /(rgba?\\([^)]*\\))\\s+0px\\s+0px\\s+0px\\s+([\\d.]+)px/.exec(c.boxShadow);
      const ring = w >= 2 ? { by: 'outline', w, color: rgb(c.outlineColor).slice(0, 3) } : sh && parseFloat(sh[2]) >= 2 ? { by: 'shadow', w: parseFloat(sh[2]), color: rgb(sh[1]).slice(0, 3) } : null;
      if (ring) { best = { ...ring, on: e === a ? 'box' : 'wrap', out: ratio(ring.color, ground(e.parentElement)), own: ratio(ring.color, ground(e)) }; break; }
    }
    return { label: a.getAttribute('aria-label') || a.id || a.tagName, ring: best }; })()`;
  const reached = [], missed = [];
  for (const kind of KINDS16) {
    const tabs = read(`(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), p = document.getElementById('block-panel'), id = ${J(ids16[kind])};
      if (!p.hidden) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await wait(200); }
      fe.select(id[0], id[1]); await wait(300);
      document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="' + id[1] + '"]')?.scrollIntoView({ block: 'center' }); await wait(200);
      document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await wait(500);
      return JSON.stringify(!p.hidden && p.dataset.bid === id[1] ? [...p.querySelectorAll('[data-btab]')].map((t) => t.dataset.btab) : null); })()`);
    if (!tabs) { missed.push(`${kind}: no panel`); continue; }
    for (const tab of tabs.length ? tabs : [null]) {
      if (tab) { read(`(async () => { document.querySelector('#block-panel [data-btab="' + ${J(tab)} + '"]').click(); await new Promise((r) => setTimeout(r, 350)); return 1; })()`); }
      const n = read(`[...document.querySelectorAll('#block-panel :is(${BOXES})')].filter((e) => e.getClientRects().length && !e.disabled && !e.readOnly).length`);
      for (let i = 0; i < n; i++) {
        // The stop before the box, by the panel's own Tab order (tabindex >= 0, shown, not disabled), takes the focus; then a real Tab.
        const prep = read(`(() => { const p = document.getElementById('block-panel'), boxes = [...p.querySelectorAll(':is(${BOXES})')].filter((e) => e.getClientRects().length && !e.disabled && !e.readOnly), t = boxes[${i}];
          const stops = [...p.querySelectorAll('a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]')].filter((e) => e.tabIndex >= 0 && !e.disabled && e.getClientRects().length);
          const before = stops[stops.indexOf(t) - 1]; t.scrollIntoView({ block: 'center' }); (before || t).focus({ preventScroll: true });
          t.dataset.s16 = '1'; return JSON.stringify({ label: t.getAttribute('aria-label') || t.id || t.tagName, before: !!before }); })()`);
        await key('Tab', 150);
        const at = { ...read(RING), there: read(`document.activeElement?.dataset?.s16 === '1'`) };
        read(`(() => { document.querySelectorAll('[data-s16]').forEach((e) => delete e.dataset.s16); return 1; })()`);
        const row = `${kind}${tab ? ' ▸ ' + tab : ''} ▸ ${prep.label}`;
        if (prep.before && at.there && at.ring && at.ring.out >= 3 && at.ring.own >= 3) reached.push(row);
        else missed.push(`${row}: ${J({ before: prep.before, there: at.there, ring: at.ring })}`);
        if (i === 0) capture(`s16-3-${kind.replace(/\W/g, '').toLowerCase()}-${(tab || 'panel').replace(/\W/g, '').toLowerCase()}`);
      }
    }
  }
  add(`scout16 focus 1440: slice 3, each stand-in text box (Donation, Pricing Plan, Product, Audio, Menu) reached by Tab shows a ring of 2 px or more, 3:1 against the ground outside it and its own`,
    reached.length >= 8 && !missed.length, `${reached.length} ringed: ${reached.join(' | ')}; missed: ${missed.slice(0, 6).join(' | ')}`);
  viewport(S, 1600, 1000);
};
