// The block toolbar from the keyboard (J14). Ours, not read on the oracle. With a block, or a group, selected, Alt+F10
// focuses the first button of its toolbar that is on. ArrowLeft and ArrowRight go round its buttons that are on, Home and End
// go to the first and the last; Enter or Space presses one, as on any button, and the focus stays on it when the bar is drawn
// again. Escape gives the focus back to the still selected block. The mouse path is as before: the keys hold only after
// Alt+F10, until the focus goes elsewhere (the link box, say), so Escape on the link button after the box closes still lets
// the block go, as the oracle's does (CAP-E7REOPEN2.json, "typed, Escape").
export const isBarKey = (e) => e.key === 'F10' && e.altKey && !e.shiftKey && !e.metaKey && !e.ctrlKey;
const on = (bar) => [...bar.querySelectorAll('button[data-tb]')].filter((b) => !b.disabled && !b.classList.contains('is-off') && b.getAttribute('aria-disabled') !== 'true' && b.getClientRects().length);
// Keys that would reach the editor's own block keys (arrows move the block, Delete removes it) stay in the bar.
const HELD = new Set(['Enter', ' ', 'ArrowUp', 'ArrowDown', 'Backspace', 'Delete']);

export function blockToolbarKeys({ bar, block }) {
  const doc = bar.ownerDocument;
  const go = (b) => b?.focus({ preventScroll: true });
  let held = false;
  doc.addEventListener('focusin', (e) => { if (!bar.contains(e.target)) held = false; });
  doc.addEventListener('pointerdown', () => { held = false; }, true);
  bar.addEventListener('keydown', (e) => {
    if (!held || e.metaKey || e.ctrlKey || e.altKey) return;
    const list = on(bar), n = list.length, at = list.indexOf(doc.activeElement);
    if (e.key === 'Escape') {
      e.preventDefault(); held = false;
      const b = block();
      if (b) { if (!b.hasAttribute('tabindex')) b.tabIndex = -1; b.focus({ preventScroll: true }); }
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && n) {
      e.preventDefault();
      go(list[at < 0 ? 0 : (at + (e.key === 'ArrowRight' ? 1 : -1) + n) % n]);
    } else if ((e.key === 'Home' || e.key === 'End') && n) { e.preventDefault(); go(list[e.key === 'Home' ? 0 : n - 1]); }
    else if (!HELD.has(e.key)) return;
    e.stopPropagation();
  });
  // After the editor's own click: a key press (detail 0) that drew the bar again leaves the focus on the same button.
  bar.addEventListener('click', (e) => {
    const act = e.target.closest?.('button[data-tb]')?.dataset.tb;
    const a = doc.activeElement;
    if (e.detail !== 0 || !act || (a && a !== doc.body && a.isConnected)) return;
    go(bar.querySelector(`button[data-tb="${act}"]`) || on(bar)[0]);
  });
  return {
    open() { held = true; go(on(bar)[0]); },
  };
}
