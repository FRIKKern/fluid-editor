// A published Menu block's names on a narrow screen (ours, as restaurant sites' menus on phones). The names keep one line
// that scrolls sideways when they do not fit, a soft fade at each cut edge, the shown name scrolled into view; a sideways
// swipe of 60 px or more across the items, mostly sideways, shows the next or previous menu as the arrow keys do (menu-tabs.js),
// the items sliding in (at once for less motion). A vertical scroll is never taken: the touch listeners are passive. A polite
// line names the menu shown, 'Dinner, 3 of 5'. These run as source inside MENU_TABS_SCRIPT, so they name nothing outside
// themselves, their arguments and each other.

// A swipe's step: 1 for the next menu (a swipe to the left), -1 for the previous, 0 when short or mostly up and down.
export function swipeStep(dx, dy) {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (!(x >= 60) || x < y * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

// Which edges of a sideways-scrolling row cut a name off, and so fade.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the i-th (from 0) of n menus.
export function namesSaid(name, i, n) {
  return `${String(name ?? '').trim()}, ${i + 1} of ${n}`;
}

// show(block, step) shows the menu step away from the shown one; the returned said(tab, tell) scrolls tab's row to it and,
// with tell, says it on the polite line.
export function bindMenuSwipe(doc, show) {
  const win = doc.defaultView;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const rowOf = (block) => block.querySelector('.menu-selects[role="tablist"]');
  const fade = (row) => {
    const f = edgeFades(row.scrollLeft, row.clientWidth, row.scrollWidth), w = '24px';
    const m = f.left || f.right ? `linear-gradient(to right, ${f.left ? 'transparent' : '#000'} 0, #000 ${f.left ? w : '0px'}, #000 calc(100% - ${f.right ? w : '0px'}), ${f.right ? 'transparent' : '#000'} 100%)` : '';
    row.style.webkitMaskImage = m;
    row.style.maskImage = m;
  };
  const into = (row, tab, smooth) => {
    if (row.scrollWidth <= row.clientWidth + 1) return fade(row);
    const r = row.getBoundingClientRect(), t = tab.getBoundingClientRect();
    const left = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, row.scrollLeft + (t.left - r.left) - (r.width - t.width) / 2));
    row.scrollTo({ left, behavior: smooth && !still() ? 'smooth' : 'instant' });
    fade(row);
  };
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      const row = rowOf(block);
      if (!row || row.dataset.swipe) continue;
      row.dataset.swipe = '1';
      Object.assign(row.style, { whiteSpace: 'nowrap', overflowX: 'auto', overflowY: 'hidden', scrollbarWidth: 'none' });
      const menus = block.querySelector(':scope > .menus');
      if (menus) menus.style.touchAction = 'pan-y pinch-zoom';
      const line = doc.createElement('div');
      line.className = 'menu-select-said';
      line.setAttribute('aria-live', 'polite');
      line.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
      row.after(line);
      const on = row.querySelector('.is-on');
      if (on) into(row, on, false); else fade(row);
    }
  };
  const said = (tab, tell) => {
    const block = tab.closest('.menu-block'), row = block && rowOf(block);
    if (!row) return;
    into(row, tab, true);
    const tabs = [...row.querySelectorAll('[role="tab"]')], line = block.querySelector(':scope > .menu-select-said');
    if (tell && line) line.textContent = namesSaid(tab.textContent, tabs.indexOf(tab), tabs.length);
  };
  doc.addEventListener('scroll', (e) => { const r = e.target; if (r.matches?.('.menu-selects[data-swipe]')) fade(r); }, true);
  win.addEventListener('resize', () => { for (const r of doc.querySelectorAll('.menu-selects[data-swipe]')) fade(r); });
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const items = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus');
    start = items && rowOf(items.parentElement) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, block: items.parentElement } : null;
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, t = e.changedTouches[0];
    start = null;
    if (!s || !t) return;
    const step = swipeStep(t.clientX - s.x, t.clientY - s.y);
    if (!step) return;
    show(s.block, step);
    const menu = s.block.querySelector(':scope > .menus > .menu:not([hidden])');
    if (menu && menu.animate && !still()) menu.animate([{ transform: `translateX(${step * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }, { passive: true });
  upgrade();
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
  return said;
}
