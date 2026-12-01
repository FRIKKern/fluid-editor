// Phone bars (ours, not read on the oracle): the Mobile view's width list has a 'Show phone bars' switch under 'Show first
// screen'. On, the canvas gets a see-through grey status bar band at its top (the clock, signal and battery; the notch's
// height on the notch widths) and a home bar band at the first screen's foot, both fixed while the canvas scrolls, as on a
// phone. A block of the first section whose top falls under the status bar is ringed amber. Editor only: never in Preview
// or on the published page, nothing stored in the page; the switch is kept for the session.

// Each phone width's bars in px: top, the status bar (the notch on 390 to 428); bottom, the home bar (none without a notch).
export const PHONE_BARS = {
  360: { top: 20, bottom: 0 },
  375: { top: 20, bottom: 0 },
  390: { top: 47, bottom: 34 },
  414: { top: 47, bottom: 34 },
  428: { top: 47, bottom: 34 },
};

// The bars of a width; a width with none of its own takes the 390 bars.
export function barsOf(width) {
  return { ...(PHONE_BARS[width] || PHONE_BARS[390]) };
}

// blocks: the first section's blocks as { id, top }, top in px from the page's top as the phone draws it.
// Returns the ids of those whose top falls under the status bar at that width.
export function underStatus(blocks, width) {
  const { top } = barsOf(width);
  return (blocks || []).filter((b) => Number.isFinite(b?.top) && b.top < top).map((b) => b.id);
}

export const UNDER_STATUS_WORDS = 'Under the status bar on phones';

// The bands and rings, in their own clipped host over the canvas (as the fold line's). place({ on, width, firstScreen })
// draws them for the frame as it is now scrolled, or takes them away.
export function phoneBarsLayer({ stage, frame }) {
  const host = document.createElement('div');
  host.className = 'fold-host phone-bars';
  host.setAttribute('aria-hidden', 'true');
  const status = document.createElement('div');
  status.className = 'pb-band pb-status';
  status.innerHTML = '<span>9:41</span><span>▂▄▆ ▮</span>';
  const home = document.createElement('div');
  home.className = 'pb-band pb-home';
  home.innerHTML = '<i></i>';
  const place = ({ on, width, firstScreen }) => {
    const win = frame?.contentWindow, doc = frame?.contentDocument;
    if (!on || !win || !doc || document.body.classList.contains('is-preview')) { host.remove(); return; }
    const fr = frame.getBoundingClientRect(), st = stage.getBoundingClientRect();
    const left = Math.round(fr.left - st.left), top = Math.round(fr.top - st.top), w = Math.round(fr.width);
    const bars = barsOf(width);
    Object.assign(status.style, { left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${bars.top}px` });
    Object.assign(home.style, { left: `${left}px`, top: `${top + firstScreen - bars.bottom}px`, width: `${w}px`, height: `${bars.bottom}px` });
    home.hidden = !bars.bottom;
    const sy = win.scrollY || 0;
    const first = doc.querySelector('#page > section[data-section-id]');
    const els = first ? [...first.querySelectorAll('.fe-block[data-block-id]')] : [];
    const blocks = els.map((el) => ({ id: el.dataset.blockId, el, r: el.getBoundingClientRect() })).map((b) => ({ ...b, top: Math.round(b.r.top + sy) }));
    const under = new Set(underStatus(blocks, width));
    const rings = blocks.filter((b) => under.has(b.id)).map((b) => {
      const ring = document.createElement('div');
      ring.className = 'pb-ring';
      Object.assign(ring.style, { left: `${left + Math.round(b.r.left)}px`, top: `${top + Math.round(b.r.top)}px`, width: `${Math.round(b.r.width)}px`, height: `${Math.round(b.r.height)}px` });
      ring.innerHTML = `<span>${UNDER_STATUS_WORDS}</span>`;
      return ring;
    });
    host.replaceChildren(...rings, status, home);
    if (!host.isConnected) stage.append(host);
  };
  return { place };
}
