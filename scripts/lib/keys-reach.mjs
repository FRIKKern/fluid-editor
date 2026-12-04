// J14: reach a block, make a group and move it with real key presses alone: no pointer and no fe.select. For the trace
// moves (j14-trace-moves.mjs), and next the resize and button journeys. Each returns { ok, why } and names what failed.
import { evalJs, pause, browser } from './cmux.mjs';

const J = JSON.stringify;
// The block whose own element has the focus in the canvas (a link inside a Text is not its block), else null.
const focused = (S) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), e = f.contentDocument.activeElement;
  return JSON.stringify(document.activeElement === f && e?.matches?.('.fe-block') ? e.dataset.blockId : null); })()`);
const picked = (S) => evalJs(S, `(() => JSON.stringify(fe.selIds || []))()`);
const press = async (S, key, ms = 80) => { browser(S, 'press', key); await pause(ms); };

// Tab until the block's gridcell has the focus, Shift+Tab when it comes before the focused block in the canvas.
// fromCanvas: start at the canvas, as a fresh visit does.
export async function tabTo(S, bid, { fromCanvas = false, max = 60 } = {}) {
  if (fromCanvas) evalJs(S, `(() => { const f = document.getElementById('site-frame'); f.focus(); f.contentDocument.activeElement?.blur?.(); return 1; })()`);
  const back = evalJs(S, `(() => { const d = document.getElementById('site-frame').contentDocument, all = [...d.querySelectorAll('.fe-block')];
    const at = all.indexOf(d.activeElement?.closest?.('.fe-block')); return JSON.stringify(at >= 0 && all.findIndex((e) => e.dataset.blockId === ${J(bid)}) < at); })()`);
  for (let k = 0; k <= max; k++) {
    if (focused(S) === bid) return { ok: true, tabs: k };
    await press(S, back ? 'Shift+Tab' : 'Tab', 60);
  }
  return { ok: false, why: `${max} Tabs never focused ${bid}` };
}

// From the canvas, Tab to the block and Enter selects it (block-keys.js).
export async function reachBlock(S, bid) {
  const r = await tabTo(S, bid, { fromCanvas: true });
  if (!r.ok) return r;
  await press(S, 'Enter', 200);
  const sel = picked(S);
  return sel.length === 1 && sel[0] === bid && focused(S) === bid ? r : { ok: false, why: `Enter on ${bid} left ${J(sel)} selected, focus on ${focused(S)}` };
}

// With one block selected and focused, adds ids to it: Cmd+A picks the section, then Tab (which walks the focus while a
// group is picked, block-tab.js) and Shift+Enter take out each block not in the group; the focus ends back on the first.
export async function selectAlso(S, ids) {
  if (!ids.length) return { ok: true };
  const { sid, bid } = evalJs(S, `(() => JSON.stringify({ sid: fe.sel?.sid, bid: fe.sel?.bid }))()`);
  const keep = new Set([bid, ...ids]);
  const all = evalJs(S, `(() => JSON.stringify(fe.model.sections.find((s) => s.id === ${J(sid)}).blocks.filter((b) => !b.layout[fe.bp]?.hidden).map((b) => b.id)))()`);
  await press(S, 'Meta+a', 200);
  if (picked(S).length !== all.length) return { ok: false, why: `Cmd+A picked ${J(picked(S))}` };
  for (const id of all.filter((x) => !keep.has(x))) {
    const r = await tabTo(S, id);
    if (!r.ok) return r;
    await press(S, 'Shift+Enter', 150);
  }
  const back = await tabTo(S, bid);
  const sel = picked(S);
  if (!back.ok) return back;
  return sel.length === keep.size && sel.every((x) => keep.has(x)) ? { ok: true } : { ok: false, why: `the group is ${J(sel)}, want ${J([...keep])}` };
}

// The arrows that carry the focused selection from one area to another, lifted with Space so the whole move is one
// undo step and dropped with Space (key-lift.js). An arrow moves, never resizes: a change of size has no path here.
export async function pressPath(S, from, to) {
  if (to[2] - to[0] !== from[2] - from[0] || to[3] - to[1] !== from[3] - from[1]) return { ok: false, why: `no arrow path resizes ${from.join('/')} to ${to.join('/')}` };
  const dr = to[0] - from[0], dc = to[1] - from[1];
  const keys = [...Array(Math.abs(dc)).fill(dc > 0 ? 'ArrowRight' : 'ArrowLeft'), ...Array(Math.abs(dr)).fill(dr > 0 ? 'ArrowDown' : 'ArrowUp')];
  if (!keys.length) return { ok: true, keys };
  await press(S, 'Space', 150);
  const lifted = evalJs(S, `(() => JSON.stringify(document.getElementById('site-frame').contentDocument.documentElement.dataset.lifted ?? null))()`);
  if (!lifted) return { ok: false, why: 'Space lifted nothing' };
  for (const k of keys) await press(S, k, 80);
  await press(S, 'Space', 200);
  return { ok: true, keys };
}
