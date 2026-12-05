// J14 for J09: the phone traces (traces/, layout mobile, a key or a drag) done again with the keyboard alone, and a block
// added on desktop by keys landing on the phone where a pointer-added one does (L3). The view is switched by F6 to the top
// bar, Tab to its Device group, the arrows to Mobile (or Desktop) View and Enter. Each trace is loaded on desktop, switched to the Mobile view by
// keys, its block reached by Tab and Enter (lib/keys-reach.mjs) and the arrows pressed that take it from where it stands to
// the oracle's after; the end and one Cmd+Z are compared with the trace as Gate C does, and every block's desktop area must
// stay as loaded. Then a Text is added on desktop by Alt+Shift+E, Add Block, 'Text' and Enter, and its phone area and the
// section's phone rows, back in the Mobile view by keys, must equal those of a Text added by a real press on the same tile.
// A pointerdown in the editor or the canvas while the keys run fails the rows. Called by chrome-check beside the J04/J07 rows.
import { readdirSync, readFileSync } from 'node:fs';
import { evalJs, pause, browser, cdp, mouse } from './lib/cmux.mjs';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { reachBlock, pressPath } from './lib/keys-reach.mjs';

const J = JSON.stringify;
const dir = new URL('../traces/', import.meta.url);
const ALL = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')));
const TRACES = ALL.filter((t) => ['T0015-phone-key-down', 'T0016-phone-drag'].includes(t.id));

// The section as replay.mjs reads it, in the view shown: rows, each block's area and z, and any stray block or section.
const READ = (sid) => `(() => { const all = fe.model.sections, s = all.find((x) => x.id === ${J(sid)}), blocks = {}, dupes = [], others = [], sections = [];
  for (const b of s.blocks) { if (Object.hasOwn(blocks, b.id)) dupes.push(b.id); blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z }; }
  for (const o of all) if (o !== s) { sections.push(o.id); for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id); }
  return JSON.stringify({ rows: s.rows[fe.bp], blocks, dupes, others, sections }); })()`;
// Every block's desktop area and the section's desktop rows, whatever the view, by block id (a phone move may reorder the list).
const DESK = (sid) => `(() => { const s = fe.model.sections.find((x) => x.id === ${J(sid)}); return JSON.stringify({ rows: s.rows.desktop, areas: s.blocks.map((b) => [b.id, b.layout.desktop.area]).sort((x, y) => (x[0] < y[0] ? -1 : 1)) }); })()`;
// Loaded on desktop with the canvas's fonts in, nothing selected, and every pointerdown in the editor or the canvas counted.
const LOAD = (model) => `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); try { sessionStorage.removeItem('fluid-editor:phone-width:v1'); } catch {}
  fe.setBp('desktop'); fe.load(${J(model)}); await sleep(300); fe.select(null);
  const f = document.getElementById('site-frame'), d = f.contentDocument; await d.fonts.ready; await sleep(200);
  for (const W of [window, f.contentWindow]) if (!W.__j14Watch) { W.__j14Watch = 1; W.addEventListener('pointerdown', () => { window.__j14Pointers++; }, true); }
  if (window.__j14Pointers == null) window.__j14Pointers = 0; document.activeElement?.blur?.(); return JSON.stringify((fe.selIds || []).length === 0); })()`;
const FONTS = `(async () => { const d = document.getElementById('site-frame').contentDocument; await d.fonts.ready; await d.fonts.load('400 16px Poppins'); await d.fonts.load('500 16px Poppins'); await new Promise((r) => setTimeout(r, 300)); return 1; })()`;
const pointers = (S) => evalJs(S, `(() => JSON.stringify(window.__j14Pointers || 0))()`);
const press = async (S, key, ms = 80) => { browser(S, 'press', key); await pause(ms); };

// F6 until the focus is in the top bar, then Tab (or Shift+Tab) to the Device group, whose one Tab stop is its picked view
// (stroke-keys.js choiceArrows), the arrows to the view's button, and Enter. { ok, why }.
async function viewByKeys(S, view) {
  const id = view === 'mobile' ? 'bp-mobile' : 'bp-desktop';
  const where = () => evalJs(S, `(() => { const a = document.activeElement, t = document.getElementById(${J(id)}), g = t.closest('[role=radiogroup]');
    return JSON.stringify({ bar: !!a?.closest?.('header.bar'), on: a === t, group: !!g && !!a && g.contains(a), after: !!a && a !== t && !!(a.compareDocumentPosition(t) & 4), id: a?.id || a?.className || a?.tagName }); })()`);
  let at = where(), f6 = 0;
  while (!at.bar && f6 < 5) { await press(S, 'F6', 120); f6++; at = where(); }
  if (!at.bar) return { ok: false, why: `no key path to the top bar: ${f6} F6 left the focus on ${at.id}` };
  let tabs = 0;
  while (!at.on && !at.group && at.bar && tabs < 40) { await press(S, at.after ? 'Tab' : 'Shift+Tab', 60); tabs++; at = where(); }
  for (let k = 0; !at.on && at.group && k < 4; k++) { await press(S, at.after ? 'ArrowRight' : 'ArrowLeft', 120); at = where(); }
  if (!at.on) return { ok: false, why: `no key path to ${id} in the top bar: ${tabs} Tabs and the arrows left the focus on ${at.id}` };
  await press(S, 'Enter', 400);
  const r = evalJs(S, `(() => JSON.stringify({ bp: fe.bp, checked: document.getElementById(${J(id)}).getAttribute('aria-checked') }))()`);
  if (r.bp !== view || r.checked !== 'true') return { ok: false, why: `Enter on ${id} left the view ${r.bp}` };
  evalJs(S, FONTS); await pause(100);
  return { ok: true, f6, tabs };
}

// On desktop, the section's chrome by Alt+Shift+E, Tab to Add Block and Enter: the menu open, Search focused.
async function openAddBlock(S, sid) {
  evalJs(S, `(async () => { const f = document.getElementById('site-frame'), W = f.contentWindow, q = f.contentDocument.querySelector('section[data-section-id="${sid}"]').getBoundingClientRect();
    W.scrollTo(0, W.scrollY + q.top + Math.min(q.height, W.innerHeight) / 2 - W.innerHeight / 2); await new Promise((r) => setTimeout(r, 250)); f.focus(); return 1; })()`);
  await press(S, 'Alt+Shift+e', 250);
  const on = () => evalJs(S, `(() => JSON.stringify(document.activeElement?.dataset?.sc || null))()`);
  let tabs = 0;
  while (on() !== 'add-block' && tabs < 16) { await press(S, 'Tab', 80); tabs++; }
  if (on() !== 'add-block') return { ok: false, why: `no key path to Add Block: ${tabs} Tabs after Alt+Shift+E left the focus on ${on()}` };
  await press(S, 'Enter', 250);
  const open = evalJs(S, `(() => { const m = document.getElementById('add-block-menu'); return JSON.stringify(!m.hidden && document.activeElement?.dataset?.am === 'search'); })()`);
  return open ? { ok: true } : { ok: false, why: 'Enter on Add Block left the menu closed or Search unfocused' };
}

// The block not in ids: its desktop and phone areas, and the section's rows.
const ADDED = (sid, ids) => `(() => { const s = fe.model.sections.find((x) => x.id === ${J(sid)}), nb = s.blocks.filter((b) => !${J(ids)}.includes(b.id));
  return JSON.stringify({ n: nb.length, type: nb[0]?.type, d: nb[0]?.layout.desktop.area, m: nb[0]?.layout.mobile.area, rows: s.rows, others: s.blocks.filter((b) => !nb.includes(b)).map((b) => [b.id, b.layout.desktop.area, b.layout.mobile.area]) }); })()`;

export async function run({ S, add }) {
  if (TRACES.length !== 2) { add('J14 phone: T0015 and T0016 to replay', false, `found ${TRACES.map((t) => t.id).join(', ') || 'none'} in traces/`); return; }
  for (const t of TRACES) {
    const g = t.gesture, name = `J14 phone: ${t.id} by keys alone ends as the oracle's ${g.kind}, the desktop unchanged`;
    const fail = (why) => add(name, false, why);
    if (evalJs(S, LOAD(modelFor(t))) !== true) { fail('a block was selected after the load'); continue; }
    const before = pointers(S), desk = evalJs(S, DESK(t.section.id));
    const view = await viewByKeys(S, 'mobile');
    if (!view.ok) { fail(`view: ${view.why}`); continue; }
    const reach = await reachBlock(S, g.target);
    if (!reach.ok) { fail(`reach: ${reach.why}`); continue; }
    // Space lifts and Space drops: the lift takes the stretch out of the phone rows (normalize in key-lift's model, editor.js), the drop with
    // nothing moved makes no step. From where the block then stands (the trace's undo state), to the oracle's after.
    const depth = evalJs(S, `(() => JSON.stringify(fe.undoDepth))()`);
    await press(S, 'Space', 200); await press(S, 'Space', 200);
    if (evalJs(S, `(() => JSON.stringify(fe.undoDepth))()`) !== depth) { fail('Space and Space on the block made an undo step'); continue; }
    const from = evalJs(S, READ(t.section.id)).blocks[g.target].area;
    const path = await pressPath(S, from, t.after.blocks[g.target].area);
    if (!path.ok) { fail(`missing key path: ${path.why}`); continue; }
    const diffs = diffStates(t.after, evalJs(S, READ(t.section.id)));
    const deskAfter = evalJs(S, DESK(t.section.id));
    await press(S, 'Meta+z', 250);
    const undoDiffs = t.undo?.afterUndo ? diffStates(t.undo.afterUndo, evalJs(S, READ(t.section.id))) : ['the trace has no undo state'];
    const deskUndo = evalJs(S, DESK(t.section.id));
    const deskSame = J(deskAfter) === J(desk) && J(deskUndo) === J(desk);
    const pd = pointers(S) - before;
    evalJs(S, `(() => { fe.select(null); return 1; })()`);
    add(name, !diffs.length && !undoDiffs.length && deskSame && pd === 0,
      `keys ${path.keys.join(' ') || 'none'} from ${from.join('/')} after ${view.f6} F6, ${view.tabs} Tabs to Mobile View, ${reach.tabs} Tabs to the block; after: ${diffs.join('; ') || 'same'}; undo: ${undoDiffs.join('; ') || 'same'}; desktop: ${deskSame ? 'same' : J({ loaded: desk, after: deskAfter, undo: deskUndo })}; ${pd} pointerdowns`);
  }

  // A Text added on desktop by keys, and one by a real press on the same tile: their phone places and the phone rows.
  const t = TRACES[0], sid = t.section.id, ids = Object.keys(t.before.blocks), name = 'J14 phone: a Text added on desktop by keys lands on the phone where a pressed one does';
  const addOne = async (byKeys) => {
    if (evalJs(S, LOAD(modelFor(t))) !== true) return { why: 'a block was selected after the load' };
    const before = pointers(S);
    const menu = await openAddBlock(S, sid);
    if (!menu.ok) return { why: menu.why };
    if (byKeys) {
      cdp(S, { op: 'presses', keys: [...'Text'] }); await pause(200);
      await press(S, 'Enter', 400);
    } else {
      const c = evalJs(S, `(() => { const b = [...document.querySelectorAll('#add-block-menu button[data-add="Text"]')].pop(); if (!b) return JSON.stringify(null); b.scrollIntoView({ block: 'center' });
        const q = b.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2, hit = document.elementFromPoint(x, y); return JSON.stringify(hit && b.contains(hit) ? [x, y] : null); })()`);
      if (!c) return { why: 'no Text tile to press' };
      mouse(S, 'move', c[0], c[1]); await pause(40); mouse(S, 'down', c[0], c[1], { buttons: 1 }); await pause(30); mouse(S, 'up', c[0], c[1]); await pause(400);
    }
    const desk = evalJs(S, ADDED(sid, ids));
    if (desk.n !== 1 || desk.type !== 'text') return { why: `${byKeys ? "no key path: 'Text' and Enter" : 'the press'} added ${desk.n} blocks (${desk.type})` };
    const phone = await viewByKeys(S, 'mobile');
    if (!phone.ok) return { why: `view: ${phone.why}` };
    const got = evalJs(S, ADDED(sid, ids));
    evalJs(S, `(() => { fe.select(null); return 1; })()`);
    return { got, pd: pointers(S) - before };
  };
  const k = await addOne(true), p = await addOne(false);
  if (k.why || p.why) { add(name, false, `keys: ${k.why || 'added'}; press: ${p.why || 'added'}`); }
  else {
    const same = J([k.got.d, k.got.m, k.got.rows, k.got.others]) === J([p.got.d, p.got.m, p.got.rows, p.got.others]);
    add(name, same && k.pd === 0 && p.pd > 0, `keys: ${J({ d: k.got.d, m: k.got.m, rows: k.got.rows })}; press: ${J({ d: p.got.d, m: p.got.m, rows: p.got.rows })}; ${k.pd} pointerdowns by the keys, ${p.pd} by the press`);
  }
  // The top bar takes F6 back to its last button used (region-keys.js): leave that its first, as a fresh visit has it.
  evalJs(S, `(() => { fe.select(null); fe.setBp('desktop'); const b = [...document.querySelectorAll('header.bar button:not([disabled])')].find((x) => x.getClientRects().length && !x.closest('[hidden]'));
    b?.focus({ preventScroll: true }); b?.blur(); return 1; })()`);
}
