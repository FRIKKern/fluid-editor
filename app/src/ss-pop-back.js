// Escape from a Site Styles popover (the font list, a row's color popover) gives the focus back to the row that
// opened it: closing empties the popover, so a focus left inside would drop to the page. Called before the close.
// The focus moves only when it is inside the popover or already on the page; an opener that is gone keeps it.
export function popBack({ active, pop, opener, body }) {
  if (!opener?.isConnected || !(active === body || (active && pop?.contains(active)))) return false;
  opener.focus({ preventScroll: true });
  return true;
}
