// A published Menu block's names on a narrow screen (ours, as restaurant sites' menus on phones): the names keep one line
// that scrolls sideways instead of wrapping into rows, a soft fade at each cut edge, the shown name scrolled into view.
// On a touch screen a sideways swipe across the items, 60 px or more and mostly sideways, shows the next or previous
// menu as the arrow keys do (menu-tabs.js), the items sliding in (at once for less motion); the listeners are passive,
// so a vertical scroll is never taken. A polite line names the menu shown ('Dinner, 3 of 5'). These run as source,
// written ahead of bindMenuTabs in MENU_TABS_SCRIPT, so each names nothing outside this file and its arguments.

// 1 for the next menu (a swipe to the left), -1 for the previous, 0 for a short or mostly up-and-down move.
export function swipeStep(dx, dy) {
  return Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : 0;
}

// Which cut edges of a sideways-scrolling strip get a fade: a left one once scrolled, a right one while more is to come.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// What the polite line says of the menu shown: its name, then its place among the block's menus.
export function namesSaid(name, i, n) {
  return `${name}, ${i + 1} of ${n}`;
}

// Strips the block's names into one scrolling line and takes swipes on its items; show(tab, focus, write) is
// bindMenuTabs' own. Returns what bindMenuTabs calls after each show: it scrolls the name into view and, for a visitor's
// pick, says it.
export function bindMenuSwipe(doc, show) {
  const win = doc.defaultView;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const css = doc.createElement('style');
  css.textContent = '.menu-selects[data-swipe]{overflow-x:auto;overflow-y:hidden;white-space:nowrap;scrollbar-width:none;overscroll-behavior-x:contain}'
    + '.menu-selects[data-swipe]::-webkit-scrollbar{display:none}'
    + '.menu-selects[data-fade="left"]{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px);mask-image:linear-gradient(to right,transparent,#000 32px)}'
    + '.menu-selects[data-fade="right"]{-webkit-mask-image:linear-gradient(to left,transparent,#000 32px);mask-image:linear-gradient(to left,transparent,#000 32px)}'
    + '.menu-selects[data-fade="both"]{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent)}'
    + '.menu-swipe-said{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}';
  doc.head.append(css);
  const fade = (strip) => {
    const f = edgeFades(strip.scrollLeft, strip.clientWidth, strip.scrollWidth);
    const v = f.left && f.right ? 'both' : f.left ? 'left' : f.right ? 'right' : '';
    if (v) strip.dataset.fade = v; else delete strip.dataset.fade;
  };
  const sized = win.ResizeObserver ? new win.ResizeObserver((es) => { for (const e of es) fade(e.target); }) : null;
  const prep = () => {
    for (const strip of doc.querySelectorAll('.menu-block .menu-selects[role="tablist"]:not([data-swipe])')) {
      strip.dataset.swipe = '';
      const said = doc.createElement('div');
      said.className = 'menu-swipe-said';
      said.setAttribute('aria-live', 'polite');
      strip.after(said);
      strip.addEventListener('scroll', () => fade(strip), { passive: true });
      sized?.observe(strip);
      fade(strip);
    }
  };
  const into = (strip, tab) => {
    const s = strip.getBoundingClientRect(), t = tab.getBoundingClientRect();
    const left = strip.scrollLeft + (t.left - s.left) - (s.width - t.width) / 2;
    strip.scrollTo({ left: Math.max(0, left), behavior: still() ? 'auto' : 'smooth' });
  };
  const seen = (tab, say) => {
    prep();
    const strip = tab.closest('.menu-selects');
    if (!strip) return;
    if (strip.scrollWidth > strip.clientWidth) into(strip, tab);
    if (!say) return;
    const tabs = [...strip.querySelectorAll('[role="tab"]')], said = strip.nextElementSibling;
    if (said?.classList.contains('menu-swipe-said')) said.textContent = namesSaid(tab.textContent.trim(), tabs.indexOf(tab), tabs.length);
  };
  let from = null;
  doc.addEventListener('touchstart', (e) => {
    const menus = e.touches.length === 1 && e.target.closest?.('.menu-block .menus');
    from = menus ? { menus, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { from = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const f = from;
    from = null;
    if (!f || e.touches.length || !e.changedTouches.length) return;
    const step = swipeStep(e.changedTouches[0].clientX - f.x, e.changedTouches[0].clientY - f.y);
    const block = f.menus.closest('.menu-block');
    const tabs = block ? [...block.querySelectorAll('.menu-selects [role="tab"].menu-select-labels')] : [];
    if (!step || tabs.length < 2) return;
    const k = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), n = tabs.length;
    show(tabs[(k + step + n) % n], false, true);
    const menu = f.menus.querySelector(':scope > .menu:not([hidden])');
    if (menu?.animate && !still()) menu.animate([{ transform: `translateX(${step * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
  }, { passive: true });
  prep();
  new win.MutationObserver(prep).observe(doc.body, { childList: true, subtree: true });
  win.addEventListener('resize', () => { for (const s of doc.querySelectorAll('.menu-selects[data-swipe]')) fade(s); });
  return seen;
}

// The source MENU_TABS_SCRIPT writes ahead of bindMenuTabs.
export const MENU_SWIPE_SOURCE = [swipeStep, edgeFades, namesSaid, bindMenuSwipe].join('\n');
