// ArrowRight and ArrowLeft on a focused tab move to the next tab or the one before, round from the last to the first and back,
// and open it, already 60 ms after the key, Undo and Redo as before; Home and End do nothing. The key stops at the panel, so
// nothing on the page moves. The one rule for both panels' tabs:
// - Edit Section's (CAP-T12SECTABS.json S1 and S2, R1 and R2 alike: Design, Background and Colors on a new blank section).
//   End was read on the first tab and the second too, where it can't look like going to the last: nothing (CAP-T12TABEND.json
//   S, R1 and R2 alike).
// - A block panel's (CAP-T12TABKEYS.json T1 and T2, R1 and R2 alike, a Scrolling block's Content, Design and Animation tabs;
//   CAP-T12TEXTTABS.json A1 and A2, a Text block's Design and Animation: there the stopPropagation keeps the block still;
//   CAP-T12DRAGMID.json TK). End on the first tab, on a Scrolling block's panel and a Text block's, and on the Scrolling
//   panel's middle tab: nothing (CAP-T12TABEND.json B and X, R1 and R2 alike).
// The click can draw the panel again (the block panel does when a list in it is open, before it reads where the focus was), so
// the focus then goes to the tab it opened, found again by its place among the panel's tabs.
// Not read: ArrowUp and ArrowDown, a panel with four tabs, the phone view.
export function tabArrows(panel, selector) {
  panel.addEventListener('keydown', (e) => {
    const t = e.target.closest?.(selector);
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const tabs = [...t.parentElement.querySelectorAll(selector)];
    const to = tabs[(tabs.indexOf(t) + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    const k = [...panel.querySelectorAll(selector)].indexOf(to);
    to.click();
    [...panel.querySelectorAll(selector)][k]?.focus();
  });
}
