// chrome-check's 'A1 grid roles' rows (A1, J14; ours, not read on the oracle: grid-aria.js). On the demo every section's
// grid has role grid, a name (its own, or 'Section n') and aria-multiselectable; every .fe-block in it is a gridcell with
// a name and nothing outside a grid is, a stack's children neither. Real keys on blocks of one section: ArrowDown, Cmd+D,
// Shift+Enter on a second block, Escape and Cmd+Z; after each, the cells with aria-selected="true" are the selection,
// exactly. The Mobile view the same; Preview and the published page (page.html) carry no grid or gridcell roles.
// Returns [name, ok, what was read] rows.
import { evalJs, browser, pause } from './lib/cmux.mjs';

const FRAME = `const f = document.getElementById('site-frame'), d = f.contentDocument;`;
// Every grid and cell on the canvas, against the model and the selection.
const ROLES = `(() => { ${FRAME}
  const secs = fe.model.sections, wrong = [];
  const grids = [...d.querySelectorAll('[role=grid]')], cells = [...d.querySelectorAll('[role=gridcell]')];
  let named = 0, blocks = 0;
  secs.forEach((s, i) => { const g = d.querySelector('section[data-section-id="' + s.id + '"] .fluid-engine'); if (!g) return;
    const want = s.name ? String(s.name) : 'Section ' + (i + 1);
    if (g.getAttribute('role') !== 'grid' || g.getAttribute('aria-multiselectable') !== 'true') wrong.push(s.id + ': no grid');
    if (g.getAttribute('aria-label') === want) named++; else wrong.push(s.id + ': named ' + g.getAttribute('aria-label') + ', want ' + want);
    for (const b of g.querySelectorAll(':scope > .fe-block')) { blocks++; if (b.getAttribute('role') !== 'gridcell' || !b.getAttribute('aria-label')) wrong.push(b.dataset.blockId + ': not a named gridcell'); } });
  const stray = cells.filter((c) => c.parentElement?.getAttribute('role') !== 'grid' || !c.matches('.fe-block')).length;
  const kids = d.querySelectorAll('.stack-child-container[role], .stack-child-container [role=gridcell]').length;
  return JSON.stringify({ grids: grids.length, named, blocks, cells: cells.length, stray, kids, wrong: wrong.slice(0, 6) }); })()`;
// The cells marked selected and the selection itself.
const PICKED = `(() => { ${FRAME}
  const on = [...d.querySelectorAll('.fe-block[aria-selected="true"]')].map((x) => x.dataset.blockId).sort(), ids = [...fe.selIds].sort();
  const off = [...d.querySelectorAll('[role=gridcell]')].filter((x) => x.getAttribute('aria-selected') !== 'true' && x.getAttribute('aria-selected') !== 'false').length;
  return JSON.stringify({ on, ids, off, same: JSON.stringify(on) === JSON.stringify(ids), steps: fe.undoDepth, focus: d.activeElement?.dataset?.blockId || null }); })()`;
const focus = (bid) => `(async () => { ${FRAME} const b = d.querySelector('.fe-block[data-block-id="' + ${JSON.stringify(bid)} + '"]'); if (!b) return 0; f.focus(); b.focus(); await new Promise((r) => setTimeout(r, 120)); return 1; })()`;
// Two shown, unlocked blocks of a section with room under the first, in the view shown.
const PAIR = `(() => { const v = fe.bp; for (const s of fe.model.sections) { const ok = s.blocks.filter((b) => b.type !== 'stack' && !b.locked && b.layout?.[v] && !b.layout[v].hidden);
  if (ok.length >= 2) return JSON.stringify({ sid: s.id, a: ok[0].id, b: ok[1].id }); } return 'null'; })()`;

export async function gridRoleRows(S) {
  const rows = [], row = (name, ok, read) => rows.push([name, !!ok, read]);
  evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); if (document.body.classList.contains('is-preview')) document.getElementById('preview').click();
    const { demoModel } = await import('./src/demo.js'); fe.setBp('desktop'); await sleep(200); fe.load(demoModel()); await sleep(600); fe.select(null); return 1; })()`);
  await pause(300);
  for (const view of ['desktop', 'mobile']) {
    if (view === 'mobile') { evalJs(S, `(() => { fe.select(null); fe.setBp('mobile'); return 1; })()`); await pause(900); }
    const r = evalJs(S, ROLES);
    row(`${view}: every section grid has role grid, its name and aria-multiselectable`, r.grids > 0 && r.named === r.grids && !r.wrong.length, r);
    row(`${view}: every block of a grid is a named gridcell, nothing outside a grid is, a stack's children neither`, r.blocks > 0 && r.cells === r.blocks && !r.stray && !r.kids, r);
    const p = evalJs(S, PAIR);
    if (!p) { row(`${view}: a section with two blocks to press keys on`, false, p); continue; }
    evalJs(S, `(() => { fe.select(${JSON.stringify(p.sid)}, ${JSON.stringify(p.a)}); return 1; })()`); await pause(250);
    evalJs(S, focus(p.a));
    const picked = evalJs(S, PICKED);
    row(`${view}: a selected block's cell has aria-selected true, every other false`, picked.same && picked.ids.length === 1 && !picked.off, picked);
    const keys = view === 'desktop' ? [['ArrowDown', 'ArrowDown'], ['Cmd+D', 'Meta+d'], ['Shift+Enter on a second block', 'Shift+Enter', p.b], ['Escape', 'Escape'], ['Cmd+Z', 'Meta+z']]
      : [['Shift+Enter on a second block', 'Shift+Enter', p.b], ['Escape', 'Escape']];
    let last = picked;
    for (const [name, key, on] of keys) {
      if (on) evalJs(S, focus(on));
      browser(S, 'press', key); await pause(450);
      const now = evalJs(S, PICKED);
      const did = { 'Shift+Enter': now.ids.length === 2, Escape: now.ids.length === 0, 'Meta+z': now.steps < last.steps, 'Meta+d': now.steps > last.steps && now.ids.length === 1, ArrowDown: now.steps > last.steps && now.ids.length === 1 }[key];
      row(`${view}: after ${name}, aria-selected matches the selection exactly`, did && now.same && !now.off, { before: last, after: now });
      last = now;
    }
  }
  evalJs(S, `(() => { fe.select(null); fe.setBp('desktop'); return 1; })()`); await pause(700);
  evalJs(S, `(() => { document.getElementById('preview').click(); return 1; })()`); await pause(700);
  const COUNT = `(() => { ${FRAME} return JSON.stringify({ preview: document.body.classList.contains('is-preview'), blocks: d.querySelectorAll('.fe-block').length, roles: d.querySelectorAll('[role=grid], [role=gridcell], .fe-block[aria-selected], [aria-multiselectable]').length }); })()`;
  const pv = evalJs(S, COUNT);
  row('Preview: no grid or gridcell roles', pv.preview && pv.blocks > 0 && pv.roles === 0, pv);
  evalJs(S, `(() => { document.getElementById('preview').click(); return 1; })()`); await pause(700);
  const back = evalJs(S, ROLES);
  row('leaving Preview gives the grid roles back', back.grids > 0 && back.named === back.grids && back.cells === back.blocks && !back.wrong.length, back);
  const page = evalJs(S, `(async () => { const f = document.createElement('iframe'); f.src = 'page.html'; f.style.cssText = 'position:fixed;left:0;top:0;width:1200px;height:800px;opacity:0'; document.body.append(f);
    for (let i = 0; i < 150 && f.contentDocument?.documentElement.dataset.rendered !== 'true'; i++) await new Promise((r) => setTimeout(r, 100));
    const d = f.contentDocument, out = { rendered: d?.documentElement.dataset.rendered === 'true', blocks: d ? d.querySelectorAll('.fe-block').length : 0, roles: d ? d.querySelectorAll('[role=grid], [role=gridcell], [aria-multiselectable]').length : -1 };
    f.remove(); return JSON.stringify(out); })()`);
  row('the published page: no grid or gridcell roles', page.rendered && page.blocks > 0 && page.roles === 0, page);
  return rows;
}
