// The top bar fits its window (ours, not read on the oracle): nothing crosses the page name in the middle, and the bar
// never widens the page. The name keeps the oracle's place, centred on the bar (parity/findings/TOPBAR.json); the room it
// may take is what the wider of the two groups leaves on its side, twice over, less a gap, and the Pages chevron right of
// it. A longer name ends in an ellipsis there (--name-room). With less than MIN_ROOM left (a phone, or Site Styles open
// in a small window) the bar stacks (is-stacked): the groups first, the right one under the left when both do not fit,
// the name and its state on a line of their own under them. The groups' own widths are the same either way, so stacking
// never changes the answer: no flip back and forth.

export const MIN_ROOM = 160;
const CHEVRON = 24; // #pages-toggle: 20 wide, 4 from the name
const GAP = 12;

// width: the bar's; left: how far its left group reaches from its left edge; right: how far its right group reaches
// from its right edge. The name's room, or stacked when that is under MIN_ROOM.
export function nameRoom({ width, left, right }) {
  const room = Math.floor(2 * (width / 2 - Math.max(left, right + CHEVRON) - GAP));
  return room < MIN_ROOM ? { stacked: true, room: null } : { stacked: false, room };
}

const shown = (e) => e.getClientRects().length > 0;
const inFlow = (e) => shown(e) && !/^(absolute|fixed)$/.test(e.ownerDocument.defaultView.getComputedStyle(e).position);

export function bindBarFit(bar) {
  if (!bar) return { fit() {} };
  const doc = bar.ownerDocument, win = doc.defaultView;
  const leftGroup = bar.querySelector('.bar-left'), rightGroup = bar.querySelector('.bar-right');
  // The groups' controls: the direct children shown in the flow (the developer menu hangs under the bar, absolute).
  const reach = (group, fromRight) => {
    const b = bar.getBoundingClientRect(), kids = [...(group?.children || [])].filter(inFlow).map((e) => e.getBoundingClientRect());
    if (!kids.length) return 0;
    return fromRight ? b.right - Math.min(...kids.map((q) => q.left)) : Math.max(...kids.map((q) => q.right)) - b.left;
  };
  let frame = null;
  const fit = () => {
    if (frame !== null) return;
    // Stacking resizes the observed bar. Apply it outside the observer's own delivery cycle.
    frame = win.requestAnimationFrame(() => {
      frame = null;
      if (!shown(bar)) return;
      const { stacked, room } = nameRoom({ width: bar.getBoundingClientRect().width, left: reach(leftGroup, false), right: reach(rightGroup, true) });
      bar.classList.toggle('is-stacked', stacked);
      if (room === null) bar.style.removeProperty('--name-room'); else bar.style.setProperty('--name-room', `${room}px`);
    });
  };
  const resize = new win.ResizeObserver(fit);
  resize.observe(bar);
  for (const e of [leftGroup, rightGroup]) for (const k of e?.children || []) resize.observe(k);
  // Preview, Site Styles and the other modes show and hide controls of the bar by a class on the body.
  new win.MutationObserver(fit).observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  fit();
  return { fit };
}
