// The text bar's Text Style and Text Alignment menus from the keyboard (J14). Ours, not read on the oracle. Enter, Space or
// ArrowDown on the menu's button opens it with the focus on its checked item; ArrowDown and ArrowUp go round its items, Home and
// End to the first and the last; Enter or Space picks one, as a press does, and the focus goes back to the menu's button. Escape
// closes the menu alone (`close`): the bar and the text's selection stay. A mouse press opens them as before.
const MENUS = { 'style-menu': '.tx-styles', 'align-menu': '.tx-aligns' };
const items = (menu) => [...menu.querySelectorAll('button')];
const checkedItem = (menu) => menu && (menu.querySelector('button[aria-checked="true"]') || items(menu)[0]);
const buttonOf = (menu) => (menu.matches('.tx-styles') ? 'style-menu' : 'align-menu');

export function textMenuKeys({ bar, close }) {
  const go = (b) => b?.focus({ preventScroll: true });
  const menuFor = (act) => bar.querySelector(MENUS[act]);
  const button = (act) => bar.querySelector(`.tx-row button[data-fmt="${act}"]`);
  bar.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target.closest?.('button[data-fmt]');
    if (!t) return;
    const act = t.dataset.fmt;
    if (MENUS[act] && t.closest('.tx-row')) {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault(); e.stopPropagation();
      if (!menuFor(act)) t.click();
      go(checkedItem(menuFor(act)));
      return;
    }
    const menu = t.closest('.tx-styles, .tx-aligns');
    if (!menu) return;
    const list = items(menu), n = list.length, at = list.indexOf(t);
    if (e.key === 'Escape') { const b = buttonOf(menu); close(); go(button(b)); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') go(list[(at + (e.key === 'ArrowDown' ? 1 : -1) + n) % n]);
    else if (e.key === 'Home' || e.key === 'End') go(list[e.key === 'Home' ? 0 : n - 1]);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  // After the editor's own click, which draws the bar again: a key press (detail 0) that opened a menu puts the focus on its
  // checked item, and one that picked an item gives it to the menu's button.
  bar.addEventListener('click', (e) => {
    const t = e.target.closest?.('button[data-fmt]');
    if (e.detail !== 0 || !t) return;
    if (MENUS[t.dataset.fmt]) { const m = menuFor(t.dataset.fmt); if (m) go(checkedItem(m)); return; }
    const menu = t.closest('.tx-styles, .tx-aligns');
    if (menu) go(button(buttonOf(menu)));
  });
}
