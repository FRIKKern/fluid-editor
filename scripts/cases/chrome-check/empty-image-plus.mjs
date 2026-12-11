// The + on a new Image opens the file picker the Image panel's Add an Image opens (scout 4 slice 4: the + looked pressable
// and was only a drawing; the About starter opens with this empty Image). Real pointer presses and real keys, 1440 and
// 390 wide (Mobile View below 768): Tab reaches the +, its focus ring shows, a press or Enter or Space opens an
// <input type="file" accept="image/*"> while the press is still the page's user activation (the browser opens a picker
// only then), the picker closed with nothing (Escape) gives the focus back to the +, a picture taken there replaces the empty
// state as the panel's Add an Image does (one undo step "Image replaced", the + gone), and a press that became a drag opens nothing.
// The picker itself is the system's: here input.click() is recorded instead of opened, and a choice or a cancel is the
// input's own change or cancel event, as the browser fires them.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  // The picker's opening, recorded in the canvas and in the shell: which input, its accept, and whether the press was live.
  const spy = `(() => { const keep = (w) => { if (w.__pickSpy) return; w.__pickSpy = true; w.__picks = [];
      const own = w.HTMLInputElement.prototype.click;
      w.HTMLInputElement.prototype.click = function () { if (this.type !== 'file') return own.call(this);
        (window.__picks = window.__picks || []).push({ where: w === window ? 'shell' : 'canvas', cls: this.className, panel: this.matches('[data-image-file]'), accept: this.accept, live: !!navigator.userActivation?.isActive }); }; };
      keep(window); keep(document.getElementById('site-frame').contentWindow); return 1; })()`;
  const at = async (w, h) => {
    viewport(S, w, h);
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe)()', 20);
    evalJs(S, `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x));
      const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 16 }, blocks });
      const img = { id: 'pic', type: 'image', alt: '', empty: true, mode: 'fit', layout: { desktop: { area: [2, 3, 9, 11], z: 1 }, mobile: { area: [2, 2, 9, 8], z: 1 } } };
      const shape = { id: 'sh', type: 'shape', label: 'sh', fill: '#ccc', layout: { desktop: { area: [2, 15, 6, 20], z: 1, justify: 'center', align: 'center' }, mobile: { area: [10, 2, 14, 8], z: 1, justify: 'center', align: 'center' } } };
      fe.setBp(${w < 768 ? "'mobile'" : "'desktop'"});
      fe.load({ version: 1, title: 'Plus', sections: [sec('s', [img, shape])] }); await sleep(300);
      fe.select(null); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); await sleep(200); return 1; })()`);
    evalJs(S, spy);
    await pause(200);
  };
  const plusAt = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), fr = f.getBoundingClientRect(), p = f.contentDocument.querySelector('.fe-block[data-block-id="pic"] .fluid-image-add');
    if (!p) return null; const q = p.getBoundingClientRect(); return JSON.stringify([Math.round(fr.left + q.left + q.width / 2), Math.round(fr.top + q.top + q.height / 2)]); })()`);
  const read = () => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, W = f.contentWindow, a = d.activeElement;
    const p = d.querySelector('.fe-block[data-block-id="pic"] .fluid-image-add'), cs = p && W.getComputedStyle(p);
    const b = fe.model.sections[0].blocks.find((x) => x.id === 'pic');
    return JSON.stringify({ plus: !!p, role: p?.getAttribute('role') || null, name: p?.getAttribute('aria-label') || null, tabindex: p?.getAttribute('tabindex') ?? null,
      onPlus: !!p && a === p && document.activeElement === f, onBlock: a?.matches?.('.fe-block') ? a.dataset.blockId : null,
      ring: !!p && a === p && p.matches(':focus-visible') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 ? cs.outlineStyle + ' ' + cs.outlineWidth : null,
      picks: [...(window.__picks || [])], sel: fe.sel?.bid ?? null, empty: !!b?.empty, src: !!b?.src, file: b?.filename || null, undo: document.getElementById('undo')?.getAttribute('aria-label') || document.getElementById('undo')?.title || null,
      view: fe.bp }); })()`);
  const clearPicks = () => evalJs(S, `(() => { window.__picks = []; return 1; })()`);
  // The picker's own events: closed with nothing, or a picture taken (a 40 by 30 PNG drawn here).
  const cancel = () => evalJs(S, `(() => { const i = document.getElementById('site-frame').contentDocument.querySelector('.fe-block[data-block-id="pic"] input.fluid-image-input'); i.dispatchEvent(new Event('cancel')); return 1; })()`);
  const choose = () => evalJs(S, `(async () => { const W = document.getElementById('site-frame').contentWindow, i = W.document.querySelector('.fe-block[data-block-id="pic"] input.fluid-image-input');
    const c = document.createElement('canvas'); c.width = 40; c.height = 30; const g = c.getContext('2d'); g.fillStyle = '#c33'; g.fillRect(0, 0, 40, 30);
    const blob = await new Promise((r) => c.toBlob(r, 'image/png')); const dt = new W.DataTransfer(); dt.items.add(new W.File([blob], 'bakery.png', { type: 'image/png' }));
    i.files = dt.files; i.dispatchEvent(new W.Event('change', { bubbles: true })); await new Promise((r) => setTimeout(r, 600)); return 1; })()`);
  const focusBlock = () => evalJs(S, `(async () => { const f = document.getElementById('site-frame'); f.focus(); f.contentDocument.querySelector('.fe-block[data-block-id="pic"]').focus(); await new Promise((r) => setTimeout(r, 100)); return 1; })()`);
  const wantPick = (r) => r.picks.length === 1 && r.picks[0].where === 'canvas' && r.picks[0].accept === 'image/*' && r.picks[0].live;

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const tag = `empty image + ${w}`;
    await at(w, h);
    // The panel's Add an Image, for what the + must match: the input it opens and that input's accept.
    const panel = evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); fe.select('s', 'pic'); await sleep(150);
      document.querySelector('#block-toolbar [data-tb="edit"], #block-toolbar button[aria-label="Edit"]')?.click(); await sleep(250);
      const box = document.querySelector('#block-panel [data-image-act="replace"]'); window.__picks = []; box?.click();
      const out = JSON.stringify({ box: box?.getAttribute('aria-label') || null, picks: window.__picks }); window.__picks = []; return out; })()`);
    add(`${tag}: the Image panel's Add an Image opens an image file input (what the + matches)`, panel.box === 'Add an Image' && panel.picks.length === 1 && panel.picks[0].panel && panel.picks[0].accept === 'image/*', JSON.stringify(panel));
    browser(S, 'press', 'Escape'); await pause(150);
    evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(150);

    const r0 = read();
    add(`${tag}: the + is a control named Add an Image that Tab reaches`, r0.plus && r0.role === 'button' && r0.name === 'Add an Image' && r0.tabindex === '0' && r0.view === (w < 768 ? 'mobile' : 'desktop'), JSON.stringify(r0));

    // Keyboard: Tab from the block onto the +, its ring; Enter opens the picker; the picker closed with nothing gives the focus back.
    focusBlock(); browser(S, 'press', 'Tab'); await pause(200);
    const r1 = read();
    add(`${tag}: Tab from its block lands on the +, with a focus ring`, r1.onPlus && !!r1.ring, JSON.stringify(r1));
    clearPicks(); browser(S, 'press', 'Enter'); await pause(250);
    const r2 = read();
    add(`${tag}: Enter on the + opens the image file picker, in the press's activation`, wantPick(r2), JSON.stringify(r2.picks));
    cancel(); browser(S, 'press', 'Escape'); await pause(200);
    const r3 = read();
    add(`${tag}: the picker closed with Escape leaves the focus on the +, the picture still empty`, r3.onPlus && r3.empty && !r3.src, JSON.stringify(r3));
    clearPicks(); browser(S, 'press', ' '); await pause(250);
    const r4 = read();
    add(`${tag}: Space on the + opens the same picker`, wantPick(r4), JSON.stringify(r4.picks));
    cancel(); await pause(150);

    // Pointer: a press on the + opens the picker; a press that drags from it moves the block and opens nothing.
    const [x, y] = plusAt();
    clearPicks();
    mouse(S, 'move', x, y); mouse(S, 'down', x, y, { buttons: 1 }); mouse(S, 'up', x, y); await pause(300);
    const r5 = read();
    add(`${tag}: a press on the + opens the image file picker`, wantPick(r5), JSON.stringify(r5.picks));
    cancel(); await pause(150);
    const r6 = read();
    add(`${tag}: closed with nothing after a press, the focus is on the +`, r6.onPlus && r6.empty, JSON.stringify(r6));
    const [x2, y2] = plusAt();
    clearPicks();
    mouse(S, 'move', x2, y2); mouse(S, 'down', x2, y2, { buttons: 1 });
    for (let k = 1; k <= 6; k++) mouse(S, 'move', x2 + k * 12, y2 + k * 6, { buttons: 1 });
    mouse(S, 'up', x2 + 72, y2 + 36); await pause(300);
    const r7 = read();
    add(`${tag}: a press that drags from the + opens no picker`, r7.picks.length === 0, JSON.stringify(r7.picks));
    evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(200);

    // A picture taken: the empty state and its + go, the block keeps the focus, one undo step named as the panel's.
    // Nothing selected first: Tab on a selected block walks to the next block (block-tab.js), Tab on a focused one goes in.
    evalJs(S, `(() => { fe.select(null); return 1; })()`); await pause(150);
    focusBlock(); browser(S, 'press', 'Tab'); await pause(150);
    clearPicks(); browser(S, 'press', 'Enter'); await pause(200);
    choose(); await pause(200);
    const r8 = read();
    add(`${tag}: a picture taken replaces the empty state; the + is gone, the block selected and focused`, !r8.plus && !r8.empty && r8.src && r8.file === 'bakery.png' && r8.sel === 'pic' && r8.onBlock === 'pic', JSON.stringify(r8));
    const step = evalJs(S, `(() => JSON.stringify({ depth: fe.undoDepth }))()`);
    evalJs(S, `(() => { fe.undo(); return 1; })()`); await pause(250);
    const r9 = read();
    add(`${tag}: one Undo brings the empty state and its + back`, step.depth >= 1 && r9.plus && r9.empty && !r9.src, JSON.stringify({ step, r9 }));
  }
  viewport(S, 1600, 1000);
};
