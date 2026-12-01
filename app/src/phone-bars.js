// Phone bars (ours, not read on the oracle): the Mobile view's 'Show phone bars' switch draws a phone's status bar (the
// clock, signal and battery) at the canvas's top and its home bar at the first screen's foot, both see-through and fixed
// while the canvas scrolls, as on a phone. A first-section block whose top falls under the status bar is ringed amber.
// Editor marks only: never in Preview or on the page, and nothing is stored in the page.

// Each width's bars in px: 20 px status and no home bar on the older phones; the notch's 47 and a 34 px home bar after.
export const PHONE_BARS = {
  360: { top: 20, bottom: 0 },
  375: { top: 20, bottom: 0 },
  390: { top: 47, bottom: 34 },
  414: { top: 47, bottom: 34 },
  428: { top: 47, bottom: 34 },
};

export function barsOf(width) {
  return PHONE_BARS[width] || PHONE_BARS[390];
}

// blocks: the first section's blocks as { id, top }, top in px from the page's top on the phone. The ids under the bar.
export function underStatus(blocks, width) {
  const { top } = barsOf(width);
  return (blocks || []).filter((b) => Number.isFinite(b?.top) && b.top < top).map((b) => b.id);
}
