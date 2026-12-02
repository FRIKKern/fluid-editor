// J14: a block reached, picked and moved by the keyboard alone, with real key presses: no pointer and no fe.select.
// reachBlock Tabs from the canvas until the block's gridcell has the focus and selects it with Enter (block-keys.js);
// selectAlso goes on with Alt+Tab, the selection kept, and adds each block with Shift+Enter (block-tab.js focusFrom);
// pressPath lifts the selection with Space, presses the arrows from one area to another, and drops it with Space, one undo
// step (key-lift.js). Each returns what it pressed, and missing: the key path it could not find, or null. For the trace
// moves (scripts/j14-trace-moves.mjs) and, next, the resize and button journeys.
import { evalJs, browser, pause } from './cmux.mjs';

// The canvas block with the focus, its id, or null: the frame focused in the editor and a block focused in the frame.
const FOCUSED = `(() => { const f = document.getElementById('site-frame'), a = f.contentDocument.activeElement;
  return JSON.stringify(document.activeElement === f && a?.matches?.('.fe-block') ? a.dataset.blockId : null); })()`;
export const focusedBlock = (S) => evalJs(S, FOCUSED);
// The selected blocks' ids, first-picked first.
export const selectedIds = (S) => evalJs(S, `(() => JSON.stringify(fe.selIds))()`);

// From the canvas with nothing focused in it: Tab, at most limit times (the walk may pass the editor's own bars and come
// round), until bid's block has the focus; then Enter selects it.
export async function reachBlock(S, bid, limit = 200) {
  evalJs(S, `(() => { const f = document.getElementById('site-frame'); document.activeElement?.blur?.(); f.focus(); f.contentDocument.activeElement?.blur?.(); return 1; })()`);
  for (let tabs = 1; tabs <= limit; tabs++) {
    browser(S, 'press', 'Tab'); await pause(40);
    if (focusedBlock(S) !== bid) continue;
    browser(S, 'press', 'Enter'); await pause(200);
    const sel = selectedIds(S), missing = sel.length === 1 && sel[0] === bid ? null : `Enter on ${bid} selected ${sel.join(', ') || 'nothing'}`;
    return { tabs, missing };
  }
  return { tabs: limit, missing: `${limit} Tabs from the canvas never focused ${bid}` };
}

// With a block selected and focused: for each id, Alt+Tab until it has the focus, then Shift+Enter adds it.
export async function selectAlso(S, ids, limit = 60) {
  const pressed = [];
  for (const id of ids) {
    let n = 0;
    while (focusedBlock(S) !== id && n < limit) { browser(S, 'press', 'Alt+Tab'); await pause(60); n++; }
    if (focusedBlock(S) !== id) return { pressed, missing: `${limit} Alt+Tabs never focused ${id}` };
    browser(S, 'press', 'Shift+Enter'); await pause(200); pressed.push(`Alt+Tab x${n}`, 'Shift+Enter');
    if (!selectedIds(S).includes(id)) return { pressed, missing: `Shift+Enter on ${id} did not add it: ${selectedIds(S).join(', ')}` };
  }
  return { pressed, missing: null };
}

// The arrows that take an area [r0, c0, r1, c1] to another of the same size, or missing: a change of size is no move.
export function arrowsFor(from, to) {
  if (to[2] - to[0] !== from[2] - from[0] || to[3] - to[1] !== from[3] - from[1]) return { keys: [], missing: `${from.join('/')} to ${to.join('/')} changes the size: no arrow path` };
  const dr = to[0] - from[0], dc = to[1] - from[1];
  return { keys: [...Array(Math.abs(dr)).fill(dr > 0 ? 'ArrowDown' : 'ArrowUp'), ...Array(Math.abs(dc)).fill(dc > 0 ? 'ArrowRight' : 'ArrowLeft')], missing: null };
}

// With the selection's block focused: Space lifts it, the arrows from from to to, Space drops it as one undo step. No
// arrow, no lift: nothing moves and no step is made.
export async function pressPath(S, from, to) {
  const { keys, missing } = arrowsFor(from, to);
  if (missing || !keys.length) return { keys, missing };
  browser(S, 'press', 'Space'); await pause(150);
  const lifted = evalJs(S, `(() => JSON.stringify(!!document.getElementById('site-frame').contentDocument.documentElement.dataset.lifted))()`);
  if (!lifted) return { keys: ['Space'], missing: `Space on ${focusedBlock(S)} did not lift the selection` };
  for (const k of keys) { browser(S, 'press', k); await pause(120); }
  browser(S, 'press', 'Space'); await pause(250);
  return { keys: ['Space', ...keys, 'Space'], missing: null };
}
