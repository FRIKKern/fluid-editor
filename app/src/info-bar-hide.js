// The Mobile Information Bar slides away on phones while the visitor scrolls down (ours, as phone sites' bottom bars do):
// it comes back on scrolling up, after a second without scrolling, at the end of the page, at the top, or when the focus
// moves into it, and never hides while its Hours sheet or More list is open. Reduced motion hides and shows it at once.
// The page's bottom room for the bar follows it (info-bar.js's CSS). Both functions run on the page as written: Export
// HTML carries them as text beside bindInfoBar.

// Whether the bar hides after a scroll from lastY to y: true down, false up, null under 24 px (no change).
export function hideOnScroll(lastY, y, atEnd, idle) {
  if (atEnd || idle || y <= 24) return false;
  const d = y - lastY;
  return Math.abs(d) < 24 ? null : d > 0;
}

// One watcher per window; a redrawn bar takes the place of the last.
export function bindInfoHide(bar, win) {
  if (!bar || !win) return;
  const doc = win.document, st = win.feInfoHide || (win.feInfoHide = { y: win.scrollY });
  st.bar = bar;
  if (st.bound) return;
  st.bound = true;
  const set = (away) => {
    const b = st.bar;
    if (!b || !b.isConnected) return;
    const busy = !!(b.parentElement && b.parentElement.querySelector('.fe-info-sheet:not([hidden]), .fe-info-list:not([hidden])')) || b.contains(doc.activeElement);
    b.classList.toggle('fe-info-away', !!away && !busy);
  };
  const look = (idle) => {
    const y = win.scrollY, end = y + win.innerHeight >= doc.documentElement.scrollHeight - 2, h = hideOnScroll(st.y, y, end, idle);
    if (h !== null) { st.y = y; set(h); }
  };
  win.addEventListener('scroll', () => { look(false); clearTimeout(st.t); st.t = setTimeout(() => look(true), 1000); }, { passive: true });
  doc.addEventListener('focusin', (e) => { if (st.bar && st.bar.contains(e.target)) set(false); });
}

export const HIDE_CSS = `.fe-info-bar.fe-info-away{transform:translateY(100%)}
@media (prefers-reduced-motion:no-preference){.fe-info-bar{transition:transform .25s ease}body:has(.fe-info-bar){transition:padding-bottom .25s ease}}`;
