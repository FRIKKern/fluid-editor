// J14: the recorded resizes (traces/, J05 and the phone resize of J09) done again with the keyboard alone. Each resize trace
// is loaded as replay.mjs loads it; a phone trace goes to the Mobile view by keys (F6 to the top bar, Tab to its Mobile View
// toggle, Enter); its block is reached by Tab from the canvas and selected with Enter (lib/keys-reach.mjs), lifted with
// Space so the resize is one undo step (key-lift.js), and Cmd+Arrow moves an end edge (e, s), Cmd+Shift+Arrow a start edge
// (w, n), once per column and row of the trace's drag; Space drops it. The end state is compared with the trace's after as
// Gate C does, and one Cmd+Z with its undo. No pointer and no fe.select: a pointerdown in the editor or the canvas fails the
// row. Shift on the oracle's corner drag (T0009) gives the same after as without it, and on ours Shift with Cmd+Arrow moves
// the start edges, so its keys go without Shift, named in the row. A resize past the section's foot grows the section, as
// the drag does (growRows in the editor's Cmd+Arrow). One row per trace.
import { readdirSync, readFileSync } from 'node:fs';
import { evalJs, pause, browser } from './lib/cmux.mjs';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { reachBlock } from './lib/keys-reach.mjs';

const J = JSON.stringify;
const dir = new URL('../traces/', import.meta.url);
const RESIZES = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')))
  .filter((t) => t.gesture.kind === 'resize');

// The section as replay.mjs reads it: rows, each block's area and z, and any stray block or section.
const READ = (sid) => `(() => { const all = fe.model.sections, s = all.find((x) => x.id === ${J(sid)}), blocks = {}, dupes = [], others = [], sections = [];
  for (const b of s.blocks) { if (Object.hasOwn(blocks, b.id)) dupes.push(b.id); blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z }; }
  for (const o of all) if (o !== s) { sections.push(o.id); for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id); }
  return JSON.stringify({ rows: s.rows[fe.bp], blocks, dupes, others, sections }); })()`;

// The keys for a handle drag: e and s move the end edges (Cmd+Arrow), w and n the start edges (Cmd+Shift+Arrow), one press
// per column or row, in the drag's direction.
export function resizeKeys(g) {
  const keys = [], cols = g.by?.cols || 0, rows = g.by?.rows || 0;
  const run = (n, start, plus, minus) => { for (let k = 0; k < Math.abs(n); k++) keys.push(`Meta+${start ? 'Shift+' : ''}${n > 0 ? plus : minus}`); };
  for (const h of g.handle) {
    if (h === 'e' || h === 'w') run(cols, h === 'w', 'ArrowRight', 'ArrowLeft');
    if (h === 's' || h === 'n') run(rows, h === 'n', 'ArrowDown', 'ArrowUp');
  }
  return keys;
}

const press = async (S, key, ms = 80) => { browser(S, 'press', key); await pause(ms); };
const active = (S) => evalJs(S, `(() => { const a = document.activeElement; return JSON.stringify({ id: a?.id || '', top: !!a?.closest?.('header.bar') }); })()`);

// F6 until the focus is in the top bar, Tab (or Shift+Tab) to its Device group, whose one Tab stop is the picked view
// (stroke-keys.js choiceArrows), the arrows to Mobile View, Enter.
async function mobileByKeys(S) {
  for (let k = 0; k < 6 && !active(S).top; k++) await press(S, 'F6', 120);
  if (!active(S).top) return { ok: false, why: 'F6 never reached the top bar' };
  const back = evalJs(S, `(() => { const all = [...document.querySelectorAll('header.bar button, header.bar [tabindex]')], m = document.getElementById('bp-mobile');
    return JSON.stringify(all.indexOf(m) < all.indexOf(document.activeElement)); })()`);
  const device = (a) => a.id === 'bp-mobile' || a.id === 'bp-desktop';
  for (let k = 0; k < 40 && !device(active(S)); k++) await press(S, back ? 'Shift+Tab' : 'Tab', 60);
  for (let k = 0; k < 4 && active(S).id === 'bp-desktop'; k++) await press(S, 'ArrowRight', 120);
  if (active(S).id !== 'bp-mobile') return { ok: false, why: `Tab and the arrows in the top bar never reached Mobile View (focus on ${active(S).id || 'none'})` };
  await press(S, 'Enter', 500);
  const bp = evalJs(S, `(() => JSON.stringify(fe.bp))()`);
  return bp === 'mobile' ? { ok: true } : { ok: false, why: `Enter on Mobile View left the ${bp} view` };
}

export async function run({ S, add }) {
  if (!RESIZES.length) { add('J14 keys resize: a resize trace to replay', false, 'none in traces/'); return; }
  for (const t of RESIZES) {
    const g = t.gesture, name = `J14 keys resize: ${t.id} (${t.layout} ${g.handle}) by keys alone ends as the oracle's resize`;
    const fail = (why) => add(name, false, why);
    // Loaded in the desktop view with the canvas's fonts in, nothing selected, and every pointerdown in the editor or the canvas counted.
    const ready = evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); fe.setBp('desktop'); fe.load(${J(modelFor(t))}); await sleep(300);
      const f = document.getElementById('site-frame'), d = f.contentDocument; await d.fonts.ready; await sleep(200);
      for (const W of [window, f.contentWindow]) if (!W.__j14Watch) { W.__j14Watch = 1; W.addEventListener('pointerdown', () => { window.__j14Pointers++; }, true); }
      window.__j14Pointers = 0; return JSON.stringify((fe.selIds || []).length === 0); })()`);
    if (ready !== true) { fail('a block was selected after the load'); continue; }
    if (t.layout === 'mobile') {
      const m = await mobileByKeys(S);
      if (!m.ok) { fail(`Mobile view: ${m.why}`); continue; }
      await pause(300);
    }
    const reach = await reachBlock(S, g.target);
    if (!reach.ok) { fail(`reach: ${reach.why}`); continue; }
    const keys = resizeKeys(g);
    if (!keys.length) { fail(`no key resizes handle ${g.handle} by ${J(g.by)}`); continue; }
    await press(S, 'Space', 200);
    const lifted = evalJs(S, `(() => JSON.stringify(document.getElementById('site-frame').contentDocument.documentElement.dataset.lifted ?? null))()`);
    if (!lifted) { fail('Space lifted nothing'); continue; }
    for (const k of keys) await press(S, k, 120);
    await press(S, 'Space', 250);
    const diffs = diffStates(t.after, evalJs(S, READ(t.section.id)));
    await press(S, 'Meta+z', 250);
    const undoDiffs = t.undo?.afterUndo ? diffStates(t.undo.afterUndo, evalJs(S, READ(t.section.id))) : ['the trace has no undo state'];
    const pointers = evalJs(S, `(() => JSON.stringify(window.__j14Pointers))()`);
    // F6 takes the top bar back to its last button used: hand that to its first again, as the later region-keys rows expect.
    evalJs(S, `(() => { fe.select(null); fe.setBp('desktop'); const first = [...document.querySelectorAll('header.bar button:not([disabled])')].find((x) => x.getClientRects().length && !x.closest('[hidden]'));
      if (${J(t.layout === 'mobile')} && first) { first.focus({ preventScroll: true }); first.blur(); } return 1; })()`);
    const mapped = g.shift ? '; the drag held Shift, which gave the after it gives without; on ours Shift with Cmd+Arrow moves the start edges, so the keys go without' : '';
    add(name, !diffs.length && !undoDiffs.length && pointers === 0,
      `${t.layout === 'mobile' ? 'Mobile view by F6, Tab and Enter; ' : ''}keys Space ${keys.join(' ')} Space after ${reach.tabs} Tabs${mapped}; after: ${diffs.join('; ') || 'same'}; undo: ${undoDiffs.join('; ') || 'same'}; ${pointers} pointerdowns`);
  }
}
