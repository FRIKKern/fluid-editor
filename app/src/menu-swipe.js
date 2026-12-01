// A published Menu block's names on a phone (ours, as restaurant sites' menus): the names stay on one line that scrolls
// sideways when they do not fit (site.css .menu-selects.is-scroll), with soft fades at the cut edges and the shown name
// scrolled into view; a sideways swipe across the items shows the next or previous menu as the arrow keys do
// (menu-tabs.js), the items sliding in (at once for less motion). The touch listeners are passive and a swipe that is
// mostly up and down steps nothing, so a vertical scroll is never taken. A polite line names the menu shown. It runs as
// source inside MENU_TABS_SCRIPT (MENU_SWIPE_BIND), so bindMenuSwipe names nothing outside itself and its arguments.

// The step a touch's travel asks for: 1 (next) for 60 px or more to the left, -1 to the right, 0 for less or for a
// travel more up and down than sideways.
export function swipeStep(dx, dy) {
  if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

// Which edges of a sideways-scrolling row cut a name off.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line's words for the menu shown, i counted from 0.
export function namesSaid(name, i, n) {
  return `${String(name ?? '').trim()}, ${i + 1} of ${n}`;
}

// show(tab, focus, write) is menu-tabs.js's: it shows the tab's menu and writes the address.
export function bindMenuSwipe(doc, show, step = swipeStep, fades = edgeFades, said = namesSaid) {
  const win = doc.defaultView;
  if (win.__menuSwipe) return;
  win.__menuSwipe = true;
  const tabsOf = (block) => [...block.querySelectorAll('.menu-selects .menu-select-labels[role="tab"]')];
  const calm = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const fade = (bar) => {
    const f = fades(bar.scrollLeft, bar.clientWidth, bar.scrollWidth);
    bar.classList.toggle('is-fade-left', f.left);
    bar.classList.toggle('is-fade-right', f.right);
  };
  const reveal = (bar, smooth) => {
    const tab = bar.querySelector('.menu-select-labels.is-on');
    if (!tab || bar.scrollWidth <= bar.clientWidth) return fade(bar);
    const b = bar.getBoundingClientRect(), t = tab.getBoundingClientRect();
    const left = bar.scrollLeft + (t.left - b.left) - (b.width - t.width) / 2;
    bar.scrollTo({ left: Math.max(0, left), behavior: smooth && !calm() ? 'smooth' : 'auto' });
    fade(bar);
  };
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      const bar = block.querySelector('.menu-selects');
      if (!bar || bar.classList.contains('is-scroll') || tabsOf(block).length < 2) continue;
      bar.classList.add('is-scroll');
      const line = doc.createElement('div');
      line.className = 'menu-swipe-said';
      line.setAttribute('aria-live', 'polite');
      bar.after(line);
      bar.addEventListener('scroll', () => fade(bar), { passive: true });
      // Another name shown, by a press, a key, the address or a swipe: bring it into view and say it.
      new win.MutationObserver(() => {
        const tabs = tabsOf(block), k = tabs.findIndex((t) => t.classList.contains('is-on'));
        if (k < 0) return;
        reveal(bar, true);
        const words = said(tabs[k].textContent, k, tabs.length);
        if (line.textContent !== words) line.textContent = words;
      }).observe(bar, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
      reveal(bar, false);
    }
  };
  let start = null;
  const itemsOf = (e) => { const m = e.target.closest?.('.menu-block > .menus'); return m && doc.contains(m) ? m : null; };
  doc.addEventListener('touchstart', (e) => {
    start = e.touches.length === 1 && itemsOf(e) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, menus: itemsOf(e) } : null;
  }, { passive: true });
  doc.addEventListener('touchmove', (e) => { if (e.touches.length > 1) start = null; }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, p = e.changedTouches[0];
    start = null;
    if (!s || !p) return;
    const by = step(p.clientX - s.x, p.clientY - s.y);
    const tabs = by ? tabsOf(s.menus.parentElement) : [];
    const k = tabs.findIndex((t) => t.classList.contains('is-on')), n = tabs.length;
    if (n < 2 || k < 0) return;
    show(tabs[(k + by + n) % n], false, true);
    const shown = s.menus.querySelector(':scope > .menu:not([hidden])');
    if (shown && !calm()) shown.animate?.([{ transform: `translateX(${by * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, { passive: true });
  win.addEventListener('resize', () => { for (const bar of doc.querySelectorAll('.menu-selects.is-scroll')) fade(bar); });
  upgrade();
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}

// Handed to bindMenuTabs as its second argument inside MENU_TABS_SCRIPT: the helpers ride along as arguments.
export const MENU_SWIPE_BIND = `(doc, show) => (${bindMenuSwipe})(doc, show, ${swipeStep}, ${edgeFades}, ${namesSaid})`;
