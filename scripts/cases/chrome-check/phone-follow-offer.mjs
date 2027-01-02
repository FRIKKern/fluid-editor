// A2: Let the phone follow, by the real pointer on a saved page. At 1440 px a block is dragged below the others: the phone
// stays, the note offers one press, and the press restacks the phone, seen at 390 px. Undo takes it back. At 390 px, Mobile
// View, Restack from Desktop in Edit Section does the same. capture(name) keeps a picture.
import { BASE } from '../../lib/base.mjs';
import { drag, screenshot } from '../../lib/cmux.mjs';

const at = (row, phone) => ({ area: phone ? [row, 2, row + 3, 10] : [row, 2, row + 3, 14], z: 1, justify: 'center', align: 'center' });
const PAGE = { version: 1, title: 't', sections: [{ id: 's', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 24, mobile: 9 },
  blocks: ['a', 'b', 'c'].map((id, k) => ({ id, type: 'shape', label: id, fill: ['#cde', '#dec', '#ecd'][k], layout: { desktop: at(3 + 4 * k), mobile: at(1 + 3 * k, true) } })) }] };
const SHOTS = process.env.PHONE_FOLLOW_SHOTS; // a folder, for a look by eye

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, cleanStart, add }) => {
  const shot = (name) => { if (SHOTS) screenshot(S, `${SHOTS}/${name}.png`); };
  const row = (what, ok, ...got) => add(`let the phone follow: ${what}`, ok, JSON.stringify(got));
  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
  const load = () => evalJs(S, `(async () => { fe.setBp('desktop'); fe.load(${JSON.stringify(PAGE)}); document.getElementById('site-frame').contentWindow.scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400)); window.followStart = JSON.stringify(fe.model); return 1; })()`);
  const width = async (w) => { viewport(S, w, w < 768 ? 844 : 900); await pause(900); };
  const read = () => evalJs(S, `(() => { const s = fe.model.sections[0], d = document.getElementById('site-frame').contentDocument, t = document.querySelector('#stage .undo-toast'), q = t?.getBoundingClientRect(), st = document.getElementById('stage').getBoundingClientRect(), b = t?.querySelector('button').getBoundingClientRect();
    const by = (f) => [...s.blocks].sort((x, y) => f(x) - f(y)).map((x) => x.id).join(' '), top = (x) => d.querySelector('.fe-block[data-block-id="' + x.id + '"]').getBoundingClientRect().top;
    return JSON.stringify({ bp: fe.bp, desktop: by((x) => x.layout.desktop.area[0]), phone: by((x) => x.layout.mobile.area[0]), drawn: by(top), marks: [s.phoneFollows, s.phoneAsked], undo: fe.undoDepth, same: JSON.stringify(fe.model) === window.followStart,
      note: t && !t.hidden ? { role: t.getAttribute('role'), text: t.querySelector('span').textContent, button: t.querySelector('button').textContent, inside: q.left >= st.left && q.right <= st.right && q.bottom <= st.bottom, tall: Math.round(b.height),
        reach: document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === t.querySelector('button') } : null }); })()`);
  const pull = async (id, rows) => {
    browser(S, 'press', 'Escape');
    const p = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), q = f.contentDocument.querySelector('.fe-block[data-block-id="${id}"]').getBoundingClientRect(); return JSON.stringify([Math.round(r.left + q.left + q.width * 0.7), Math.round(r.top + q.top + q.height * 0.5)]); })()`);
    mouse(S, 'move', p[0], p[1]);
    await pause(250);
    drag(S, p, [p[0], p[1] + Math.round(rows * evalJs(S, `fe.measure('s').pitch`))], { steps: 12, holdMs: 200 });
    await pause(400);
  };
  const press = async (sel) => {
    const p = evalJs(S, `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e?.getClientRects().length) return 'null'; e.scrollIntoView({ block: 'nearest' }); const q = e.getBoundingClientRect(); return JSON.stringify([q.left + q.width / 2, q.top + q.height / 2]); })()`);
    if (!p) return false;
    mouse(S, 'move', p[0], p[1]); mouse(S, 'down', p[0], p[1], { buttons: 1 }); mouse(S, 'up', p[0], p[1]);
    await pause(500);
    return true;
  };

  load();
  await pull('a', 13);
  const asked = read();
  shot('1440-offer');
  row('a dragged below c at 1440 px: the phone stays, and a note inside the canvas offers one press', asked.desktop === 'b c a' && asked.phone === 'a b c' && asked.note?.role === 'status' && asked.note.text === 'The phone keeps its own order'
    && asked.note.button === 'Let the phone follow' && asked.note.inside && asked.note.reach && asked.note.tall >= 24, asked);
  await press('#stage .undo-toast-btn');
  const now = read();
  shot('1440-pressed');
  await width(390);
  const narrow = read();
  shot('390-followed');
  row('pressed: the phone takes the desktop order in one step, says so, and 390 px draws it', now.phone === 'b c a' && now.undo === 2 && now.marks.every((m) => m === true) && now.note?.text === 'The phone follows the desktop now' && now.note.button === 'Undo' && narrow.bp === 'mobile' && narrow.drawn === 'b c a', now, narrow);
  await width(1440);
  browser(S, 'press', 'Escape');
  browser(S, 'press', 'Meta+z');
  await pause(400);
  const back = read();
  browser(S, 'press', 'Meta+z');
  await pause(400);
  row('undo takes the whole press back, and a second one the move: the page is byte for byte as opened', back.phone === 'a b c' && back.desktop === 'b c a' && back.marks.every((m) => m == null) && read().same, back, read());

  // The keyboard: the offer waits, Tab reaches it, Enter presses it.
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe');
  load();
  await pull('a', 13);
  await pause(6500);
  const waits = read();
  evalJs(S, `(() => { document.querySelector('#stage .undo-toast-btn').focus(); return 1; })()`);
  shot('1440-focus');
  browser(S, 'press', 'Enter');
  await pause(500);
  row('the offer has no time limit, and Enter on it does the same', waits.note?.button === 'Let the phone follow' && read().phone === 'b c a', waits, read());

  // Preview takes the offer away, and it does not come back with the editor.
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe');
  load();
  await pull('a', 13);
  const open = read();
  browser(S, 'click', '#preview');
  await pause(500);
  const preview = read();
  browser(S, 'click', '#preview');
  await pause(500);
  row('Preview takes the offer away, and the page is as it was', open.note?.button === 'Let the phone follow' && preview.note === null && read().note === null && read().undo === open.undo && read().phone === 'a b c', open, preview, read());

  // 390 px: Restack from Desktop in Edit Section, for a saved section whose phone never followed.
  goto(S, `${BASE}/index.html?replay`);
  waitFor(S, '() => !!window.fe');
  load();
  await pull('a', 13);
  await width(390);
  // The dragged block is still selected, and the section's card shows with no block selected and the pointer over the section.
  browser(S, 'press', 'Escape');
  const over = evalJs(S, `(() => { const f = document.getElementById('site-frame'), r = f.getBoundingClientRect(), q = f.contentDocument.querySelector('section[data-section-id="s"]').getBoundingClientRect(); return JSON.stringify([r.left + q.left + q.width * 0.3, r.top + q.top + Math.min(q.height - 20, 160)]); })()`);
  mouse(S, 'move', over[0] - 6, over[1] - 6); mouse(S, 'move', over[0], over[1]);
  await pause(400);
  const opened = await press('#section-chrome [data-sc="edit"]');
  await pause(500);
  const button = evalJs(S, `(() => { const b = document.querySelector('[data-sact="restack"]'); b?.scrollIntoView({ block: 'center' }); return JSON.stringify(b ? { text: b.textContent, wide: Math.round(b.getBoundingClientRect().width), tall: Math.round(b.getBoundingClientRect().height) } : null); })()`);
  shot('390-edit-section');
  await press('[data-sact="restack"]');
  const restacked = read();
  shot('390-restacked');
  row('390 px: Edit Section offers Restack from Desktop on a saved section, and a press lets the phone follow', opened && button?.text === 'Restack from Desktop' && button.tall >= 24 && restacked.drawn === 'b c a' && restacked.marks.every((m) => m === true), button, restacked);
  evalJs(S, `(() => { delete window.followStart; localStorage.clear(); sessionStorage.clear(); return 1; })()`);
  viewport(S, 1600, 1000);
};
