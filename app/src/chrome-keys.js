// A section's own buttons from the keyboard (J14). Ours, not read on the oracle. With a block selected, Alt+Shift+E (on
// e.code: Option changes e.key on macOS) shows the block's section chrome as a hover does, the card with Edit Section,
// Duplicate, Move and Remove too, and focuses Edit Section. Tab and Shift+Tab go round its buttons that are on; Enter or
// Space presses one, as on any button, and the focus stays on it when the chrome is drawn again. Escape trims the chrome
// back to the selected block's and gives the focus back to the block. A press outside the chrome ends it too, the
// focus where the press puts it; the mouse path is as before.
export const isChromeKey = (e) => e.code === 'KeyE' && e.altKey && e.shiftKey && !e.metaKey && !e.ctrlKey;
const on = (chrome) => [...chrome.querySelectorAll('button[data-sc], .sc-rows')].filter((b) => !b.disabled && !b.classList.contains('is-off') && b.getAttribute('aria-disabled') !== 'true');
// Keys that would reach the editor's own block keys (arrows move the block, Enter opens its text) stay in the chrome.
const HELD = new Set(['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Backspace', 'Delete']);

export function sectionChromeKeys({ chrome, place, block }) {
  const doc = chrome.ownerDocument;
  let sid = null;
  const end = (back) => {
    if (!sid) return;
    sid = null;
    place();
    const b = back && block();
    if (!b) return;
    if (!b.hasAttribute('tabindex')) b.tabIndex = -1;
    b.focus({ preventScroll: true });
  };
  chrome.addEventListener('keydown', (e) => {
    if (!sid) return;
    if (e.key === 'Escape') { e.preventDefault(); end(true); }
    else if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      const list = on(chrome), n = list.length, at = list.indexOf(doc.activeElement);
      if (n) list[at < 0 ? (e.shiftKey ? n - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + n) % n].focus({ preventScroll: true });
    } else if (!HELD.has(e.key)) return;
    e.stopPropagation();
  });
  // After the editor's own click: a press that drew the chrome again (Duplicate, Move) leaves the focus on its new copy.
  chrome.addEventListener('click', (e) => {
    const act = e.target.closest?.('button[data-sc]')?.dataset.sc;
    const a = doc.activeElement;
    if (!sid || !act || (a && a !== doc.body && a.isConnected)) return;
    (chrome.querySelector(`button[data-sc="${act}"]`) || on(chrome)[0])?.focus({ preventScroll: true });
  });
  const press = (e) => { if (sid && !chrome.contains(e.target)) end(false); };
  doc.addEventListener('pointerdown', press, true);
  return {
    open(s) { sid = s; place(); chrome.querySelector('button[data-sc="edit"]')?.focus({ preventScroll: true }); },
    // The section shown by the keys, while its block stays selected.
    sid: () => sid,
    forget() { sid = null; },
    watch(d) { d.addEventListener('pointerdown', press, true); },
  };
}
