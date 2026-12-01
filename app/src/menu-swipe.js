// A published Menu block's names on a narrow screen (ours, as restaurant sites' menus on phones): the names stay on one
// line that scrolls sideways (site.css .menu-selects), soft fades mark a cut edge, and the shown name is scrolled into view.
// A sideways swipe of 60 px or more across the items, mostly sideways, shows the next or previous menu as the arrow keys
// do (menu-tabs.js), the items sliding in (at once for less motion); a vertical scroll is never taken. A polite line names
// the menu shown, 'Dinner, 3 of 5'. It runs as source inside MENU_TABS_SCRIPT (MENU_SWIPE_SOURCE), so it names nothing
// outside this file and its arguments.

// 1 for the next menu (a swipe to the left), -1 for the previous, 0 for none: 60 px at least, and mostly sideways.
export function swipeStep(dx, dy) {
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if (!(ax >= 60) || ax < ay * 1.5) return 0;
  return dx < 0 ? 1 : -1;
}

// Which edges of the names' row cut a name off: a fade there.
export function edgeFades(scrollLeft, width, scrollWidth) {
  return { left: scrollLeft > 1, right: scrollLeft + width < scrollWidth - 1 };
}

// The polite line for the shown menu: its name and place.
export function namesSaid(name, i, n) {
  return `${String(name ?? '').trim()}, ${i + 1} of ${n}`;
}

// show(tab) shows a name's menu as a press does. Returns shown(tab, step), which menu-tabs.js calls after every show:
// the name scrolled into view, the polite line, and the slide when a swipe brought it (step 1 or -1).
export function bindMenuSwipe(doc, show) {
  const win = doc.defaultView;
  const still = () => !!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const fade = (row) => {
    const f = edgeFades(row.scrollLeft, row.clientWidth, row.scrollWidth);
    row.classList.toggle('fade-left', f.left);
    row.classList.toggle('fade-right', f.right);
  };
  const fadeAll = () => { for (const row of doc.querySelectorAll('.menu-block > .menu-selects')) fade(row); };
  doc.addEventListener('scroll', (e) => { if (e.target?.matches?.('.menu-block > .menu-selects')) fade(e.target); }, true);
  win.addEventListener('resize', fadeAll);
  win.addEventListener('load', fadeAll);
  new win.MutationObserver(fadeAll).observe(doc.body, { childList: true, subtree: true });
  fadeAll();
  let start = null;
  doc.addEventListener('touchstart', (e) => {
    const on = e.touches.length === 1 && e.target.closest?.('.menu-block > .menus');
    start = on && on.parentElement.querySelector(':scope > .menu-selects [role="tab"]') ? { block: on.parentElement, x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  doc.addEventListener('touchend', (e) => {
    const s = start, t = e.changedTouches[0];
    start = null;
    if (!s || !t || !doc.contains(s.block)) return;
    const step = swipeStep(t.clientX - s.x, t.clientY - s.y);
    const tabs = [...s.block.querySelectorAll(':scope > .menu-selects [role="tab"]')], n = tabs.length;
    if (!step || n < 2) return;
    const k = tabs.findIndex((x) => x.getAttribute('aria-selected') === 'true');
    show(tabs[(k + step + n) % n], step);
  }, { passive: true });
  doc.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  return (tab, step) => {
    const block = tab.closest('.menu-block'), row = tab.parentElement;
    if (!block || !row) return;
    const tabs = [...row.querySelectorAll('[role="tab"]')], k = tabs.indexOf(tab);
    const l = tab.offsetLeft - 24, r = tab.offsetLeft + tab.offsetWidth + 24;
    const to = l < row.scrollLeft ? l : r > row.scrollLeft + row.clientWidth ? r - row.clientWidth : null;
    if (to !== null) { if (row.scrollTo) row.scrollTo({ left: Math.max(0, to), behavior: still() ? 'auto' : 'smooth' }); else row.scrollLeft = Math.max(0, to); }
    fade(row);
    let said = block.querySelector(':scope > .menu-selects-said');
    if (!said) {
      said = doc.createElement('div');
      said.className = 'menu-selects-said';
      said.setAttribute('aria-live', 'polite');
      row.after(said);
    }
    said.textContent = namesSaid(tab.textContent, k, tabs.length);
    const menu = block.querySelectorAll(':scope > .menus > .menu')[k];
    if (step && menu && !still() && menu.animate) menu.animate([{ transform: `translateX(${step * 48}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
  };
}

// The source MENU_TABS_SCRIPT carries, inside its own function scope: these four as consts.
export const MENU_SWIPE_SOURCE = `const swipeStep = ${swipeStep};\nconst edgeFades = ${edgeFades};\nconst namesSaid = ${namesSaid};\nconst bindMenuSwipe = ${bindMenuSwipe};`;
