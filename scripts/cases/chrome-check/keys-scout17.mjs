// Scout 17 PR A: editor keys reach and see what they open. By real keys (and one real right press):
// - the Sections list's row menu (Shift+F10 on a row) at 1440, 390 by 844 and 720 by 450: one entry per line, every entry
//   inside the window, End's entry (Remove) too, and Escape gives the focus back to the row. It drew as one 789 px strip
//   (the top bar's .so-menu, display: flex), Remove off a 390 window;
// - Earlier saves on a saved page (Save disabled, so no Tab stop): Cmd+K, "earlier", Enter opens the list on its newest
//   row, and Escape gives the focus back to what had it, never the body; after a right press on the disabled Save, Escape
//   leaves the focus on a top bar button, not the body;
// - Enter on the block toolbar's Edit for Page Link, Instagram, Calendar, Tag Cloud and RSS at 1440 and 390 by 844: the
//   dialog opens with the focus inside it (the toolbar hides, and the focus fell to the body).
import { BASE } from '../../lib/base.mjs';

const ACTIVE = `(() => { const a = document.activeElement, f = document.getElementById('site-frame');
  return JSON.stringify({ tag: a?.tagName || null, id: a?.id || null, cls: String(a?.className || '').slice(0, 40), text: (a?.textContent || '').trim().slice(0, 30),
    inDialog: !!a && document.getElementById('block-dialog').contains(a) && a !== document.body, frameBlock: a === f ? f.contentDocument.activeElement?.closest?.('.fe-block')?.dataset.blockId || null : null }); })()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, mouse, browser, add, capture = () => {} }) => {
  const press = (key) => browser(S, 'press', key);
  const start = async (w, h) => {
    viewport(S, w, h);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    evalJs(S, '(() => { localStorage.clear(); return 1; })()');
    goto(S, `${BASE}/index.html`);
    waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame").contentDocument?.querySelector(".fe-block"))()', 20);
    await pause(600);
    if (evalJs(S, '!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };

  // 1. The Sections row menu.
  const menus = {};
  for (const [w, h] of [[1440, 900], [390, 844], [720, 450]]) {
    await start(w, h);
    evalJs(S, '(() => { while (fe.model.sections.length < 3) fe.addSection(); return 1; })()');
    await pause(300);
    evalJs(S, "(() => { document.getElementById('sections-toggle').focus(); return 1; })()");
    press('Enter'); await pause(600);
    press('ArrowDown'); press('ArrowDown'); await pause(200);
    const row = evalJs(S, `(() => { const a = document.activeElement, all = [...document.querySelectorAll('.so-row')]; return JSON.stringify({ row: a?.matches?.('.so-row') ? all.indexOf(a) : -1, n: all.length }); })()`);
    press('Shift+F10'); await pause(400);
    const read = () => evalJs(S, `(() => { const m = document.querySelector('[role="menu"][aria-label="Section actions"]'); if (!m) return JSON.stringify(null);
      const W = innerWidth, H = innerHeight, box = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
      const items = [...m.querySelectorAll('[role="menuitem"]')].map((b) => ({ t: b.textContent.trim(), r: box(b) })), mr = box(m), a = document.activeElement;
      const lines = items.every((x, i) => !i || (x.r[1] >= items[i - 1].r[3] - 1 && Math.abs(x.r[0] - items[i - 1].r[0]) <= 1));
      const inside = (r) => r[0] >= 0 && r[1] >= 0 && r[2] <= W && r[3] <= H;
      const seen = (r) => r[1] >= mr[1] - 1 && r[3] <= mr[3] + 1;
      return JSON.stringify({ W, H, menu: mr, n: items.length, lines, inside: inside(mr) && items.every((x) => inside(x.r) || !seen(x.r)),
        focus: a?.getAttribute?.('role') === 'menuitem' ? a.textContent.trim() : (a?.className || a?.tagName), focusIn: a?.getAttribute?.('role') === 'menuitem' && inside(box(a)) && seen(box(a)), items }); })()`);
    const opened = read();
    capture(`rowmenu-${w}x${h}`);
    press('End'); await pause(200);
    const end = read();
    press('Escape'); await pause(200);
    const back = evalJs(S, `(() => { const a = document.activeElement; return JSON.stringify({ row: a?.matches?.('.so-row') ? [...document.querySelectorAll('.so-row')].indexOf(a) : -1, menu: !!document.querySelector('[role="menu"][aria-label="Section actions"]') }); })()`);
    menus[`${w}x${h}`] = { row, opened, end, back };
  }
  add('scout17 Sections row menu by Shift+F10 at 1440, 390x844 and 720x450: all 7 entries one per line inside the window, End reaches Remove in view, Escape gives the focus back to the row',
    Object.values(menus).every(({ row, opened, end, back }) => row.row > 0 && row.row < row.n - 1 && opened && opened.n === 7 && opened.lines && opened.inside && opened.focus === 'Duplicate' && opened.focusIn
      && end.focus === 'Remove' && end.focusIn && end.inside && back.row === row.row && !back.menu),
    JSON.stringify(menus));

  // 2. Earlier saves on a saved page.
  await start(1440, 900);
  const save = async () => { evalJs(S, '(() => { fe.addSection(); document.activeElement?.blur(); return 1; })()'); await pause(300); press('Meta+s'); await pause(1200); };
  await save(); await save();
  const SAVES = `(() => { const r = document.querySelector('[role="menuitem"][data-save]'), m = r?.parentElement, a = document.activeElement;
    return JSON.stringify({ open: !!m && !m.closest('[hidden]') && !m.hidden, rows: m ? m.querySelectorAll('[data-save]').length : 0, focusRow: !!a?.matches?.('[data-save]'),
      saveDisabled: document.getElementById('save').disabled, active: a === document.body ? 'BODY' : a?.id || a?.className || a?.tagName }); })()`;
  const saved = evalJs(S, SAVES);
  evalJs(S, "(() => { document.getElementById('undo').focus(); return 1; })()");
  press('Meta+k'); await pause(300);
  browser(S, 'fill', '.af-input', 'earlier'); await pause(200);
  const found = evalJs(S, `(() => JSON.stringify([...document.querySelectorAll('.af-box:not([hidden]) .af-row')].map((r) => [r.querySelector('.af-name').textContent, r.getAttribute('aria-disabled') === 'true'])))()`);
  press('Enter'); await pause(500);
  const viaFind = evalJs(S, SAVES);
  capture('saves-by-find');
  press('Escape'); await pause(300);
  const afterEsc = evalJs(S, SAVES);
  const at = evalJs(S, "(() => { const r = document.getElementById('save').getBoundingClientRect(); return JSON.stringify({ x: r.left + r.width / 2, y: r.top + r.height / 2 }); })()");
  mouse(S, 'move', at.x, at.y); mouse(S, 'down', at.x, at.y, { button: 'right' }); mouse(S, 'up', at.x, at.y, { button: 'right' }); await pause(500);
  const viaPress = evalJs(S, SAVES);
  press('Escape'); await pause(300);
  const afterPressEsc = evalJs(S, SAVES);
  capture('saves-after-press-escape');
  add('scout17 Earlier saves on a saved page by keys: Cmd+K "earlier" + Enter opens the list on a row, Escape gives the focus back to Undo; after a right press on the disabled Save, Escape leaves the focus on a top bar button, not the body',
    saved.saveDisabled && found.some(([name, off]) => name === 'Earlier saves' && !off)
      && viaFind.open && viaFind.rows >= 1 && viaFind.focusRow && !afterEsc.open && afterEsc.active === 'undo'
      && viaPress.open && !afterPressEsc.open && afterPressEsc.active !== 'BODY' && /^(undo|exit|save|redo)$/.test(afterPressEsc.active),
    JSON.stringify({ saved, found, viaFind, afterEsc, viaPress, afterPressEsc }));

  // 3. Enter on the toolbar's Edit.
  const edits = {};
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    await start(w, h);
    for (const k of ['Page Link', 'Instagram', 'Calendar', 'Tag Cloud', 'RSS']) {
      const id = evalJs(S, `(() => { try { const sid = fe.addSection(); fe.addBlock(sid, ${JSON.stringify(k)}, true); const b = fe.model.sections.find((x) => x.id === sid)?.blocks.at(-1); return JSON.stringify(b ? [sid, b.id] : null); } catch (e) { return JSON.stringify(null); } })()`);
      if (!id) { edits[`${k} ${w}`] = 'not added'; continue; }
      await pause(300);
      const ready = evalJs(S, `(async () => { const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        fe.select(${JSON.stringify(id[0])}, ${JSON.stringify(id[1])}); await wait(300);
        document.getElementById('site-frame').contentDocument.querySelector('[data-block-id="${id[1]}"]')?.scrollIntoView({ block: 'center' }); await wait(300);
        const e = document.querySelector('#block-toolbar [data-tb="edit"]'); e?.focus(); return document.activeElement === e && !!e; })()`);
      press('Enter'); await pause(600);
      const after = evalJs(S, ACTIVE), shown = evalJs(S, "!document.getElementById('block-dialog').hidden");
      if (k === 'Page Link') capture(`edit-${w}-page-link`);
      edits[`${k} ${w}`] = { ready, shown, ...after };
    }
  }
  add('scout17 Enter on the block toolbar Edit for Page Link, Instagram, Calendar, Tag Cloud and RSS at 1440 and 390x844: the dialog opens with the focus inside it, not on the body',
    Object.keys(edits).length === 10 && Object.values(edits).every((r) => r && r.ready && r.shown && r.inDialog), JSON.stringify(edits));
  viewport(S, 1600, 1000);
};
