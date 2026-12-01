// A published Menu block's names on a narrow screen (ours, as restaurant sites' menus on phones). Names that do not fit
// across the block stay on one line that scrolls sideways, with a soft fade at each cut edge, and the shown name is always
// scrolled into view. On a touch screen a sideways swipe of 60 px or more across the items, mostly sideways, shows the
// next or previous menu as the arrow keys do, the items sliding in (at once for less motion); a vertical scroll is never
// taken. A polite line names the menu shown ('Dinner, 3 of 5'). menu-tabs.js hands its show(tab, focus, write) here; this
// runs as text inside MENU_TABS_SCRIPT, so it names nothing outside itself, these helpers and its arguments.

// 1 for the next menu, -1 for the previous, 0 for none: 60 px or more across, and mostly sideways.
export function swipeStep(dx, dy) {
  if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

// Which edges of the names' line are cut, so fade.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the i-th (from 0) of n menus.
export function namesSaid(name, i, n) {
  return `${String(name).trim()}, ${i + 1} of ${n}`;
}

export function bindMenuSwipe(doc, show) {
  const win = doc.defaultView;
  if (win.__menuSwipe) return;
  win.__menuSwipe = true;
  const style = doc.createElement('style');
  style.textContent = '.menu-block .menu-selects[role="tablist"]{white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    + '.menu-block .menu-selects[role="tablist"]::-webkit-scrollbar{display:none}'
    + '.menu-selects.is-fade-left{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px);mask-image:linear-gradient(to right,transparent,#000 32px)}'
    + '.menu-selects.is-fade-right{-webkit-mask-image:linear-gradient(to left,transparent,#000 32px);mask-image:linear-gradient(to left,transparent,#000 32px)}'
    + '.menu-selects.is-fade-left.is-fade-right{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent)}'
    + '.menu-block .menu-selects[role="tablist"] ~ .menus{touch-action:pan-y pinch-zoom}'
    + '.menu-said{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';
  doc.head.append(style);
  const tabsOf = (block) => [...block.querySelectorAll('.menu-selects [role="tab"].menu-select-labels')];
  const fade = (list) => {
    const f = edgeFades(list.scrollLeft, list.clientWidth, list.scrollWidth);
    list.classList.toggle('is-fade-left', f.left);
    list.classList.toggle('is-fade-right', f.right);
  };
  // The shown name scrolled into view within its line, never the page.
  const reveal = (list, tab) => {
    const l = list.getBoundingClientRect(), r = tab.getBoundingClientRect();
    if (r.left < l.left + 32) list.scrollLeft -= l.left + 32 - r.left;
    else if (r.right > l.right - 32) list.scrollLeft += r.right - (l.right - 32);
    fade(list);
  };
  const lists = new Set();
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      const tabs = tabsOf(block), list = tabs[0]?.parentElement;
      if (tabs.length < 2 || list.dataset.swipe) continue;
      list.dataset.swipe = '1';
      lists.add(list);
      const said = doc.createElement('div');
      said.className = 'menu-said';
      said.setAttribute('aria-live', 'polite');
      list.after(said);
      list.addEventListener('scroll', () => fade(list), { passive: true });
      new win.MutationObserver(() => {
        const now = tabsOf(block), k = now.findIndex((t) => t.getAttribute('aria-selected') === 'true');
        if (k < 0) return;
        reveal(list, now[k]);
        const line = namesSaid(now[k].textContent, k, now.length);
        if (said.textContent !== line) said.textContent = line;
      }).observe(list, { attributes: true, subtree: true, attributeFilter: ['aria-selected'] });
      const on = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
      if (on) reveal(list, on); else fade(list);
    }
  };
  win.addEventListener('resize', () => { for (const list of lists) if (list.isConnected) fade(list); else lists.delete(list); });
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    start = null;
    if (e.touches.length !== 1) return;
    const menus = e.target.closest?.('.menu-block .menus'), block = menus?.closest('.menu-block');
    if (!block || tabsOf(block).length < 2) return;
    start = { block, x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, t = e.changedTouches[0];
    start = null;
    if (!s || !t || !doc.contains(s.block)) return;
    const step = swipeStep(t.clientX - s.x, t.clientY - s.y);
    if (!step) return;
    const tabs = tabsOf(s.block), n = tabs.length, k = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    show(tabs[((k < 0 ? 0 : k) + step + n) % n], false, true);
    const menu = s.block.querySelector('.menus > .menu:not([hidden])');
    if (menu && menu.animate && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      menu.animate([{ transform: `translateX(${step * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }
  }, { passive: true });
  upgrade();
  // A redraw of the page brings new blocks; menu-tabs.js gives their names roles first (its observer is older).
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}

// The text that defines bindMenuSwipe with its helpers, for MENU_TABS_SCRIPT.
export const MENU_SWIPE_SOURCE = `${swipeStep}\n${edgeFades}\n${namesSaid}\n${bindMenuSwipe}`;
