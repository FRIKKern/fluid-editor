// A published Menu block's names on a phone (ours, as restaurant sites' menus on phones). The names stay on one line that
// scrolls sideways when they do not fit, with soft fades at a cut edge, and the shown name is scrolled into view. On a
// touch screen a sideways swipe across the items, 60px or more and mostly sideways, shows the next or previous menu as the
// arrow keys do (menu-tabs.js), the items sliding in (at once for less motion); a vertical scroll is never taken. A polite
// line names the menu shown, 'Dinner, 3 of 5'. Mouse and keyboard work as before. This runs inside MENU_TABS_SCRIPT's
// text, so bindMenuSwipe names nothing outside itself and its arguments.

// 1 for the next menu (a swipe to the left), -1 for the previous, 0 for a swipe too short or mostly up and down.
export function swipeStep(dx, dy) {
  if (Math.abs(dx) < 60 || Math.abs(dx) <= Math.abs(dy)) return 0;
  return dx < 0 ? 1 : -1;
}

// Which edges of a names line hide a name behind them: content to the left, content to the right.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the i-th (from 0) of n menus.
export function namesSaid(name, i, n) {
  return `${name}, ${i + 1} of ${n}`;
}

// show(tab, focus, write) is bindMenuTabs' own: it shows a tab's menu. The rest are the helpers above, as arguments.
export function bindMenuSwipe(doc, show, step, fades, said) {
  const win = doc.defaultView;
  if (win.__menuSwipe) return;
  win.__menuSwipe = true;
  const css = doc.createElement('style');
  css.textContent = '.menu-selects.menu-names-scroll{position:relative;white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    + '.menu-selects.menu-names-scroll::-webkit-scrollbar{display:none}'
    + '.menu-selects.menu-fade-l{-webkit-mask-image:linear-gradient(to right,transparent,#000 28px);mask-image:linear-gradient(to right,transparent,#000 28px)}'
    + '.menu-selects.menu-fade-r{-webkit-mask-image:linear-gradient(to left,transparent,#000 28px);mask-image:linear-gradient(to left,transparent,#000 28px)}'
    + '.menu-selects.menu-fade-l.menu-fade-r{-webkit-mask-image:linear-gradient(to right,transparent,#000 28px,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to right,transparent,#000 28px,#000 calc(100% - 28px),transparent)}'
    + '.menu-names-said{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}';
  (doc.head || doc.documentElement).append(css);
  const calm = () => win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tabsOf = (block) => [...block.querySelectorAll(':scope > .menu-selects > .menu-select-labels')];
  const edges = (strip) => {
    const f = fades(strip.scrollLeft, strip.clientWidth, strip.scrollWidth);
    strip.classList.toggle('menu-fade-l', f.left);
    strip.classList.toggle('menu-fade-r', f.right);
  };
  // The shown name in view within its line (never the page), its fades, and the polite line.
  const shown = (block, speak) => {
    const strip = block.querySelector(':scope > .menu-selects'), tabs = tabsOf(block), k = tabs.findIndex((t) => t.classList.contains('is-on'));
    if (!strip || k < 0) return;
    const t = tabs[k], pad = 28, left = t.offsetLeft, right = left + t.offsetWidth, view = strip.clientWidth;
    let to = strip.scrollLeft;
    if (left - pad < to) to = Math.max(0, left - pad);
    else if (right + pad > to + view) to = right + pad - view;
    if (to !== strip.scrollLeft) strip.scrollTo({ left: to, behavior: calm() ? 'auto' : 'smooth' });
    edges(strip);
    const line = block.querySelector(':scope > .menu-names-said');
    if (line && speak) line.textContent = said(t.textContent.trim(), k, tabs.length);
  };
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      const strip = block.querySelector(':scope > .menu-selects');
      if (!strip || strip.classList.contains('menu-names-scroll') || tabsOf(block).length < 2) continue;
      strip.classList.add('menu-names-scroll');
      const line = doc.createElement('div');
      line.className = 'menu-names-said';
      line.setAttribute('aria-live', 'polite');
      strip.after(line);
      for (const m of block.querySelectorAll(':scope > .menus > .menu')) new win.MutationObserver(() => { if (!m.hidden) shown(block, true); }).observe(m, { attributes: true, attributeFilter: ['hidden'] });
      shown(block, false);
    }
  };
  doc.addEventListener('scroll', (e) => { if (e.target.classList?.contains('menu-names-scroll')) edges(e.target); }, true);
  win.addEventListener('resize', () => { for (const s of doc.querySelectorAll('.menu-names-scroll')) edges(s); });
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const menus = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus');
    start = menus ? { x: e.touches[0].clientX, y: e.touches[0].clientY, block: menus.parentElement } : null;
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start;
    start = null;
    if (!s || !e.changedTouches.length || !doc.contains(s.block)) return;
    const d = step(e.changedTouches[0].clientX - s.x, e.changedTouches[0].clientY - s.y);
    const tabs = tabsOf(s.block), n = tabs.length, k = tabs.findIndex((t) => t.classList.contains('is-on'));
    if (!d || n < 2 || k < 0) return;
    show(tabs[(k + d + n) % n], false, true);
    const m = s.block.querySelector(':scope > .menus > .menu:not([hidden])');
    if (m && m.animate && !calm()) m.animate([{ transform: `translateX(${d * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
  }, { passive: true });
  upgrade();
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
