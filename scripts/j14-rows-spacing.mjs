// J14 rows and spacing (ours, not read on the oracle): a section's row count and its gaps changed by the keyboard alone, as
// J10 changes them by pointer. Real keys only on section s: Alt+Shift+E with nothing selected takes the section across the
// canvas middle, Tab reaches the row handle (row-keys.js), three ArrowDowns add three rows in one undo step once the keys
// pause, Home goes to the lowest the blocks allow in one more; Shift+Tab back to Edit Section, Enter opens it, Tab reaches
// Custom gap, Enter shows the gap sliders, End on Column gap and Home on Row gap are one undo step each, and Escape gives the
// focus back to Edit Section; a second Escape ends the keys' hold on the chrome. The same changes by pointer on section t (a drag on its row handle, a click at each slider's
// end) give the same model and the same computed grid. In the Mobile view three ArrowDowns change the phone's rows alone.
// Called by chrome-check beside its Alt+Shift+E cases: run({ S, add }) with add(name, ok, detail).
import { evalJs, pause, browser, mouse, drag } from './lib/cmux.mjs';

const obj = (v) => (typeof v === 'string' ? JSON.parse(v) : v);

// The section's model rows, gaps and the computed grid of its .fe-<id>, the focus, the chrome's section and the undo depth.
const READ = (sid) => `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument, a = document.activeElement, c = document.getElementById('section-chrome'), p = document.getElementById('section-panel');
  const s = fe.model.sections.find((x) => x.id === ${JSON.stringify(sid)}), g = d.querySelector('.fe-' + ${JSON.stringify(sid)}), cs = g && f.contentWindow.getComputedStyle(g), h = c.querySelector('.sc-rows');
  const focus = a === p ? 'panel' : p.contains(a) ? (a.dataset.sact ? a.dataset.sact + ':' + a.dataset.v : a.type + ':' + a.dataset.act) : c.contains(a) ? (a.classList.contains('sc-rows') ? 'rows' : a.dataset.sc) : a === f ? 'frame' : a?.tagName;
  return JSON.stringify({ focus, value: a?.value ?? null, on: c.hidden ? null : c.dataset.key?.split('|')[0], panel: !p.hidden, depth: fe.undoDepth,
    rows: { ...s.rows }, gap: s.gap, rowGap: s.rowGap ?? s.gap, tracks: cs ? cs.gridTemplateRows.split(' ').length : null, colGapPx: cs?.columnGap, rowGapPx: cs?.rowGap,
    now: h?.getAttribute('aria-valuenow') ?? null, min: h?.getAttribute('aria-valuemin') ?? null }); })()`;

const LOAD = (bp) => `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); fe.setBp(${JSON.stringify(bp)});
  const sec = (id, blocks) => ({ id, theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 12, mobile: 12 }, blocks });
  const shape = (id) => ({ id, type: 'shape', label: id, fill: '#ccc', layout: { desktop: { area: [1, 2, 7, 8], z: 1, justify: 'center', align: 'center' }, mobile: { area: [1, 2, 7, 10], z: 1, justify: 'center', align: 'center' } } });
  fe.load({ version: 1, title: 't', sections: [sec('p', [shape('pa')]), sec('s', [shape('a')]), sec('t', [shape('b')]), sec('u', [shape('c')])] }); await sleep(300);
  return 1; })()`;

// Section s across the canvas middle, the focus on the canvas.
const MIDDLE = `(async () => { const sleep = (x) => new Promise((res) => setTimeout(res, x)); const f = document.getElementById('site-frame'), W = f.contentWindow;
  const q = f.contentDocument.querySelector('section[data-section-id="s"]').getBoundingClientRect(); W.scrollTo({ top: W.scrollY + q.top + q.height / 2 - W.innerHeight / 2, behavior: 'instant' }); await sleep(250);
  document.activeElement?.blur?.(); f.focus(); await sleep(100); return 1; })()`;

export async function run({ S, add }) {
  const read = (sid = 's') => obj(evalJs(S, READ(sid)));
  const press = async (k, ms = 120) => { browser(S, 'press', k); await pause(ms); };
  const tabTo = async (want, key = 'Tab', most = 12) => { for (let i = 0; i < most && read().focus !== want; i++) await press(key, 80); return read(); };
  const barAt = obj(evalJs(S, `(() => { const r = document.querySelector('.bar').getBoundingClientRect(); return JSON.stringify([r.left + 40, r.top + r.height / 2]); })()`));
  const toBar = async () => { mouse(S, 'move', barAt[0], barAt[1]); await pause(250); };

  // Desktop, by keys on s.
  await toBar();
  evalJs(S, LOAD('desktop')); evalJs(S, MIDDLE);
  const start = read();
  await press('Alt+Shift+e', 300); const shown = read();
  const handle = await tabTo('rows');
  for (let i = 0; i < 3; i++) await press('ArrowDown', 60);
  await pause(700); const added = read();
  await press('Home', 400); const lowest = read();
  const back = await tabTo('edit', 'Shift+Tab');
  await press('Enter', 400); const opened = read();
  const custom = await tabTo('gap:custom', 'Tab', 40);
  await press('Enter', 300); const customOn = read();
  const colAt = await tabTo('range:gap', 'Tab', 4);
  await press('End', 400); const col = read();
  const rowAt = await tabTo('range:rowGap', 'Tab', 4);
  await press('Home', 400); const row = read();
  await press('Escape', 400); const esc = read();
  // One more Escape, on Edit Section, ends the keys' hold on s's chrome: until then a hover on t leaves the chrome on s.
  await press('Escape', 300); const freed = read();

  add('J14 rows and spacing: Alt+Shift+E takes the section across the middle, Edit Section focused', start.on !== 's' && shown.on === 's' && shown.focus === 'edit', JSON.stringify({ start, shown }));
  add('J14 rows and spacing: Tab reaches the row handle, a slider with its rows', handle.focus === 'rows' && handle.now === '12', JSON.stringify(handle));
  add('J14 rows and spacing: three ArrowDowns add three rows in one undo step', added.rows.desktop === 15 && added.rows.mobile === 12 && added.tracks === 15 && added.now === '15' && added.depth === start.depth + 1 && added.focus === 'rows', JSON.stringify(added));
  add('J14 rows and spacing: Home goes to the lowest the blocks allow, one undo step', lowest.rows.desktop === Number(lowest.min) && lowest.rows.desktop < 15 && lowest.tracks === lowest.rows.desktop && lowest.now === lowest.min && lowest.depth === added.depth + 1, JSON.stringify(lowest));
  add('J14 rows and spacing: Shift+Tab back to Edit Section, Enter opens it', back.focus === 'edit' && opened.panel && opened.depth === lowest.depth, JSON.stringify({ back, opened }));
  add('J14 rows and spacing: Tab reaches Custom gap, Enter shows the gap sliders, the focus kept', custom.focus === 'gap:custom' && customOn.focus === 'gap:custom' && colAt.focus === 'range:gap' && customOn.depth === opened.depth, JSON.stringify({ custom, customOn, colAt }));
  add('J14 rows and spacing: End on Column gap, one undo step, the focus kept', col.gap === 50 && col.rowGap === 11 && col.colGapPx === '50px' && col.rowGapPx === '11px' && col.focus === 'range:gap' && col.value === '50' && col.depth === customOn.depth + 1, JSON.stringify(col));
  add('J14 rows and spacing: Home on Row gap, one undo step, the focus kept', rowAt.focus === 'range:rowGap' && row.gap === 50 && row.rowGap === 0 && row.colGapPx === '50px' && row.rowGapPx === '0px' && row.focus === 'range:rowGap' && row.value === '0' && row.depth === col.depth + 1, JSON.stringify({ rowAt, row }));
  add('J14 rows and spacing: Escape gives the focus back to Edit Section', !esc.panel && esc.focus === 'edit' && esc.depth === row.depth, JSON.stringify(esc));
  add('J14 rows and spacing: a second Escape ends the chrome keys, the focus on the section\'s block', freed.focus === 'frame' && freed.depth === row.depth, JSON.stringify(freed));

  // The same changes by pointer on t, in the same run: a drag of three row steps on its handle, a click at each slider's end.
  const at = (js) => obj(evalJs(S, js));
  const tMid = at(`(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow; document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null);
    let q = f.contentDocument.querySelector('section[data-section-id="t"]').getBoundingClientRect(); W.scrollTo({ top: W.scrollY + q.top + q.height / 2 - W.innerHeight / 2, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 300));
    q = f.contentDocument.querySelector('section[data-section-id="t"]').getBoundingClientRect(); const o = f.getBoundingClientRect(); return JSON.stringify([o.left + q.left + q.width - 60, o.top + q.top + q.height / 2]); })()`);
  mouse(S, 'move', tMid[0], tMid[1]); await pause(400);
  const hAt = at(`(() => { const h = document.querySelector('#section-chrome .sc-rows'), f = document.getElementById('site-frame'), g = f.contentDocument.querySelector('.fe-t'), cs = f.contentWindow.getComputedStyle(g);
    if (!h) return JSON.stringify(null); const r = h.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2, parseFloat(cs.gridTemplateRows) + parseFloat(cs.rowGap)]); })()`);
  const t0 = read('t');
  if (hAt) { drag(S, [hAt[0], hAt[1]], [hAt[0], hAt[1] + 3 * hAt[2]], { steps: 12 }); await pause(400); }
  const tRows = read('t');
  mouse(S, 'move', tMid[0], tMid[1]); await pause(300);
  const tEdit = at(`(() => { const r = document.querySelector('#section-chrome [data-sc="edit"]')?.getBoundingClientRect(); return JSON.stringify(r ? [r.left + r.width / 2, r.top + r.height / 2] : null); })()`);
  const click = async (p) => { mouse(S, 'move', p[0], p[1]); await pause(60); mouse(S, 'down', p[0], p[1], { buttons: 1 }); await pause(40); mouse(S, 'up', p[0], p[1]); await pause(400); };
  const box = (sel, end) => at(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return JSON.stringify(null); const r = e.getBoundingClientRect(); return JSON.stringify([${end === 'right' ? 'r.right - 1' : end === 'left' ? 'r.left + 1' : 'r.left + r.width / 2'}, r.top + r.height / 2]); })()`);
  if (tEdit) await click(tEdit);
  const cg = box('#section-panel [data-sact="gap"][data-v="custom"]'); if (cg) await click(cg);
  const t1 = read('t');
  const cs = box('#section-panel input[type="range"][data-act="gap"]', 'right'); if (cs) await click(cs);
  const tCol = read('t');
  const rs = box('#section-panel input[type="range"][data-act="rowGap"]', 'left'); if (rs) await click(rs);
  const tRow = read('t');
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`);
  await toBar();
  const same = (a, b) => a.rows.desktop === b.rows.desktop && a.tracks === b.tracks;
  add('J14 rows and spacing: three rows by keys equal three row steps dragged on the handle', !!hAt && tRows.on === 't' && same(added, tRows) && tRows.depth === t0.depth + 1, JSON.stringify({ hAt, added, tRows, t0 }));
  add('J14 rows and spacing: Column gap by keys equals the slider clicked at its end', !!cs && tCol.on === 't' && tCol.panel && tCol.gap === col.gap && tCol.rowGap === col.rowGap && tCol.colGapPx === col.colGapPx && tCol.rowGapPx === col.rowGapPx && tCol.depth === t1.depth + 1, JSON.stringify({ col, tCol, t1 }));
  add('J14 rows and spacing: Row gap by keys equals the slider clicked at its start', !!rs && tRow.gap === row.gap && tRow.rowGap === row.rowGap && tRow.colGapPx === row.colGapPx && tRow.rowGapPx === row.rowGapPx && tRow.depth === tCol.depth + 1, JSON.stringify({ row, tRow }));

  // The Mobile view: three ArrowDowns on the handle change the phone's rows alone, in one undo step.
  evalJs(S, LOAD('mobile')); await pause(300); evalJs(S, MIDDLE);
  const m0 = read();
  await press('Alt+Shift+e', 300);
  const mHandle = await tabTo('rows');
  for (let i = 0; i < 3; i++) await press('ArrowDown', 60);
  await pause(700); const m = read();
  await press('Escape', 300);
  evalJs(S, `(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); fe.setBp('desktop'); await new Promise((r) => setTimeout(r, 300)); return 1; })()`);
  add('J14 rows and spacing: in the Mobile view three ArrowDowns add three phone rows in one undo step, desktop kept', mHandle.focus === 'rows' && mHandle.now === '12' && m.rows.mobile === 15 && m.rows.desktop === 12 && m.tracks === 15 && m.now === '15' && m.depth === m0.depth + 1, JSON.stringify({ m0, mHandle, m }));
}
