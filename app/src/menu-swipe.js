// A published Menu block's names on a phone (ours, as restaurant sites' menus on phones). Names that do not fit across the
// block keep one line that scrolls sideways (site.css .menu-selects.is-scroll), softly faded at an edge that cuts a name,
// and the shown name is scrolled into view whenever a menu is shown. A touch swipe across the items of 60 px or more, mostly
// sideways, shows the next or previous menu as the arrow keys do (menu-tabs.js), the items sliding in (at once for a
// visitor who asks for less motion); the listeners are passive, so a vertical scroll is never taken. A polite line names
// the menu shown, 'Dinner, 3 of 5'. Mouse and keyboard are unchanged. This runs inside MENU_TABS_SCRIPT, so
// bindMenuSwipe names nothing outside itself and its arguments; MENU_SWIPE hands it the helpers below.

// 1 for the next menu (a swipe to the left), -1 for the previous, 0 for a touch too short or not mostly sideways.
export function swipeStep(dx, dy) {
  return Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) * 1.5 ? (dx < 0 ? 1 : -1) : 0;
}

// Which edges of the names' strip cut a name: there is more to scroll to that side.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the i-th (from 0) of n menus.
export function namesSaid(name, i, n) {
  return `${name}, ${i + 1} of ${n}`;
}

// show(tab) shows that menu as a press on its name does. Returns the call bindMenuTabs makes after each menu shown.
export function bindMenuSwipe(doc, show, step = swipeStep, fades = edgeFades, said = namesSaid) {
  const win = doc.defaultView;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tabsOf = (block) => [...block.querySelectorAll(':scope > .menu-selects > .menu-select-labels')];
  const fade = (strip) => {
    const f = fades(strip.scrollLeft, strip.clientWidth, strip.scrollWidth);
    strip.classList.toggle('fade-left', f.left);
    strip.classList.toggle('fade-right', f.right);
  };
  // The name to the middle of its strip, as far as the strip scrolls; the page itself does not move.
  const reveal = (tab, smooth) => {
    const strip = tab.parentElement, s = strip.getBoundingClientRect(), r = tab.getBoundingClientRect();
    strip.scrollBy({ left: r.left - s.left - (s.width - r.width) / 2, behavior: smooth && !still() ? 'smooth' : 'auto' });
    fade(strip);
  };
  const prep = () => {
    for (const strip of doc.querySelectorAll('.menu-block > .menu-selects:not(.is-scroll)')) {
      if (strip.querySelectorAll('.menu-select-labels').length < 2) continue;
      strip.classList.add('is-scroll');
      const line = doc.createElement('div');
      line.className = 'menu-said';
      line.setAttribute('aria-live', 'polite');
      strip.after(line);
      const on = strip.querySelector('.menu-select-labels.is-on');
      if (on) reveal(on, false); else fade(strip);
    }
  };
  doc.addEventListener('scroll', (e) => { if (e.target.classList?.contains('is-scroll')) fade(e.target); }, { capture: true, passive: true });
  win.addEventListener('resize', () => { for (const strip of doc.querySelectorAll('.menu-selects.is-scroll')) fade(strip); });
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const items = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus');
    start = items ? { items, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], from = start;
    start = null;
    if (!from || !t || e.touches.length || !doc.contains(from.items)) return;
    const k = step(t.clientX - from.x, t.clientY - from.y), block = from.items.parentElement, tabs = tabsOf(block), n = tabs.length;
    if (!k || n < 2 || tabs[0].getAttribute('role') !== 'tab') return;
    const at = tabs.findIndex((x) => x.classList.contains('is-on'));
    show(tabs[(at + k + n) % n]);
    const menu = block.querySelector(':scope > .menus > .menu:not([hidden])');
    if (menu && !still()) menu.animate?.([{ transform: `translateX(${k * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
  }, { passive: true });
  prep();
  new win.MutationObserver(prep).observe(doc.body, { childList: true, subtree: true });
  return (tab) => {
    const block = tab.closest('.menu-block'), tabs = tabsOf(block), line = block.querySelector(':scope > .menu-said');
    if (line) line.textContent = said(tab.textContent.trim(), tabs.indexOf(tab), tabs.length);
    if (tab.parentElement.classList.contains('is-scroll')) reveal(tab, true);
  };
}
// The swipe as a function of (doc, show) in page text, its helpers handed in.
export const MENU_SWIPE = `(doc, show) => (${bindMenuSwipe})(doc, show, ${swipeStep}, ${edgeFades}, ${namesSaid})`;
