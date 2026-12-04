import { MENU_FILTER_SCRIPT } from './menu-filter.js';
import { MENU_FIND_SCRIPT } from './menu-find.js';
import { MENU_SWIPE_BIND } from './menu-swipe.js';

// A published Menu block's menu names (ours, inferred: the oracle's second menu was not read). With two or more menus the
// page carries every menu, the others hidden (standin-tiles.js menuHtml, published), and here each name becomes a tab: a
// press, or Enter or Space on it, shows that menu in place of the one shown and marks the name is-on and aria-selected; the
// arrow keys, Home and End move between the names and show theirs. Each name has aria-controls on its menu and the
// menu aria-labelledby on its name (the ids menuHtml writes). The editor canvas keeps the first menu and plain
// labels: the published page (page.html, exportPage) runs this, and Preview (preview-scripts.js).
// On the published page the shown menu's name goes in the address, #block-<block>-<name> (the name's id, menuHtml), with
// replaceState as an opened accordion item does (render.js ACCORDION_SCRIPT): Back stays clean. Opening the page at that
// address, or a later hashchange to it, shows that menu and brings the block into view; an unknown name leaves the first
// menu. A frame, Preview among them, leaves the address alone. swipe (menu-swipe.js): the names on one scrolling line, and a
// sideways swipe across the items shows the next menu.
export function bindMenuTabs(doc, swipe) {
  const win = doc.defaultView;
  if (win.__menuTabs) return;
  win.__menuTabs = true;
  const parts = (block) => ({ tabs: [...block.querySelectorAll('.menu-selects .menu-select-labels')], menus: [...block.querySelectorAll('.menus > .menu')] });
  const upgrade = () => {
    for (const block of doc.querySelectorAll('.menu-block')) {
      const { tabs, menus } = parts(block);
      if (tabs.length < 2 || tabs.length !== menus.length || tabs[0].hasAttribute('role')) continue;
      tabs[0].parentElement.setAttribute('role', 'tablist');
      tabs.forEach((t, i) => {
        const on = t.classList.contains('is-on');
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.style.cursor = 'pointer';
        menus[i].setAttribute('role', 'tabpanel');
        // Each name controls its menu and names it, so a screen reader says which menu a name opens.
        if (menus[i].id) t.setAttribute('aria-controls', menus[i].id);
        if (t.id) menus[i].setAttribute('aria-labelledby', t.id);
      });
    }
  };
  const top = win.top === win;
  const show = (tab, focus, write) => {
    const { tabs, menus } = parts(tab.closest('.menu-block')), k = tabs.indexOf(tab);
    tabs.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      t.setAttribute('aria-selected', String(i === k));
      t.tabIndex = i === k ? 0 : -1;
      menus[i].hidden = i !== k;
    });
    if (focus) tab.focus();
    if (write && top && tab.id) win.history.replaceState(win.history.state, '', '#' + encodeURIComponent(tab.id));
  };
  // True once the address names a tab on the page (shown then), or names none: a later redraw does not scroll again.
  const fromHash = () => {
    if (!top) return true;
    let id = '';
    try { id = decodeURIComponent(win.location.hash.slice(1)); } catch { return true; }
    const t = id && doc.getElementById(id);
    if (!t || !t.matches('.menu-block .menu-select-labels')) return !id || !!t;
    if (t.getAttribute('role') !== 'tab') return true;
    show(t, false, false);
    t.closest('.sqs-block, .menu-block').scrollIntoView({ block: 'start' });
    return true;
  };
  const tabOf = (e) => { const t = e.target.closest?.('.menu-block [role="tab"].menu-select-labels'); return t && doc.contains(t) ? t : null; };
  doc.addEventListener('click', (e) => { const t = tabOf(e); if (t) show(t, false, true); });
  doc.addEventListener('keydown', (e) => {
    const t = tabOf(e);
    if (!t) return;
    const { tabs } = parts(t.closest('.menu-block')), k = tabs.indexOf(t), n = tabs.length;
    const to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); show(tabs[(to + n) % n], true, true); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(t, false, true); }
  });
  upgrade();
  let pending = !fromHash();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks, perhaps the one the address names.
  new win.MutationObserver(() => { upgrade(); if (pending) pending = !fromHash(); }).observe(doc.body, { childList: true, subtree: true });
  win.addEventListener('hashchange', fromHash);
  if (swipe) swipe(doc, show);
}
// The filter chips for the marks a menu's items carry ride along (menu-filter.js), and a long menu's Find a dish box (menu-find.js).
export const MENU_TABS_SCRIPT = `(${bindMenuTabs})(document, ${MENU_SWIPE_BIND});\n${MENU_FILTER_SCRIPT}\n${MENU_FIND_SCRIPT}`;
