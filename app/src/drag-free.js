// Ours, not read on the oracle: Cmd (Ctrl off a Mac) held during a block drag turns the center snap off, so the block
// lands in the cells under it and an odd width keeps its width. Read while held: a pointer move carries the key, and the
// key pressed or let go with the pointer still takes or frees it at once, as Shift's row lock does (drag-axis.js).
let held = false;

export const isFreeKey = (e) => !!(e && (e.metaKey || e.ctrlKey));

// A pointer event sets the held state from its keys. A key event for Meta or Control sets it and says true, so the
// drag is redrawn; any other key changes nothing and says false.
export function holdFree(e) {
  if (e.type === 'keydown' || e.type === 'keyup') {
    if (e.key !== 'Meta' && e.key !== 'Control') return false;
    held = e.type === 'keydown';
    return true;
  }
  held = isFreeKey(e);
  return true;
}

export const freeHeld = () => held;
