// A published Menu block's names on a phone (ours, as restaurant sites' menus): names that do not fit across the block stay
// on one line that scrolls sideways (site.css), with soft fades at the cut edges and the shown name scrolled into view. On
// a touch screen a sideways swipe across the items, 60 px or more and mostly sideways, shows the next or previous menu as
// the arrow keys do, the items sliding in (at once for less motion); the listeners are passive, so a vertical scroll is
// never taken. A polite line names the menu shown. Runs from MENU_TABS_SCRIPT (menu-tabs.js), which writes MENU_SWIPE_TEXT
// (these four functions) into its own wrapper, so the page script names nothing outside itself.

// A swipe's step: 1 (next) for a swipe to the left, -1 for one to the right, 0 when short or mostly up and down.
export function swipeStep(dx, dy) {
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

// Which cut edges of the names' line get a fade: a name hidden off the left, or off the right.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line: the menu shown, then its place, 'Dinner, 3 of 5'.
export function namesSaid(name, i, n) {
  return `${String(name ?? '').trim()}, ${i + 1} of ${n}`;
}

// show(block, step) shows the menu step names after the shown one (menu-tabs.js, wrapping as the arrow keys do).
export function bindMenuSwipe(doc, show) {
  const win = doc.defaultView;
  if (win.__menuSwipe) return;
  win.__menuSwipe = true;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tabsOf = (block) => [...block.querySelectorAll('.menu-selects .menu-select-labels')];
  const fade = (box) => {
    const f = edgeFades(box.scrollLeft, box.clientWidth, box.scrollWidth);
    box.classList.toggle('menu-fade-left', f.left);
    box.classList.toggle('menu-fade-right', f.right);
  };
  const said = new WeakMap(); // a block: the index last said, so a redraw or a scroll does not say it again
  const sync = (block) => {
    const tabs = tabsOf(block), box = tabs[0]?.parentElement;
    if (tabs.length < 2 || tabs[0].getAttribute('role') !== 'tab') return;
    const k = Math.max(0, tabs.findIndex((t) => t.classList.contains('is-on')));
    let line = block.querySelector(':scope > .menu-said');
    if (!line) {
      line = doc.createElement('div');
      line.className = 'menu-said';
      line.setAttribute('aria-live', 'polite');
      line.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
      box.after(line);
    }
    const words = namesSaid(tabs[k].textContent, k, tabs.length);
    if (said.get(block) !== k || line.textContent !== words) {
      const first = !said.has(block);
      said.set(block, k);
      if (line.textContent !== words) line.textContent = words;
      if (box.scrollWidth > box.clientWidth) {
        const b = box.getBoundingClientRect(), t = tabs[k].getBoundingClientRect();
        const left = box.scrollLeft + (t.left + t.width / 2) - (b.left + b.width / 2);
        box.scrollTo({ left, behavior: first || still() ? 'auto' : 'smooth' });
      }
    }
    fade(box);
  };
  const syncAll = () => { for (const block of doc.querySelectorAll('.menu-block')) sync(block); };
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const menus = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus');
    start = menus && doc.contains(menus) ? { block: menus.parentElement, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, p = e.changedTouches[0];
    start = null;
    if (!s || !p) return;
    const step = swipeStep(p.clientX - s.x, p.clientY - s.y);
    if (!step || tabsOf(s.block).length < 2) return;
    show(s.block, step);
    const shown = s.block.querySelector('.menus > .menu:not([hidden])');
    if (shown && shown.animate && !still()) shown.animate([{ transform: `translateX(${step * 48}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  // The names' line scrolled by hand, or the window resized: the fades follow.
  doc.addEventListener('scroll', (e) => { if (e.target.classList?.contains('menu-selects')) fade(e.target); }, { capture: true, passive: true });
  win.addEventListener('resize', syncAll);
  syncAll();
  // Another name shown (a press, a key, the address, a swipe) or a redraw of the page: the line follows.
  new win.MutationObserver(syncAll).observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
}

export const MENU_SWIPE_TEXT = `${swipeStep}\n${edgeFades}\n${namesSaid}\n${bindMenuSwipe}`;
