import { NAV_SPY_SCRIPT } from './nav-spy.js';

// The published phone menu as a panel over the page (ours, J14: the oracle's open phone menu was not read beyond its
// button names). MENU_SCRIPT (render.js) opens and closes it; this runs right after it and adds four things:
// - the panel covers the window in the first shown section's background (--fe-menu-bg, site.css);
// - the panel slides down under the header row over 0.25 s (the header grows from that row to its full height); a
//   visitor who asks for less motion gets it at once, and closing is at once too;
// - while it is open the page under it does not scroll: the same lock as the lightbox and form popup (lightbox.js),
//   the root's feScroll and feUnlock;
// - a press anywhere outside the header, or on the panel away from its links and buttons, closes it, goes no further,
//   and gives the focus back to the button.
// MENU_SCRIPT's set() calls header.feMenuMoved(open) after each change, so the lock is let go before a menu link's
// #anchor scrolls. It names nothing outside itself: page.html passes an addEventListener that a redraw aborts.
// nav-spy.js, appended, marks the header link to the section in view.
export function bindHeaderMenu(d, add) {
  const header = d.getElementById('header'), b = header && header.querySelector('.header-burger'), w = d.defaultView, r = d.documentElement;
  // A redraw while the old header was open leaves its lock on the root; this header starts closed.
  if (r.feMenuHeld) { r.feMenuHeld = false; r.feUnlock?.(); }
  if (!b) return;
  const lock = () => {
    if (r.feScroll) { r.feScroll.n++; return; }
    const bar = w.innerWidth - r.clientWidth;
    const k = r.feScroll = { n: 1, o: r.style.overflow, p: r.style.paddingRight, x: w.scrollX, y: w.scrollY };
    r.style.overflow = 'hidden';
    if (bar > 0) r.style.paddingRight = (parseFloat(w.getComputedStyle(r).paddingRight) + bar) + 'px';
    r.feUnlock = (all) => {
      if (r.feScroll !== k || (--k.n > 0 && !all)) return;
      r.style.overflow = k.o; r.style.paddingRight = k.p;
      delete r.feScroll; delete r.feUnlock;
      w.scrollTo({ left: k.x, top: k.y, behavior: 'instant' });
    };
  };
  let stopSlide = null;
  const slide = () => {
    if (!header.animate || w.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const top = header.getBoundingClientRect().top, full = header.getBoundingClientRect().height;
    const title = header.querySelector('.header-title'), inner = header.querySelector('.header-inner');
    const row = Math.max(b.getBoundingClientRect().bottom, title ? title.getBoundingClientRect().bottom : 0) - top + parseFloat(w.getComputedStyle(inner).paddingBottom || 0);
    if (!(row < full)) return;
    const overflow = header.style.overflow;
    header.style.overflow = 'hidden';
    const a = header.animate({ height: [`${row}px`, `${full}px`] }, { duration: 250, easing: 'ease' });
    const finish = () => {
      if (stopSlide !== cancel) return;
      stopSlide = null;
      header.style.overflow = overflow;
    };
    const cancel = () => { finish(); a.cancel(); };
    stopSlide = cancel;
    a.onfinish = a.oncancel = finish;
  };
  header.feMenuMoved = (open) => {
    if (open === !!r.feMenuHeld) return;
    r.feMenuHeld = open;
    if (open) {
      // The panel's background (site.css): the first shown section's, the one the header takes its theme from.
      const first = d.querySelectorAll ? [...d.querySelectorAll('main#page .page-section')].find((s) => s.getClientRects().length) : null;
      const bg = first && w.getComputedStyle(first).getPropertyValue('--section-bg').trim();
      if (bg) header.style.setProperty('--fe-menu-bg', bg); else header.style.removeProperty?.('--fe-menu-bg');
      lock(); slide();
    } else { stopSlide?.(); r.feUnlock?.(); }
  };
  // Capture on the window, so the press closes the menu before anything on the page takes it. The open panel covers the
  // window (site.css), so a press on it away from its links and buttons counts as outside too.
  add('click', (e) => {
    if (!header.classList.contains('is-menu-open') || (header.contains(e.target) && e.target.closest?.('a, button, input, select, textarea, label'))) return;
    e.preventDefault(); e.stopPropagation();
    b.click(); // MENU_SCRIPT's own toggle: Close Menu becomes Open Menu, and the button takes the focus
  }, true);
}
export const HEADER_MENU_SCRIPT = `(${bindHeaderMenu})(document, addEventListener);\n${NAV_SPY_SCRIPT}`;
