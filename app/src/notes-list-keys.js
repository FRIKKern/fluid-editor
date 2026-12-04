// The Notes list's keys (ours, not read on the oracle; block-notes.js binds them). Opened from the keyboard (Enter or Space
// on the top bar's Notes) the list takes the focus on its first control; a press leaves the focus where it was. Inside, Tab
// and Shift+Tab go round its controls, and Escape closes it and gives the focus back to the Notes button.
const CONTROLS = 'button, input, textarea, select, a[href], [tabindex]';
export const controlsOf = (list) => [...list.querySelectorAll(CONTROLS)].filter((el) => !el.disabled && !el.hidden && el.getAttribute('tabindex') !== '-1');

// After the list shows: byKey (the press had no pointer, click detail 0) focuses its first control. True when it moved.
export function opened(list, byKey) {
  if (!byKey) return false;
  const first = controlsOf(list)[0];
  if (!first) return false;
  first.focus({ preventScroll: true });
  return true;
}

// A keydown inside the open list: true when it was the list's key. showList(false) closes it; button: the Notes button.
export function listKey(e, { list, showList, button }) {
  if (e.metaKey || e.ctrlKey || e.altKey) return false;
  if (e.key === 'Escape') {
    e.preventDefault(); e.stopPropagation();
    showList(false); button?.focus({ preventScroll: true });
    return true;
  }
  if (e.key !== 'Tab') return false;
  const all = controlsOf(list);
  if (!all.length) return false;
  const at = all.indexOf(e.target), last = all.length - 1;
  const to = e.shiftKey ? (at <= 0 ? all[last] : null) : (at < 0 || at === last ? all[0] : null);
  if (!to) return false; // the browser's own Tab moves within the list
  e.preventDefault(); e.stopPropagation();
  to.focus({ preventScroll: true });
  return true;
}
