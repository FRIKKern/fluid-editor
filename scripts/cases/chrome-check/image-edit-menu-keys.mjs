// An Image's Edit menu by keys (IMAGEEDITOR.json's Edit with AI, Reshoot, Edit image; the keys are ours, the oracle's were
// not read). Scout 4 found Enter on Edit opening the menu with the focus left on Edit; the next ArrowDown closed it, dropped the
// focus to <body> and moved the selected picture down a row, one undo step. Here, at 1440 by 900 and 390 by 844, with real key
// presses from Edit: Enter opens the menu with the focus on its first item that can be used (Edit image: the two AI rows are not
// built); every arrow, Home, End, Delete and Backspace keep the focus in the menu, the picture where it was and the undo
// history as it was; Escape closes it with the focus back on Edit, with its ring; ArrowDown on Edit opens it too, and Tab
// out of it goes back to Edit. Edit says it opens a menu and whether it is open.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = () => evalJs(S, `(() => { const P = document.getElementById('block-panel'), pop = document.getElementById('shape-pop'), a = document.activeElement, ed = P.querySelector('[data-image-act="edit"]');
    const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[data-block-id="pic"]'), r = el?.getBoundingClientRect();
    const b = fe.model.sections[0].blocks.find((x) => x.id === 'pic');
    return JSON.stringify({ open: !pop.hidden && pop.classList.contains('is-editmenu'), role: pop.getAttribute('role'), focus: a === document.body ? 'body' : a?.matches?.('[data-image-edit]') ? 'edit image' : a === ed ? 'edit' : pop.contains(a) ? 'menu:' + a.textContent.trim() : (a?.id || a?.className || a?.tagName || ''),
      ring: !!a && a !== document.body && a.matches(':focus-visible'), expanded: ed?.getAttribute('aria-expanded') ?? null, haspopup: ed?.getAttribute('aria-haspopup') ?? null,
      area: JSON.stringify(b?.layout?.[fe.bp]?.area), top: r ? Math.round(r.top) : null, undo: fe.undoDepth, sel: fe.sel?.bid ?? null }); })()`);
  const key = async (k, ms = 200) => { browser(S, 'press', k); await pause(ms); };
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `image edit menu keys ${w}`;
    viewport(S, w, h); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); waitFor(S, '(() => !!window.fe)()', 20); await pause(600);
    // One Image with a picture (a 400 by 300 canvas, two colours), selected, its Edit panel open on Content.
    evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
      const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#c04030'; g.fillRect(0, 0, 200, 300); g.fillStyle = '#3040c0'; g.fillRect(200, 0, 200, 300);
      const pic = { id: 'pic', type: 'image', src: c.toDataURL(), aspect: 0.75, filename: 'two.png', layout: { desktop: { area: [2, 3, 10, 12], z: 1 }, mobile: { area: [2, 2, 10, 8], z: 1 } } };
      fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"});
      fe.load({ version: 1, title: 'Keys', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 16, mobile: 16 }, blocks: [pic] }] }); await sleep(300);
      fe.select('s', 'pic'); await sleep(250);
      document.querySelector('#block-toolbar [data-tb="edit"]')?.click(); await sleep(300);
      document.querySelector('#block-panel [data-btab="Content"]')?.click(); await sleep(200);
      const ed = document.querySelector('#block-panel [data-image-act="edit"]'); ed?.scrollIntoView({ block: 'nearest' }); return 1; })()`);
    await pause(200);
    // The focus reaches Edit by Shift+Tab from Download, so the browser counts it a keyboard focus.
    evalJs(S, `(() => { document.querySelector('#block-panel [data-image-act="download"]')?.focus(); return 1; })()`);
    await key('Shift+Tab', 150);
    const start = read();
    await key('Enter', 250);
    const opened = read();
    add(`${N}: Edit says it opens a menu, and is focused with its ring`, start.focus === 'edit' && start.ring && start.haspopup === 'menu' && start.expanded === 'false' && start.sel === 'pic', JSON.stringify(start));
    add(`${N}: Enter on Edit opens the menu with the focus on Edit image, and Edit says it is open`, opened.open && opened.role === 'menu' && opened.focus === 'edit image' && opened.ring && opened.expanded === 'true', JSON.stringify(opened));
    const steps = [];
    for (const k of ['ArrowDown', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Delete', 'Backspace']) { await key(k, 150); steps.push([k, read()]); }
    const held = steps.every(([, r]) => r.open && r.focus === 'edit image');
    const still = steps.every(([, r]) => r.area === start.area && r.top === start.top && r.undo === start.undo && r.sel === 'pic');
    add(`${N}: arrows, Home, End, Delete and Backspace keep the focus in the open menu`, held, JSON.stringify(steps.filter(([, r]) => !(r.open && r.focus === 'edit image'))));
    add(`${N}: no key in the menu moves the picture or adds an undo step`, still, JSON.stringify({ start: [start.area, start.top, start.undo], steps: steps.map(([k, r]) => [k, r.area, r.top, r.undo, r.sel]) }));
    await key('Escape', 250);
    const esc = read();
    add(`${N}: Escape closes the menu with the focus back on Edit, with its ring, the picture where it was`, !esc.open && esc.focus === 'edit' && esc.ring && esc.expanded === 'false' && esc.area === start.area && esc.top === start.top && esc.undo === start.undo && esc.sel === 'pic', JSON.stringify(esc));
    await key('ArrowDown', 250);
    const down = read();
    add(`${N}: ArrowDown on Edit opens the menu on Edit image and leaves the picture`, down.open && down.focus === 'edit image' && down.area === start.area && down.top === start.top && down.undo === start.undo, JSON.stringify(down));
    await key('Tab', 250);
    const tab = read();
    add(`${N}: Tab out of the menu closes it with the focus back on Edit`, !tab.open && tab.focus === 'edit' && tab.area === start.area && tab.undo === start.undo, JSON.stringify(tab));
    // Enter on Edit image opens the image editor with the focus inside it; Escape there gives it back to Edit.
    await key('Enter', 250); await key('Enter', 1200);
    const ie = evalJs(S, `(() => { const E = document.getElementById('image-editor'), a = document.activeElement; return JSON.stringify({ open: !!E && !E.hidden, inside: !!E && E.contains(a), focus: a?.getAttribute?.('aria-label') || a?.className || a?.tagName || '' }); })()`);
    await key('Escape', 600);
    const back = read();
    add(`${N}: Enter on Edit image opens the image editor with the focus inside it`, ie.open && ie.inside, JSON.stringify(ie));
    add(`${N}: Escape from the image editor gives the focus back to Edit, the picture where it was`, back.focus === 'edit' && back.area === start.area && back.top === start.top && back.undo === start.undo, JSON.stringify(back));
  }
  evalJs(S, `(() => { localStorage.clear(); return 1; })()`);
};
