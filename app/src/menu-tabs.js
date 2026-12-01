// A published Menu block's menu names (ours, inferred: the oracle's second menu was not read). With two or more menus the
// page carries every menu, the others hidden (standin-tiles.js menuHtml, published), and here each name becomes a tab: a
// press, or Enter or Space on it, shows that menu in place of the one shown and marks the name is-on and aria-selected; the
// arrow keys, Home and End move between the names and show theirs. The editor canvas keeps the first menu and plain
// labels: the published page (page.html, exportPage) runs this, and Preview (preview-scripts.js).
export function bindMenuTabs(doc) {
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
      });
    }
  };
  const show = (tab, focus) => {
    const { tabs, menus } = parts(tab.closest('.menu-block')), k = tabs.indexOf(tab);
    tabs.forEach((t, i) => {
      t.classList.toggle('is-on', i === k);
      t.setAttribute('aria-selected', String(i === k));
      t.tabIndex = i === k ? 0 : -1;
      menus[i].hidden = i !== k;
    });
    if (focus) tab.focus();
  };
  const tabOf = (e) => { const t = e.target.closest?.('.menu-block [role="tab"].menu-select-labels'); return t && doc.contains(t) ? t : null; };
  doc.addEventListener('click', (e) => { const t = tabOf(e); if (t) show(t, false); });
  doc.addEventListener('keydown', (e) => {
    const t = tabOf(e);
    if (!t) return;
    const { tabs } = parts(t.closest('.menu-block')), k = tabs.indexOf(t), n = tabs.length;
    const to = { ArrowRight: k + 1, ArrowDown: k + 1, ArrowLeft: k - 1, ArrowUp: k - 1, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); show(tabs[(to + n) % n], true); return; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(t, false); }
  });
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
export const MENU_TABS_SCRIPT = `(${bindMenuTabs})(document);`;
