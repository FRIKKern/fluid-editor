// The text bar's Text Style, Text Alignment and List Marker menus and its Text Color popover from the keyboard (J14). Ours, not
// read on the oracle. Enter, Space or ArrowDown on the menu's button opens it with the focus on its checked item; ArrowDown and
// ArrowUp go round its items (List Marker's Accent row too), Home and End to the first and the last; Enter or Space picks one, as
// a press does, and the focus goes back to the menu's button. Escape closes the menu alone (`close`): the bar and the text's
// selection stay. A mouse press opens them as before.
// Text Color opens the same way, on its current swatch (else Lightest) or, on Custom, its selected tab. Its swatches are one Tab
// stop and its Palette and Custom tabs another: ArrowLeft and ArrowRight go round each, Enter or Space presses one as a press
// does, and a swatch then gives Text Color the focus. Escape anywhere in it closes it alone.
const MENUS = { 'style-menu': '.tx-styles', 'align-menu': '.tx-aligns', 'color-menu': '.tx-colors', 'marker-menu': '.tx-markers' }; // List Marker: list-markers.js
const LISTS = '.tx-styles, .tx-aligns, .tx-markers'; // the menus of items in a column
const items = (menu) => [...menu.querySelectorAll('button')];
const selectedTab = (menu) => menu.querySelector('[data-ctab][aria-selected="true"]');
const checkedItem = (menu) => menu && (menu.matches('.tx-colors')
  ? menu.querySelector('input[data-fmt="color"][tabindex="0"]') || selectedTab(menu)
  : menu.querySelector('button[aria-checked="true"]') || items(menu)[0]);
const buttonOf = (menu) => Object.keys(MENUS).find((k) => menu.matches(MENUS[k]));

export function textMenuKeys({ bar, close }) {
  const go = (b) => b?.focus({ preventScroll: true });
  const menuFor = (act) => bar.querySelector(MENUS[act]);
  const button = (act) => bar.querySelector(`.tx-row button[data-fmt="${act}"]`);
  bar.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Escape' && e.target.closest?.('.tx-colors')) { e.preventDefault(); e.stopPropagation(); close(); go(button('color-menu')); return; }
    const t = e.target.closest?.('button[data-fmt], input[data-fmt="color"], button[data-ctab]');
    if (!t) return;
    const act = t.dataset.fmt;
    if (MENUS[act] && t.closest('.tx-row')) {
      if (e.key !== 'ArrowDown') return;
      e.preventDefault(); e.stopPropagation();
      if (!menuFor(act)) t.click();
      go(checkedItem(menuFor(act)));
      return;
    }
    const colors = t.closest('.tx-colors');
    if (colors) {
      const tab = t.matches('[data-ctab]'), group = [...colors.querySelectorAll(tab ? '[data-ctab]' : 'input[data-fmt="color"]')];
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const to = group[(group.indexOf(t) + (e.key === 'ArrowRight' ? 1 : -1) + group.length) % group.length];
        for (const g of group) g.tabIndex = g === to ? 0 : -1;
        go(to);
      } else if (e.key === 'Enter' || e.key === ' ') {
        t.click(); // the editor's press: a swatch colours the words and closes the popover, a tab draws its side
        const m = menuFor('color-menu');
        go(tab && m ? selectedTab(m) : button('color-menu'));
      } else return;
      e.preventDefault(); e.stopPropagation();
      return;
    }
    const menu = t.closest(LISTS);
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
    const menu = t.closest(LISTS);
    if (menu) go(button(buttonOf(menu)));
  });
}
