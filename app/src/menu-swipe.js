// A published Menu block's names on a narrow screen (ours, as restaurant sites' menus on phones): when the names do not fit
// across the block they stay on one line that scrolls sideways, soft fades at the cut edges, the shown name always scrolled
// into view. On a touch screen a sideways swipe across the items (60 px or more, mostly sideways) shows the next or the
// previous menu as the arrow keys do, sliding the items in (at once for less motion); the swipe never stops a vertical
// scroll. A polite line names the menu shown, 'Dinner, 3 of 5'. bindMenuTabs (menu-tabs.js) hands its show here; this runs
// as source inside MENU_TABS_SCRIPT, so it names nothing outside itself and its arguments.

// A finished touch's move, dx and dy in px: 1 for the next menu (a swipe to the left), -1 for the previous, 0 for none.
export function swipeStep(dx, dy) {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (x < 60 || x < y * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

// Which edges of the names' line cut a name off, so fade.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the menu shown, i counted from 0.
export function namesSaid(name, i, n) {
  return `${String(name ?? '').trim()}, ${i + 1} of ${n}`;
}

export function bindMenuSwipe(doc, show, swipeStep, edgeFades, namesSaid) {
  const win = doc.defaultView;
  if (win.__menuSwipe) return;
  win.__menuSwipe = true;
  const css = doc.createElement('style');
  css.textContent = '.menu-block .menu-selects[role="tablist"]{white-space:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch}'
    + '.menu-block .menu-selects[role="tablist"]::-webkit-scrollbar{display:none}'
    + '.menu-block .menu-selects.fe-menu-fade-l{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px);mask-image:linear-gradient(to right,transparent,#000 32px)}'
    + '.menu-block .menu-selects.fe-menu-fade-r{-webkit-mask-image:linear-gradient(to left,transparent,#000 32px);mask-image:linear-gradient(to left,transparent,#000 32px)}'
    + '.menu-block .menu-selects.fe-menu-fade-l.fe-menu-fade-r{-webkit-mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent);mask-image:linear-gradient(to right,transparent,#000 32px,#000 calc(100% - 32px),transparent)}'
    + '.fe-menu-said{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}'
    + '@media print{.menu-block .menu-selects[role="tablist"]{white-space:normal;overflow:visible;-webkit-mask-image:none;mask-image:none}}';
  (doc.head || doc.documentElement).append(css);
  const tabsOf = (block) => [...block.querySelectorAll('.menu-selects [role="tab"].menu-select-labels')];
  const fade = (strip) => {
    const f = edgeFades(strip.scrollLeft, strip.clientWidth, strip.scrollWidth);
    strip.classList.toggle('fe-menu-fade-l', f.left);
    strip.classList.toggle('fe-menu-fade-r', f.right);
  };
  // Scroll the line, not the page, so the shown name sits clear of the fades.
  const reveal = (strip, tab) => {
    const s = strip.getBoundingClientRect(), t = tab.getBoundingClientRect(), pad = 32;
    let left = strip.scrollLeft;
    if (t.left < s.left + pad) left += t.left - s.left - pad;
    else if (t.right > s.right - pad) left += t.right - s.right + pad;
    if (left !== strip.scrollLeft) strip.scrollLeft = Math.max(0, left);
    fade(strip);
  };
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      const tabs = tabsOf(block), strip = tabs[0]?.parentElement;
      if (tabs.length < 2 || !strip || strip.dataset.feSwipe) continue;
      strip.dataset.feSwipe = '1';
      const said = doc.createElement('div');
      said.className = 'fe-menu-said';
      said.setAttribute('aria-live', 'polite');
      strip.after(said);
      const on = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
      if (on) reveal(strip, on); else fade(strip);
    }
  };
  // A name shown, by a press, a key, the address or a swipe: scroll it into view and say it.
  const shown = (tab) => {
    const block = tab.closest('.menu-block'), strip = tab.parentElement;
    if (!block || !strip?.dataset.feSwipe) return;
    const tabs = tabsOf(block);
    reveal(strip, tab);
    const said = block.querySelector(':scope > .fe-menu-said');
    if (said) said.textContent = namesSaid(tab.textContent, tabs.indexOf(tab), tabs.length);
  };
  doc.addEventListener('scroll', (e) => { if (e.target.matches?.('.menu-block .menu-selects[data-fe-swipe]')) fade(e.target); }, true);
  win.addEventListener('resize', () => { for (const s of doc.querySelectorAll('.menu-block .menu-selects[data-fe-swipe]')) fade(s); });
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const items = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus'), block = items && items.parentElement;
    start = block && tabsOf(block).length > 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, block } : null;
  }, { passive: true });
  doc.addEventListener('touchmove', (e) => { if (e.touches.length > 1) start = null; }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, t = e.changedTouches[0];
    start = null;
    if (!s || !t) return;
    const step = swipeStep(t.clientX - s.x, t.clientY - s.y);
    if (!step) return;
    const tabs = tabsOf(s.block), n = tabs.length, k = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    const to = (Math.max(k, 0) + step + n) % n;
    show(tabs[to]);
    const menu = s.block.querySelectorAll(':scope > .menus > .menu')[to];
    if (menu && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) menu.animate?.([{ transform: `translateX(${step * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
  }, { passive: true });
  upgrade();
  new win.MutationObserver((records) => {
    for (const r of records) if (r.type === 'attributes' && r.target.getAttribute('aria-selected') === 'true') shown(r.target);
    if (records.some((r) => r.type === 'childList')) upgrade();
  }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
}
export const MENU_SWIPE_BIND = `(doc, show) => (${bindMenuSwipe})(doc, show, ${swipeStep}, ${edgeFades}, ${namesSaid})`;
