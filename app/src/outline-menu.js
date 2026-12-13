// The Sections list's row menu (ours, not read on the oracle). A right press on a row, or the ContextMenu key or Shift+F10
// on a focused row, opens a small menu for that section without leaving the list: Duplicate, Rename (the row's name box,
// as F2), Hide or Show on published page (as the row's eye), Copy Link to Section, Move to Top, Move to Bottom and Remove.
// Entries that cannot act are left out: Move to Top on the first row, Move to Bottom on the last, both while the rows are
// filtered, Remove on the only section. ArrowUp/ArrowDown, Home and End move, Enter or Space picks, Escape or Tab closes
// it and gives the focus back to the row; a press elsewhere closes it.
const LABELS = {
  duplicate: 'Duplicate', rename: 'Rename', hide: 'Hide on published page', show: 'Show on published page',
  'copy-link': 'Copy Link to Section', top: 'Move to Top', bottom: 'Move to Bottom', remove: 'Remove',
};

// The entries for row i of n, in order; hidden: the section is hidden on the published page; fixed: no moves (filtered).
export function outlineMenuItems(i, n, hidden, fixed = false) {
  const out = ['duplicate', 'rename', hidden ? 'show' : 'hide', 'copy-link'];
  if (!fixed && n > 1 && i > 0) out.push('top');
  if (!fixed && n > 1 && i < n - 1) out.push('bottom');
  if (n > 1) out.push('remove');
  return out;
}

export const outlineMenuHtml = (items) => items.map((id) => `<button type="button" role="menuitem" tabindex="-1" class="so-menu-item" data-so-menu="${id}" style="display:block;width:100%;padding:6px 14px;border:0;background:none;text-align:left;font:inherit;white-space:nowrap;cursor:pointer;color:${id === 'remove' ? '#c32d38' : 'inherit'}">${LABELS[id]}</button>`).join('');

// state(row) gives [i, n, hidden, fixed] for a row; pick(id, row) runs an entry, the menu already closed and the focus on the row.
export function bindOutlineMenu(list, { state, pick }) {
  let menu = null, row = null;
  const items = () => (menu ? [...menu.querySelectorAll('.so-menu-item')] : []);
  const close = (refocus) => {
    const m = menu, r = row;
    menu = row = null;
    m?.remove();
    if (refocus && r?.isConnected) r.focus({ preventScroll: true });
  };
  const open = (r, x, y) => {
    if (menu?.isConnected && row === r) return; // the key's own contextmenu event after its keydown
    close(false);
    row = r;
    menu = document.createElement('li');
    // Its own class, one entry per line: it took the top bar's .so-menu (display: flex) and ran as one 789 px strip off a
    // 390 window (scout 17). Held to the window, never wider or taller than it; it scrolls inside itself if it must.
    menu.className = 'so-row-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Section actions');
    menu.style.cssText = 'position:fixed;z-index:80;display:block;box-sizing:border-box;min-width:min(200px,calc(100vw - 8px));max-width:calc(100vw - 8px);max-height:calc(100vh - 8px);overflow-y:auto;padding:6px 0;background:#fff;border-radius:3px;box-shadow:0 2px 12px rgba(0,0,0,0.18);list-style:none';
    menu.innerHTML = outlineMenuHtml(outlineMenuItems(...state(r)));
    list.append(menu);
    const w = menu.offsetWidth, h = menu.offsetHeight;
    menu.style.left = `${Math.max(4, Math.min(x, innerWidth - w - 4))}px`;
    menu.style.top = `${Math.max(4, Math.min(y, innerHeight - h - 4))}px`;
    items()[0]?.focus({ preventScroll: true });
  };
  const show = (btn) => { btn.focus({ preventScroll: true }); btn.scrollIntoView({ block: 'nearest' }); };
  const run = (btn) => {
    const r = row, id = btn.dataset.soMenu;
    close(true);
    if (r?.isConnected) pick(id, r);
  };
  list.addEventListener('contextmenu', (e) => {
    const r = e.target.closest('.so-row');
    if (!r || e.target.closest('.so-name-box')) return;
    e.preventDefault();
    const b = r.getBoundingClientRect(), byKey = e.button !== 2;
    open(r, byKey ? b.left + 16 : e.clientX, byKey ? b.bottom : e.clientY);
  });
  list.addEventListener('keydown', (e) => {
    if (menu && menu.contains(e.target)) {
      e.stopPropagation();
      const all = items(), at = all.indexOf(e.target);
      if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(true); return; }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (all[at]) run(all[at]); return; }
      const to = e.key === 'ArrowDown' ? (at + 1) % all.length : e.key === 'ArrowUp' ? (at - 1 + all.length) % all.length
        : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -1;
      if (to >= 0) { e.preventDefault(); show(all[to]); }
      return;
    }
    if (!e.target.matches?.('.so-row') || !(e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) return;
    e.preventDefault(); e.stopPropagation();
    const b = e.target.getBoundingClientRect();
    open(e.target, b.left + 16, b.bottom);
  }, true);
  list.addEventListener('click', (e) => {
    const btn = menu && e.target.closest('.so-menu-item');
    if (btn) { e.stopPropagation(); run(btn); }
  }, true);
  list.addEventListener('mouseover', (e) => { const btn = menu && e.target.closest('.so-menu-item'); if (btn) btn.focus({ preventScroll: true }); });
  // A press anywhere but the menu closes it.
  document.addEventListener('pointerdown', (e) => { if (menu && !menu.contains(e.target)) close(false); }, true);
  return { close };
}
