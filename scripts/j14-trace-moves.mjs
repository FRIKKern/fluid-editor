// J14: the recorded key moves and drags (traces/, J04 and J07) done again with the keyboard alone. Each desktop trace whose
// gesture is a key or a drag is loaded as replay.mjs loads it; its block is reached by Tab from the canvas and selected
// with Enter, its 'also' blocks joined to it (lib/keys-reach.mjs), and the arrows that take it from the trace's before to
// the oracle's after are pressed. The end state is compared with the trace's after as Gate C does, and one Cmd+Z with its
// undo. No pointer and no fe.select: a pointerdown in the editor or the canvas during a row fails it. Alt on the oracle's
// drag held the snap off; on ours an Alt drag copies and an arrow never snaps, so its arrows go plain. One row per trace.
import { readdirSync, readFileSync } from 'node:fs';
import { evalJs, pause, browser } from './lib/cmux.mjs';
import { diffStates } from './lib/trace.mjs';
import { modelFor } from './lib/trace-model.mjs';
import { reachBlock, selectAlso, pressPath } from './lib/keys-reach.mjs';

const J = JSON.stringify;
const dir = new URL('../traces/', import.meta.url);
const TRACES = readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8')))
  .filter((t) => t.layout === 'desktop' && (t.gesture.kind === 'key' || t.gesture.kind === 'drag'));

// The section as replay.mjs reads it: rows, each block's area and z, and any stray block or section.
const READ = (sid) => `(() => { const all = fe.model.sections, s = all.find((x) => x.id === ${J(sid)}), blocks = {}, dupes = [], others = [], sections = [];
  for (const b of s.blocks) { if (Object.hasOwn(blocks, b.id)) dupes.push(b.id); blocks[b.id] = { area: b.layout[fe.bp].area, z: b.layout[fe.bp].z }; }
  for (const o of all) if (o !== s) { sections.push(o.id); for (const b of o.blocks) for (const k of [b, ...(b.children || [])]) others.push(o.id + '/' + k.id); }
  return JSON.stringify({ rows: s.rows[fe.bp], blocks, dupes, others, sections }); })()`;

export async function run({ S, add }) {
  if (!TRACES.length) { add('J14 keys: a key or drag trace to replay', false, 'none in traces/'); return; }
  for (const t of TRACES) {
    const g = t.gesture, name = `J14 keys: ${t.id} by keys alone ends as the oracle's ${g.kind}`;
    // Loaded with the canvas's fonts in, nothing selected, and every pointerdown in the editor or the canvas counted.
    const ready = evalJs(S, `(async () => { const sleep = (x) => new Promise((r) => setTimeout(r, x)); fe.setBp('desktop'); fe.load(${J(modelFor(t))}); await sleep(300);
      const f = document.getElementById('site-frame'), d = f.contentDocument; await d.fonts.ready; await sleep(200);
      for (const W of [window, f.contentWindow]) if (!W.__j14Watch) { W.__j14Watch = 1; W.addEventListener('pointerdown', () => { window.__j14Pointers++; }, true); }
      window.__j14Pointers = 0; return JSON.stringify((fe.selIds || []).length === 0); })()`);
    const fail = (why) => add(name, false, why);
    if (ready !== true) { fail('a block was selected after the load'); continue; }
    const reach = await reachBlock(S, g.target);
    if (!reach.ok) { fail(`reach: ${reach.why}`); continue; }
    const also = await selectAlso(S, g.also || []);
    if (!also.ok) { fail(`also: ${also.why}`); continue; }
    const path = await pressPath(S, t.before.blocks[g.target].area, t.after.blocks[g.target].area);
    if (!path.ok) { fail(`missing key path: ${path.why}`); continue; }
    const diffs = diffStates(t.after, evalJs(S, READ(t.section.id)));
    browser(S, 'press', 'Meta+z'); await pause(250);
    const undoDiffs = t.undo?.afterUndo ? diffStates(t.undo.afterUndo, evalJs(S, READ(t.section.id))) : ['the trace has no undo state'];
    const pointers = evalJs(S, `(() => JSON.stringify(window.__j14Pointers))()`);
    evalJs(S, `(() => { fe.select(null); return 1; })()`);
    add(name, !diffs.length && !undoDiffs.length && pointers === 0,
      `keys ${path.keys.join(' ') || 'none'} after ${reach.tabs} Tabs; after: ${diffs.join('; ') || 'same'}; undo: ${undoDiffs.join('; ') || 'same'}; ${pointers} pointerdowns`);
  }
}
