// A2: a saved page (no phoneFollows) by the real pointer. In a 1440 px window a block is dragged below the others, Text is
// added with nothing selected and after a block, and each is undone. After each the window goes to 390 px, where the editor
// shows Mobile View on its own (view-fit.js), and the order is read off the blocks as drawn. Then a drag on the phone at
// 390 px: from there a desktop drag leaves the phone alone.
import { BASE } from '../../lib/base.mjs';
import { drag } from '../../lib/cmux.mjs';

const at = (row, phone, right) => ({ area: phone ? [row, 2, row + 3, 10] : [row, 2, row + 3, right], z: 1, justify: 'center', align: 'center' });
const PAGE = { version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 9 },
  blocks: ['a', 'b', 'c'].map((id, k) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: at(3 + 4 * k, false, 14), mobile: at(1 + 3 * k, true) } })) }] };

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
  evalJs(S, `(async () => { fe.setBp('desktop'); fe.load(${JSON.stringify(PAGE)}); await new Promise((r) => setTimeout(r, 400)); return 1; })()`);
  const width = async (w) => { viewport(S, w, w < 768 ? 844 : 900); await pause(900); };
  // The phone's order in the model and as the window draws it, a new block named by its type, and each block's phone place.
  const read = () => evalJs(S, `(() => { const s = fe.model.sections[0], d = document.getElementById('site-frame').contentDocument, name = (b) => (/^[abc]$/.test(b.id) ? b.id : b.type);
    const top = (b) => d.querySelector('.fe-block[data-block-id="' + b.id + '"]').getBoundingClientRect().top, by = (f) => [...s.blocks].sort((p, q) => f(p) - f(q)).map(name).join(' ');
    return JSON.stringify({ bp: fe.bp, drawn: by(top), phone: by((b) => b.layout.mobile.area[0]), places: s.blocks.filter((b) => /^[abc]$/.test(b.id)).sort((p, q) => (p.id < q.id ? -1 : 1)).map((b) => b.layout.mobile.area.join('/')).join(' '),
      desktop: by((b) => b.layout.desktop.area[0]), hand: s.phoneByHand === true, undo: fe.undoDepth }); })()`);
  const page = () => evalJs(S, `(() => { window.phoneOrderStart ??= JSON.stringify(fe.model); return JSON.stringify(window.phoneOrderStart === JSON.stringify(fe.model)); })()`);
  const at390 = async () => { await width(390); const r = read(); await width(1440); return r; };
  // A point on the block that a press reaches, the section's own buttons out of the way, in the window's coordinates.
  const on = async (id) => {
    browser(S, 'press', 'Escape');
    for (const [fx, fy] of [[0.5, 0.5], [0.7, 0.5], [0.85, 0.7], [0.3, 0.7]]) {
      const p = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), k = r.width / f.offsetWidth || 1, q = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect();
        return JSON.stringify([Math.round(r.left + (q.left + q.width * ${fx}) * k), Math.round(r.top + (q.top + q.height * ${fy}) * k)]); })()`);
      mouse(S, 'move', p[0], p[1]);
      await pause(250);
      if (evalJs(S, `document.elementFromPoint(${p[0]}, ${p[1]})?.id === 'site-frame'`)) return p;
    }
    return null;
  };
  // Drags a block down by whole rows, and right by px. Gives the note at the canvas's foot after it.
  const pull = async (id, rows, px = 0) => {
    const p = await on(id);
    if (!p) return 'no press reached ' + id;
    const dy = Math.round(rows * evalJs(S, `fe.measure('s').pitch`));
    drag(S, p, [p[0] + px, p[1] + dy], { steps: 12, holdMs: 200 });
    await pause(400);
    return evalJs(S, `(() => { const t = document.querySelector('#stage .undo-toast'); return JSON.stringify(t && t.getClientRects().length ? { role: t.getAttribute('role'), text: t.querySelector('span').textContent } : null); })()`);
  };
  const down = async (id, rows) => { await pull(id, rows); browser(S, 'press', 'Escape'); };
  const press = async (sel) => {
    const p = evalJs(S, `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e?.getClientRects().length) return 'null'; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return JSON.stringify([q.left + q.width / 2, q.top + q.height / 2]); })()`);
    if (!p) return;
    mouse(S, 'move', p[0], p[1]); mouse(S, 'down', p[0], p[1], { buttons: 1 }); mouse(S, 'up', p[0], p[1]);
    await pause(400);
  };
  const undo = async () => { browser(S, 'press', 'Escape'); browser(S, 'press', 'Meta+z'); await pause(400); };
  const row = (what, ok, ...got) => add(`phone order, saved page: ${what}`, ok, JSON.stringify(got));

  const first = page() && await at390();
  row('looked at in Desktop and Mobile View it stays byte for byte as opened', first.bp === 'mobile' && first.drawn === 'a b c' && page() && first.undo === 0, first);

  const step = async (what, want, act) => {
    await act();
    const wide = read(), narrow = await at390();
    row(`${what} at 1440 px: the desktop and the phone both read ${want}, in one step`, wide.bp === 'desktop' && wide.desktop === want && wide.phone === want && wide.undo === 1, wide);
    row(`${what}: at 390 px the phone draws ${want}`, narrow.bp === 'mobile' && narrow.drawn === want, narrow);
    await undo();
    const back = await at390();
    row(`${what}, then undo: the page is byte for byte as opened, and 390 px draws a b c`, page() && back.drawn === 'a b c' && !back.hand, back);
  };
  await step('a dragged below c', 'b c a', () => down('a', 13));
  await step('Text added with nothing selected', 'a b c text', async () => { await on('b'); await press('[data-sc="add-block"]'); await press('#add-block-menu button[data-add="Text"]'); });
  await step('Text added after b', 'a b text c', async () => {
    const p = await on('b');
    mouse(S, 'down', p[0], p[1], { buttons: 2, button: 'right' }); mouse(S, 'up', p[0], p[1], { button: 'right' });
    await pause(400);
    await press('[data-cm="add-after"]');
    await press('#add-block-menu button[data-add="Text"]');
  });

  // The note, its Undo and a Redo: the desktop and the phone go together. A nudge that keeps the phone's order says nothing.
  const note = await pull('a', 13);
  await press('#stage .undo-toast-btn');
  row("a dragged below c: a [role=status] note says Also moved on the phone, and its Undo takes both back", note?.role === 'status' && note.text === 'Also moved on the phone' && page() && read().undo === 0, note, read());
  browser(S, 'press', 'Meta+Shift+z');
  await pause(400);
  const redone = read();
  row('then redo: the desktop and the phone both read b c a again, in one step', redone.desktop === 'b c a' && redone.phone === 'b c a' && redone.undo === 1, redone);
  await undo();
  const quiet = await pull('b', 0, 90), nudged = read(), moved = !page();
  row('b dragged a little right: the phone keeps its order and no note shows', moved && nudged.phone === 'a b c' && nudged.undo === 1 && quiet === null, quiet, nudged);
  await undo();

  await width(390);
  await down('a', 10);
  const hand = read();
  row('a dragged below c on the phone at 390 px: recorded as arranged by hand', hand.drawn === 'b c a' && hand.hand && hand.undo === 1, hand);
  await width(1440);
  await down('b', 13);
  const after = read(), drawn = await at390();
  row('then b dragged below c on desktop: no phone place changes', after.desktop === 'a c b' && after.undo === 2 && after.places === hand.places && drawn.drawn === 'b c a', hand, after);
  await undo(); await undo();
  row('both undone: the page is byte for byte as opened, no mark left', page() && !read().hand, read());

  // Arranged by hand with no mark, a last on the phone. The desktop comes to read as the phone, then goes back.
  const [a, b, c] = PAGE.sections[0].blocks, put = (x, row) => ({ ...x, layout: { ...x.layout, mobile: at(row, true) } });
  const own = { ...PAGE, sections: [{ ...PAGE.sections[0], blocks: [put(a, 7), put(b, 1), put(c, 4)] }] };
  evalJs(S, `(async () => { delete window.phoneOrderStart; fe.setBp('desktop'); fe.load(${JSON.stringify(own)}); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400)); return 1; })()`);
  page();
  const start = read(), notes = [await pull('a', 13)], met = read();
  notes.push(await pull('a', -13));
  const back = read();
  row('arranged by hand with no mark: a dragged below c, where the phone has it, and back above b leaves every phone place and says nothing',
    met.desktop === 'b c a' && back.desktop === 'a b c' && back.undo === 2 && back.hand && [met, back].every((r) => r.places === start.places) && notes.every((n) => n === null), start, met, back, notes);
  await undo(); await undo();
  row('arranged by hand with no mark, both undone: the page is byte for byte as opened', back.undo === 2 && page() && !read().hand, read());

  // Reset puts the start page back as it is stored: no order worked out for it, no answer left on it.
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
  const reset = evalJs(S, `(async () => { fe.setBp('desktop'); const s = fe.model.sections[0], first = JSON.stringify(fe.model); fe.select(s.id, s.blocks[0].id); window.phoneResetStart = first; return JSON.stringify(first.includes('phoneAuto')); })()`);
  browser(S, 'press', 'ArrowDown');
  await pause(400);
  const edited = evalJs(S, `JSON.stringify([fe.undoDepth, JSON.stringify(fe.model) === window.phoneResetStart, typeof fe.model.sections[0].phoneAuto])`);
  evalJs(S, `(async () => { document.getElementById('reset').click(); await new Promise((r) => setTimeout(r, 600)); return 1; })()`);
  const whole = evalJs(S, `JSON.stringify(JSON.stringify(fe.model) === window.phoneResetStart)`);
  row('a block moved on the demo page, then Reset: the start page byte for byte', !reset && edited[0] === 1 && !edited[1] && edited[2] === 'string' && whole, reset, edited, whole);
  evalJs(S, `(() => { delete window.phoneOrderStart; delete window.phoneResetStart; localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  viewport(S, 1600, 1000);
};
