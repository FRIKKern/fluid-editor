// The Button block's style menu (Primary, Secondary, Tertiary) from the keyboard (J14). Ours, not read on the oracle.
// Enter, Space or ArrowDown on the toolbar's style button opens the menu on the current style; ArrowUp and ArrowDown go
// round its options, Home and End to the ends; Enter or Space picks as a press does, and the focus goes back to the
// toolbar's style button after the bar is drawn again. Escape stays the editor's (it closes the menu, focus on the button).
const options = (menu) => [...menu.querySelectorAll('[role="option"]')];
const plain = (e) => !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;

// menu: the #button-style-menu listbox; button(): the toolbar's style button as it is now; open(): opens the menu as a
// press on the button does.
export function buttonStyleKeys({ menu, button, open }) {
  const go = (o) => { o?.focus({ preventScroll: true }); return o || null; };
  const back = () => go(button());
  return {
    back,
    // The current style's option, or the first.
    focusPicked() { const all = options(menu); return go(all.find((o) => o.getAttribute('aria-selected') === 'true') || all[0]); },
    // A key on the style button; true when it opened the menu (or moved into it).
    onButtonKey(e) {
      if (!plain(e) || (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'ArrowDown')) return false;
      e.preventDefault(); e.stopPropagation();
      if (menu.hidden) open();
      if (menu.hidden) return true;
      this.focusPicked();
      return true;
    },
    // A key in the open menu; true when it was the menu's.
    onMenuKey(e) {
      if (menu.hidden || !plain(e)) return false;
      const all = options(menu), n = all.length, at = all.indexOf(e.target);
      const to = { ArrowDown: at < 0 ? 0 : at + 1, ArrowUp: at < 0 ? n - 1 : at - 1, Home: 0, End: n - 1 }[e.key];
      if (to !== undefined && n) { e.preventDefault(); e.stopPropagation(); go(all[(to + n) % n]); return true; }
      if ((e.key === 'Enter' || e.key === ' ') && at >= 0) {
        e.preventDefault(); e.stopPropagation();
        all[at].click();
        back();
        return true;
      }
      return false;
    },
  };
}
