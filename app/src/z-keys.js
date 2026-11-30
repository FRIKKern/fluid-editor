// Shift+ArrowUp is Move Forward and Shift+ArrowDown Move Backward, as the toolbar's tips name them (TOOLBARS.json); on the
// oracle Shift+ArrowDown leaves the block's area and takes one undo step, Shift+ArrowRight takes none (KEYS.json).
// Shift+ArrowLeft and Shift+ArrowRight do nothing. Not read: the z values after the key, a group, the phone view.
export function zKeyStep(e) {
  if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey) return null;
  return e.key === 'ArrowUp' ? 'forward' : e.key === 'ArrowDown' ? 'backward' : null;
}
