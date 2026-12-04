// Undo and Redo bring back the selection held when each step was made (ours, not read on the oracle). Each undo entry keeps,
// beside it by place on the stack as step-labels.js keeps its name, the blocks selected just before the step and just after
// it: Undo selects the first again, Redo the second. A step made with nothing selected leaves nothing selected. An entry
// pushed by a path that keeps no selection, or one whose place now holds another entry, has none: today's rule holds then.
const kept = { undo: [], redo: [] };
const copy = (sel) => (sel ? { sid: sel.sid, ids: [sel.bid, ...(sel.more || [])] } : null);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The selection held while the page was `json`. select() moves it only while the page is as the last step left it, so
// a step that changes the selection on its way (a Delete lets its blocks go before it commits) keeps the one before it.
let held = null;
export function holdSel(sel, json) { held = { json, sel: copy(sel) }; }
export function selMoved(sel, page) {
  const now = copy(sel);
  if (held && same(held.sel, now)) return;
  const json = page();
  if (!held || held.json === json) held = { json, sel: now };
}

// commit(): the step just pushed on the undo stack, made from the page `before`, with `sel` selected after it.
export function keepSel(stack, before, sel, json) {
  const was = held && held.json === before ? held.sel : copy(sel);
  kept.undo[stack.length - 1] = { entry: stack.at(-1), before: was, after: copy(sel) };
  holdSel(sel, json);
}

// The step commit() just pushed was a Text edit's (editor.js commitTextSteps). The oracle lets the block go on that step's
// Undo and Redo outside the edit: the Undo button after the edit was left, Redo after the Undo button closed it, Cmd+Z or
// Cmd+Shift+Z with nothing selected (CAP-Y2KEYS2.json "then Redo button", CAP-Y2KEYS3.json to CAP-Y2KEYS8.json, CAP-Y2SCORE.json
// S6, read Write: false). So Undo and Redo bring no selection back for it and today's rule holds; the record stays for the
// history's This block switch (history-block.js).
export function textStepSel(stack) {
  const k = kept.undo[stack.length - 1];
  if (k && k.entry === stack.at(-1)) k.text = true;
}

// The undo history drops its oldest step (step-labels.js pushStep): its selection goes with it.
export function dropOldestSel() { kept.undo.shift(); }

// Undo (side 'undo') or Redo ('redo'), before `from` pops the entry it takes and after `to` got the page it leaves: the
// record goes across with it. Gives the selection to bring back ({ sid, ids } or null), or undefined when the step kept none.
export function passSel(side, from, to) {
  const i = from.length - 1, k = kept[side][i];
  const rec = k && k.entry === from[i] ? k : null;
  kept[side === 'undo' ? 'redo' : 'undo'][to.length - 1] = rec && { ...rec, entry: to.at(-1) };
  if (!rec || rec.text) return undefined;
  return side === 'undo' ? rec.before : rec.after;
}

// The kept selections of the steps on `stack` (side 'undo' or 'redo'), by place: null where a step kept none (history-block.js).
export function selsOf(side, stack) {
  return stack.map((e, i) => { const k = kept[side][i]; return k && k.entry === e ? k : null; });
}
