// A published Menu block's names on a phone (ours, as restaurant sites' menus): names that do not fit across the block stay
// on one line that scrolls sideways (site.css .menu-selects), with a soft fade at a cut edge, and the shown name is scrolled
// into view. On a touch screen a sideways swipe of 60 px or more across the items, mostly sideways, shows the next or
// previous menu as the arrow keys do, the items sliding in (at once for less motion); the listeners are passive, so a
// vertical scroll is never taken. A polite line names the menu shown, 'Dinner, 3 of 5'. Mouse and keyboard are menu-tabs.js's.
// This runs inside MENU_TABS_SCRIPT, beside swipeStep, edgeFades and namesSaid, so it names nothing else outside itself.

// A swipe from its start to its end, dx and dy in px: 1 shows the next menu (finger moved left), -1 the previous, 0 none.
export function swipeStep(dx, dy) {
  return Math.abs(dx) >= 60 && Math.abs(dx) > 1.5 * Math.abs(dy) ? (dx < 0 ? 1 : -1) : 0;
}

// Which edges of a sideways-scrolling row are cut, so fade: the left once scrolled, the right while more lies past it.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the menu shown: its name, then its place among the block's n menus, from 1.
export function namesSaid(name, i, n) {
  return `${String(name).trim()}, ${i + 1} of ${n}`;
}

// show(tab) shows a name's menu as a press does. Returns shown(tab, said), for menu-tabs.js to call after each show.
export function bindMenuSwipe(doc, show) {
  const win = doc.defaultView;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const fades = (row) => {
    const f = edgeFades(row.scrollLeft, row.clientWidth, row.scrollWidth);
    row.classList.toggle('fade-left', f.left);
    row.classList.toggle('fade-right', f.right);
  };
  const rows = () => doc.querySelectorAll('.menu-block .menu-selects[role="tablist"]');
  const all = () => { for (const row of rows()) fades(row); };
  doc.addEventListener('scroll', (e) => { if (e.target.matches?.('.menu-block .menu-selects')) fades(e.target); }, { capture: true, passive: true });
  win.addEventListener('resize', all, { passive: true });
  new win.MutationObserver(all).observe(doc.body, { childList: true, subtree: true });
  all();

  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const menus = e.target.closest?.('.menu-block .menus');
    start = menus && e.touches.length === 1 ? { menus, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, t = e.changedTouches[0];
    start = null;
    if (!s || !t) return;
    const step = swipeStep(t.clientX - s.x, t.clientY - s.y), block = s.menus.closest('.menu-block');
    const tabs = [...block.querySelectorAll('.menu-selects [role="tab"].menu-select-labels')], n = tabs.length;
    const k = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    if (!step || n < 2 || k < 0) return;
    show(tabs[(k + step + n) % n]);
    const menu = block.querySelector('.menus > .menu:not([hidden])');
    if (menu && !still() && menu.animate) menu.animate([{ transform: `translateX(${step * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });

  return (tab, said) => {
    const row = tab.parentElement, block = tab.closest('.menu-block');
    if (!row || !block) return;
    const r = row.getBoundingClientRect(), b = tab.getBoundingClientRect();
    let left = row.scrollLeft;
    if (b.left < r.left) left += b.left - r.left - 24;
    else if (b.right > r.right) left += b.right - r.right + 24;
    if (left !== row.scrollLeft) row.scrollTo?.({ left, behavior: still() ? 'auto' : 'smooth' });
    fades(row);
    if (!said) return;
    let line = block.querySelector(':scope > .menu-said');
    if (!line) {
      line = doc.createElement('div');
      line.className = 'menu-said';
      line.setAttribute('aria-live', 'polite');
      row.after(line);
    }
    const tabs = [...row.querySelectorAll('[role="tab"]')];
    line.textContent = namesSaid(tab.textContent, tabs.indexOf(tab), tabs.length);
  };
}
