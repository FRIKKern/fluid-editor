// J14 keys: every recorded drag and key move (traces/ whose gesture is 'key' or 'drag': J04, J07) done again by the
// keyboard alone, and its end compared with the oracle's as Gate C does (scripts/replay.mjs). Desktop traces only: the
// phone ones (T0015, T0016) need replay.mjs's 428px frame, whose text heights stretch the rows. The trace's before state is
// loaded (lib/trace-model.mjs modelFor), its block reached by Tab from the canvas and selected with Enter, each 'also'
// block added with Alt+Tab and Shift+Enter, then lifted, moved by the arrows from before to the oracle's after, and
// dropped (lib/keys-reach.mjs). The whole after state is compared with diffStates, then one Cmd+Z with the trace's undo.
// A trace held Alt (T0024): on ours Alt at a drag's press drags out a copy (drag-copy.js), and Alt+Arrow is no move of
// its own, so its arrows are plain ones. A pointerdown anywhere in the editor or its canvas during a row fails the row.
// A trace no key path reaches is a failing row that names the missing path. run({ S, add }): add(name, ok, detail).
import { readdirSync, readFileSync } from 'node:fs';
import { evalJs, pause, browser } from './lib/cmux.mjs';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { reachBlock, selectAlso, pressPath } from './lib/keys-reach.mjs';

const dir = new URL('../traces/', import.meta.url);
const TRACES = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')))
  .filter((t) => (t.gesture?.kind === 'key' || t.gesture?.kind === 'drag') && t.layout === 'desktop');

// The trace's section as replay.mjs reads it: rows, each block's area and z, repeated ids, and anything outside it.
const READ = (sid) => `(() => {
  const all = fe.model.sections, s = all.find((x) => x.id === ${JSON.stringify(sid)}), blocks = {}, dupes = [], others = [], sections = [];
  for (const b of s.blocks) { if (Object.hasOwn(blocks, b.id)) dupes.push(b.id); blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z }; }
  for (const o of all) if (o !== s) { sections.push(o.id); for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id); }
  return JSON.stringify({ rows: s.rows[fe.bp], blocks, dupes, others, sections });
})()`;

// Every pointerdown in the editor and in its canvas is counted, the listener put on each window once.
const WATCH = `(() => { const f = document.getElementById('site-frame');
  for (const w of [window, f.contentWindow]) if (!w.__j14Watch) { w.__j14Watch = true; w.addEventListener('pointerdown', () => { window.__j14Pointers = (window.__j14Pointers || 0) + 1; }, true); }
  window.__j14Pointers = 0; return 1; })()`;

export async function run({ S, add }) {
  if (!TRACES.length) { add('J14 keys: traces to replay', false, 'no key or drag trace in traces/'); return; }
  for (const t of TRACES) {
    const g = t.gesture, ids = [g.target, ...(g.also || [])], name = `J14 keys: ${t.id}`;
    evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fe.setBp('desktop'); fe.load(${JSON.stringify(modelFor(t))}); ${t.layout !== 'desktop' ? `fe.setBp(${JSON.stringify(t.layout)});` : ''}
      const d = document.getElementById('site-frame').contentDocument; await d.fonts.ready; await d.fonts.load('400 16px Poppins'); await d.fonts.load('500 16px Poppins'); await sleep(300); return 1; })()`);
    evalJs(S, WATCH);
    const steps = [], missing = [];
    const reach = await reachBlock(S, g.target);
    steps.push(`Tab x${reach.tabs}`, 'Enter');
    if (reach.missing) missing.push(reach.missing);
    if (!missing.length && g.also?.length) { const also = await selectAlso(S, g.also); steps.push(...also.pressed); if (also.missing) missing.push(also.missing); }
    // The whole selection moves as one, so the target's own move is the path.
    if (!missing.length) { const path = await pressPath(S, t.before.blocks[g.target].area, t.after.blocks[g.target].area); steps.push(...path.keys); if (path.missing) missing.push(path.missing); }
    const after = evalJs(S, READ(t.section.id)), diffs = diffStates(t.after, after);
    browser(S, 'press', 'Meta+z'); await pause(300);
    const undoDiffs = diffStates(t.undo.afterUndo, evalJs(S, READ(t.section.id)));
    const pointers = evalJs(S, `(() => JSON.stringify(window.__j14Pointers || 0))()`);
    const ok = !missing.length && !diffs.length && !undoDiffs.length && pointers === 0;
    add(`${name}: ${ids.length > 1 ? `${ids.length} blocks` : 'its block'} reached, moved and undone by keys alone end as the oracle's`, ok,
      JSON.stringify({ keys: steps.join(' '), missing, after: diffs, undo: undoDiffs, pointers }));
  }
  evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select(null); return 1; })()`);
}
