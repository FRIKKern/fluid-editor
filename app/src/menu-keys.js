// The block menu from the keyboard (J14). Shift+F10 or the context-menu key on a block opens it as a right press does; then
// the focus goes to its first item that is on. ArrowDown and ArrowUp go round its items that are on; ArrowRight on a row with
// a submenu (Arrange, Copy and Paste Properties) opens it and focuses its first item, ArrowLeft goes back to that row. Escape
// closes both and gives the focus back to the block; so does an item's action, if the block is still there. Home and End focus
// the first and last item that is on; a typed letter the next one on whose name starts with it, going round. Tab and
// Shift+Tab close both too, as the Outline menu does, and the browser's own Tab move goes on from there. A right press
// opens the menu as before, the focus where it was; then the first ArrowDown (ArrowUp) moves the focus to its first (last)
// item that is on, as Shift+F10 does, and Escape gives it back to the block. While the menu is open no arrow key with the
// focus outside it moves a block (scout 7: 25 ArrowDowns moved the block under it 25 rows). Not read on the oracle.
const items = (m) => [...m.querySelectorAll('[role="menuitem"]')].filter((b) => !b.disabled);
const isMenuKey = (e) => e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey);

export function blockMenuKeys({ menu, sub, openSub }) {
  let byKey = false, hold = false, back = null, block = null, drawn = null;
  const giveBack = () => {
    const b = back?.();
    back = null;
    if (!b) return;
    if (!b.hasAttribute('tabindex')) b.tabIndex = -1;
    b.focus({ preventScroll: true });
  };
  const step = (m, by) => {
    const list = items(m), at = list.indexOf(m.ownerDocument.activeElement);
    list[(at + by + list.length) % list.length]?.focus();
  };
  // The next item that is on after the focused one whose name (its aria-label) starts with the letter, going round.
  const typed = (m, ch) => {
    const list = items(m), at = list.indexOf(m.ownerDocument.activeElement), c = ch.toLowerCase();
    for (let i = 1; i <= list.length; i++) {
      const b = list[(at + i + list.length) % list.length];
      if ((b.getAttribute('aria-label') || b.textContent).trim().toLowerCase().startsWith(c)) { b.focus(); return; }
    }
  };
  const isLetter = (e) => e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey;
  const close = () => { menu.hidden = true; sub.hidden = true; menu.querySelector('.is-sub')?.setAttribute('aria-expanded', 'false'); };
  const onKey = (m) => (e) => {
    const it = e.target.closest?.('[role="menuitem"]');
    if (e.key === 'Tab') { close(); back = null; return; }
    if (e.key === 'Escape') { close(); giveBack(); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') step(m, e.key === 'ArrowDown' ? 1 : -1);
    else if (e.key === 'Home' || e.key === 'End') { const list = items(m); (e.key === 'Home' ? list[0] : list.at(-1))?.focus(); }
    else if (isLetter(e)) typed(m, e.key);
    else if (e.key === 'ArrowRight' && m === menu && it && openSub(it)) items(sub)[0]?.focus();
    else if (e.key === 'ArrowLeft' && m === sub) { sub.hidden = true; const row = menu.querySelector('.is-sub'); row?.setAttribute('aria-expanded', 'false'); row?.focus(); }
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  // An item's action closes the menu with the focus on a hidden button: it goes back to the block.
  const afterClick = () => { if (menu.hidden && sub.hidden && back) giveBack(); };
  for (const m of [menu, sub]) { m.addEventListener('keydown', onKey(m)); m.addEventListener('click', afterClick); }
  return {
    // The page's frame: a menu key with the focus in a block opens the menu there itself, at the block's middle, as not every
    // browser sends a contextmenu for Shift+F10; the browser's own is held so the menu opens once.
    watch(doc) {
      doc.addEventListener('keydown', (e) => {
        const blk = isMenuKey(e) && doc.activeElement?.closest?.('.fe-block');
        if (!blk) return;
        e.preventDefault(); e.stopPropagation();
        const r = blk.getBoundingClientRect();
        byKey = true;
        blk.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }));
        byKey = false; hold = true;
      }, true);
      // The key goes up where the focus now is, in the menu: both documents listen. A press ends the hold too.
      const letGo = (e) => { if (hold && (e.key === 'F10' || e.key === 'ContextMenu')) setTimeout(() => { hold = false; }); };
      for (const d of [doc, menu.ownerDocument]) d.addEventListener('keyup', letGo, true);
      doc.addEventListener('pointerdown', () => { hold = false; }, true);
      // An arrow with the menu open and the focus outside both menus (on the block or the canvas after a right press) is
      // the menu's: ArrowDown and ArrowUp go into it, ArrowLeft and ArrowRight do nothing. Before the editor's own keys.
      const into = (e) => {
        if (menu.hidden || !e.key.startsWith('Arrow')) return;
        const at = e.target?.ownerDocument?.activeElement ?? e.target;
        if (menu.contains(at) || sub.contains(at)) return;
        e.preventDefault(); e.stopPropagation();
        if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
        const list = items(menu);
        if (!list.length) return;
        // The block is the menu's only while the menu drawn for it is: the section menu and the list of blocks under the
        // pointer (pick-under.js) draw their own rows in the same element, with no block.
        back = drawn && menu.firstElementChild === drawn ? block : null;
        (e.key === 'ArrowDown' ? list[0] : list.at(-1)).focus({ preventScroll: true });
      };
      for (const d of new Set([doc, menu.ownerDocument])) d.addEventListener('keydown', into, true);
      doc.addEventListener('contextmenu', (e) => { if (hold && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    },
    // The menu has opened on a block; block() finds that block again, as a redraw may have replaced it.
    opened(found) {
      block = found; drawn = menu.firstElementChild;
      back = byKey ? found : null;
      if (!back) return;
      items(menu)[0]?.focus({ preventScroll: true });
    },
  };
}
