// Undo outlives a reload of the tab (ours; not read on the oracle). The newest KEEP_STEPS undo steps of a page, each with
// its name, stay in this tab's session storage under the page's key with ':undo', with a fingerprint of the model they
// lead to. A reload (or a tab the browser restores) whose page opens as that model gets them back; a page that opens as
// anything else (another tab saved since, a page file opened, a fresh visit) drops them. Redo is not kept. Storage that is
// full or blocked keeps nothing and says nothing.
import { undoLabelAt } from './step-labels.js';

export const KEEP_STEPS = 50;
const undoKey = (key) => `${key}:undo`;
function fingerprint(json) {
  let h = 5381;
  for (let i = 0; i < json.length; i++) h = ((h << 5) + h + json.charCodeAt(i)) | 0;
  return `${json.length}.${(h >>> 0).toString(36)}`;
}
const drop = (key) => { try { sessionStorage.removeItem(undoKey(key)); } catch {} };

function write(key, modelJson, stack) {
  if (!stack.length) { drop(key); return; }
  const steps = [];
  for (let i = Math.max(0, stack.length - KEEP_STEPS); i < stack.length; i++) steps.push([stack[i], undoLabelAt(stack, i)]);
  try { sessionStorage.setItem(undoKey(key), JSON.stringify({ at: fingerprint(modelJson), steps })); } catch { drop(key); }
}

// read() gives { modelJson, stack } as they are once the running step is done; steps made in one go are written once.
let queued = null;
export function keepUndo(key, read) {
  if (!key) return;
  const first = !queued;
  queued = { key, read };
  if (first) queueMicrotask(() => { const q = queued; queued = null; const { modelJson, stack } = q.read(); write(q.key, modelJson, stack); });
}

// The kept steps, oldest first, as [entry, name], when this load is a reload or a restored tab and the page opened as the
// model they lead to; else none, and the store is dropped.
export function keptUndo(key, modelJson) {
  if (!key) return [];
  let kept = null, nav = '';
  try { kept = JSON.parse(sessionStorage.getItem(undoKey(key)) || 'null'); } catch {}
  try { nav = performance.getEntriesByType('navigation')[0]?.type || ''; } catch {}
  if (!kept || !Array.isArray(kept.steps) || (nav !== 'reload' && nav !== 'back_forward') || kept.at !== fingerprint(modelJson)) { drop(key); return []; }
  return kept.steps.filter((s) => Array.isArray(s) && typeof s[0] === 'string').map(([entry, name]) => [entry, typeof name === 'string' ? name : '']);
}
