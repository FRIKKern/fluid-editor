// A published Menu block's names on a phone (ours, as restaurant sites' menus on phones): the names stay on one line that
// scrolls sideways (site.css .menu-scroll), soft fades at the edges that cut a name, the shown name always scrolled into
// view. A sideways swipe of 60 px or more across the items, mostly sideways, shows the next or previous menu as the arrow
// keys do (menu-tabs.js show), the items sliding in (at once for less motion). The listeners are passive: a vertical
// scroll is never taken. A polite line says the menu shown, 'Dinner, 3 of 5'. It runs as source inside MENU_TABS_SCRIPT,
// so it names nothing outside itself and its arguments.

// The step a swipe takes: 1 (next) for a swipe left, -1 for a swipe right, 0 when shorter than 60 px or not mostly sideways.
export const swipeStep = (dx, dy) => (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : -1) : 0);
// Which edges of a scrolled line of `scrollWidth` px, `width` px of it seen, cut a name.
export const edgeFades = (scrollLeft, width, scrollWidth) => ({ left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 });
// The polite line for name i of n, from 0.
export const namesSaid = (name, i, n) => `${name}, ${i + 1} of ${n}`;

export function bindMenuSwipe(doc, show, step, fades, said) {
  const win = doc.defaultView;
  if (win.__menuSwipe) return;
  win.__menuSwipe = true;
  const tabsOf = (block) => [...block.querySelectorAll('.menu-selects [role="tab"].menu-select-labels')];
  const fade = (sel) => {
    const f = fades(sel.scrollLeft, sel.clientWidth, sel.scrollWidth);
    sel.classList.toggle('fade-left', f.left);
    sel.classList.toggle('fade-right', f.right);
  };
  // The shown name into view along the line only: the page never scrolls up or down for it.
  const reveal = (tab) => {
    const sel = tab.closest('.menu-selects'), r = tab.getBoundingClientRect(), s = sel.getBoundingClientRect();
    if (r.left < s.left) sel.scrollLeft += r.left - s.left - 32;
    else if (r.right > s.right) sel.scrollLeft += r.right - s.right + 32;
    fade(sel);
  };
  const upgrade = () => {
    for (const sel of doc.querySelectorAll('.menu-block > .menu-selects[role="tablist"]:not(.menu-scroll)')) {
      sel.classList.add('menu-scroll');
      sel.addEventListener('scroll', () => fade(sel), { passive: true });
      const live = doc.createElement('div');
      live.className = 'menu-swipe-said';
      live.setAttribute('aria-live', 'polite');
      sel.after(live);
      const on = sel.querySelector('[aria-selected="true"]');
      if (on) reveal(on); else fade(sel);
    }
  };
  // Any way a name is shown (a press, a key, the address, a swipe): it scrolls into view and the line says it.
  const shown = (tab) => {
    const block = tab.closest('.menu-block'), tabs = tabsOf(block), live = block.querySelector(':scope > .menu-swipe-said');
    reveal(tab);
    if (live) live.textContent = said(tab.textContent.trim(), tabs.indexOf(tab), tabs.length);
  };
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const menus = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus');
    start = menus && doc.contains(menus) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, menus } : null;
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], from = start;
    start = null;
    if (!from || !t) return;
    const k = step(t.clientX - from.x, t.clientY - from.y), tabs = tabsOf(from.menus.parentElement), n = tabs.length;
    if (!k || n < 2) return;
    const at = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    show(tabs[(at + k + n) % n], false, true);
    const menu = from.menus.querySelector(':scope > .menu:not([hidden])');
    if (menu && menu.animate && !win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      menu.animate([{ transform: `translateX(${k * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
    }
  }, { passive: true });
  upgrade();
  new win.MutationObserver((records) => {
    upgrade();
    for (const r of records) if (r.type === 'attributes' && r.oldValue === 'false' && r.target.getAttribute('aria-selected') === 'true') shown(r.target);
  }).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'], attributeOldValue: true });
  win.addEventListener('resize', () => { for (const sel of doc.querySelectorAll('.menu-selects.menu-scroll')) fade(sel); });
}
// What menu-tabs.js runs with its show: this binding with its three helpers, as source.
export const MENU_SWIPE_BIND = `(doc, show) => (${bindMenuSwipe})(doc, show, ${swipeStep}, ${edgeFades}, ${namesSaid})`;
