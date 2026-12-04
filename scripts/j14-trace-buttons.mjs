// J14: the recorded toolbar presses (traces/, J07, J08, J09) done again with the keyboard alone. Each trace whose gesture is a
// button is loaded as replay.mjs loads it; a phone trace switches to the Mobile view with Alt+Shift+M. Its block is reached by
// Tab from the canvas and selected with Enter, its 'also' blocks joined to it (lib/keys-reach.mjs). Alt+F10 focuses the
// toolbar (bar-keys.js), ArrowRight walks to the button by its name and Enter presses it; Align Group opens on Enter, and its
// menu's items are on the same bar, so ArrowRight walks on to the item and Enter presses that. The z-order traces are pressed
// a second time by Shift+ArrowUp or Shift+ArrowDown (z-keys.js), which must end the same. The end state is compared with the
// trace's after as Gate C does, and one Cmd+Z with its undo. No pointer and no fe.select: a pointerdown fails the row.
import { readdirSync, readFileSync } from 'node:fs';
import { evalJs, pause, browser } from './lib/cmux.mjs';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { reachBlock, selectAlso } from './lib/keys-reach.mjs';

const J = JSON.stringify;
const dir = new URL('../traces/', import.meta.url);
const TRACES = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')))
  .filter((t) => t.gesture.kind === 'button');
// The keys the oracle's toolbar tips name for its z-order buttons (toolbar.js, z-keys.js).
const Z_KEYS = { 'Move Forward': 'Shift+ArrowUp', 'Move Backward': 'Shift+ArrowDown' };

// The section as replay.mjs reads it: rows, each block's area and z, and any stray block or section.
const READ = (sid) => `(() => { const all = fe.model.sections, s = all.find((x) => x.id === ${J(sid)}), blocks = {}, dupes = [], others = [], sections = [];
  for (const b of s.blocks) { if (Object.hasOwn(blocks, b.id)) dupes.push(b.id); blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z }; }
  for (const o of all) if (o !== s) { sections.push(o.id); for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id); }
  return JSON.stringify({ rows: s.rows[fe.bp], blocks, dupes, others, sections }); })()`;
// The name of the focused toolbar button, null when the focus is not in the toolbar.
const barFocus = (S) => evalJs(S, `(() => { const tb = document.getElementById('block-toolbar'), a = document.activeElement;
  return JSON.stringify(tb && tb.contains(a) ? a.getAttribute('aria-label') : null); })()`);
const press = async (S, key, ms = 80) => { browser(S, 'press', key); await pause(ms); };

// ArrowRight round the bar's buttons until the one named has the focus.
async function walkTo(S, label, max = 30) {
  const seen = [];
  for (let k = 0; k <= max; k++) {
    const at = barFocus(S);
    if (at === label) return { ok: true, steps: k };
    if (at === null) return { ok: false, why: `the focus left the toolbar after ${J(seen)}` };
    seen.push(at);
    await press(S, 'ArrowRight');
  }
  return { ok: false, why: `${max} ArrowRights never reached ${label}: ${J(seen)}` };
}

// Loaded with the canvas's fonts in, nothing selected, every pointerdown counted; Alt+Shift+M for a phone trace; the block
// and its group reached and selected by keys.
async function start(S, t) {
  const g = t.gesture;
  const ready = evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); fe.setBp('desktop'); fe.load(${J(modelFor(t))}); await sleep(300);
    const f = document.getElementById('site-frame'), d = f.contentDocument; await d.fonts.ready; await sleep(200);
    for (const W of [window, f.contentWindow]) if (!W.__j14Watch) { W.__j14Watch = 1; W.addEventListener('pointerdown', () => { window.__j14Pointers++; }, true); }
    window.__j14Pointers = 0; return JSON.stringify((fe.selIds || []).length === 0); })()`);
  if (ready !== true) return { ok: false, why: 'a block was selected after the load' };
  if (t.layout === 'mobile') {
    await press(S, 'Alt+Shift+m', 700);
    const bp = evalJs(S, `(() => JSON.stringify(fe.bp))()`);
    if (bp !== 'mobile') return { ok: false, why: `Alt+Shift+M left the view on ${bp}` };
  }
  const reach = await reachBlock(S, g.target);
  if (!reach.ok) return { ok: false, why: `reach: ${reach.why}` };
  const also = await selectAlso(S, g.also || []);
  if (!also.ok) return { ok: false, why: `also: ${also.why}` };
  return { ok: true, tabs: reach.tabs };
}

// The after state, then one Cmd+Z against the undo, the pointerdowns counted; the selection let go for the next row.
async function finish(S, t, add, name, keys) {
  const diffs = diffStates(t.after, evalJs(S, READ(t.section.id)));
  await press(S, 'Meta+z', 250);
  const undoDiffs = t.undo?.afterUndo ? diffStates(t.undo.afterUndo, evalJs(S, READ(t.section.id))) : ['the trace has no undo state'];
  const pointers = evalJs(S, `(() => JSON.stringify(window.__j14Pointers))()`);
  evalJs(S, `(() => { fe.select(null); return 1; })()`);
  add(name, !diffs.length && !undoDiffs.length && pointers === 0,
    `keys ${keys.join(' ')}; after: ${diffs.join('; ') || 'same'}; undo: ${undoDiffs.join('; ') || 'same'}; ${pointers} pointerdowns`);
}

export async function run({ S, add }) {
  if (!TRACES.length) { add('J14 keys button: a button trace to replay', false, 'none in traces/'); return; }
  for (const t of TRACES) {
    const g = t.gesture, [button, item] = g.button.split('>');
    const view = t.layout === 'mobile' ? 'Alt+Shift+M, ' : '';
    const name = `J14 keys button: ${t.id} ${view}Alt+F10 to ${g.button.replace('>', ' then ')} by keys alone ends as the oracle's press`;
    const fail = (why) => add(name, false, why);
    const s = await start(S, t);
    if (!s.ok) { fail(s.why); continue; }
    const keys = [`${s.tabs} Tabs`, 'Enter'];
    await press(S, 'Alt+F10', 200);
    if (barFocus(S) === null) { fail('Alt+F10 left the focus out of the toolbar'); continue; }
    keys.push('Alt+F10');
    const to = await walkTo(S, button);
    if (!to.ok) { fail(to.why); continue; }
    keys.push(`${to.steps} ArrowRight`, 'Enter');
    await press(S, 'Enter', 300);
    if (item) {
      // Align Group opens its menu on Enter, the focus kept on Align Group (bar-keys.js); its items are the bar's last buttons.
      const open = evalJs(S, `(() => JSON.stringify(document.querySelector('#block-toolbar [data-tb="align-menu"]')?.getAttribute('aria-expanded') ?? null))()`);
      if (open !== 'true') { fail(`Enter on ${button} left its menu ${open === null ? 'gone' : 'shut'}`); continue; }
      const it = await walkTo(S, item);
      if (!it.ok) { fail(`menu: ${it.why}`); continue; }
      keys.push(`${it.steps} ArrowRight`, 'Enter');
      await press(S, 'Enter', 300);
    }
    await finish(S, t, add, name, keys);
  }
  // The z-order traces again by their keys, which must end as the button does.
  for (const t of TRACES.filter((x) => Z_KEYS[x.gesture.button])) {
    const key = Z_KEYS[t.gesture.button], name = `J14 keys button: ${t.id} ${t.gesture.button} by ${key} ends as the oracle's press`;
    const s = await start(S, t);
    if (!s.ok) { add(name, false, s.why); continue; }
    await press(S, key, 250);
    await finish(S, t, add, name, [`${s.tabs} Tabs`, 'Enter', key]);
  }
  evalJs(S, `(() => { fe.select(null); fe.setBp('desktop'); return 1; })()`);
}
