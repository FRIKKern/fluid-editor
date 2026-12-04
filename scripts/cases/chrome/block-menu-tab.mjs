// scripts/cases/chrome/block-menu-tab.mjs: Tab in the block menu (menu-keys.js). A fake menu holds Cut and Arrange (a row
// with a submenu), a fake submenu holds Bring Forward and Send Back. Tab and Shift+Tab on an item, in the menu or in the
// submenu, hide both, set Arrange's aria-expanded back to 'false' and give the focus back to the block, but leave the
// browser's own Tab move alone (no preventDefault). Escape, the arrows and letters work as before.
import { blockMenuKeys } from '../../../app/src/menu-keys.js';

export default ({ errors }) => {
  const doc = { activeElement: null };
  const el = (name, more = {}) => {
    const n = {
      name, attrs: {}, disabled: false, ownerDocument: doc, ...more,
      getAttribute(a) { return a in this.attrs ? this.attrs[a] : null; },
      setAttribute(a, v) { this.attrs[a] = String(v); },
      hasAttribute(a) { return a in this.attrs; },
      focus() { doc.activeElement = this; },
      closest(sel) { return sel === '[role="menuitem"]' && this.attrs.role === 'menuitem' ? this : null; },
    };
    return n;
  };
  const box = (name, list, sub = null) => {
    const listeners = {};
    const m = el(name, {
      hidden: false,
      querySelectorAll: (q) => (q === '[role="menuitem"]' ? list : []),
      querySelector: (q) => (q === '.is-sub' ? sub : null),
      addEventListener(type, f) { listeners[type] = f; },
      listeners,
    });
    for (const i of list) { i.attrs.role = 'menuitem'; i.attrs['aria-label'] = i.name; }
    return m;
  };
  const cut = el('Cut'), arrange = el('Arrange'), fwd = el('Bring Forward'), back = el('Send Back'), block = el('the block');
  arrange.attrs['aria-expanded'] = 'false';
  const menu = box('the menu', [cut, arrange], arrange), sub = box('the submenu', [fwd, back]);
  const openSub = () => { sub.hidden = false; arrange.setAttribute('aria-expanded', 'true'); return true; };
  const keys = blockMenuKeys({ menu, sub, openSub });
  // Open the menu as a menu key does: byKey is set inside watch's keydown, so drive opened() through it.
  const docListeners = {};
  const page = { activeElement: null, addEventListener(type, f) { (docListeners[type] ||= []).push(f); } };
  keys.watch(page);
  const blk = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }), dispatchEvent() { keys.opened(() => block); } };
  page.activeElement = { closest: (q) => (q === '.fe-block' ? blk : null) };
  const reopen = () => {
    menu.hidden = false; sub.hidden = true; arrange.setAttribute('aria-expanded', 'false');
    globalThis.MouseEvent ??= class { constructor(type, init) { Object.assign(this, { type }, init); } };
    for (const f of docListeners.keydown) f({ key: 'F10', shiftKey: true, preventDefault() {}, stopPropagation() {} });
  };
  const key = (m, k, target = doc.activeElement, more = {}) => {
    const e = { key: k, target, prevented: false, stopped: false, ...more, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    m.listeners.keydown(e);
    return e;
  };
  const want = (what, ok) => { if (!ok) errors.push(`block-menu-tab: ${what} (focus on ${doc.activeElement?.name})`); };

  reopen();
  want('the menu key opens the menu on Cut', !menu.hidden && doc.activeElement === cut);
  key(menu, 'ArrowDown');
  want('ArrowDown from Cut focuses Arrange', doc.activeElement === arrange);
  key(menu, 'ArrowRight');
  want('ArrowRight on Arrange opens the submenu on Bring Forward', !sub.hidden && arrange.getAttribute('aria-expanded') === 'true' && doc.activeElement === fwd);
  key(sub, 'S');
  want('a letter focuses the next item whose name starts with it', doc.activeElement === back);
  const tab = key(sub, 'Tab');
  want('Tab in the submenu hides the menu and the submenu', menu.hidden && sub.hidden);
  want("Tab in the submenu sets Arrange's aria-expanded to 'false'", arrange.getAttribute('aria-expanded') === 'false');
  want("Tab leaves the browser's own Tab move alone and gives the focus back to the block", !tab.prevented && doc.activeElement === block);

  reopen();
  openSub();
  const shiftTab = key(menu, 'Tab', cut, { shiftKey: true });
  want("Shift+Tab in the menu, the submenu open, hides both, Arrange's aria-expanded 'false'", menu.hidden && sub.hidden && arrange.getAttribute('aria-expanded') === 'false');
  want("Shift+Tab leaves the browser's own move alone and gives the focus back to the block", !shiftTab.prevented && doc.activeElement === block);

  reopen();
  key(menu, 'End');
  key(menu, 'ArrowRight');
  const esc = key(sub, 'Escape');
  want('Escape still closes both, held from the page, focus to the block', menu.hidden && sub.hidden && arrange.getAttribute('aria-expanded') === 'false' && esc.prevented && esc.stopped && doc.activeElement === block);
};
