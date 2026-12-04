// scripts/cases/chrome/block-menu-tab.mjs: Tab in the block menu (menu-keys.js). A fake menu (Duplicate, Arrange with its
// submenu, Delete) and a fake Arrange submenu (Move Up, Move Down): Tab on an item closes both and sets Arrange's
// aria-expanded back to 'false', without stopping the browser's own Tab move; Shift+Tab the same, from the submenu too.
// Escape, the arrows and the letters work as before.
import { blockMenuKeys } from '../../../app/src/menu-keys.js';

export default ({ errors }) => {
  const doc = { activeElement: null };
  const item = (name, sub = false) => {
    const attrs = { role: 'menuitem', 'aria-label': name };
    if (sub) attrs['aria-expanded'] = 'false';
    return {
      name, sub, disabled: false, textContent: name,
      getAttribute: (a) => attrs[a] ?? null,
      setAttribute: (a, v) => { attrs[a] = String(v); },
      hasAttribute: (a) => a in attrs,
      closest(sel) { return sel === '[role="menuitem"]' ? this : null; },
      focus() { doc.activeElement = this; },
    };
  };
  const fakeMenu = (list) => {
    const listeners = {};
    return {
      hidden: false, ownerDocument: doc, list, listeners,
      addEventListener: (type, f) => { listeners[type] = f; },
      querySelectorAll: (q) => (q === '[role="menuitem"]' ? list : []),
      querySelector: (q) => (q === '.is-sub' ? list.find((i) => i.sub) || null : null),
    };
  };
  const arrange = item('Arrange', true);
  const menu = fakeMenu([item('Duplicate'), arrange, item('Delete')]);
  const sub = fakeMenu([item('Move Up'), item('Move Down')]);
  sub.hidden = true;
  const openSub = (row) => {
    if (row !== arrange) return false;
    sub.hidden = false; row.setAttribute('aria-expanded', 'true');
    return true;
  };
  blockMenuKeys({ menu, sub, openSub });
  const key = (m, k, more = {}) => {
    const e = { key: k, target: doc.activeElement, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...more,
      prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    m.listeners.keydown(e);
    return e;
  };
  const want = (what, ok) => { if (!ok) errors.push(`block-menu-tab: ${what} (focus on ${doc.activeElement?.name})`); };
  const reopen = () => { menu.hidden = false; sub.hidden = true; arrange.setAttribute('aria-expanded', 'false'); menu.list[0].focus(); };
  const closed = () => menu.hidden && sub.hidden && arrange.getAttribute('aria-expanded') === 'false';

  // The keys that worked before still do.
  reopen();
  key(menu, 'ArrowDown');
  want('ArrowDown from Duplicate focuses Arrange', doc.activeElement === arrange);
  key(menu, 'ArrowUp'); key(menu, 'ArrowUp');
  want('ArrowUp from Duplicate wraps to Delete', doc.activeElement === menu.list[2]);
  key(menu, 'a');
  want('the letter a focuses Arrange', doc.activeElement === arrange);
  const right = key(menu, 'ArrowRight');
  want('ArrowRight on Arrange opens its submenu on Move Up', right.prevented && !sub.hidden && doc.activeElement === sub.list[0]
    && arrange.getAttribute('aria-expanded') === 'true');
  key(sub, 'ArrowLeft');
  want('ArrowLeft in the submenu closes it and focuses Arrange', sub.hidden && doc.activeElement === arrange
    && arrange.getAttribute('aria-expanded') === 'false');
  const esc = key(menu, 'Escape');
  want('Escape closes the menu', esc.prevented && closed());

  // Tab and Shift+Tab, on the menu and on the open submenu.
  for (const shiftKey of [false, true]) {
    const name = shiftKey ? 'Shift+Tab' : 'Tab';
    reopen();
    const t = key(menu, 'Tab', { shiftKey });
    want(`${name} on a menu item closes the menu`, closed());
    want(`${name} on a menu item leaves the browser's Tab move alone`, !t.prevented);
    reopen();
    arrange.focus(); key(menu, 'ArrowRight');
    const s = key(sub, 'Tab', { shiftKey });
    want(`${name} in the Arrange submenu closes it and the menu, Arrange's aria-expanded 'false'`, closed());
    want(`${name} in the Arrange submenu leaves the browser's Tab move alone`, !s.prevented);
  }
};
