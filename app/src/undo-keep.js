// Undo outlives a reload of the tab (ours; not read on the oracle). The newest KEEP_STEPS undo steps of a page, each with
// its name, stay in this tab's session storage under the page's key with ':undo', with a fingerprint of the model they
// lead to. A reload (or a tab the browser restores) whose page opens as that model gets them back; a page that opens as
// anything else (another tab saved since, a page file opened, a fresh visit) drops them. The redo side is kept the same way;
// both share the KEEP_STEPS cap, the redo side up to half when the undo side fills it. Storage that is full or blocked keeps
// nothing and says nothing. A step's mark (history-marks.js) is kept as a third item beside its name, the page shown's as here.
import { undoLabelAt } from './step-labels.js'; import { markOf } from './history-marks.js';

export const KEEP_STEPS = 50;
const undoKey = (key) => `${key}:undo`;
function fingerprint(json) {
  let h = 5381;
  for (let i = 0; i < json.length; i++) h = ((h << 5) + h + json.charCodeAt(i)) | 0;
  return `${json.length}.${(h >>> 0).toString(36)}`;
}
const drop = (key) => { try { sessionStorage.removeItem(undoKey(key)); } catch {} };

function write(key, modelJson, stack, redo) {
  if (!stack.length && !redo.length) { drop(key); return; }
  const nr = Math.min(redo.length, Math.max(KEEP_STEPS - stack.length, KEEP_STEPS >> 1)), nu = Math.min(stack.length, KEEP_STEPS - nr);
  const side = (list, n, name) => { const out = []; for (let i = list.length - n; i < list.length; i++) { const mark = markOf(list[i]); out.push(mark ? [list[i], undoLabelAt(list, i, name), mark] : [list[i], undoLabelAt(list, i, name)]); } return out; };
  try { sessionStorage.setItem(undoKey(key), JSON.stringify({ at: fingerprint(modelJson), steps: side(stack, nu, 'undo'), redo: side(redo, nr, 'redo'), here: markOf(modelJson) || undefined })); } catch { drop(key); }
}

// The pages the kept steps walk through, oldest first (undo entries, the page opened, the redo entries), and keptBelow: how
// many steps at the foot of the undo stack came from before the reload, the undo history's 'Before reload' divider sits
// above the first of them. A step made after an Undo into them branches off: the stack stops matching there.
let walk = [];
export let keptBelow = 0;
function countKept(stack, modelJson) {
  let n = 0;
  while (n < stack.length && n < walk.length - 1 && stack[n] === walk[n]) n++;
  if (n > 0 && (n < stack.length ? stack[n] : modelJson) !== walk[n]) n--; // the last one led off the kept pages
  keptBelow = n;
}

// read() gives { modelJson, stack, redo } as they are once the running step is done; steps made in one go are written once.
let queued = null;
export function keepUndo(key, read) {
  if (!key) return;
  const first = !queued;
  queued = { key, read };
  if (first) queueMicrotask(() => { const q = queued; queued = null; const { modelJson, stack, redo = [] } = q.read(); countKept(stack, modelJson); write(q.key, modelJson, stack, redo); });
}

// The kept steps, each side oldest first (the redo side as its stack runs, the next Redo last), as [entry, name, mark], when this
// load is a reload or a restored tab and the page opened as the model they lead to; else none, and the store is dropped.
// here: the mark on the page opened, '' when none.
export function keptUndo(key, modelJson) {
  walk = []; keptBelow = 0;
  const none = { undo: [], redo: [], here: '' };
  if (!key) return none;
  let kept = null, nav = '';
  try { kept = JSON.parse(sessionStorage.getItem(undoKey(key)) || 'null'); } catch {}
  try { nav = performance.getEntriesByType('navigation')[0]?.type || ''; } catch {}
  if (!kept || !Array.isArray(kept.steps) || (nav !== 'reload' && nav !== 'back_forward') || kept.at !== fingerprint(modelJson)) { drop(key); return none; }
  const side = (list) => (Array.isArray(list) ? list : []).filter((s) => Array.isArray(s) && typeof s[0] === 'string').map(([entry, name, mark]) => [entry, typeof name === 'string' ? name : '', typeof mark === 'string' ? mark : '']);
  const undo = side(kept.steps), redo = side(kept.redo);
  walk = [...undo.map((s) => s[0]), modelJson, ...redo.map((s) => s[0]).reverse()];
  keptBelow = undo.length;
  return { undo, redo, here: typeof kept.here === 'string' ? kept.here : '' };
}
