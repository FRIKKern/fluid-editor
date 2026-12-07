// Block-panel lists share their click actions with the keyboard. The opener may be redrawn by a pick.
const OPENER_ATTRS = ['data-blend-toggle', 'data-appear', 'data-image-sel', 'data-fx-sel', 'data-acc-menu', 'data-ff-menu'];
const OPENER = [...OPENER_ATTRS.map((attr) => `[${attr}]`), '[data-anim="sel"]'].join(', ');
const OPTION = ':is([role="option"], [role="menuitem"]):not(:disabled)';
const isPickKey = (key) => key === 'Enter' || key === ' ';
const isOpenKey = (key) => isPickKey(key) || key === 'ArrowDown';

function openerSelector(button) {
  if (button.dataset.anim === 'sel') return `[data-anim="sel"][data-key="${CSS.escape(button.dataset.key)}"]`;
  const attr = OPENER_ATTRS.find((a) => button.hasAttribute(a));
  return `[${attr}="${CSS.escape(button.getAttribute(attr))}"]`;
}

function focusOption(list, item) {
  if (!item) return;
  item.focus({ preventScroll: true });
  const box = list.getBoundingClientRect(), row = item.getBoundingClientRect();
  if (row.top < box.top) list.scrollTop += row.top - box.top;
  else if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom;
}

function fitPopup(popup, viewportHeight) {
  // Shift the popup into view and scroll its rows if they are taller than the window.
  const margin = 8, bottom = viewportHeight - margin, box = popup.getBoundingClientRect();
  if (box.top >= margin && box.bottom <= bottom) return;
  const height = Math.min(box.height, bottom - margin);
  popup.style.top = `${Math.max(margin, Math.min(box.top, bottom - height))}px`;
  if (box.height > height) {
    popup.style.maxHeight = `${height}px`;
    popup.style.overflowY = 'auto';
  }
}

export function bindPopupKeys({ panel, popup, popupOpener, closePopup, closeBlend }) {
  const doc = panel.ownerDocument;
  const blendList = () => panel.querySelector('.bp-blend-doc .bp-listbox');
  function onKey(e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const button = e.target.closest?.(OPENER);
    if (button && panel.contains(button) && isOpenKey(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const blend = button.hasAttribute('data-blend-toggle'), previous = popupOpener();
      if (previous && previous !== button) closePopup();
      if (blend ? !blendList() : previous !== button) button.click();
      const list = blend ? blendList() : popupOpener() === button && popup;
      if (list === popup) fitPopup(popup, doc.defaultView.innerHeight);
      if (list) focusOption(list, list.querySelector(`${OPTION}[aria-selected="true"]`) || list.querySelector(OPTION));
      return;
    }

    const item = e.target.closest?.(OPTION);
    if (!item) return;
    const blend = panel.contains(item) && item.closest('.bp-blend-doc .bp-listbox');
    const opener = blend ? panel.querySelector('[data-blend-toggle]') : popup.contains(item) && popupOpener();
    if (!opener) return;
    const list = blend || popup;
    const items = [...list.querySelectorAll(OPTION)], at = items.indexOf(item), n = items.length;
    const back = () => panel.querySelector(openerSelector(opener))?.focus({ preventScroll: true });
    const key = e.key;
    if (key === 'Escape' || key === 'Tab' || (blend && (key === 'ArrowLeft' || key === 'ArrowRight'))) {
      (blend ? closeBlend : closePopup)();
      back();
    } else if (isPickKey(key)) {
      if (!e.repeat) {
        item.click();
        // A form action can move focus to a different field or open another view.
        if (doc.activeElement === doc.body || list.contains(doc.activeElement)) back();
      }
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      focusOption(list, items[(at + (key === 'ArrowDown' ? 1 : -1) + n) % n]);
    } else if (key === 'Home' || key === 'End') {
      focusOption(list, items[key === 'Home' ? 0 : n - 1]);
    } else if (/^\p{L}$/u.test(key)) {
      const letter = key.toLowerCase();
      const next = [...items.slice(at + 1), ...items.slice(0, at)].find((option) => option.textContent.trim().toLowerCase().startsWith(letter));
      focusOption(list, next);
    } else return;
    e.preventDefault();
    e.stopPropagation();
  }
  panel.addEventListener('keydown', onKey, true);
  popup.addEventListener('keydown', onKey, true);
}
