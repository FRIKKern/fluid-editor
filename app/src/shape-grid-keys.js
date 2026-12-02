// The image Shape view's tabs and tiles, the Shape style picker and the Button's icons from the keys (ours, not read on the oracle). Each
// grid is one Tab stop, held by the picked tile, else the first, as the font list's rows are (font-list.js fontRowFocus):
// ArrowLeft and ArrowRight move one tile, ArrowUp and ArrowDown one row of three, Home and End to the ends, and Enter or
// Space picks as a press does. The tabs are one stop too: ArrowLeft and ArrowRight switch tab, ArrowDown goes to its tiles.
const GRIDS = '.bp-ishape-grid, .sh-grid, .bp-btn-icons', TABS = '.bp-ishape-tabs', COLS = 3;
const PICKS = ['data-image-shape', 'data-image-tab', 'data-shape-pick', 'data-btn-icon'];
const colsOf = (box) => (box.matches('.bp-btn-icons') ? 8 : COLS); // the Button's icons (button-icon.js): two rows of eight
const items = (box) => [...box.children].filter((e) => e.matches('button'));

// Puts the box's one stop on `to`, focused and scrolled into sight; with no `to`, on the picked item or the first, unfocused.
export function gridStop(box, to) {
  const all = items(box), on = to || all.find((e) => e.classList.contains('is-on')) || all[0];
  for (const e of all) e.tabIndex = e === on ? 0 : -1;
  if (to) { to.focus({ preventScroll: true }); to.scrollIntoView({ block: 'nearest' }); }
  return on;
}
// A press redraws the panel: the focus goes on to the same item drawn again, while it shows.
function press(item, host) {
  const attr = PICKS.find((a) => item.hasAttribute(a)), v = attr && item.getAttribute(attr);
  item.click();
  if (!attr || (item.isConnected && document.activeElement === item)) return;
  const again = host.querySelector(`[${attr}="${CSS.escape(v)}"]`);
  if (again && !again.closest('[hidden]')) gridStop(again.parentElement, again);
}
export function shapeGridKey(e, host) {
  if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return false;
  const box = e.target.parentElement;
  if (!box?.matches(`${GRIDS}, ${TABS}`) || !host.contains(box)) return false;
  const all = items(box), at = all.indexOf(e.target), tabs = box.matches(TABS);
  if (at < 0) return false;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) press(e.target, host); return true; }
  if (tabs && e.key === 'ArrowDown') {
    const grid = host.querySelector('.bp-ishape-grid');
    if (grid && items(grid).length) { e.preventDefault(); gridStop(grid, gridStop(grid)); return true; }
    return false;
  }
  const step = tabs ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -colsOf(box), ArrowDown: colsOf(box) };
  const to = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : step[e.key] === undefined ? null : at + step[e.key];
  if (to === null) return false;
  e.preventDefault();
  if (to < 0 || to >= all.length || to === at) return true; // at an end the focus stays
  if (tabs) press(all[to], host); else gridStop(box, all[to]);
  return true;
}
// Bound once on each host (the block panel, the Shape style popup); a key it takes goes no further (no block nudge).
export function bindShapeGridKeys(host) {
  host.addEventListener('keydown', (e) => { if (shapeGridKey(e, host)) e.stopPropagation(); });
}
