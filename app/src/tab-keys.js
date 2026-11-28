// ArrowRight and ArrowLeft on a focused tab move to the next tab or the one before, round from the last to the first and back,
// and open it (a click on it, whose redraw puts the focus on the tab it opened); Home and End do nothing. The key stops at the
// panel, so nothing on the page moves.
// Edit Section's tabs (CAP-T12SECTABS.json S1 and S2, R1 and R2 alike: Design, Background and Colors on a new blank section,
// open already 60 ms after the key, Undo and Redo as before). End was read on the first tab and the second too, where it can't
// look like going to the last: nothing (CAP-T12TABEND.json S, R1 and R2 alike). Not read: ArrowUp and ArrowDown, the phone view.
export function tabArrows(panel, selector) {
  panel.addEventListener('keydown', (e) => {
    const t = e.target.closest?.(selector);
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const tabs = [...t.parentElement.querySelectorAll(selector)];
    tabs[(tabs.indexOf(t) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length].click();
  });
}
