// The top bar's Undo and Redo name the step they would take: title "Undo Moved t to 3/2/7/8", falling back to plain
// "Undo" or "Redo" when the step on top has no name (a text step's marks, a fresh page). aria-label stays "Undo" and
// "Redo": the oracle's buttons read that way and its probes find them by it (ours, the oracle's title is not read).
// Each name is kept beside its entry, by place on the stack, with the entry it was given for: a stack changed by a
// path that names nothing leaves a name whose entry no longer matches, and that one is not shown.
const names = { undo: [], redo: [] };

export function keepLabel(side, stack, label) {
  names[side][stack.length - 1] = { entry: stack.at(-1), label };
}

// The undo history keeps the newest UNDO_LIMIT steps: each is a whole copy of the page, so the oldest drop with their names.
export const UNDO_LIMIT = 500;
export function pushStep(stack, entry, label) {
  stack.push(entry); while (stack.length > UNDO_LIMIT) { stack.shift(); names.undo.shift(); }
  keepLabel('undo', stack, label);
}

export function labelOf(side, stack) {
  const kept = names[side][stack.length - 1];
  return kept && kept.entry === stack.at(-1) ? kept.label : '';
}

// typing: the name of the text step an open text edit would undo first, else nothing.
export function nameSteps(undoBtn, redoBtn, undoStack, redoStack, typing) {
  redoBtn.disabled = !redoStack.length;
  const undoName = typing || labelOf('undo', undoStack), redoName = labelOf('redo', redoStack);
  undoBtn.title = undoName ? `Undo ${undoName}` : 'Undo';
  redoBtn.title = redoName ? `Redo ${redoName}` : 'Redo';
}
